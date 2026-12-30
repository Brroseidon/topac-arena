import * as THREE from 'three';
import { GameRenderer, disposeScene } from './engine/renderer.js';
import { AudioEngine } from './engine/audio.js';
import { NetworkClient } from './engine/network.js';
import { buildTopac } from './models/topacBuilder.js';
import { buildCharacter } from './models/characterBuilder.js';
import { buildArena } from './models/arenaBuilder.js';
import { BattleEngine } from './gameplay/battleEngine.js';
import { resolveBracketResult } from './gameplay/tournament.js';
import { CreatorController } from './ui/creatorUI.js';
import { WorkshopController } from './ui/workshopUI.js';
import { updateBattleHud, showToast } from './ui/hud.js';
import { playDialogue, showChapterCard, renderTournamentUI, renderJournalUI } from './ui/storyUI.js';
import { OnlineUIController } from './ui/onlineUI.js';
import { SettingsController } from './ui/settingsUI.js';
import { StoreController } from './ui/storeUI.js';
import { REWARDED_AD_CONFIG } from './data/monetization.js';
import { loadSettings, saveSettings, QUALITY_PRESETS, formatKeyCode } from './data/settings.js';
import { CHAPTERS, RIVALS, SIDE_QUESTS } from './data/story.js';
import { SPIRIT_MAP, SPIRITS } from './data/spirits.js';
import { ARENAS } from './data/arenas.js';
import { TOPAC_SHOP, ATTACK_RINGS, WEIGHT_DISKS, SPIN_TIPS, CLOTHING_SHOP } from './data/parts.js';
import { HAIR_STYLES, BEARD_STYLES, FACE_MARKS, HEADGEAR, VOICE_PACKS } from './data/cosmetics.js';

const SAVE_KEY = 'topac_save_v1';

function createDefaultState() {
  return {
    started: false,
    playerName: 'Tuğrul',
    level: 1,
    xp: 0,
    gold: 180,
    ruhPoints: 40,
    jeton: 50,
    vipNoAds: false,
    starterBought: false,
    boost2xMatches: 0,
    dailyAdsWatched: 0,
    dailyAdsDate: '',
    lastAdTime: 0,
    ore: 8,
    shards: 2,
    elo: 1000,
    wins: 0,
    harvestCount: 0,
    shopBuys: 0,
    capturedSpiritsCount: 0,
    onlineMatches: 0,
    avatar: {
      gender: 'male',
      skin: '#e8be9e',
      hairStyle: 'spiky',
      hairColor: '#151314',
      eyeColor: '#06b6d4',
      outfit: 'gokturk',
      primary: '#1b2a4a',
      accent: '#2ee6d6',
      eyebrows: 'Sert Çatık',
      nose: 'Anime Çizgi',
      mouth: 'Sırıtma (Smirk)',
      beard: 'Yok (Traşlı)',
      faceMark: 'Savaş Boyası',
      headgear: 'Yok',
      legs: 'Kargo Pantolon',
      feet: '2000 Sneaker',
      hands: 'Parmaksız Eldiven',
      voiceId: 'voice_m_hero',
    },
    activeLoadout: 0,
    activeSpirit: 'none',
    loadouts: [
      // Geleneksel Ahşap Topaç ile başlanır!
      { ring: 'ring_wood', disk: 'disk_wood', tip: 'tip_wood', spirit: 'none', finish: 'obsidian', primaryColor: '#b37e42', secondaryColor: '#6b4721', upgradeLevel: 1 },
      { ring: 'ring_wing', disk: 'disk_wind', tip: 'tip_spring', spirit: 'tulpar', finish: 'chrome', primaryColor: '#38bdf8', secondaryColor: '#f8fafc', upgradeLevel: 1 },
      { ring: 'ring_lotus', disk: 'disk_wide', tip: 'tip_ball', spirit: 'umay', finish: 'gold', primaryColor: '#38d39f', secondaryColor: '#f4d27d', upgradeLevel: 1 },
    ],
    ownedTopacs: ['topac_wood'],
    ownedParts: ['ring_wood', 'disk_wood', 'tip_wood'],
    ownedClothes: ['gokturk'],
    unlockedSpirits: ['none', 'bozkurt', 'tulpar', 'umay'],
    unlockedParts: [],
    collectedLore: [],
    wonTournaments: [],
    completedSideQuests: [],
    teams: [{ name: 'Altay Kurtları', members: ['GökBörü', 'Almila'] }],
    myTeam: null,
    storyChapter: 0,
    storyStep: 0,
    brackets: {},
  };
}

class TopacGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new GameRenderer(this.canvas);
    this.audio = new AudioEngine();
    window.__topacAudio = this.audio;
    this.settings = loadSettings();
    window.__topacSettings = this.settings;
    this.net = new NetworkClient();
    this.state = this.loadState();
    this._fpsFrames = 0;
    this._fpsAccum = 0;

    this.mode = 'MENU'; // MENU, CREATOR, WORKSHOP, BATTLE
    this.menuScene = null;
    this.menuCam = null;
    this.menuTopac = null;
    this.menuCharacter = null;
    this.creator = null;
    this.workshop = null;
    this.battle = null;
    this.battleContext = null; // { kind: 'story'|'spirit'|'tournament'|'quick'|'online'|'ranked_bot', ... }
    this.lastTime = performance.now();

    this._initMenuShowcase();
    this.settingsUI = new SettingsController(this.settings, this.state, {
      onApply: s => {
        saveSettings(s);
        this.applyAllSettings();
      },
      onSaveState: () => this.saveState(),
      onImportSave: parsed => {
        const defaults = createDefaultState();
        this.state = { ...defaults, ...parsed, avatar: { ...defaults.avatar, ...(parsed.avatar || {}) } };
        this.settingsUI.state = this.state;
        this.onlineUI.state = this.state;
        this.storeUI.state = this.state;
        this.saveState();
        showToast('Kayıt başarıyla içe aktarıldı!');
      },
      onResetSave: () => {
        this.state = createDefaultState();
        this.settingsUI.state = this.state;
        this.onlineUI.state = this.state;
        this.storeUI.state = this.state;
        this.saveState();
        showToast('Oyun kaydı sıfırlandı.');
        this.enterMenu();
      },
      onTestVoice: vp => {
        this.audio.unlock();
        const line = this.audio.playVoiceShout(vp, 'r');
        if (line) showToast(`« ${line} »`);
      },
      onToast: showToast,
    });
    this.applyAllSettings();
    this.storeUI = new StoreController(this.state, {
      audio: this.audio,
      onSave: () => this.saveState(),
      onUpdateHub: () => this._updateHubUI(),
      onToast: showToast,
    });
    this.onlineUI = new OnlineUIController(this.net, this.state, {
      onStartOnlineMatch: msg => this.startOnlineBattle(msg),
      onStartRankedBot: arenaId => this.startQuickBattle(arenaId, 'ranked_bot'),
      onToast: showToast,
    });

    this.net.on('battle_sync', msg => this.battle?.receiveOnlineMessage(msg));
    this.net.on('battle_skill', msg => this.battle?.receiveOnlineMessage(msg));

    this._bindGlobalUI();
    this._bindGlobalKeys();
    this._bindBackButton();
    this._initConsentBar();

    // Unlock audio on first user gesture
    window.addEventListener('pointerdown', () => { this.audio.unlock(); this.audio.startAmbient(); }, { once: true });
    window.addEventListener('gamepadconnected', () => showToast('🎮 Oyun Kolu Bağlandı!'));

    // Start WebSocket connection in background
    this.net.connect();

    // Register PWA Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    // Finish loading overlay
    const fill = document.getElementById('loading-fill');
    fill.style.width = '100%';
    document.getElementById('loading-status').textContent = 'Hazır!';
    setTimeout(() => {
      document.getElementById('loading-screen').classList.add('hidden');
      this.enterMenu();
    }, 350);

    requestAnimationFrame(t => this.loop(t));
  }

  loadState() {
    const defaults = createDefaultState();
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return { ...defaults, ...parsed, avatar: { ...defaults.avatar, ...(parsed.avatar || {}) } };
      }
    } catch (e) {}
    return defaults;
  }

  saveState() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.state)); } catch (e) {}
  }

  _initMenuShowcase() {
    const built = buildArena('desert');
    this.menuArena = built;
    this.menuScene = built.scene;
    this.menuCam = new THREE.PerspectiveCamera(this.settings?.fov || 48, window.innerWidth / window.innerHeight, 0.2, 320);
    this.lastArenaId = null;
    this._refreshMenuShowcase();
  }

  _refreshMenuShowcase() {
    if (!this.menuScene) return;
    if (this.menuTopac) {
      this.menuScene.remove(this.menuTopac);
      this.menuTopac = null;
    }
    if (this.menuCharacter) {
      this.menuScene.remove(this.menuCharacter);
      this.menuCharacter = null;
    }
    const loadout = this.state.loadouts[this.state.activeLoadout] || this.state.loadouts[0];
    this.menuTopac = buildTopac(loadout);
    this.menuTopac.scale.setScalar(0.95);
    const ty = (this.menuArena?.getHeight?.(1.65, 2.2) ?? 0) + 0.35;
    this.menuTopac.position.set(1.65, ty, 2.2);
    this.menuScene.add(this.menuTopac);

    try {
      this.menuCharacter = buildCharacter(this.state.avatar);
      const cy = (this.menuArena?.getHeight?.(3.45, 1.8) ?? 0) + 0.36;
      this.menuCharacter.position.set(3.45, cy, 1.8);
      this.menuCharacter.scale.setScalar(1.32);
      this.menuCharacter.rotation.y = -0.35;
      this.menuScene.add(this.menuCharacter);
    } catch (e) {
      console.warn('Karakter vitrini oluşturulamadı:', e);
    }
    this._menuFocusY = (ty + (this.menuArena?.getHeight?.(3.45, 1.8) ?? 0)) * 0.5 + 1.05;
  }

  _updateHubUI() {
    const s = this.state;
    const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    set('hub-lvl', String(s.level || 1));
    set('hub-name', s.playerName || 'Tuğrul');
    set('hub-jeton', String(s.jeton || 0));
    set('hub-gold', String(s.gold || 0));
    set('hub-ruh', String(s.ruhPoints || 0));
    set('hub-ore', String(s.ore || 0));
    set('hub-shards', String(s.shards || 0));
    set('hub-wins', String(s.wins || 0));
    const adLeft = this.storeUI ? this.storeUI.getDailyRemaining() : REWARDED_AD_CONFIG.dailyLimit;
    set('hub-ad-left', s.vipNoAds ? `VIP Hızlı (${adLeft}/${REWARDED_AD_CONFIG.dailyLimit})` : `Reklam İzle (${adLeft}/${REWARDED_AD_CONFIG.dailyLimit})`);

    const xpFill = document.getElementById('hub-xp-fill');
    if (xpFill) {
      const pct = Math.max(0, Math.min(100, ((s.xp || 0) / Math.max(1, (s.level || 1) * 120)) * 100));
      xpFill.style.width = `${pct}%`;
    }

    if (!s.started) {
      set('hub-story-ch', 'BÖLÜM I • KÜLLERDEN UYANIŞ');
      set('hub-story-title', 'Yeni Yolculuk — 2 Saatlik Destan');
      set('hub-story-obj', 'Karakterini ve başlangıç kutsal ruhunu seçerek maceraya başla.');
      set('btn-story-label', 'HİKAYEYE BAŞLA');
      set('btn-story-sub', 'Karakter Yarat & Başlangıç Ruhu');
    } else {
      const ch = CHAPTERS[s.storyChapter];
      const step = ch?.steps?.[s.storyStep];
      if (ch && step) {
        set('hub-story-ch', `${ch.roman} • ${ch.title}`);
        set('hub-story-title', step.title);
        set('hub-story-obj', step.obj || ch.subtitle);
        const actionMap = {
          talk_npc: ['DİYALOĞU BAŞLAT', 'Hikaye Sahnesi'],
          win_duel: ['DÜELLOYA ÇIK', `Rakip: ${RIVALS[step.target]?.name || 'Bilinmeyen'}`],
          capture_spirit: ['RUHLA YÜZLEŞ', `Kutsal Ruh: ${SPIRIT_MAP[step.target]?.name || step.target}`],
          win_tournament: ['TURNUVAYA GİT', 'Şampiyonluk Kupası'],
        };
        const [lbl, sub] = actionMap[step.type] || ['DEVAM ET', ch.title];
        set('btn-story-label', lbl);
        set('btn-story-sub', sub);
      } else {
        set('hub-story-ch', 'DESTAN TAMAMLANDI 🏆');
        set('hub-story-title', 'Gök Tengri Şampiyonu!');
        set('hub-story-obj', 'Turnuvalar, 10 Arena ve Çevrimiçi Arena seni bekliyor.');
        set('btn-story-label', 'HIZLI MAÇA ÇIK');
        set('btn-story-sub', 'Rastgele 10 Arena');
      }
    }
  }

  pickRandomArena() {
    const pool = ARENAS.map(a => a.id).filter(id => id !== this.lastArenaId);
    const chosen = pool[Math.floor(Math.random() * pool.length)] || 'desert';
    this.lastArenaId = chosen;
    return chosen;
  }

  _hideAllScreens() {
    ['menu-ui', 'creator-ui', 'workshop-ui', 'battle-hud', 'result-ui'].forEach(id => {
      document.getElementById(id)?.classList.add('hidden');
    });
    document.getElementById('consent-bar')?.classList.add('hidden');
  }

  enterMenu() {
    this._cleanupBattle();
    this.mode = 'MENU';
    this._hideAllScreens();
    document.getElementById('menu-ui').classList.remove('hidden');
    this._refreshConsentBar();
    this._refreshMenuShowcase();
    this._updateHubUI();
    this.renderer.setScene(this.menuScene, this.menuCam);
    this.audio.playMusic('MENU');
  }

  playCurrentStoryStep() {
    if (!this.state.started) {
      this.enterCreator(true);
      return;
    }
    const ch = CHAPTERS[this.state.storyChapter];
    const step = ch?.steps?.[this.state.storyStep];
    if (!ch || !step) {
      this.startQuickBattle(null, 'quick');
      return;
    }
    if (step.type === 'talk_npc') {
      playDialogue(step.dialogue, () => {
        this.advanceStoryIfMatch('talk_npc', step.target);
        this._updateHubUI();
      });
    } else if (step.type === 'win_duel') {
      const rival = RIVALS[step.target] || RIVALS.kagan_jr;
      const launch = () => {
        const arenaId = step.arena || this.pickRandomArena();
        this.startBattle({
          arenaId,
          playerTopac: this.state.loadouts[this.state.activeLoadout],
          enemyTopac: rival.topac,
          playerAvatar: this.state.avatar,
          enemyAvatar: rival.avatar,
          playerName: this.state.playerName,
          enemyName: rival.name,
          personality: rival.personality,
        }, { kind: 'story', rivalId: step.target, arenaId });
      };
      if (step.dialogue?.length) playDialogue(step.dialogue, launch);
      else launch();
    } else if (step.type === 'capture_spirit') {
      this.challengeSpirit(step.target);
    } else if (step.type === 'win_tournament') {
      this.openTournamentModal(step.target);
    }
  }

  enterCreator(isNewStory = false) {
    this.mode = 'CREATOR';
    this._hideAllScreens();
    document.getElementById('creator-ui').classList.remove('hidden');
    this.creator = new CreatorController(
      this.state,
      starterId => {
        if (isNewStory || !this.state.started) {
          this.state.started = true;
          this.state.activeSpirit = starterId;
          const sp = SPIRIT_MAP[starterId];
          this.state.loadouts[0].spirit = starterId;
          this.state.loadouts[0].primaryColor = sp.primaryColor;
          this.state.loadouts[0].secondaryColor = sp.secondaryColor;
          if (!this.state.unlockedSpirits.includes(starterId)) this.state.unlockedSpirits.push(starterId);
        }
        this.saveState();
        this.enterMenu();
        if (isNewStory) {
          showChapterCard(CHAPTERS[0]);
          setTimeout(() => {
            playDialogue([
              { speaker: 'ANLATICI', title: 'Göklerin Mirası', text: 'Bin yıl önce sekiz kutsal ruh, Gök Tengri\'nin emriyle kadim topaçlara mühürlendi. Şimdi karanlık yeniden yükseliyor...' },
              { speaker: 'USTA DEMİR', title: 'Altay Topaç Demircisi', text: `Hoş geldin ${this.state.playerName}! Hazır olduğunda hikaye görevine tıklayıp ilk macerana başlayabilirsin.` },
            ]);
          }, 2700);
        } else {
          showToast('Karakter ve ses ayarları güncellendi!');
        }
      },
      () => this.enterMenu()
    );
    this.renderer.setScene(this.creator.scene, this.creator.camera);
  }

  enterWorkshop() {
    this.mode = 'WORKSHOP';
    this._hideAllScreens();
    document.getElementById('workshop-ui').classList.remove('hidden');
    if (!this.workshop) {
      this.workshop = new WorkshopController(this.state, {
        onClose: () => this.enterMenu(),
        onSave: () => { this.saveState(); this._refreshMenuShowcase(); },
        onTestBattle: () => this.startQuickBattle(this.pickRandomArena(), 'quick'),
        onToast: showToast,
        onUpgraded: lvl => this.checkSideQuests(),
      });
    } else {
      this.workshop.refresh();
    }
    this.renderer.setScene(this.workshop.scene, this.workshop.camera);
  }

  _cleanupBattle() {
    this.audio?.setMusicBoost(false);
    if (this.battle) {
      this.battle.destroy();
      disposeScene(this.battle.scene);
      this.battle = null;
    }
    const fl = document.getElementById('bt-float-layer');
    if (fl) fl.innerHTML = '';
  }

  _spawnFloatText(pos, text, color = '#fde047') {
    if (!this.battle?.camera || !pos) return;
    const layer = document.getElementById('bt-float-layer');
    if (!layer) return;
    const v = new THREE.Vector3(pos.x, (pos.y ?? 0) + 1.2, pos.z);
    v.project(this.battle.camera);
    if (v.z > 1) return;
    const sx = (v.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-v.y * 0.5 + 0.5) * window.innerHeight;
    const el = document.createElement('div');
    el.className = 'float-pop';
    el.textContent = text;
    el.style.left = `${Math.max(40, Math.min(window.innerWidth - 40, sx))}px`;
    el.style.top = `${Math.max(40, Math.min(window.innerHeight - 80, sy))}px`;
    el.style.color = color;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  startBattle(opts, context) {
    this._cleanupBattle();
    this.mode = 'BATTLE';
    this.battleContext = context;
    this._hideAllScreens();
    document.getElementById('battle-hud').classList.remove('hidden');

    const chosenArena = opts.arenaId || this.pickRandomArena();
    this.lastArenaId = chosenArena;
    this.battle = new BattleEngine({
      ...opts,
      arenaId: chosenArena,
      isTraining: context?.kind === 'training',
      playerAvatar: opts.playerAvatar || this.state.avatar,
      enemyAvatar: opts.enemyAvatar || RIVALS[context?.rivalId]?.avatar || RIVALS.batur.avatar,
      audio: this.audio,
      network: this.net,
      onHud: h => updateBattleHud(h),
      onCallout: (txt, ms) => {
        const el = document.getElementById('bt-callout');
        if (!txt) { el.classList.add('hidden'); return; }
        el.classList.remove('hidden');
        el.innerHTML = txt.replace(/\n/g, '<br>');
        if (ms > 0) setTimeout(() => el.classList.add('hidden'), ms);
      },
      onUltimate: (spirit, sk) => {
        const b = document.getElementById('ultimate-banner');
        const img = document.getElementById('ult-spirit-img');
        if (img && spirit?.id) img.src = `./assets/art/spirit_${spirit.id}.svg`;
        document.getElementById('ult-spirit-name').textContent = spirit.name.toUpperCase();
        document.getElementById('ult-skill-name').textContent = sk.name.toUpperCase();
        b.classList.remove('hidden');
        setTimeout(() => b.classList.add('hidden'), 1450);
      },
      onDamageFlash: () => {
        const f = document.getElementById('damage-flash');
        f.style.opacity = '1';
        setTimeout(() => f.style.opacity = '0', 140);
      },
      onImpactPulse: str => this.renderer.pulseImpact(str),
      onFloatText: (pos, text, color) => this._spawnFloatText(pos, text, color),
      onMusicBoost: active => this.audio.setMusicBoost(active),
      onVoiceShout: (line, ms) => {
        const el = document.getElementById('bt-voice-shout');
        if (!el) return;
        el.textContent = `« ${line} »`;
        el.classList.remove('hidden');
        clearTimeout(this._vsTimer);
        this._vsTimer = setTimeout(() => el.classList.add('hidden'), ms || 1300);
      },
      onMatchEnd: (won, score) => this.handleMatchEnd(won, score),
    });

    this.audio.playMusic('BATTLE');
    this.renderer.setScene(this.battle.scene, this.battle.camera);
  }

  startQuickBattle(arenaId = null, kind = 'quick') {
    const rivalKeys = Object.keys(RIVALS);
    const rId = rivalKeys[Math.floor(Math.random() * rivalKeys.length)];
    const rival = RIVALS[rId];
    const chosen = arenaId || this.pickRandomArena();
    this.startBattle({
      arenaId: chosen,
      playerTopac: this.state.loadouts[this.state.activeLoadout],
      enemyTopac: rival.topac,
      playerAvatar: this.state.avatar,
      enemyAvatar: rival.avatar,
      playerName: this.state.playerName,
      enemyName: rival.name,
      personality: rival.personality,
      isOnline: false,
    }, { kind, arenaId: chosen, rivalId: rId });
  }

  startOnlineBattle(msg) {
    const opp = msg.opponent || { name: 'Rakip', topac: RIVALS.gok_bori.topac };
    this.startBattle({
      arenaId: msg.arena || 'ruins',
      playerTopac: this.state.loadouts[this.state.activeLoadout],
      enemyTopac: opp.topac?.ring ? opp.topac : RIVALS.gok_bori.topac,
      playerName: this.state.playerName,
      enemyName: opp.name || 'Çevrimiçi Rakip',
      personality: 'tactical',
      isOnline: true,
      role: msg.role,
    }, { kind: 'online', arenaId: msg.arena });
  }

  handleMatchEnd(won, score) {
    const ctx = this.battleContext || {};
    const rewards = [];
    const boostMult = (this.state.boost2xMatches || 0) > 0 ? 2 : 1;
    let lastGold = 0;
    let lastRuh = 0;
    let lastXp = 0;

    if (ctx.kind === 'training') {
      const ruh = (won ? 25 : 15) * boostMult;
      const xp = (won ? 35 : 20) * boostMult;
      this.state.ruhPoints = (this.state.ruhPoints || 0) + ruh;
      this.addXp(xp);
      lastRuh += ruh;
      lastXp += xp;
      rewards.push(`+${ruh} Ruh Puanı`, `+${xp} XP`, 'Pratik Maçı');
    } else if (won) {
      this.state.wins++;
      const g = (ctx.kind === 'tournament' ? 140 : 95) * boostMult;
      const ruh = (ctx.kind === 'tournament' ? 75 : 55) * boostMult;
      const xp = (ctx.kind === 'tournament' ? 110 : 75) * boostMult;
      const ore = 4;
      this.state.gold += g; this.state.ruhPoints = (this.state.ruhPoints || 0) + ruh; this.state.ore += ore;
      this.addXp(xp);
      lastGold += g;
      lastRuh += ruh;
      lastXp += xp;
      rewards.push(`+${g} Altın`, `+${ruh} Ruh Puanı`, `+${xp} XP`, `+${ore} Demir`);

      if (ctx.kind === 'spirit' && ctx.spiritId && !this.state.unlockedSpirits.includes(ctx.spiritId)) {
        this.state.unlockedSpirits.push(ctx.spiritId);
        this.state.capturedSpiritsCount = (this.state.capturedSpiritsCount || 0) + 1;
        rewards.push(`✦ ${SPIRIT_MAP[ctx.spiritId].name} Ruh Bağlandı!`);
        this.advanceStoryIfMatch('capture_spirit', ctx.spiritId);
      }
      if (ctx.rivalId) {
        this.advanceStoryIfMatch('win_duel', ctx.rivalId);
      }
      if (ctx.kind === 'tournament' && ctx.bracket) {
        resolveBracketResult(ctx.bracket, ctx.round, true);
        if (ctx.bracket.champion === 'PLAYER' && !this.state.wonTournaments.includes(ctx.bracket.id)) {
          this.state.wonTournaments.push(ctx.bracket.id);
          const rw = ctx.bracket.reward;
          this.state.gold += rw.gold || 0;
          this.state.ore += rw.ore || 0;
          this.state.shards += rw.shards || 0;
          if (rw.unlockPart && !this.state.unlockedParts.includes(rw.unlockPart)) this.state.unlockedParts.push(rw.unlockPart);
          if (rw.unlockSpirit && !this.state.unlockedSpirits.includes(rw.unlockSpirit)) this.state.unlockedSpirits.push(rw.unlockSpirit);
          rewards.push(`🏆 Kupa Ödülü: +${rw.gold} Altın!`);
          this.advanceStoryIfMatch('win_tournament', ctx.bracket.id);
        }
      }
    } else {
      const g = 35 * boostMult;
      const ruh = 15 * boostMult;
      this.state.gold += g;
      this.state.ruhPoints = (this.state.ruhPoints || 0) + ruh;
      lastGold += g;
      lastRuh += ruh;
      rewards.push(`+${g} Altın`, `+${ruh} Ruh Puanı`);
      if (ctx.kind === 'tournament' && ctx.bracket) {
        resolveBracketResult(ctx.bracket, ctx.round, false);
      }
    }

    if (boostMult > 1) {
      this.state.boost2xMatches = Math.max(0, (this.state.boost2xMatches || 0) - 1);
      rewards.push(`⚡ 2x İksir! (${this.state.boost2xMatches} maç kaldı)`);
    }

    if (ctx.kind === 'online' || ctx.kind === 'ranked_bot') {
      this.state.onlineMatches = (this.state.onlineMatches || 0) + 1;
      this.state.elo = Math.max(500, (this.state.elo || 1000) + (won ? 24 : -14));
      this.net.send({ type: 'report_result', name: this.state.playerName, won, spirit: this.state.loadouts[this.state.activeLoadout].spirit });
      rewards.push(`${won ? '+24' : '-14'} ELO`);
    }

    this.checkSideQuests();
    this.saveState();
    this._updateHubUI();

    document.getElementById('res-kicker').textContent = won ? 'ZAFER' : 'YENİLGİ';
    document.getElementById('res-title').textContent = won ? 'ARENA ŞAMPİYONU!' : 'TOPAÇ DURDU!';
    document.getElementById('res-sub').textContent = `Skor: ${score}`;
    document.getElementById('res-rewards').innerHTML = rewards.map(r => `<span class="reward-chip">${r}</span>`).join('');
    document.getElementById('result-ui').classList.remove('hidden');

    const adDoubleBtn = document.getElementById('res-ad-double');
    if (adDoubleBtn) {
      let doubled = false;
      const canWatch = (this.storeUI?.getDailyRemaining?.() || 0) > 0;
      adDoubleBtn.disabled = !canWatch;
      adDoubleBtn.textContent = this.state.vipNoAds
        ? `👑 VIP: 2x Ödül +${REWARDED_AD_CONFIG.matchDoubleJetonBonus} Jeton`
        : `🎬 Reklam İzle: 2x Ödül +${REWARDED_AD_CONFIG.matchDoubleJetonBonus} Jeton`;
      adDoubleBtn.onclick = async () => {
        if (doubled) return;
        const ok = await this.storeUI.watchAd('match_double', () => {
          doubled = true;
          this.state.gold = (this.state.gold || 0) + lastGold;
          this.state.ruhPoints = (this.state.ruhPoints || 0) + lastRuh;
          if (lastXp > 0) this.addXp(lastXp);
          this.state.jeton = (this.state.jeton || 0) + REWARDED_AD_CONFIG.matchDoubleJetonBonus;
          showToast(`2x Ödül alındı! +${lastGold} Altın, +${lastRuh} Ruh, +${REWARDED_AD_CONFIG.matchDoubleJetonBonus} Jeton`);
        });
        if (ok) {
          adDoubleBtn.disabled = true;
          adDoubleBtn.textContent = '2x Ödül Alındı ✓';
          const resRw = document.getElementById('res-rewards');
          if (resRw) {
            resRw.innerHTML += `<span class="reward-chip">🪙 +${REWARDED_AD_CONFIG.matchDoubleJetonBonus} Jeton (2x Bonus!)</span>`;
          }
        }
      };
    }

    document.getElementById('res-rematch').onclick = () => {
      document.getElementById('result-ui').classList.add('hidden');
      if (ctx.rivalId) {
        const rival = RIVALS[ctx.rivalId];
        const nextArena = this.pickRandomArena();
        this.startBattle({
          arenaId: nextArena,
          playerTopac: this.state.loadouts[this.state.activeLoadout],
          enemyTopac: rival.topac,
          playerAvatar: this.state.avatar,
          enemyAvatar: rival.avatar,
          playerName: this.state.playerName,
          enemyName: rival.name,
          personality: rival.personality,
        }, { ...ctx, arenaId: nextArena });
      } else {
        this.startQuickBattle(null);
      }
    };
    document.getElementById('res-continue').onclick = () => {
      document.getElementById('result-ui').classList.add('hidden');
      this.enterMenu();
    };
  }

  addXp(amount) {
    this.state.xp += amount;
    while (this.state.xp >= this.state.level * 120) {
      this.state.xp -= this.state.level * 120;
      this.state.level++;
      showToast(`Seviye Atladın! Sv. ${this.state.level}`);
    }
  }

  advanceStoryIfMatch(type, target) {
    const ch = CHAPTERS[this.state.storyChapter];
    if (!ch) return;
    const step = ch.steps[this.state.storyStep];
    if (!step || step.type !== type || step.target !== target) return;

    const rw = step.reward || {};
    if (rw.xp) this.addXp(rw.xp);
    if (rw.gold) this.state.gold += rw.gold;
    if (rw.ore) this.state.ore += rw.ore;
    if (rw.shards) this.state.shards += rw.shards;
    if (rw.unlockPart && !this.state.unlockedParts.includes(rw.unlockPart)) this.state.unlockedParts.push(rw.unlockPart);
    if (rw.unlockSpirit && !this.state.unlockedSpirits.includes(rw.unlockSpirit)) this.state.unlockedSpirits.push(rw.unlockSpirit);

    this.state.storyStep++;
    showToast(`Hikaye İlerledi: ${step.title} ✓`);
    if (this.state.storyStep >= ch.steps.length) {
      this.state.storyChapter++;
      this.state.storyStep = 0;
      if (CHAPTERS[this.state.storyChapter]) {
        setTimeout(() => showChapterCard(CHAPTERS[this.state.storyChapter]), 600);
      }
    }
    this.saveState();
  }

  checkSideQuests() {
    const maxLvl = Math.max(...this.state.loadouts.map(l => l.upgradeLevel || 1));
    for (const q of SIDE_QUESTS) {
      if (this.state.completedSideQuests.includes(q.id)) continue;
      let done = false;
      if (q.type === 'lore' && this.state.collectedLore.length >= q.targetCount) done = true;
      if (q.type === 'upgrade_lvl' && maxLvl >= q.targetCount) done = true;
      if (q.type === 'wins' && this.state.wins >= q.targetCount) done = true;
      if (q.type === 'spirit_count' && this.state.unlockedSpirits.filter(id => id !== 'none').length >= q.targetCount) done = true;
      if (q.type === 'capture_any' && (this.state.capturedSpiritsCount || 0) >= q.targetCount) done = true;
      if (q.type === 'online_match' && (this.state.onlineMatches || 0) >= q.targetCount) done = true;
      if (q.type === 'shop_buy' && (this.state.shopBuys || 0) >= q.targetCount) done = true;
      if (q.type === 'harvest' && this.state.harvestCount >= q.targetCount) done = true;
      if (done) {
        this.state.completedSideQuests.push(q.id);
        this.state.gold += q.reward.gold || 0;
        this.state.ore += q.reward.ore || 0;
        this.state.shards += q.reward.shards || 0;
        showToast(`Yan Görev Tamamlandı: ${q.name}!`);
      }
    }
  }

  handleNpcInteract(npc) {
    // Check if current story step talks to this NPC
    const ch = CHAPTERS[this.state.storyChapter];
    const step = ch?.steps[this.state.storyStep];
    if (step && step.type === 'talk_npc' && step.target === npc.id) {
      playDialogue(step.dialogue, () => this.advanceStoryIfMatch('talk_npc', npc.id));
      return;
    }

    if (npc.role === 'workshop') this.enterWorkshop();
    else if (npc.role === 'tournament') this.openTournamentModal();
    else if (npc.role === 'online') document.getElementById('online-ui').classList.remove('hidden');
    else if (npc.role === 'duel') {
      const rival = RIVALS[npc.rivalId] || RIVALS.kagan_jr;
      playDialogue(
        [{ speaker: rival.name.toUpperCase(), title: rival.title, text: 'Topacını hazırla! Bakalım burada kim ayakta kalacak!' }],
        () => {
          const rndArena = this.pickRandomArena();
          this.startBattle({
            arenaId: rndArena,
            playerTopac: this.state.loadouts[this.state.activeLoadout],
            enemyTopac: rival.topac,
            playerAvatar: this.state.avatar,
            enemyAvatar: rival.avatar,
            playerName: this.state.playerName,
            enemyName: rival.name,
            personality: rival.personality,
          }, { kind: 'story', rivalId: npc.rivalId, arenaId: rndArena });
        }
      );
    }
  }

  challengeSpirit(spiritId) {
    const sp = SPIRIT_MAP[spiritId];
    if (!sp) return;
    const arenaMap = { tepegoz: 'ruins', sahmeran: 'swamp', ulgen: 'glacier', erlik: 'volcano', kayra: 'celestial' };
    const arenaId = arenaMap[spiritId] || this.pickRandomArena();
    playDialogue(
      [{ speaker: sp.name.toUpperCase(), title: sp.title, text: `${sp.lore} Gücünü kanıtla ve benimle bağ kur!` }],
      () => this.startBattle({
        arenaId,
        playerTopac: this.state.loadouts[this.state.activeLoadout],
        enemyTopac: { ring: 'ring_sun', disk: 'disk_core', tip: 'tip_mag', spirit: sp.id, finish: 'gold', primaryColor: sp.primaryColor, secondaryColor: sp.secondaryColor, upgradeLevel: sp.id === 'kayra' ? 9 : sp.id === 'erlik' ? 8 : 4 },
        playerName: this.state.playerName,
        enemyName: sp.name,
        personality: 'boss',
      }, { kind: 'spirit', spiritId: sp.id, arenaId })
    );
  }

  openJournalModal(tab = 'main') {
    renderJournalUI(this.state, tab, {
      onReadLore: lt => {
        if (!this.state.collectedLore.includes(lt.id)) {
          this.state.collectedLore.push(lt.id);
          this.state.shards += 2;
          this.addXp(50);
          this.checkSideQuests();
          this.saveState();
          this._updateHubUI();
          playDialogue([{ speaker: 'KADİM YAZIT', title: lt.title, text: lt.text }]);
        }
      },
      onChallengeSpirit: spiritId => this.challengeSpirit(spiritId),
    });
    document.getElementById('journal-ui').classList.remove('hidden');
  }

  openTournamentModal(activeId = null) {
    renderTournamentUI(this.state, activeId, {
      onPlayMatch: (bracket, next) => {
        const rival = RIVALS[next.oppId] || RIVALS.kagan_jr;
        this.startBattle({
          arenaId: bracket.arena,
          playerTopac: this.state.loadouts[this.state.activeLoadout],
          enemyTopac: rival.topac,
          playerName: this.state.playerName,
          enemyName: rival.name,
          personality: rival.personality,
        }, { kind: 'tournament', bracket, round: next.round, rivalId: next.oppId, arenaId: bracket.arena });
      }
    });
    document.getElementById('tournament-ui').classList.remove('hidden');
  }

  openCityModal(tab = 'topac_shop') {
    const modal = document.getElementById('city-modal');
    const body = document.getElementById('city-modal-body');
    modal.classList.remove('hidden');

    document.querySelectorAll('#city-tabs .ws-tab').forEach(b => {
      b.classList.toggle('active', b.dataset.ctab === tab);
      b.onclick = () => this.openCityModal(b.dataset.ctab);
    });

    const s = this.state;
    const resBar = `<div style="margin-bottom:10px; font-size:13px; color:#f4d27d;">◈ <b>${s.gold}</b> Altın &nbsp;|&nbsp; ✦ <b>${s.ruhPoints || 0}</b> Ruh Puanı &nbsp;|&nbsp; Sv.<b>${s.level}</b></div>`;

    if (tab === 'topac_shop') {
      document.getElementById('city-modal-title').textContent = 'TOPAÇ DÜKKANI';
      document.getElementById('city-modal-sub').textContent = 'Ruh Puanı ve Altın ile tüm Topaçları, Halkaları, Diskleri ve Uçları satın al';
      const ownsPart = id => s.ownedParts.includes(id) || s.unlockedParts.includes(id);
      const buyPartHtml = (list, cat, statFn) => list.filter(it => it.gold > 0 || it.ruh > 0).map(it => {
        const owned = ownsPart(it.id);
        return `<div class="jrn-card${owned ? ' done' : ''}"><h4>${it.name} ${owned ? '✓' : ''}</h4><p>${statFn(it)}</p><p style="color:#f4d27d; margin-top:4px;">◈ ${it.gold} • ✦ ${it.ruh} RUH</p>${owned ? '<span style="font-size:11px; color:#38d39f;">Depoda & Atölyede</span>' : `<button class="btn-secondary compact full" style="margin-top:6px;" data-buy-part="${it.id}" data-buy-cat="${cat}">Parça Al</button>`}</div>`;
      }).join('');

      body.innerHTML = resBar
        + `<div class="shop-sec-title">Hazır Topaç Setleri (${TOPAC_SHOP.length})</div><div class="jrn-list">${TOPAC_SHOP.map(t => {
          const owned = s.ownedTopacs.includes(t.id);
          return `<div class="jrn-card${owned ? ' done' : ''}"><div class="art-row"><img class="art-thumb" src="./assets/art/spirit_${t.spirit || 'none'}.svg" alt="${t.name}" /><div><h4>${t.name} ${owned ? '✓' : ''}</h4><p>Ruh: ${SPIRIT_MAP[t.spirit]?.name || 'Yok'}</p></div></div><p style="color:#f4d27d; margin-top:6px;">◈ ${t.gold} • ✦ ${t.ruh} RUH</p>${owned ? '<span style="font-size:11px; color:#38d39f;">Depoda Mevcut</span>' : `<button class="btn-primary compact full" style="margin-top:6px;" data-buy-topac="${t.id}">Satın Al</button>`}</div>`;
        }).join('')}</div>`
        + `<div class="shop-sec-title">Saldırı Halkaları (${ATTACK_RINGS.length - 1})</div><div class="jrn-list">${buyPartHtml(ATTACK_RINGS, 'ring', r => `SLD ${r.atk} • SVN ${r.def} • DYN ${r.sta} — ${r.desc}`)}</div>`
        + `<div class="shop-sec-title">Ağırlık Diskleri (${WEIGHT_DISKS.length - 1})</div><div class="jrn-list">${buyPartHtml(WEIGHT_DISKS, 'disk', d => `${d.weight}g • SLD ${d.atk} • SVN ${d.def} • DYN ${d.sta}`)}</div>`
        + `<div class="shop-sec-title">Dönüş Uçları (${SPIN_TIPS.length - 1})</div><div class="jrn-list">${buyPartHtml(SPIN_TIPS, 'tip', t => `Hız x${t.moveMult} • Zıpla x${t.jumpMult} — ${t.desc}`)}</div>`;

      body.querySelectorAll('[data-buy-topac]').forEach(btn => btn.onclick = () => {
        const it = TOPAC_SHOP.find(x => x.id === btn.dataset.buyTopac);
        if (!it || s.gold < it.gold || (s.ruhPoints || 0) < it.ruh) { showToast('Yetersiz Altın veya Ruh Puanı!'); return; }
        this.audio.playUiClick();
        s.gold -= it.gold; s.ruhPoints -= it.ruh;
        s.ownedTopacs.push(it.id);
        s.shopBuys = (s.shopBuys || 0) + 1;
        if (!s.unlockedSpirits.includes(it.spirit)) s.unlockedSpirits.push(it.spirit);
        [it.ring, it.disk, it.tip].forEach(pid => {
          if (!s.ownedParts.includes(pid)) s.ownedParts.push(pid);
          if (!s.unlockedParts.includes(pid)) s.unlockedParts.push(pid);
        });
        s.loadouts[s.activeLoadout] = { ...s.loadouts[s.activeLoadout], ring: it.ring, disk: it.disk, tip: it.tip, spirit: it.spirit, finish: it.finish, primaryColor: it.primaryColor, secondaryColor: it.secondaryColor };
        this.checkSideQuests(); this.saveState(); this._refreshMenuShowcase(); this._updateHubUI();
        showToast(`${it.name} satın alındı ve kuşanıldı!`); this.openCityModal('topac_shop');
      });
      body.querySelectorAll('[data-buy-part]').forEach(btn => btn.onclick = () => {
        const cat = btn.dataset.buyCat;
        const pool = cat === 'disk' ? WEIGHT_DISKS : cat === 'tip' ? SPIN_TIPS : ATTACK_RINGS;
        const it = pool.find(x => x.id === btn.dataset.buyPart);
        if (!it || s.gold < it.gold || (s.ruhPoints || 0) < it.ruh) { showToast('Yetersiz Altın veya Ruh Puanı!'); return; }
        this.audio.playUiClick();
        s.gold -= it.gold; s.ruhPoints -= it.ruh;
        s.shopBuys = (s.shopBuys || 0) + 1;
        if (!s.ownedParts.includes(it.id)) s.ownedParts.push(it.id);
        if (!s.unlockedParts.includes(it.id)) s.unlockedParts.push(it.id);
        this.checkSideQuests(); this.saveState(); this._updateHubUI();
        showToast(`${it.name} alındı! Evim Depo ve Atölye'de kullanılabilir.`); this.openCityModal('topac_shop');
      });
    } else if (tab === 'cloth_shop') {
      document.getElementById('city-modal-title').textContent = 'KIYAFET DÜKKANI';
      document.getElementById('city-modal-sub').textContent = 'Satın alınan kıyafetler Evindeki Gardırop Odası\'na kaydedilir';
      body.innerHTML = resBar + `<div class="jrn-list">${CLOTHING_SHOP.map(c => {
        const owned = s.ownedClothes.includes(c.id);
        return `<div class="jrn-card${owned ? ' done' : ''}"><h4>${c.name} ${owned ? '✓' : ''}</h4><p style="color:#f4d27d;">◈ ${c.gold} Altın</p>${owned ? '<span style="font-size:11px; color:#38d39f;">Gardırobunda</span>' : `<button class="btn-primary compact full" style="margin-top:6px;" data-buy-cloth="${c.id}">Satın Al</button>`}</div>`;
      }).join('')}</div>`;
      body.querySelectorAll('[data-buy-cloth]').forEach(btn => btn.onclick = () => {
        const it = CLOTHING_SHOP.find(x => x.id === btn.dataset.buyCloth);
        if (!it || s.gold < it.gold) { showToast('Yetersiz Altın!'); return; }
        this.audio.playUiClick();
        s.gold -= it.gold; s.ownedClothes.push(it.id);
        s.shopBuys = (s.shopBuys || 0) + 1;
        this.checkSideQuests(); this.saveState(); this._updateHubUI();
        showToast(`${it.name} Evindeki Gardırop Odası'na eklendi!`); this.openCityModal('cloth_shop');
      });
    } else if (tab === 'house_storage') {
      document.getElementById('city-modal-title').textContent = 'EVİM — DEPO ODASI';
      document.getElementById('city-modal-sub').textContent = 'Satın aldığın tüm topaçları, parçaları ve kutsal ruhları buradan kuşan';
      const active = s.loadouts[s.activeLoadout];
      const hasPart = id => s.ownedParts.includes(id) || s.unlockedParts.includes(id);
      const ownedRings = ATTACK_RINGS.filter(r => r.unlock === 'free' || hasPart(r.id));
      const ownedDisks = WEIGHT_DISKS.filter(d => d.unlock === 'free' || hasPart(d.id));
      const ownedTips = SPIN_TIPS.filter(t => t.unlock === 'free' || hasPart(t.id));
      const ownedSpirits = SPIRITS.filter(sp => s.unlockedSpirits.includes(sp.id));

      body.innerHTML = `<div class="shop-sec-title">Topaç Setlerim</div><div class="jrn-list">${s.ownedTopacs.map(tid => {
        const t = TOPAC_SHOP.find(x => x.id === tid); if (!t) return '';
        return `<div class="jrn-card done"><div class="art-row"><img class="art-thumb" src="./assets/art/spirit_${t.spirit || 'none'}.svg" alt="${t.name}" /><div><h4>${t.name}</h4><p>Ruh: ${SPIRIT_MAP[t.spirit]?.name || 'Yok'}</p></div></div><button class="btn-secondary compact full" style="margin-top:6px;" data-equip-t="${tid}">Seti Kuşan</button></div>`;
      }).join('')}</div>`
        + `<div class="shop-sec-title">Halkalarım</div><div class="jrn-list">${ownedRings.map(r => `<div class="jrn-card${active.ring === r.id ? ' current' : ''}"><h4>${r.name}</h4><p>SLD ${r.atk} • SVN ${r.def}</p><button class="btn-secondary compact full" style="margin-top:4px;" data-eq-slot="ring" data-eq-id="${r.id}">${active.ring === r.id ? 'Takılı' : 'Tak'}</button></div>`).join('')}</div>`
        + `<div class="shop-sec-title">Disklerim</div><div class="jrn-list">${ownedDisks.map(d => `<div class="jrn-card${active.disk === d.id ? ' current' : ''}"><h4>${d.name}</h4><p>${d.weight}g • SLD ${d.atk}</p><button class="btn-secondary compact full" style="margin-top:4px;" data-eq-slot="disk" data-eq-id="${d.id}">${active.disk === d.id ? 'Takılı' : 'Tak'}</button></div>`).join('')}</div>`
        + `<div class="shop-sec-title">Uçlarım</div><div class="jrn-list">${ownedTips.map(t => `<div class="jrn-card${active.tip === t.id ? ' current' : ''}"><h4>${t.name}</h4><p>Hız x${t.moveMult}</p><button class="btn-secondary compact full" style="margin-top:4px;" data-eq-slot="tip" data-eq-id="${t.id}">${active.tip === t.id ? 'Takılı' : 'Tak'}</button></div>`).join('')}</div>`
        + `<div class="shop-sec-title">Kutsal Ruhlarım</div><div class="jrn-list">${ownedSpirits.map(sp => `<div class="jrn-card${active.spirit === sp.id ? ' current' : ''}"><div class="art-row"><img class="art-thumb" src="./assets/art/spirit_${sp.id}.svg" alt="${sp.name}" /><div><h4>${sp.name}</h4><p>${sp.role}</p></div></div><button class="btn-secondary compact full" style="margin-top:4px;" data-eq-slot="spirit" data-eq-id="${sp.id}">${active.spirit === sp.id ? 'Takılı' : 'Ruhu Bağla'}</button></div>`).join('')}</div>`;

      body.querySelectorAll('[data-equip-t]').forEach(btn => btn.onclick = () => {
        const t = TOPAC_SHOP.find(x => x.id === btn.dataset.equipT);
        if (!t) return;
        this.audio.playUiClick();
        s.loadouts[s.activeLoadout] = { ...s.loadouts[s.activeLoadout], ring: t.ring, disk: t.disk, tip: t.tip, spirit: t.spirit, primaryColor: t.primaryColor, secondaryColor: t.secondaryColor };
        this.saveState(); this._refreshMenuShowcase(); showToast(`${t.name} kuşanıldı!`); this.openCityModal('house_storage');
      });
      body.querySelectorAll('[data-eq-slot]').forEach(btn => btn.onclick = () => {
        const slot = btn.dataset.eqSlot, id = btn.dataset.eqId;
        this.audio.playUiClick();
        s.loadouts[s.activeLoadout][slot] = id;
        if (slot === 'spirit' && SPIRIT_MAP[id]) {
          s.loadouts[s.activeLoadout].primaryColor = SPIRIT_MAP[id].primaryColor;
          s.loadouts[s.activeLoadout].secondaryColor = SPIRIT_MAP[id].secondaryColor;
        }
        this.saveState(); this._refreshMenuShowcase(); showToast('Topaç güncellendi!'); this.openCityModal('house_storage');
      });
    } else if (tab === 'house_wardrobe') {
      const isFem = s.avatar.gender === 'female';
      if (isFem) s.avatar.beard = 'Yok (Traşlı)';
      document.getElementById('city-modal-title').textContent = 'EVİM — GARDIROP & BAKIM ODASI';
      document.getElementById('city-modal-sub').textContent = 'Kıyafet, saç, sakal, yüz işareti, başlık ve ses paketini değiştir';
      body.innerHTML = `
        <div class="jrn-list">
          ${s.ownedClothes.map(cid => {
            const c = CLOTHING_SHOP.find(x => x.id === cid); if (!c) return '';
            return `<div class="jrn-card${s.avatar.outfit === cid ? ' current' : ''}"><h4>${c.name}</h4><button class="btn-secondary compact full" data-wear="${cid}">${s.avatar.outfit === cid ? 'Giyili' : 'Giy'}</button></div>`;
          }).join('')}
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:8px; margin-top:12px;">
          <select id="hw-hair" class="input-select">${HAIR_STYLES.map(h => `<option value="${h.id}" ${s.avatar.hairStyle === h.id ? 'selected' : ''}>${h.name}</option>`).join('')}</select>
          <select id="hw-beard" class="input-select"${isFem ? ' disabled style="display:none;"' : ''}>${BEARD_STYLES.map(b => `<option value="${b}" ${s.avatar.beard === b ? 'selected' : ''}>${b}</option>`).join('')}</select>
          <select id="hw-facemark" class="input-select">${FACE_MARKS.map(f => `<option value="${f}" ${(s.avatar.faceMark || 'Yok') === f ? 'selected' : ''}>${f}</option>`).join('')}</select>
          <select id="hw-headgear" class="input-select">${HEADGEAR.map(g => `<option value="${g}" ${(s.avatar.headgear || 'Yok') === g ? 'selected' : ''}>${g}</option>`).join('')}</select>
          <select id="hw-voice" class="input-select">${VOICE_PACKS.map(v => `<option value="${v.id}" ${s.avatar.voiceId === v.id ? 'selected' : ''}>${v.name}</option>`).join('')}</select>
        </div>`;
      body.querySelectorAll('[data-wear]').forEach(btn => btn.onclick = () => {
        s.avatar.outfit = btn.dataset.wear; this._refreshMenuShowcase(); this.saveState(); showToast('Kıyafet değiştirildi!'); this.openCityModal('house_wardrobe');
      });
      document.getElementById('hw-hair').onchange = e => { s.avatar.hairStyle = e.target.value; this._refreshMenuShowcase(); this.saveState(); };
      document.getElementById('hw-beard').onchange = e => { s.avatar.beard = e.target.value; this._refreshMenuShowcase(); this.saveState(); };
      document.getElementById('hw-facemark').onchange = e => { s.avatar.faceMark = e.target.value; this._refreshMenuShowcase(); this.saveState(); };
      document.getElementById('hw-headgear').onchange = e => { s.avatar.headgear = e.target.value; this._refreshMenuShowcase(); this.saveState(); };
      document.getElementById('hw-voice').onchange = e => { s.avatar.voiceId = e.target.value; this.saveState(); };
    } else if (tab === 'teams') {
      document.getElementById('city-modal-title').textContent = 'TAKIM ARAMA';
      document.getElementById('city-modal-sub').textContent = 'Turnuvalar için 3 kişilik blader takımı kur veya katıl';
      body.innerHTML = `<div style="display:flex; gap:8px; margin-bottom:10px;"><input id="tm-name" type="text" placeholder="Yeni takım adı..." style="flex:1; padding:8px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.2); color:#fff; border-radius:8px;" /><button id="tm-create" class="btn-primary compact">Takım Kur</button></div><div class="jrn-list">${s.teams.map(tm => `<div class="jrn-card"><h4>${tm.name}</h4><p>Üyeler: ${tm.members.join(', ')}</p><button class="btn-secondary compact full" style="margin-top:6px;" data-join-tm="${tm.name}">${s.myTeam === tm.name ? 'Katıldın' : 'Katıl'}</button></div>`).join('')}</div>`;
      document.getElementById('tm-create').onclick = () => {
        const nm = document.getElementById('tm-name').value.trim(); if (!nm) return;
        s.teams.push({ name: nm, members: [s.playerName] }); s.myTeam = nm;
        this.saveState(); showToast(`Takım kuruldu: ${nm}`); this.openCityModal('teams');
      };
      body.querySelectorAll('[data-join-tm]').forEach(btn => btn.onclick = () => {
        s.myTeam = btn.dataset.joinTm; this.saveState(); showToast(`${s.myTeam} takımına katıldın!`); this.openCityModal('teams');
      });
    }
  }

  applyAllSettings() {
    const s = this.settings;
    window.__topacSettings = s;
    this.renderer.applySettings(s);
    this.audio.applySettings(s);

    if (this.menuCam) {
      this.menuCam.fov = s.fov;
      this.menuCam.updateProjectionMatrix();
    }
    this.battle?.applySettings(s);

    const qLabels = { cinematic: 'Grafik: Sinematik', high: 'Grafik: Yüksek', performance: 'Grafik: Hızlı' };
    const qBtn = document.getElementById('btn-quality-menu');
    if (qBtn) qBtn.textContent = qLabels[s.quality] || 'Grafik: Özel';
    const aBtn = document.getElementById('btn-audio-menu');
    if (aBtn) aBtn.textContent = `Ses: ${s.masterEnabled ? 'Açık' : 'Kapalı'}`;

    const ctrlHints = document.querySelector('.ctrl-hints');
    if (ctrlHints) ctrlHints.classList.toggle('hidden', !s.showCtrlHints);
    const fpsEl = document.getElementById('fps-counter');
    if (fpsEl) fpsEl.classList.toggle('hidden', !s.showFps);

    const hasTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);
    const touchMode = s.touchControls || 'auto';
    const touchOn = touchMode === 'on' || (touchMode === 'auto' && hasTouch);
    document.body.classList.toggle('touch-mode', touchOn);

    const kb = s.keybinds || {};
    const setKbd = (sel, code) => { const el = document.querySelector(sel); if (el) el.textContent = formatKeyCode(code); };
    setKbd('#sk-dash kbd', kb.dash);
    setKbd('#sk-jump kbd', kb.jump);
    setKbd('#sk-q kbd', kb.skillQ);
    setKbd('#sk-e kbd', kb.skillE);
    setKbd('#sk-r kbd', kb.skillR);
  }

  _bindGlobalUI() {
    document.querySelectorAll('.hub-btn, #btn-story-play, #btn-settings-menu').forEach(el => {
      el.addEventListener('click', () => this.audio.playUiClick());
    });
    document.getElementById('btn-story-play').onclick = () => this.playCurrentStoryStep();
    document.getElementById('btn-quick-arena').onclick = () => this.startQuickBattle(null, 'quick');
    document.getElementById('btn-training-menu').onclick = () => this.startQuickBattle(null, 'training');
    document.getElementById('btn-tournament-menu').onclick = () => this.openTournamentModal();
    document.getElementById('btn-online-menu').onclick = () => document.getElementById('online-ui').classList.remove('hidden');
    document.getElementById('btn-workshop-menu').onclick = () => this.enterWorkshop();
    document.getElementById('btn-shop-menu').onclick = () => this.openCityModal('topac_shop');
    document.getElementById('btn-journal-menu').onclick = () => this.openJournalModal('main');
    document.getElementById('btn-creator-menu').onclick = () => this.enterCreator(!this.state.started);
    document.getElementById('btn-store-menu').onclick = () => this.storeUI.open('packs');
    document.getElementById('btn-free-ad-menu').onclick = () => this.storeUI.watchAd('jeton');
    document.getElementById('btn-settings-menu').onclick = () => this.settingsUI.open('graphics');

    const skillClickMap = {
      'sk-dash': 'dash',
      'sk-jump': 'jump',
      'sk-q': 'q',
      'sk-e': 'e',
      'sk-r': 'r',
    };
    Object.entries(skillClickMap).forEach(([id, action]) => {
      const el = document.getElementById(id);
      if (el) el.onclick = () => this.battle?.triggerAction(action);
    });

    const qBtn = document.getElementById('btn-quality-menu');
    const modes = ['cinematic', 'high', 'performance'];
    qBtn.onclick = () => {
      const nextIdx = (modes.indexOf(this.settings.quality) + 1) % modes.length;
      Object.assign(this.settings, QUALITY_PRESETS[modes[nextIdx]]);
      saveSettings(this.settings);
      this.applyAllSettings();
    };

    const aBtn = document.getElementById('btn-audio-menu');
    aBtn.onclick = () => {
      this.settings.masterEnabled = !this.settings.masterEnabled;
      saveSettings(this.settings);
      this.applyAllSettings();
    };

    document.getElementById('bt-settings-btn').onclick = () => this.settingsUI.open('gameplay');
    document.getElementById('bt-quit-btn').onclick = () => this.enterMenu();
    document.getElementById('bt-launch-ui').onclick = () => this.battle?.triggerLaunchTiming();

    document.querySelectorAll('.modal-close').forEach(btn => {
      btn.onclick = () => {
        if (btn.dataset.close === 'store-ui') this.storeUI.close();
        else document.getElementById(btn.dataset.close).classList.add('hidden');
        if (this.mode === 'MENU') this._updateHubUI();
      };
    });
  }

  _bindGlobalKeys() {
    window.addEventListener('keydown', e => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Escape') {
        this._handleBackNavigation();
      }

      if (this.mode === 'MENU') {
        if (e.code === 'KeyB') this.openCityModal('topac_shop');
        if (e.code === 'KeyH') this.openCityModal('house_storage');
        if (e.code === 'KeyT') this.enterWorkshop();
        if (e.code === 'KeyJ') this.openJournalModal('main');
        if (e.code === 'KeyK') this.openTournamentModal();
        if (e.code === 'KeyO') document.getElementById('online-ui')?.classList.remove('hidden');
      }
    });
  }

  _initConsentBar() {
    const okBtn = document.getElementById('btn-consent-ok');
    if (okBtn) {
      okBtn.onclick = () => {
        try { localStorage.setItem('topac_consent_v1', '1'); } catch (e) {}
        document.getElementById('consent-bar')?.classList.add('hidden');
        this.audio?.playUiClick?.();
      };
    }
  }

  _refreshConsentBar() {
    const bar = document.getElementById('consent-bar');
    if (!bar) return;
    let accepted = false;
    try { accepted = localStorage.getItem('topac_consent_v1') === '1'; } catch (e) {}
    bar.classList.toggle('hidden', accepted);
  }

  _handleBackNavigation() {
    const modalIds = ['store-ui', 'settings-ui', 'online-ui', 'city-modal', 'journal-ui', 'tournament-ui'];
    let closedModal = false;
    for (const id of modalIds) {
      const el = document.getElementById(id);
      if (el && !el.classList.contains('hidden')) {
        if (id === 'store-ui') this.storeUI?.close();
        else el.classList.add('hidden');
        closedModal = true;
      }
    }
    if (closedModal) {
      if (this.mode === 'MENU') this._updateHubUI();
      return true;
    }
    if (this.mode === 'WORKSHOP' || this.mode === 'CREATOR' || this.mode === 'BATTLE') {
      this.enterMenu();
      return true;
    }
    return false;
  }

  _bindBackButton() {
    try {
      window.Capacitor?.Plugins?.App?.addListener?.('backButton', () => {
        const handled = this._handleBackNavigation();
        if (!handled) {
          window.Capacitor?.Plugins?.App?.exitApp?.();
        }
      });
    } catch (e) {}

    try {
      if (window.history?.replaceState && !window.history.state?.topacNav) {
        window.history.replaceState({ topacNav: true }, '', window.location.href);
        window.history.pushState({ topacNav: true, root: true }, '', window.location.href);
      }
      window.addEventListener('popstate', () => {
        const handled = this._handleBackNavigation();
        if (handled && window.history?.pushState) {
          window.history.pushState({ topacNav: true, root: true }, '', window.location.href);
        }
      });
    } catch (e) {}
  }

  loop(now) {
    requestAnimationFrame(t => this.loop(t));
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.mode === 'MENU') {
      const t = now * 0.00035;
      this.menuArena?.update(dt, now * 0.001);
      this.menuTopac?.userData.updateSpin(dt, 0.85, 0.02);
      if (this.menuCharacter) {
        this.menuCharacter.rotation.y = -0.38 + Math.sin(now * 0.0008) * 0.14;
        this.menuCharacter.userData?.updateAnimation?.(dt, 'idle');
      }
      const fy = this._menuFocusY ?? 0.2;
      this.menuCam.position.set(Math.sin(t * 0.5) * 0.55 + 0.65, fy + 1.05 + Math.sin(t * 1.1) * 0.08, 9.8);
      this.menuCam.lookAt(0.9, fy, 1.9);
    } else if (this.mode === 'CREATOR') {
      this.creator?.update(dt);
    } else if (this.mode === 'WORKSHOP') {
      this.workshop?.update(dt);
    } else if (this.mode === 'BATTLE') {
      this.battle?.update(dt);
    }

    if (this.settings.showFps) {
      this._fpsFrames++;
      this._fpsAccum += dt;
      if (this._fpsAccum >= 0.25) {
        const fps = Math.round(this._fpsFrames / this._fpsAccum);
        const fpsEl = document.getElementById('fps-counter');
        if (fpsEl) fpsEl.textContent = `${fps} FPS`;
        this._fpsFrames = 0;
        this._fpsAccum = 0;
      }
    }

    this.renderer.render();
  }
}

new TopacGame();
