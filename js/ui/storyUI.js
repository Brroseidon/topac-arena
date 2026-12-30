import { ARENAS } from '../data/arenas.js';
import { CHAPTERS, SIDE_QUESTS, LORE_TABLETS, TOURNAMENTS } from '../data/story.js';
import { SPIRITS } from '../data/spirits.js';
import { createBracket, getPlayerNextMatch, getParticipantName } from '../gameplay/tournament.js';

const SPEAKER_PORTRAITS = {
  'USTA DEMİR': './assets/art/portrait_demir.svg',
  'KAYA': './assets/art/portrait_kaya.svg',
  'KARA HAN': './assets/art/portrait_karahan.svg',
  'KAYRA ELÇİSİ': './assets/art/portrait_kayra.svg',
  'BOZKURT': './assets/art/spirit_bozkurt.svg',
  'TULPAR': './assets/art/spirit_tulpar.svg',
  'UMAY': './assets/art/spirit_umay.svg',
  'ŞAHMERAN': './assets/art/spirit_sahmeran.svg',
  'TEPEGÖZ': './assets/art/spirit_tepegoz.svg',
  'ÜLGEN': './assets/art/spirit_ulgen.svg',
  'ERLİK': './assets/art/spirit_erlik.svg',
  'KAYRA HAN': './assets/art/spirit_kayra.svg',
};

export function playDialogue(lines, onDone) {
  if (!lines || !lines.length) { onDone?.(); return; }
  const ui = document.getElementById('dialogue-ui');
  const sp = document.getElementById('dlg-speaker');
  const tt = document.getElementById('dlg-title');
  const tx = document.getElementById('dlg-text');
  const port = document.getElementById('dlg-portrait');
  const nextBtn = document.getElementById('dlg-next');
  ui.classList.remove('hidden');
  document.getElementById('letterbox-top').classList.remove('hidden');
  document.getElementById('letterbox-bottom').classList.remove('hidden');

  let idx = 0;
  const show = () => {
    const l = lines[idx];
    sp.textContent = l.speaker;
    tt.textContent = l.title || '';
    tx.textContent = l.text;
    if (port) {
      const pSrc = SPEAKER_PORTRAITS[(l.speaker || '').toUpperCase()];
      if (pSrc) {
        port.src = pSrc;
        port.classList.remove('hidden');
      } else {
        port.classList.add('hidden');
      }
    }
  };
  const advance = () => {
    idx++;
    if (idx >= lines.length) {
      ui.classList.add('hidden');
      document.getElementById('letterbox-top').classList.add('hidden');
      document.getElementById('letterbox-bottom').classList.add('hidden');
      window.removeEventListener('keydown', keyFn);
      onDone?.();
    } else show();
  };
  const keyFn = e => {
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); advance(); }
  };
  window.addEventListener('keydown', keyFn);
  nextBtn.onclick = advance;
  show();
}

export function showChapterCard(chapter) {
  const el = document.getElementById('chapter-card');
  document.getElementById('ccard-num').textContent = chapter.roman;
  document.getElementById('ccard-title').textContent = chapter.title;
  document.getElementById('ccard-sub').textContent = chapter.subtitle;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 2600);
}

export function renderArenaMap(state, callbacks) {
  const grid = document.getElementById('arena-grid');
  grid.innerHTML = '';
  for (const a of ARENAS) {
    const card = document.createElement('div');
    card.className = 'arena-card';
    card.innerHTML = `
      <div class="arena-swatch" style="background:linear-gradient(135deg, ${a.palette[0]}, ${a.palette[1]})">${a.short}</div>
      <h4>${a.name}</h4>
      <p>${a.desc}</p>
      <div class="a-btns">
        <button class="btn-primary compact full" data-fight="${a.id}">Bu Arenada Savaş</button>
      </div>
    `;
    card.querySelector('[data-fight]').onclick = () => {
      document.getElementById('map-ui').classList.add('hidden');
      callbacks.onQuickArena?.(a.id);
    };
    grid.appendChild(card);
  }
}

export function renderTournamentUI(state, activeId, callbacks) {
  const tabs = document.getElementById('trn-tabs');
  const body = document.getElementById('trn-body');
  tabs.innerHTML = '';

  const selId = activeId || TOURNAMENTS[0].id;
  for (const t of TOURNAMENTS) {
    const b = document.createElement('button');
    b.className = 'ws-tab' + (t.id === selId ? ' active' : '');
    const won = state.wonTournaments.includes(t.id);
    b.textContent = `${t.name}${won ? ' 🏆' : ''}`;
    b.onclick = () => renderTournamentUI(state, t.id, callbacks);
    tabs.appendChild(b);
  }

  if (!state.brackets[selId]) {
    state.brackets[selId] = createBracket(selId);
  }
  const br = state.brackets[selId];
  const next = getPlayerNextMatch(br);

  const renderMatch = m => `
    <div class="match-box${next && next.match === m ? ' active' : ''}">
      <div class="m-row${m.winner && m.winner === m.a ? ' winner' : ''}"><span>${getParticipantName(m.a, state.playerName)}</span><span>${m.winner === m.a ? '✓' : ''}</span></div>
      <div class="m-row${m.winner && m.winner === m.b ? ' winner' : ''}"><span>${getParticipantName(m.b, state.playerName)}</span><span>${m.winner === m.b ? '✓' : ''}</span></div>
    </div>
  `;

  body.innerHTML = `
    <div class="trn-bracket">
      <div class="trn-col"><h4>ÇEYREK FİNAL</h4>${br.qf.map(renderMatch).join('')}</div>
      <div class="trn-col"><h4>YARI FİNAL</h4>${br.sf.map(renderMatch).join('')}</div>
      <div class="trn-col"><h4>FİNAL</h4>${br.final.map(renderMatch).join('')}</div>
    </div>
    <div style="display:flex; gap:10px; justify-content:flex-end; margin-top:12px;">
      <button id="trn-reset-btn" class="btn-ghost compact">Şemayı Sıfırla</button>
      ${next ? `<button id="trn-play-btn" class="btn-primary compact">Sonraki Maça Çık (${getParticipantName(next.oppId, state.playerName)})</button>` : `<span class="reward-chip">${br.champion === 'PLAYER' ? '🏆 ŞAMPİYON OLDUN!' : 'Turnuva Tamamlandı'}</span>`}
    </div>
  `;

  document.getElementById('trn-reset-btn').onclick = () => {
    state.brackets[selId] = createBracket(selId);
    renderTournamentUI(state, selId, callbacks);
  };
  const playBtn = document.getElementById('trn-play-btn');
  if (playBtn) {
    playBtn.onclick = () => {
      document.getElementById('tournament-ui').classList.add('hidden');
      callbacks.onPlayMatch?.(br, next);
    };
  }
}

export function renderJournalUI(state, tab = 'main', callbacks = {}) {
  document.querySelectorAll('#jrn-tabs .ws-tab').forEach(b => {
    b.classList.toggle('active', b.dataset.jtab === tab);
    b.onclick = () => renderJournalUI(state, b.dataset.jtab, callbacks);
  });

  const body = document.getElementById('jrn-body');
  if (tab === 'main') {
    body.innerHTML = `<div class="jrn-list">${CHAPTERS.map((ch, idx) => {
      const done = idx < state.storyChapter;
      const cur = idx === state.storyChapter;
      return `<div class="jrn-card${done ? ' done' : cur ? ' current' : ''}">
        <h4>${ch.roman}: ${ch.title} ${done ? '✓' : ''}</h4>
        <p>${ch.subtitle}</p>
        ${ch.steps.map((s, si) => `<p style="margin-top:4px; opacity:${idx < state.storyChapter || si < state.storyStep ? 0.55 : 1}">${idx < state.storyChapter || si < state.storyStep ? '☑' : '☐'} ${s.title}</p>`).join('')}
      </div>`;
    }).join('')}</div>`;
  } else if (tab === 'side') {
    const maxLvl = Math.max(1, ...(state.loadouts || []).map(l => l.upgradeLevel || 1));
    const progressOf = q => {
      if (q.type === 'lore') return state.collectedLore?.length || 0;
      if (q.type === 'upgrade_lvl') return maxLvl;
      if (q.type === 'wins') return state.wins || 0;
      if (q.type === 'spirit_count') return (state.unlockedSpirits || []).filter(id => id !== 'none').length;
      if (q.type === 'capture_any') return state.capturedSpiritsCount || 0;
      if (q.type === 'online_match') return state.onlineMatches || 0;
      if (q.type === 'shop_buy') return state.shopBuys || 0;
      return 0;
    };
    body.innerHTML = `<div class="jrn-list">${SIDE_QUESTS.map(q => {
      const done = state.completedSideQuests.includes(q.id);
      const cur = Math.min(q.targetCount, progressOf(q));
      return `<div class="jrn-card${done ? ' done' : ''}">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <h4>${q.name} ${done ? '✓' : ''}</h4>
          <span class="q-tag">${done ? 'TAMAM' : `${cur} / ${q.targetCount}`}</span>
        </div>
        <p>${q.desc}</p>
        <p style="margin-top:6px; color:#f4d27d; font-size:11px;">Ödül: ${q.reward.gold || 0} Altın ${q.reward.ore ? `+ ${q.reward.ore} Demir` : ''} ${q.reward.shards ? `+ ${q.reward.shards} Parça` : ''}</p>
      </div>`;
    }).join('')}</div>`;
  } else if (tab === 'spirits') {
    const challengeable = new Set(['tepegoz', 'sahmeran', 'ulgen', 'erlik', 'kayra']);
    body.innerHTML = `<div class="jrn-list">${SPIRITS.map(s => {
      const own = state.unlockedSpirits.includes(s.id);
      const canFight = !own && challengeable.has(s.id);
      return `<div class="jrn-card${own ? ' done' : ''}">
        <div class="art-row">
          <img class="art-thumb" src="./assets/art/spirit_${s.id}.svg" alt="${s.name}" />
          <div>
            <h4>${s.name} — ${s.role} ${own ? '✓' : '🔒'}</h4>
            <p>${own ? s.lore : s.unlockHint}</p>
          </div>
        </div>
        <p style="margin-top:6px; color:#2ee6d6; font-size:11px;">Q: ${s.skills.q.name} • E: ${s.skills.e.name} • R: ${s.skills.r.name}</p>
        ${canFight ? `<button class="btn-secondary compact full" style="margin-top:8px;" data-challenge-spirit="${s.id}">Ruhla Yüzleş</button>` : ''}
      </div>`;
    }).join('')}</div>`;
    body.querySelectorAll('[data-challenge-spirit]').forEach(btn => {
      btn.onclick = () => {
        document.getElementById('journal-ui').classList.add('hidden');
        callbacks?.onChallengeSpirit?.(btn.dataset.challengeSpirit);
      };
    });
  } else {
    body.innerHTML = `<div class="jrn-list">${LORE_TABLETS.map(lt => {
      const found = state.collectedLore.includes(lt.id);
      return `<div class="jrn-card${found ? ' done' : ''}">
        <h4>${found ? lt.title : 'Keşfedilmemiş Yazıt'}</h4>
        <p>${found ? lt.text : 'Bu kadim Orhun yazıtını menüden inceleyip ödül kazan.'}</p>
        ${found ? '' : `<button class="btn-primary compact full" style="margin-top:8px;" data-read-lore="${lt.id}">Yazıtı İncele (+50 XP / +2 Parça)</button>`}
      </div>`;
    }).join('')}</div>`;
    body.querySelectorAll('[data-read-lore]').forEach(btn => {
      btn.onclick = () => {
        const lt = LORE_TABLETS.find(x => x.id === btn.dataset.readLore);
        if (!lt) return;
        callbacks?.onReadLore?.(lt);
        renderJournalUI(state, 'lore', callbacks);
      };
    });
  }
}
