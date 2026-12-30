import * as THREE from 'three';
import { buildArena, STADIUM_RADIUS, BASIN_RADIUS, TRAIL_WORLD_SIZE } from '../models/arenaBuilder.js';
import { buildTopac } from '../models/topacBuilder.js';
import { buildCharacter } from '../models/characterBuilder.js';
import { buildSpiritAvatar } from '../models/spiritBuilder.js';
import { computeTopacStats } from '../data/parts.js';
import { SPIRIT_MAP } from '../data/spirits.js';
import { VOICE_MAP, VOICE_PACKS } from '../data/cosmetics.js';
import { createAnimeMaterial, createSpiritBeamMaterial } from '../engine/toonStyle.js';
import { GamepadManager } from '../engine/gamepad.js';
import { TouchControlsManager } from '../engine/touchControls.js';

const PARTICLE_COUNT = 500;
const RIPPLE_COUNT = 28;

export class BattleEngine {
  constructor(opts) {
    // opts: { arenaId, playerTopac, enemyTopac, playerAvatar, enemyAvatar, playerName, enemyName, personality, audio, isOnline, role, network, onRoundEnd, onMatchEnd, onHud, onCallout, onUltimate, onDamageFlash }
    this.opts = opts;
    this.audio = opts.audio;
    this.voicePack = VOICE_MAP[opts.playerAvatar?.voiceId] || VOICE_PACKS[0];
    this.auraPillar = null;
    this.auraTimer = 0;
    this.slowMoTimer = 0;
    this.koFocusPos = null;
    this.clashCombo = 0;
    this.comboTimer = 0;
    this._pReadyPlayed = false;
    this._tauntDone = false;
    this.gamepad = new GamepadManager();
    this.gpInput = { moveX: 0, moveY: 0 };
    this.touchInput = { moveX: 0, moveY: 0 };
    this.touchControls = new TouchControlsManager({
      onMove: (x, y) => { this.touchInput = { moveX: x, moveY: y }; },
      onCamDelta: dx => {
        const sens = window.__topacSettings?.mouseSensitivity ?? 1.0;
        this.camYaw -= dx * 0.008 * sens;
      },
      onTapLaunch: () => {
        if (this.phase === 'launch') this.triggerLaunchTiming();
      },
    });
    this.arena = buildArena(opts.arenaId);
    this.scene = this.arena.scene;
    this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.2, 420);

    this.pStats = computeTopacStats(opts.playerTopac, SPIRIT_MAP);
    this.eStats = computeTopacStats(opts.enemyTopac, SPIRIT_MAP);
    this.pSpirit = SPIRIT_MAP[opts.playerTopac.spirit] || SPIRIT_MAP.bozkurt;
    this.eSpirit = SPIRIT_MAP[opts.enemyTopac.spirit] || SPIRIT_MAP.erlik;

    this.pMesh = buildTopac(opts.playerTopac);
    this.eMesh = buildTopac(opts.enemyTopac);
    this.arena.stadiumGroup.add(this.pMesh, this.eMesh);

    // --- Opposing Face-to-Face 3D Bladers standing at opposite rims of central pool! ---
    this.pBlader = buildCharacter(opts.playerAvatar || { gender: 'male' });
    this.eBlader = buildCharacter(opts.enemyAvatar || { gender: 'male', primary: '#4a2020', accent: '#b88d44' });
    const py = this.arena.getHeight(0, 24.5) + 0.36;
    const ey = this.arena.getHeight(0, -24.5) + 0.36;
    this.pBlader.position.set(0, py, 24.5);
    this.pBlader.rotation.y = Math.PI; // Face North toward opponent across pool
    this.eBlader.position.set(0, ey, -24.5);
    this.eBlader.rotation.y = 0;       // Face South toward player across pool
    this.arena.stadiumGroup.add(this.pBlader, this.eBlader);

    // --- TPS Camera State ---
    this.camYaw = 0; // 0 looks toward -Z (from behind player toward opponent)
    this.camLockOn = window.__topacSettings?.defaultLockOn !== false;
    this.dragging = false;
    this.lastMouseX = 0;
    this.baseFov = window.__topacSettings?.fov || 58;

    // --- Physical Granular Particle Pool (Sand Grains, Water Droplets, Snow, Mud, Sparks!) ---
    this._initParticlePools();

    this.pWins = 0;
    this.eWins = 0;
    this.round = 1;
    this.bestOf = 2;

    this.phase = 'countdown'; // countdown, launch, flight, fighting, roundEnd, matchEnd
    this.phaseTimer = 0;
    this.flightTimer = 0;
    this.roundTime = 120;
    this.elapsed = 0;
    this.hitStop = 0;
    this.shake = 0;
    this.launchNeedle = 0;
    this.launchDir = 1;
    this.launchBonus = 1.0;
    this.launchResult = '';
    this.launchResultKind = '';
    this.launchResultTimer = 0;

    this.vfx = [];
    this.spiritCutin = null;
    this.hazardAlert = '';
    this.surfaceLabel = '';
    this.splashSfxTimer = 0;
    this.sandSfxTimer = 0;
    this.trailFlushTimer = 0;

    this.orbMesh = null;
    this.orbPos = null;
    this.orbTimer = 4.5;
    this.lightningTimer = 5.0;
    this.lightningTarget = null;
    this.lightningTelegraph = null;

    this.keys = {};
    this.syncTimer = 0;

    this._resetFighters();
    this._bindEvents();
    this.audio?.startSpinHum();
  }

  _initParticlePools() {
    this.dummy = new THREE.Object3D();
    this.pPool = [];
    const geo = new THREE.DodecahedronGeometry(0.11, 0);
    const mat = createAnimeMaterial({ color: '#ffffff' });
    this.particleInst = new THREE.InstancedMesh(geo, mat, PARTICLE_COUNT);
    this.particleInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleInst.frustumCulled = false;
    const hideM = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      this.pPool.push({ active: false, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, scale: 1 });
      this.particleInst.setMatrixAt(i, hideM);
      this.particleInst.setColorAt(i, new THREE.Color('#d4a36a'));
    }
    this.pCursor = 0;
    this.arena.stadiumGroup.add(this.particleInst);

    // Concentric Water Ripple Rings Pool
    this.ripples = [];
    const rGeo = new THREE.RingGeometry(0.45, 0.58, 28);
    rGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < RIPPLE_COUNT; i++) {
      const m = new THREE.Mesh(
        rGeo,
        new THREE.MeshBasicMaterial({ color: '#d8f3f0', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
      );
      m.visible = false;
      this.arena.stadiumGroup.add(m);
      this.ripples.push({ mesh: m, life: 0, maxLife: 0.85 });
    }
    this.rCursor = 0;
  }

  _emitGrain(x, y, z, vx, vy, vz, scale, colorHex, life = 0.65) {
    const p = this.pPool[this.pCursor];
    this.pCursor = (this.pCursor + 1) % PARTICLE_COUNT;
    p.active = true;
    p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.scale = scale;
    p.life = life;
    p.maxLife = life;
    this.particleInst.setColorAt(this.pCursor === 0 ? PARTICLE_COUNT - 1 : this.pCursor - 1, new THREE.Color(colorHex));
    if (this.particleInst.instanceColor) this.particleInst.instanceColor.needsUpdate = true;
  }

  _emitRipple(x, y, z) {
    const r = this.ripples[this.rCursor];
    this.rCursor = (this.rCursor + 1) % RIPPLE_COUNT;
    r.life = r.maxLife;
    r.mesh.visible = true;
    r.mesh.position.set(x, y + 0.09, z);
    r.mesh.scale.setScalar(0.5);
    r.mesh.material.opacity = 0.72;
  }

  _resetFighters() {
    this.arena.trail.clear();
    this.arena.trail.flush();

    this.p = {
      id: 'player', x: 0, z: 12.5, y: 0, vx: 0, vz: 0, vy: 0,
      rpm: this.pStats.maxRpm, maxRpm: this.pStats.maxRpm,
      hp: this.pStats.maxHp, maxHp: this.pStats.maxHp,
      energy: 0, grounded: true,
      dashCd: 0, dashActive: 0, airSlamming: false,
      qCd: 0, eCd: 0,
      atkBuff: 0, armorBuff: 0, reflectBuff: 0, slowDebuff: 0, poisonDebuff: 0,
      wobble: 0, surface: 'stone',
      mesh: this.pMesh, stats: this.pStats, spirit: this.pSpirit,
    };
    this.e = {
      id: 'enemy', x: 0, z: -12.5, y: 0, vx: 0, vz: 0, vy: 0,
      rpm: this.eStats.maxRpm, maxRpm: this.eStats.maxRpm,
      hp: this.eStats.maxHp, maxHp: this.eStats.maxHp,
      energy: 0, grounded: true,
      dashCd: 0, dashActive: 0, airSlamming: false,
      qCd: 0, eCd: 0,
      atkBuff: 0, armorBuff: 0, reflectBuff: 0, slowDebuff: 0, poisonDebuff: 0,
      wobble: 0, surface: 'stone',
      mesh: this.eMesh, stats: this.eStats, spirit: this.eSpirit,
    };

    // Place Topaçs perched at bladers' hands during pre-match face-to-face standoff!
    this.p.x = 0.4; this.p.z = 23.8; this.p.y = this.arena.getHeight(0, 24.5) + 1.4;
    this.e.x = -0.4; this.e.z = -23.8; this.e.y = this.arena.getHeight(0, -24.5) + 1.4;
    this.pMesh.position.set(this.p.x, this.p.y, this.p.z);
    this.eMesh.position.set(this.e.x, this.e.y, this.e.z);

    this.camYaw = 0;
    this.roundTime = 120;
    this.clashCombo = 0;
    this.comboTimer = 0;
    this._pReadyPlayed = false;
    this._tauntDone = false;
    this.phase = 'countdown';
    this.phaseTimer = 2.6;
    this.launchNeedle = 0;
    this.launchBonus = 1.0;
    this.launchResult = '';
    this.launchResultKind = '';
    this.launchResultTimer = 0;
    this.opts.onMusicBoost?.(false);
    this.opts.onCallout?.('3', 700);
    this.audio?.playBeep(440, 0.14);
    this._lastCountNum = 3;
  }

  triggerAction(kind) {
    if (this.phase === 'launch' && kind === 'jump') {
      this.triggerLaunchTiming();
      return;
    }
    if (this.phase !== 'fighting') return;
    if (kind === 'dash') this._triggerDash(this.p, this._getInputDir());
    else if (kind === 'jump') this._triggerJump(this.p);
    else if (kind === 'q' || kind === 'e' || kind === 'r') this._triggerSkill(this.p, this.e, kind);
  }

  applySettings(settings) {
    if (!settings) return;
    if (typeof settings.fov === 'number') {
      this.baseFov = settings.fov;
    }
    this.touchControls?.setMode(settings.touchControls || 'auto');
  }

  _matchesKey(code, actionKey, fallback) {
    const bound = window.__topacSettings?.keybinds?.[actionKey] || fallback;
    if (bound === 'ShiftLeft' && (code === 'ShiftLeft' || code === 'ShiftRight')) return true;
    return code === bound;
  }

  _bindEvents() {
    this._onKeyDown = e => {
      const s = window.__topacSettings;
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      this.keys[e.code] = true;

      if (this._matchesKey(e.code, 'lockOn', 'Tab')) {
        this.camLockOn = !this.camLockOn;
        return;
      }
      if (this.phase === 'launch' && (this._matchesKey(e.code, 'jump', 'Space') || e.code === 'Space')) {
        this.triggerLaunchTiming();
        return;
      }
      if (this.phase !== 'fighting') return;

      if (this._matchesKey(e.code, 'dash', 'ShiftLeft')) this._triggerDash(this.p, this._getInputDir());
      if (this._matchesKey(e.code, 'jump', 'Space')) this._triggerJump(this.p);
      if (this._matchesKey(e.code, 'skillQ', 'KeyQ')) this._triggerSkill(this.p, this.e, 'q');
      if (this._matchesKey(e.code, 'skillE', 'KeyE')) this._triggerSkill(this.p, this.e, 'e');
      if (this._matchesKey(e.code, 'skillR', 'KeyR')) this._triggerSkill(this.p, this.e, 'r');
    };
    this._onKeyUp = e => { this.keys[e.code] = false; };
    this._onMouseDown = e => {
      if (this.phase === 'launch' && (e.target.id === 'game-canvas' || e.target.closest?.('#bt-launch-ui'))) {
        this.triggerLaunchTiming();
        return;
      }
      if (e.target.id === 'game-canvas') { this.dragging = true; this.lastMouseX = e.clientX; }
    };
    this._onMouseMove = e => {
      if (!this.dragging) return;
      const sens = window.__topacSettings?.mouseSensitivity ?? 1.0;
      this.camYaw -= (e.clientX - this.lastMouseX) * 0.007 * sens;
      this.lastMouseX = e.clientX;
    };
    this._onMouseUp = () => { this.dragging = false; };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('mouseup', this._onMouseUp);
  }

  triggerLaunchTiming() {
    if (this.phase !== 'launch') return;
    const dist = Math.abs(this.launchNeedle - 0.8);
    if (dist < 0.08) {
      this.launchBonus = 1.18;
      this.p.energy = 30;
      this.launchResult = 'MÜKEMMEL FIRLATIŞ! +%18 RPM';
      this.launchResultKind = 'perfect';
    } else if (dist < 0.16) {
      this.launchBonus = 1.08;
      this.p.energy = 15;
      this.launchResult = 'HARİKA FIRLATIŞ! +%8 RPM';
      this.launchResultKind = 'great';
    } else {
      this.launchBonus = 1.0;
      this.launchResult = 'NORMAL FIRLATIŞ';
      this.launchResultKind = 'normal';
    }
    this.launchResultTimer = 2.2;
    this.p.rpm = this.p.maxRpm * this.launchBonus;
    this.audio?.playLaunch();
    this._shout('launch');
    this.gamepad?.rumble(0.45, 0.3, 120);

    // Ballistic throw from opposite bladers' hands down into the central sunken pool!
    this.phase = 'flight';
    this.flightTimer = 0.68;
    this._flashSpeedlines(650);
    this.opts.onCallout?.('FIRLAT!', 700);
    this.opts.onHud?.(this.getHudState());
  }

  // Camera-relative TPS steering input (WASD + Gamepad Left Stick + Touch Virtual Joystick)!
  _getInputDir() {
    let f = (this.gpInput?.moveY || 0) + (this.touchInput?.moveY || 0);
    let r = (this.gpInput?.moveX || 0) + (this.touchInput?.moveX || 0);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) f += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) f -= 1;
    if (this.keys['KeyD']) r += 1;
    if (this.keys['KeyA']) r -= 1;
    const rawMag = Math.hypot(f, r);
    if (rawMag < 0.01) return { x: 0, z: 0 };
    const mag = Math.min(1, rawMag);
    f = (f / rawMag) * mag;
    r = (r / rawMag) * mag;

    const sin = Math.sin(this.camYaw), cos = Math.cos(this.camYaw);
    // Forward vector is (-sin, -cos); Right vector is (cos, -sin)
    return {
      x: -sin * f + cos * r,
      z: -cos * f - sin * r,
    };
  }

  _triggerDash(f, dir) {
    if (!f.grounded) {
      if (!f.airSlamming) {
        f.airSlamming = true;
        f.vy = -28;
        this.audio?.playDash();
      }
      return;
    }
    if (f.dashCd > 0) return;
    let dx = dir.x, dz = dir.z;
    if (dx === 0 && dz === 0) {
      const other = f === this.p ? this.e : this.p;
      dx = other.x - f.x; dz = other.z - f.z;
      const l = Math.hypot(dx, dz) || 1;
      dx /= l; dz /= l;
    }
    f.vx += dx * (26 + f.stats.spd * 0.16);
    f.vz += dz * (26 + f.stats.spd * 0.16);
    f.dashCd = 1.6;
    f.dashActive = 0.42;
    f.rpm = Math.max(5, f.rpm - 1.5);
    f.energy = Math.min(100, f.energy + 4);
    this.audio?.playDash();
    if (f === this.p) {
      this._shout('dash');
      this.gamepad?.rumble(0.32, 0.25, 85);
    }
    this._flashSpeedlines(320);
    this._spawnRingWave(f.x, f.y, f.z, f.spirit.primaryColor, 3.0);
  }

  _shout(key) {
    const line = this.audio?.playVoiceShout(this.voicePack, key);
    if (line && window.__topacSettings?.showSubtitles !== false) {
      this.opts.onVoiceShout?.(line, key === 'r' ? 2300 : 1200);
    }
  }

  _flashSpeedlines(ms = 350) {
    if (window.__topacSettings?.speedlines === false) return;
    const el = document.getElementById('anime-speedlines');
    if (!el) return;
    el.classList.add('active');
    clearTimeout(this._slTimer);
    this._slTimer = setTimeout(() => el.classList.remove('active'), ms);
  }

  _triggerJump(f) {
    if (!f.grounded) return;
    const gravScale = this.arena.cfg.gravity < 24 ? 1.25 : 1.0;
    f.vy = 12.6 * f.stats.jumpMult * gravScale;
    f.grounded = false;
    this.audio?.playJump();
    if (f === this.p) this._shout('jump');
  }

  _triggerSkill(caster, target, slot) {
    const sk = caster.spirit.skills[slot];
    if (!sk) return;
    if (slot === 'q' && caster.qCd > 0) return;
    if (slot === 'e' && caster.eCd > 0) return;
    if (slot === 'r' && caster.energy < 100) return;

    if (slot === 'q') { caster.qCd = sk.cd; caster.energy = Math.min(100, caster.energy + 8); }
    if (slot === 'e') { caster.eCd = sk.cd; caster.energy = Math.min(100, caster.energy + 8); }
    if (slot === 'r') caster.energy = 0;
    if (caster === this.p) this._shout(slot);

    const dx = target.x - caster.x;
    const dz = target.z - caster.z;
    const dist = Math.hypot(dx, dz) || 1;
    const nx = dx / dist, nz = dz / dist;

    this.audio?.playSkill(caster.spirit.id, slot === 'r');

    if (caster === this.p && this.opts.isOnline) {
      this.opts.network?.send({ type: 'battle_skill', slot });
    }

    if (slot === 'r') {
      if (caster === this.p) this._pReadyPlayed = false;
      this.opts.onMusicBoost?.(true);
      this.hitStop = 0.16;
      this.shake = 0.9;
      this._flashSpeedlines(1450);
      this.opts.onImpactPulse?.(0.95);
      this.gamepad?.rumble(0.9, 0.7, 260);
      this.opts.onUltimate?.(caster.spirit, sk);
      if (this.spiritCutin) this.scene.remove(this.spiritCutin);
      this.spiritCutin = buildSpiritAvatar(caster.spirit.id, 3.2);
      this.spiritCutin.position.set(caster.x, caster.y + 6.0, caster.z);
      this.spiritCutin.userData.life = 2.4;
      this.scene.add(this.spiritCutin);

      // Volumetric GLSL spiral plasma pillar wrapping the summoned Topaç!
      if (this.auraPillar) this.arena.stadiumGroup.remove(this.auraPillar);
      this.auraPillar = new THREE.Mesh(
        new THREE.CylinderGeometry(1.5, 2.5, 20, 28, 1, true),
        createSpiritBeamMaterial(caster.spirit.primaryColor)
      );
      this.auraPillar.userData.owner = caster;
      this.auraTimer = 3.2;
      this.arena.stadiumGroup.add(this.auraPillar);
      if (caster.mesh?.userData?.glowLight) {
        caster.mesh.userData.glowLight.intensity = 5.0;
      }

      this._spawnRingWave(caster.x, caster.y + 0.3, caster.z, caster.spirit.primaryColor, 13.0);
      caster.vx += nx * 28;
      caster.vz += nz * 28;
      caster.dashActive = 0.85;
      caster.rpm = Math.min(caster.maxRpm, caster.rpm + 18);
      if (dist < 16) {
        this._applyDamage(target, caster, 36 + caster.stats.spi * 0.48, 24 + caster.stats.atk * 0.35, nx * 26, nz * 26, 7);
      } else {
        this._applyDamage(target, caster, 20 + caster.stats.spi * 0.3, 14, nx * 16, nz * 16, 4);
      }
      return;
    }

    switch (sk.type) {
      case 'dash_slash':
      case 'blink_strike':
        caster.vx += nx * 32; caster.vz += nz * 32; caster.dashActive = 0.55;
        if (sk.type === 'blink_strike' && dist > 4) {
          caster.x = target.x - nx * 3.0; caster.z = target.z - nz * 3.0;
        }
        if (dist < 8.5) this._applyDamage(target, caster, 12, 11, nx * 16, nz * 16, 2);
        this._spawnRingWave(caster.x, caster.y, caster.z, caster.spirit.primaryColor, 4.5);
        break;
      case 'buff_atk':
        caster.atkBuff = sk.duration || 4.5;
        this._spawnRingWave(caster.x, caster.y, caster.z, '#facc15', 5.0);
        break;
      case 'wind_knock':
      case 'sky_beam':
        this._spawnBeam(caster, target, caster.spirit.primaryColor);
        this._applyDamage(target, caster, 9, 10, nx * 22, nz * 22, 3.5);
        if (sk.type === 'sky_beam') target.slowDebuff = 2.5;
        break;
      case 'vortex_lift':
      case 'storm_ring':
        this._spawnRingWave(caster.x, caster.y + 0.2, caster.z, caster.spirit.primaryColor, 7.5);
        if (dist < 9.5) this._applyDamage(target, caster, 10, 9, nx * 15, nz * 15, 6);
        break;
      case 'heal_rpm':
        caster.rpm = Math.min(caster.maxRpm, caster.rpm + caster.maxRpm * 0.18);
        caster.hp = Math.min(caster.maxHp, caster.hp + caster.maxHp * 0.18);
        this._spawnRingWave(caster.x, caster.y, caster.z, '#38d39f', 4.8);
        break;
      case 'root_slow':
        target.slowDebuff = 3.0;
        this._spawnBeam(caster, target, '#38d39f');
        this._applyDamage(target, caster, 5, 8, 0, 0, 0);
        break;
      case 'poison_bolt':
        target.poisonDebuff = 4.0;
        this._spawnBeam(caster, target, '#a855f7');
        this._applyDamage(target, caster, 8, 6, nx * 7, nz * 7, 0);
        break;
      case 'reflect_shield':
        caster.reflectBuff = sk.duration || 3.0;
        this._spawnRingWave(caster.x, caster.y, caster.z, '#a855f7', 3.8);
        break;
      case 'heavy_slam':
        caster.vy = 14; caster.grounded = false; caster.airSlamming = true;
        break;
      case 'armor_up':
      case 'divine_shield':
        caster.armorBuff = sk.duration || 4.0;
        this._spawnRingWave(caster.x, caster.y, caster.z, '#f59e0b', 4.2);
        break;
      case 'gravity_pull':
        target.vx -= nx * 24; target.vz -= nz * 24;
        this._spawnBeam(caster, target, '#e84855');
        break;
      case 'obsidian_spikes':
        this._spawnRingWave(target.x, target.y, target.z, '#e84855', 4.2);
        this._applyDamage(target, caster, 14, 12, nx * 6, nz * 6, 9.5);
        break;
    }
  }

  _applyDamage(victim, attacker, hpDmg, rpmDmg, knockX, knockZ, knockY = 0) {
    let mult = attacker.atkBuff > 0 ? 1.4 : 1.0;
    if (victim.armorBuff > 0) mult *= 0.4;
    const defFactor = 100 / (100 + victim.stats.def * 1.1);
    const finalHp = hpDmg * mult * defFactor;
    const finalRpm = rpmDmg * mult * defFactor;

    victim.hp = Math.max(0, victim.hp - finalHp);
    victim.rpm = Math.max(0, victim.rpm - finalRpm);
    victim.vx += knockX * (victim.armorBuff > 0 ? 0.35 : 1.0);
    victim.vz += knockZ * (victim.armorBuff > 0 ? 0.35 : 1.0);
    if (knockY > 0) { victim.vy = Math.max(victim.vy, knockY); victim.grounded = false; }
    victim.wobble = Math.min(0.45, victim.wobble + 0.22);

    if (victim.reflectBuff > 0) {
      attacker.hp = Math.max(0, attacker.hp - finalHp * 0.5);
      attacker.rpm = Math.max(0, attacker.rpm - finalRpm * 0.5);
    }

    attacker.energy = Math.min(100, attacker.energy + 12);
    victim.energy = Math.min(100, victim.energy + 9);

    if (victim === this.p && finalHp > 6) this.opts.onDamageFlash?.();
    const mx = (victim.x + attacker.x) * 0.5, my = victim.y + 0.55, mz = (victim.z + attacker.z) * 0.5;
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 6 + Math.random() * 14;
      this._emitGrain(mx, my, mz, Math.cos(a) * spd, 2 + Math.random() * 9, Math.sin(a) * spd, 1.0, i % 2 ? '#ffffff' : attacker.spirit.primaryColor, 0.42);
    }
  }

  _spawnRingWave(x, y, z, color, maxScale = 4) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.72, 28),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y + 0.16, z);
    this.arena.stadiumGroup.add(mesh);
    this.vfx.push({ mesh, life: 0.45, maxLife: 0.45, maxScale });
  }

  _spawnBeam(from, to, color) {
    const a = new THREE.Vector3(from.x, from.y + 0.5, from.z);
    const b = new THREE.Vector3(to.x, to.y + 0.5, to.z);
    const len = a.distanceTo(b);
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, len, 8),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
    );
    mesh.position.copy(a).lerp(b, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    this.arena.stadiumGroup.add(mesh);
    this.vfx.push({ mesh, life: 0.25, maxLife: 0.25, isBeam: true });
  }

  receiveOnlineMessage(msg) {
    if (!this.opts.isOnline) return;
    if (msg.type === 'battle_sync') {
      this.e.x = -msg.x; this.e.z = -msg.z; this.e.y = msg.y;
      this.e.vx = -msg.vx; this.e.vz = -msg.vz;
      this.e.rpm = msg.rpm; this.e.hp = msg.hp; this.e.energy = msg.energy;
    } else if (msg.type === 'battle_skill') {
      this._triggerSkill(this.e, this.p, msg.slot);
    }
  }

  _updateAI(dt) {
    const f = this.e, target = this.p;
    const pers = this.opts.personality || 'tactical';
    const dx = target.x - f.x, dz = target.z - f.z;
    const dist = Math.hypot(dx, dz) || 1;
    const r = Math.hypot(f.x, f.z);

    let gx = dx / dist, gz = dz / dist;
    if (r > STADIUM_RADIUS - 8) {
      gx = -f.x / r; gz = -f.z / r;
    } else if (pers === 'defensive' && dist < 8) {
      gx = -f.x / (r || 1); gz = -f.z / (r || 1);
    }

    const diffKey = window.__topacSettings?.aiDifficulty || 'normal';
    const baseDiff = diffKey === 'easy' ? 0.72 : diffKey === 'hard' ? 1.28 : 1.0;
    const diffMult = this.opts.isTraining ? baseDiff * 0.6 : baseDiff;

    const accel = (22 + f.stats.spd * 0.42) * f.stats.moveMult * diffMult;
    f.vx += gx * accel * dt;
    f.vz += gz * accel * dt;

    if (f.dashCd <= 0 && dist < 14 && Math.random() < dt * (pers === 'aggressive' ? 0.9 : 0.45) * diffMult) {
      this._triggerDash(f, { x: dx / dist, z: dz / dist });
    }
    if (f.qCd <= 0 && dist < 15 && Math.random() < dt * 0.5 * diffMult) this._triggerSkill(f, target, 'q');
    if (f.eCd <= 0 && Math.random() < dt * 0.35 * diffMult) this._triggerSkill(f, target, 'e');
    if (f.energy >= 100 && Math.random() < dt * 0.8 * diffMult) this._triggerSkill(f, target, 'r');
  }

  _emitSurfaceFeedback(f, dt) {
    if (!f.grounded) return;
    const spd = Math.hypot(f.vx, f.vz);
    const surf = this.arena.getSurface(f.x, f.z);
    f.surface = surf;

    // 1. Live carved track on TrailCanvas!
    if (surf === 'sand') {
      this.arena.trail.stamp(f.x, f.z, TRAIL_WORLD_SIZE, 1.35, '#7c5328', 0.24);
      // Tactile sand drag on outer deep dunes
      const r = Math.hypot(f.x, f.z);
      if (r > 18) { f.vx *= Math.pow(0.955, dt * 10); f.vz *= Math.pow(0.955, dt * 10); }
    } else if (surf === 'snow') {
      this.arena.trail.stamp(f.x, f.z, TRAIL_WORLD_SIZE, 1.25, '#8bb3cc', 0.28);
    } else if (surf === 'mud') {
      this.arena.trail.stamp(f.x, f.z, TRAIL_WORLD_SIZE, 1.3, '#1c150c', 0.3);
      f.vx *= Math.pow(0.92, dt * 10); f.vz *= Math.pow(0.92, dt * 10);
    } else if (surf === 'water') {
      this.arena.trail.stamp(f.x, f.z, TRAIL_WORLD_SIZE, 1.5, '#c2ece8', 0.14);
    }

    // 2. Physical Granular Sand Grains / Splashing Water Droplets / Snow Powder!
    const emissionChance = spd > 1.5 ? 1.0 : 0.45;
    if (Math.random() > emissionChance) return;

    const dirX = spd > 0.5 ? f.vx / spd : 0;
    const dirZ = spd > 0.5 ? f.vz / spd : 1;
    // Perpendicular vector so water/sand splashes LEFT & RIGHT off the sides!
    const perpX = -dirZ, perpZ = dirX;

    if (surf === 'sand') {
      const n = spd > 8 ? 6 : 3;
      const sandPalette = ['#e5b97a', '#cfa062', '#b88446', '#f0cf97'];
      for (let i = 0; i < n; i++) {
        const side = Math.random() > 0.5 ? 1 : -1;
        const spread = 2.5 + Math.random() * 6.5;
        const back = -1.5 - Math.random() * 3.5;
        this._emitGrain(
          f.x + (Math.random() - 0.5) * 1.1,
          f.y + 0.08,
          f.z + (Math.random() - 0.5) * 1.1,
          perpX * side * spread + dirX * back + (Math.random() - 0.5) * 2.5,
          1.6 + Math.random() * (3.2 + spd * 0.18),
          perpZ * side * spread + dirZ * back + (Math.random() - 0.5) * 2.5,
          0.65 + Math.random() * 0.9,
          sandPalette[Math.floor(Math.random() * sandPalette.length)],
          0.55 + Math.random() * 0.35
        );
      }
      if (f === this.p && spd > 4 && this.sandSfxTimer <= 0) {
        this.sandSfxTimer = 0.22;
        this.audio?.playSandScrape(Math.min(1, spd / 22));
      }
    } else if (surf === 'water') {
      // Violent glistening water droplets splashing LEFT & RIGHT + concentric ripples!
      const n = spd > 6 ? 7 : 3;
      const waterCols = ['#d9f6f7', '#a2e4e8', '#ffffff', '#75ccd1'];
      for (let i = 0; i < n; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const out = 3.5 + Math.random() * (6.0 + spd * 0.22);
        this._emitGrain(
          f.x + perpX * side * 0.65,
          f.y + 0.12,
          f.z + perpZ * side * 0.65,
          perpX * side * out + (Math.random() - 0.5) * 2.5,
          3.0 + Math.random() * (4.5 + spd * 0.16),
          perpZ * side * out + (Math.random() - 0.5) * 2.5,
          0.75 + Math.random() * 0.95,
          waterCols[i % waterCols.length],
          0.52 + Math.random() * 0.32
        );
      }
      if (Math.random() < 0.38) this._emitRipple(f.x, f.y - 0.25, f.z);
      if (f === this.p && spd > 3 && this.splashSfxTimer <= 0) {
        this.splashSfxTimer = 0.20;
        this.audio?.playWaterSplash(Math.min(1, spd / 20));
      }
    } else if (surf === 'snow') {
      for (let i = 0; i < 4; i++) {
        const a = Math.random() * Math.PI * 2;
        this._emitGrain(f.x, f.y + 0.1, f.z, Math.cos(a) * 5, 2 + Math.random() * 4, Math.sin(a) * 5, 0.9, '#eff6ff', 0.6);
      }
    } else if (surf === 'mud') {
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2;
        this._emitGrain(f.x, f.y + 0.08, f.z, Math.cos(a) * 4, 2 + Math.random() * 3.5, Math.sin(a) * 4, 1.0, '#3a2b1c', 0.5);
      }
    } else if (surf === 'lava') {
      this._emitGrain(f.x, f.y + 0.2, f.z, (Math.random() - 0.5) * 5, 5 + Math.random() * 5, (Math.random() - 0.5) * 5, 0.9, '#ff6d00', 0.45);
    }
  }

  update(dt) {
    // Poll Gamepad (Analog Stick + Edge-Triggered Buttons)
    const gp = this.gamepad?.poll();
    if (gp?.connected) {
      this.gpInput = { moveX: gp.moveX, moveY: gp.moveY };
      if (Math.abs(gp.camX) > 0) this.camYaw -= gp.camX * dt * 2.6;
      if (gp.lockOn) this.camLockOn = !this.camLockOn;
      if (this.phase === 'launch' && gp.jump) this.triggerLaunchTiming();
      if (this.phase === 'fighting') {
        if (gp.dash) this._triggerDash(this.p, this._getInputDir());
        if (gp.jump) this._triggerJump(this.p);
        if (gp.q) this._triggerSkill(this.p, this.e, 'q');
        if (gp.e) this._triggerSkill(this.p, this.e, 'e');
        if (gp.r) this._triggerSkill(this.p, this.e, 'r');
      }
    } else {
      this.gpInput = { moveX: 0, moveY: 0 };
    }

    // Slow-Motion KO Cinema scaling
    let simDt = dt;
    if (this.phase === 'roundEnd' && this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
      simDt = dt * 0.22;
    }

    this.elapsed += simDt;
    this.splashSfxTimer = Math.max(0, this.splashSfxTimer - dt);
    this.sandSfxTimer = Math.max(0, this.sandSfxTimer - dt);
    this.launchResultTimer = Math.max(0, this.launchResultTimer - dt);
    this.arena.update(simDt, this.elapsed);

    // Update live Trail Canvas texture at ~20Hz
    this.trailFlushTimer += dt;
    if (this.trailFlushTimer >= 0.05) {
      this.trailFlushTimer = 0;
      this.arena.trail.flush();
    }

    // Update Granular Particle Pool (Sand Grains, Water Droplets, Snow, Sparks)
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = this.pPool[i];
      if (!p.active) continue;
      p.life -= simDt;
      if (p.life <= 0) {
        p.active = false;
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.particleInst.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      p.vy -= 18 * simDt;
      p.x += p.vx * simDt;
      p.y += p.vy * simDt;
      p.z += p.vz * simDt;
      const gH = this.arena.getHeight(p.x, p.z) + 0.05;
      if (p.y < gH) {
        p.y = gH;
        p.vy = -p.vy * 0.28;
        p.vx *= 0.65;
        p.vz *= 0.65;
      }
      const s = p.scale * (p.life / p.maxLife);
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.scale.setScalar(s);
      this.dummy.rotation.set(p.life * 6, p.life * 4, 0);
      this.dummy.updateMatrix();
      this.particleInst.setMatrixAt(i, this.dummy.matrix);
    }
    this.particleInst.instanceMatrix.needsUpdate = true;

    // Update Water Ripple Rings
    for (const r of this.ripples) {
      if (r.life <= 0) continue;
      r.life -= simDt;
      if (r.life <= 0) { r.mesh.visible = false; continue; }
      const pr = 1 - r.life / r.maxLife;
      r.mesh.scale.setScalar(0.5 + pr * 4.2);
      r.mesh.material.opacity = (1 - pr) * 0.65;
    }

    // Update Volumetric Spirit Ultimate Light Pillar tracking summoned Topaç!
    if (this.auraPillar && this.auraTimer > 0) {
      this.auraTimer -= simDt;
      const o = this.auraPillar.userData.owner;
      this.auraPillar.position.set(o.x, o.y + 9.5, o.z);
      if (this.auraPillar.material?.uniforms) {
        this.auraPillar.material.uniforms.uTime.value = this.elapsed;
        this.auraPillar.material.uniforms.uOpacity.value = Math.min(0.85, this.auraTimer * 0.55);
      }
      this.auraPillar.rotation.y += simDt * 3.8;
      if (this.auraTimer <= 0) {
        this.arena.stadiumGroup.remove(this.auraPillar);
        this.auraPillar.geometry?.dispose();
        this.auraPillar.material?.dispose();
        this.auraPillar = null;
        this.opts.onMusicBoost?.(false);
      }
    }

    // Update Spirit Ultimate Hologram
    if (this.spiritCutin) {
      this.spiritCutin.userData.update(dt, this.elapsed);
      this.spiritCutin.userData.life -= dt;
      if (this.spiritCutin.userData.life <= 0) {
        this.scene.remove(this.spiritCutin);
        this.spiritCutin = null;
      }
    }

    // Update Ring Wave VFX
    for (let i = this.vfx.length - 1; i >= 0; i--) {
      const v = this.vfx[i];
      v.life -= dt;
      if (v.life <= 0) {
        this.arena.stadiumGroup.remove(v.mesh);
        v.mesh.geometry?.dispose();
        v.mesh.material?.dispose();
        this.vfx.splice(i, 1);
      } else if (!v.isBeam) {
        const pr = 1 - v.life / v.maxLife;
        v.mesh.scale.setScalar(1 + pr * v.maxScale);
        v.mesh.material.opacity = (1 - pr) * 0.85;
      }
    }

    // Update Blader Animations
    const bAnim = (this.phase === 'flight' || this.phase === 'launch') ? 'launch' : 'idle';
    this.pBlader.userData.updateAnimation(dt, bAnim);
    this.eBlader.userData.updateAnimation(dt, bAnim);

    // --- Phases ---
    if (this.phase === 'countdown') {
      this.phaseTimer -= dt;
      if (!this._tauntDone && this.phaseTimer < 2.2) {
        this._tauntDone = true;
        const taunts = {
          aggressive: `${this.opts.enemyName}: "Hazır ol! İlk çarpışmada seni uçuracağım!"`,
          defensive: `${this.opts.enemyName}: "Kalkanımı aşabileceğini mi sanıyorsun?"`,
          agile: `${this.opts.enemyName}: "Hızıma yetişebilirsen görelim!"`,
          tactical: `${this.opts.enemyName}: "Denge ve sabır kazanır!"`,
          boss: `${this.opts.enemyName}: "Kutsal ruhunun gerçek gücünü göster!"`,
        };
        const tLine = taunts[this.opts.personality] || taunts.tactical;
        if (window.__topacSettings?.showSubtitles !== false) {
          this.opts.onVoiceShout?.(tLine, 1800);
        }
      }
      const num = Math.ceil(this.phaseTimer);
      if (num !== this._lastCountNum && num >= 1 && num <= 3) {
        this._lastCountNum = num;
        this.opts.onCallout?.(String(num), 650);
        this.audio?.playBeep(num === 1 ? 660 : 440, 0.14);
      }
      if (this.phaseTimer <= 0) {
        this.phase = 'launch';
        this.phaseTimer = 4.0;
        this.opts.onCallout?.('', 0);
      }
    } else if (this.phase === 'launch') {
      this.launchNeedle += this.launchDir * dt * 1.45;
      if (this.launchNeedle >= 1) { this.launchNeedle = 1; this.launchDir = -1; }
      if (this.launchNeedle <= 0) { this.launchNeedle = 0; this.launchDir = 1; }
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) this.triggerLaunchTiming();
    } else if (this.phase === 'flight') {
      // Dramatic ballistic arc from bladers' hands down into the central sunken pool!
      this.flightTimer -= dt;
      const t = 1 - Math.max(0, this.flightTimer / 0.68);
      const pTargetY = this.arena.getHeight(0, 10) + 0.25;
      const eTargetY = this.arena.getHeight(0, -10) + 0.25;
      this.p.z = 23.8 + (10 - 23.8) * t;
      this.p.x = 0.4 * (1 - t);
      this.p.y = (1 - t) * (this.arena.getHeight(0, 24.5) + 1.4) + t * pTargetY + Math.sin(t * Math.PI) * 3.8;

      this.e.z = -23.8 + (-10 + 23.8) * t;
      this.e.x = -0.4 * (1 - t);
      this.e.y = (1 - t) * (this.arena.getHeight(0, -24.5) + 1.4) + t * eTargetY + Math.sin(t * Math.PI) * 3.8;

      if (this.flightTimer <= 0) {
        this.phase = 'fighting';
        this.p.vz = -18;
        this.e.vz = 18;
        this.shake = 0.35;
        // Landing impact burst (sand / water splash!)
        this._emitSurfaceFeedback(this.p, 0.05);
        this._emitSurfaceFeedback(this.e, 0.05);
        if (this.arena.getSurface(this.p.x, this.p.z) === 'water') this._emitRipple(this.p.x, this.p.y, this.p.z);
        if (this.arena.getSurface(this.e.x, this.e.z) === 'water') this._emitRipple(this.e.x, this.e.y, this.e.z);
      }
    } else if (this.phase === 'fighting') {
      if (this.hitStop > 0) {
        this.hitStop -= dt;
        this._updateCamera(dt);
        return;
      }

      this.roundTime = Math.max(0, this.roundTime - dt);
      this.hazardAlert = '';

      if (this.comboTimer > 0) {
        this.comboTimer = Math.max(0, this.comboTimer - dt);
        if (this.comboTimer <= 0) this.clashCombo = 0;
      }

      if (this.opts.isTraining) {
        this.p.energy = Math.min(100, this.p.energy + 1.9 * 1.5 * dt);
      }

      if (this.p.energy >= 100 && !this._pReadyPlayed) {
        this._pReadyPlayed = true;
        this.audio?.playSpiritReady();
        this.opts.onFloatText?.(this.p, 'KUTSAL RUH HAZIR!', '#fde047');
      }

      // Keyboard camera turn fallback (ArrowLeft / ArrowRight)
      if (this.keys['ArrowLeft']) this.camYaw += dt * 2.1;
      if (this.keys['ArrowRight']) this.camYaw -= dt * 2.1;

      const dir = this._getInputDir();
      const slowP = this.p.slowDebuff > 0 ? 0.55 : 1.0;
      const spdP = this.p.atkBuff > 0 ? 1.25 : 1.0;
      const pAccel = (26 + this.p.stats.spd * 0.48) * this.p.stats.moveMult * slowP * spdP;
      this.p.vx += dir.x * pAccel * dt;
      this.p.vz += dir.z * pAccel * dt;

      if (!this.opts.isOnline) this._updateAI(dt);

      this._stepFighter(this.p, dt);
      this._stepFighter(this.e, dt);

      this._emitSurfaceFeedback(this.p, dt);
      this._emitSurfaceFeedback(this.e, dt);

      this._resolveClash();
      this._stepArenaEvents(dt);

      const pSpeedRatio = Math.hypot(this.p.vx, this.p.vz) / 26;
      this.audio?.updateSpinHum(this.p.rpm / this.p.maxRpm, pSpeedRatio);

      // Active surface HUD badge
      const sMap = {
        sand: Math.hypot(this.p.x, this.p.z) > 18 ? 'DERİN KUM TEPESİ' : 'ÇÖL KUMU',
        water: 'SU BİRİKİNTİSİ',
        ice: 'BUZ TABANI',
        snow: 'DERİN KAR',
        mud: 'ÇAMUR',
        lava: 'LAV',
        wetconcrete: 'ISLAK KANAL',
        dirt: 'TOPRAK',
        grass: 'ÇAYIR',
        rock: 'BAZALT KAYA',
        stone: Math.hypot(this.p.x, this.p.z) < BASIN_RADIUS ? 'MERKEZ HAVUZ' : 'DIŞ ARAZİ',
      };
      this.surfaceLabel = sMap[this.p.surface] || '';

      if (this.opts.isOnline) {
        this.syncTimer += dt;
        if (this.syncTimer >= 0.05) {
          this.syncTimer = 0;
          this.opts.network?.send({
            type: 'battle_sync',
            x: this.p.x, z: this.p.z, y: this.p.y,
            vx: this.p.vx, vz: this.p.vz,
            rpm: this.p.rpm, hp: this.p.hp, energy: this.p.energy,
          });
        }
      }

      const pOut = Math.hypot(this.p.x, this.p.z) > STADIUM_RADIUS + 2.0;
      const eOut = Math.hypot(this.e.x, this.e.z) > STADIUM_RADIUS + 2.0;

      if (pOut) this._endRound('enemy', 'SINIR DIŞI!');
      else if (eOut) this._endRound('player', 'SINIR DIŞI!');
      else if (this.p.hp <= 0) this._endRound('enemy', 'PATLAMA!');
      else if (this.e.hp <= 0) this._endRound('player', 'PATLAMA!');
      else if (this.p.rpm <= 0) this._endRound('enemy', 'DÖNÜŞ BİTTİ!');
      else if (this.e.rpm <= 0) this._endRound('player', 'DÖNÜŞ BİTTİ!');
      else if (this.roundTime <= 0) this._endRound(this.p.rpm >= this.e.rpm ? 'player' : 'enemy', 'SÜRE DOLDU!');
    } else if (this.phase === 'roundEnd') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        if (this.pWins >= this.bestOf || this.eWins >= this.bestOf) {
          this.phase = 'matchEnd';
          this.audio?.stopSpinHum();
          if (this.pWins >= this.bestOf) this.audio?.playVictory();
          this.opts.onMatchEnd?.(this.pWins >= this.bestOf, `${this.pWins} - ${this.eWins}`);
        } else {
          this.round++;
          this._resetFighters();
        }
      }
    }

    this.pMesh.position.set(this.p.x, this.p.y, this.p.z);
    this.eMesh.position.set(this.e.x, this.e.y, this.e.z);
    this.pMesh.userData.updateSpin(dt, this.p.rpm / this.p.maxRpm, this.p.wobble, this.p.energy / 100);
    this.eMesh.userData.updateSpin(dt, this.e.rpm / this.e.maxRpm, this.e.wobble, this.e.energy / 100);

    this._updateCamera(dt);
    this.opts.onHud?.(this.getHudState());
  }

  _stepFighter(f, dt) {
    const cfg = this.arena.cfg;
    f.dashCd = Math.max(0, f.dashCd - dt);
    f.dashActive = Math.max(0, f.dashActive - dt);
    f.qCd = Math.max(0, f.qCd - dt);
    f.eCd = Math.max(0, f.eCd - dt);
    f.atkBuff = Math.max(0, f.atkBuff - dt);
    f.armorBuff = Math.max(0, f.armorBuff - dt);
    f.reflectBuff = Math.max(0, f.reflectBuff - dt);
    f.slowDebuff = Math.max(0, f.slowDebuff - dt);
    if (f.poisonDebuff > 0) {
      f.poisonDebuff -= dt;
      f.rpm = Math.max(0, f.rpm - 3.6 * dt);
    }
    f.wobble = Math.max(0, f.wobble - dt * 0.45);

    f.rpm = Math.max(0, f.rpm - 0.68 * f.stats.rpmDecay * dt);
    f.energy = Math.min(100, f.energy + 1.9 * dt);

    // Gentle slope pull from real terrain gradient!
    const eps = 0.8;
    const dhx = this.arena.getHeight(f.x + eps, f.z) - this.arena.getHeight(f.x - eps, f.z);
    const dhz = this.arena.getHeight(f.x, f.z + eps) - this.arena.getHeight(f.x, f.z - eps);
    f.vx -= dhx * 7.5 * dt;
    f.vz -= dhz * 7.5 * dt;

    if (cfg.hazardType === 'sandstorm') {
      f.vx += Math.sin(this.elapsed * 0.65) * 3.8 * dt;
      this.hazardAlert = 'KUM FIRTINASI';
    } else if (cfg.hazardType === 'waves') {
      f.vx += Math.sin(this.elapsed * 0.9) * 5.0 * dt;
      this.hazardAlert = 'DALGA RÜZGARI';
    }

    const damp = Math.pow(f.stats.friction * cfg.frictionMult, dt * 11);
    f.vx *= damp;
    f.vz *= damp;

    f.x += f.vx * dt;
    f.z += f.vz * dt;

    // Vertical gravity & real terrain ground collision
    f.vy -= cfg.gravity * dt;
    f.y += f.vy * dt;
    const gH = this.arena.getHeight(f.x, f.z) + 0.25;
    if (f.y <= gH) {
      if (f.airSlamming) {
        f.airSlamming = false;
        this.shake = 0.6;
        this.audio?.playClash(1.0, this.clashCombo);
        this.opts.onFloatText?.(f, 'METEOR İNİŞİ!', '#f97316');
        this._spawnRingWave(f.x, gH, f.z, f.spirit.primaryColor, 6.2);
        const other = f === this.p ? this.e : this.p;
        const d = Math.hypot(other.x - f.x, other.z - f.z);
        if (d < 7.0) {
          const nx = (other.x - f.x) / (d || 1), nz = (other.z - f.z) / (d || 1);
          this._applyDamage(other, f, 15, 13, nx * 20, nz * 20, 4.5);
        }
      }
      f.y = gH;
      f.vy = 0;
      f.grounded = true;
    }

    // Bumpers (Ruins pillars)
    for (const b of this.arena.bumpers) {
      const dx = f.x - b.x, dz = f.z - b.z;
      const d = Math.hypot(dx, dz);
      if (d < b.r + 1.1 && f.y < gH + 4.0) {
        const nx = dx / (d || 1), nz = dz / (d || 1);
        f.x = b.x + nx * (b.r + 1.12);
        f.z = b.z + nz * (b.r + 1.12);
        f.vx = nx * 18; f.vz = nz * 18;
        this.audio?.playClash(0.65);
      }
    }

    // Boost strips (City)
    for (const bo of this.arena.boosters) {
      if (Math.hypot(f.x - bo.x, f.z - bo.z) < bo.r && f.grounded) {
        f.vx += bo.dirX * 42 * dt;
        f.vz += bo.dirZ * 42 * dt;
      }
    }

    // Hazards (Steam, Lava)
    for (const h of this.arena.hazards) {
      if (Math.hypot(f.x - h.x, f.z - h.z) < h.r) {
        if (h.type === 'steam' && h.active && f.y < gH + 2.0) {
          f.vy = 16; f.grounded = false;
          this.audio?.playJump();
        } else if (h.type === 'lava' && f.grounded) {
          f.rpm = Math.max(0, f.rpm - 8 * dt);
          f.hp = Math.max(0, f.hp - 5 * dt);
          if (f === this.p) this.hazardAlert = 'LAV! ZIPLA [SPACE]';
        }
      }
    }
  }

  _stepArenaEvents(dt) {
    if (this.arena.cfg.hazardType === 'orbs') {
      this.orbTimer -= dt;
      if (!this.orbMesh && this.orbTimer <= 0) {
        const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 14;
        this.orbPos = { x: Math.cos(a) * r, z: Math.sin(a) * r };
        this.orbMesh = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.8, 1),
          new THREE.MeshBasicMaterial({ color: '#38d39f' })
        );
        this.orbMesh.position.set(this.orbPos.x, this.arena.getHeight(this.orbPos.x, this.orbPos.z) + 1.1, this.orbPos.z);
        this.arena.stadiumGroup.add(this.orbMesh);
      }
      if (this.orbMesh) {
        this.orbMesh.rotation.y += dt * 3;
        for (const f of [this.p, this.e]) {
          if (Math.hypot(f.x - this.orbPos.x, f.z - this.orbPos.z) < 2.4) {
            f.rpm = Math.min(f.maxRpm, f.rpm + 15);
            f.energy = Math.min(100, f.energy + 20);
            this.arena.stadiumGroup.remove(this.orbMesh);
            this.orbMesh = null;
            this.orbTimer = 7.5;
            break;
          }
        }
      }
    } else if (this.arena.cfg.hazardType === 'lightning') {
      this.lightningTimer -= dt;
      if (!this.lightningTelegraph && this.lightningTimer < 1.2) {
        const x = (Math.random() - 0.5) * 28, z = (Math.random() - 0.5) * 28;
        this.lightningTarget = { x, z };
        this.lightningTelegraph = new THREE.Mesh(
          new THREE.RingGeometry(2.2, 3.0, 24),
          new THREE.MeshBasicMaterial({ color: '#fde047', side: THREE.DoubleSide })
        );
        this.lightningTelegraph.rotation.x = -Math.PI / 2;
        this.lightningTelegraph.position.set(x, this.arena.getHeight(x, z) + 0.14, z);
        this.arena.stadiumGroup.add(this.lightningTelegraph);
        this.hazardAlert = 'YILDIRIM UYARISI!';
      }
      if (this.lightningTimer <= 0 && this.lightningTarget) {
        const { x, z } = this.lightningTarget;
        this._spawnRingWave(x, this.arena.getHeight(x, z), z, '#fef08a', 6.5);
        for (const f of [this.p, this.e]) {
          if (Math.hypot(f.x - x, f.z - z) < 3.4) {
            f.hp = Math.max(0, f.hp - 12);
            f.rpm = Math.max(0, f.rpm - 12);
            f.vy = 10; f.grounded = false;
          }
        }
        this.arena.stadiumGroup.remove(this.lightningTelegraph);
        this.lightningTelegraph = null;
        this.lightningTarget = null;
        this.lightningTimer = 5.5;
      }
    }
  }

  _resolveClash() {
    const dx = this.e.x - this.p.x, dz = this.e.z - this.p.z;
    const dist = Math.hypot(dx, dz);
    const minDist = 2.25;
    if (dist < minDist && Math.abs(this.p.y - this.e.y) < 1.5) {
      const nx = dx / (dist || 1), nz = dz / (dist || 1);
      const overlap = minDist - dist;
      this.p.x -= nx * overlap * 0.5; this.p.z -= nz * overlap * 0.5;
      this.e.x += nx * overlap * 0.5; this.e.z += nz * overlap * 0.5;

      const rvx = this.e.vx - this.p.vx, rvz = this.e.vz - this.p.vz;
      const impact = Math.max(6, Math.abs(rvx * nx + rvz * nz));
      const pDash = this.p.dashActive > 0 ? 1.85 : 1.0;
      const eDash = this.e.dashActive > 0 ? 1.85 : 1.0;

      const push = 10 + impact * 0.58;
      this.p.vx -= nx * push * eDash * (this.e.stats.weight / (this.p.stats.weight + 8));
      this.p.vz -= nz * push * eDash * (this.e.stats.weight / (this.p.stats.weight + 8));
      this.e.vx += nx * push * pDash * (this.p.stats.weight / (this.e.stats.weight + 8));
      this.e.vz += nz * push * pDash * (this.p.stats.weight / (this.e.stats.weight + 8));

      const pAtk = (6.5 + impact * 0.22 + this.p.stats.atk * 0.14) * pDash;
      const eAtk = (6.5 + impact * 0.22 + this.e.stats.atk * 0.14) * eDash;
      this._applyDamage(this.e, this.p, pAtk, pAtk * 0.62, 0, 0);
      this._applyDamage(this.p, this.e, eAtk, eAtk * 0.62, 0, 0);

      this.clashCombo++;
      this.comboTimer = 3.2;
      const comboBonus = 1 + Math.min(4, this.clashCombo - 1) * 0.2;
      this.p.energy = Math.min(100, this.p.energy + 4 * (comboBonus - 1));
      this.e.energy = Math.min(100, this.e.energy + 2 * (comboBonus - 1));

      this.audio?.playClash(Math.min(1, impact / 22), this.clashCombo);
      const mx = (this.p.x + this.e.x) * 0.5;
      const my = (this.p.y + this.e.y) * 0.5 + 0.5;
      const mz = (this.p.z + this.e.z) * 0.5;
      if (impact > 11 || pDash > 1 || eDash > 1) {
        this.hitStop = 0.045;
        this.shake = Math.min(0.65, 0.25 + impact * 0.02);
        this.opts.onImpactPulse?.(Math.min(1, impact / 22));
        this.gamepad?.rumble(0.75, 0.55, 130);
        this.opts.onFloatText?.({ x: mx, y: my, z: mz }, this.clashCombo >= 2 ? `${this.clashCombo}x KOMBO!` : 'KRİTİK!', '#fef08a');
        for (let i = 0; i < 18; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 6 + Math.random() * 14;
          this._emitGrain(mx, my, mz, Math.cos(a) * sp, 3 + Math.random() * 9, Math.sin(a) * sp, 0.72 + Math.random() * 0.6, i % 2 === 0 ? '#fff4b8' : '#ffae42', 0.42);
        }
        this._spawnRingWave(mx, my, mz, '#ffe58f', 5.2);
      }
    }
  }

  _endRound(winner, reason) {
    if (this.phase !== 'fighting') return;
    this.phase = 'roundEnd';
    this.phaseTimer = 2.4;
    this.slowMoTimer = 1.15;
    this.audio?.playKoExplosion?.();
    const loser = winner === 'player' ? this.e : this.p;
    this.koFocusPos = { x: loser.x, y: loser.y + 0.8, z: loser.z };
    this._flashSpeedlines(900);
    this.opts.onImpactPulse?.(1.0);
    this.gamepad?.rumble(1.0, 0.85, 320);
    for (let i = 0; i < 28; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 5 + Math.random() * 16;
      this._emitGrain(loser.x, loser.y + 0.5, loser.z, Math.cos(a) * sp, 4 + Math.random() * 11, Math.sin(a) * sp, 0.85 + Math.random() * 0.85, i % 2 === 0 ? '#fff7cc' : loser.spirit.primaryColor, 0.85);
    }
    this._spawnRingWave(loser.x, loser.y + 0.3, loser.z, '#fde047', 10.5);
    if (winner === 'player') this.pWins++;
    else this.eWins++;
    this.opts.onCallout?.(`${winner === 'player' ? 'RAUNT SENİN!' : 'RAKİP KAZANDI'}\n${reason}`, 1900);
    this.opts.onRoundEnd?.(winner, reason);
  }

  _updateCamera(dt) {
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.2);
    const shakeScale = window.__topacSettings?.screenShake ?? 1.0;
    const sx = (Math.random() - 0.5) * this.shake * shakeScale;
    const sy = (Math.random() - 0.5) * this.shake * shakeScale;

    let targetPos, lookAtPos;
    let targetFov = this.baseFov || 58;

    if (this.phase === 'roundEnd' && this.koFocusPos) {
      const sw = this.elapsed * 1.4;
      targetPos = new THREE.Vector3(this.koFocusPos.x + Math.cos(sw) * 6.8, this.koFocusPos.y + 2.8, this.koFocusPos.z + Math.sin(sw) * 6.8);
      lookAtPos = new THREE.Vector3(this.koFocusPos.x, this.koFocusPos.y, this.koFocusPos.z);
      targetFov = 46;
    } else if (this.phase === 'countdown' || this.phase === 'launch') {
      // Dramatic over-the-shoulder face-to-face standoff framing BOTH players across the sunken pool!
      const py = this.arena.getHeight(0, 24.5) + 0.36;
      targetPos = new THREE.Vector3(3.4 + sx, py + 2.4 + sy, 29.8);
      lookAtPos = new THREE.Vector3(0, py + 0.3, -12.0);
      targetFov = 50;
    } else if (this.phase === 'flight') {
      // Swoop down with the launching Topaç into the sunken pool!
      targetPos = new THREE.Vector3(this.p.x + 2.2, this.p.y + 3.2, this.p.z + 7.2);
      lookAtPos = new THREE.Vector3(0, this.arena.getHeight(0, 0) + 0.8, 0);
      targetFov = 64;
    } else {
      // True TPS (Third-Person behind the Topaç) Camera!
      if (this.camLockOn && !this.dragging && !this.keys['ArrowLeft'] && !this.keys['ArrowRight']) {
        const dx = this.e.x - this.p.x;
        const dz = this.e.z - this.p.z;
        const desiredYaw = Math.atan2(-dx, -dz);
        let diff = ((desiredYaw - this.camYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (diff < -Math.PI) diff += Math.PI * 2;
        this.camYaw += diff * Math.min(1, dt * 4.5);
      }

      const dist = 7.8;
      const height = 3.1;
      const cx = this.p.x + Math.sin(this.camYaw) * dist;
      const cz = this.p.z + Math.cos(this.camYaw) * dist;
      const minCamY = this.arena.getHeight(cx, cz) + 1.5;
      const cy = Math.max(minCamY, this.p.y + height);

      targetPos = new THREE.Vector3(cx + sx, cy + sy, cz);
      lookAtPos = new THREE.Vector3(
        this.p.x - Math.sin(this.camYaw) * 5.2,
        this.p.y + 0.55,
        this.p.z - Math.cos(this.camYaw) * 5.2
      );
      if (this.p.dashActive > 0) targetFov = 68;
    }

    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 8);
    this.camera.updateProjectionMatrix();
    this.camera.position.lerp(targetPos, Math.min(1, dt * 7.5));
    this.camera.lookAt(lookAtPos);
  }

  _collectBuffs(f) {
    const list = [];
    if (f.atkBuff > 0) list.push({ id: 'atk', label: 'ATK+', cls: 'buff-atk', rem: f.atkBuff });
    if (f.armorBuff > 0) list.push({ id: 'armor', label: 'ZIRH', cls: 'buff-armor', rem: f.armorBuff });
    if (f.reflectBuff > 0) list.push({ id: 'reflect', label: 'YANSIT', cls: 'buff-reflect', rem: f.reflectBuff });
    if (f.slowDebuff > 0) list.push({ id: 'slow', label: 'YAVAŞ', cls: 'debuff-slow', rem: f.slowDebuff });
    if (f.poisonDebuff > 0) list.push({ id: 'poison', label: 'ZEHİR', cls: 'debuff-poison', rem: f.poisonDebuff });
    return list;
  }

  getHudState() {
    const radarHazards = (this.arena.hazards || []).map(h => ({
      type: h.type, x: h.x, z: h.z, r: h.r, active: Boolean(h.active),
    }));
    if (this.lightningTarget) {
      radarHazards.push({ type: 'lightning', x: this.lightningTarget.x, z: this.lightningTarget.z, r: 3.0, active: true });
    }
    const radarBoosters = (this.arena.boosters || []).map(b => ({
      x: b.x, z: b.z, r: b.r, dirX: b.dirX, dirZ: b.dirZ,
    }));
    const radarOrb = this.orbMesh && this.orbPos ? { x: this.orbPos.x, z: this.orbPos.z } : null;

    return {
      phase: this.phase,
      round: this.round,
      timer: this.roundTime,
      pWins: this.pWins,
      eWins: this.eWins,
      launchNeedle: this.launchNeedle,
      launchResult: this.launchResultTimer > 0 ? this.launchResult : '',
      launchResultKind: this.launchResultTimer > 0 ? this.launchResultKind : '',
      clashCombo: this.clashCombo,
      hazardAlert: this.hazardAlert || this.surfaceLabel,
      arenaName: this.arena.cfg.name,
      pPos: { x: this.p.x, z: this.p.z },
      ePos: { x: this.e.x, z: this.e.z },
      camYaw: this.camYaw,
      pBuffs: this._collectBuffs(this.p),
      eBuffs: this._collectBuffs(this.e),
      radarRadius: STADIUM_RADIUS,
      basinRadius: BASIN_RADIUS,
      radarHazards,
      radarBoosters,
      radarOrb,
      p: {
        name: this.opts.playerName, spirit: this.pSpirit,
        rpm: this.p.rpm, maxRpm: this.p.maxRpm,
        hp: this.p.hp, maxHp: this.p.maxHp,
        energy: this.p.energy,
        dashCd: this.p.dashCd, qCd: this.p.qCd, eCd: this.p.eCd,
      },
      e: {
        name: this.opts.enemyName, spirit: this.eSpirit,
        rpm: this.e.rpm, maxRpm: this.e.maxRpm,
        hp: this.e.hp, maxHp: this.e.maxHp,
        energy: this.e.energy,
      }
    };
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('mouseup', this._onMouseUp);
    this.gamepad?.destroy();
    this.touchControls?.destroy();
    this.arena.trail.dispose();
    this.audio?.stopSpinHum();
  }
}
