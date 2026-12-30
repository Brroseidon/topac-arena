const _chipCache = {};

function _updateChipImg(id, spiritId, fallbackId) {
  const el = document.getElementById(id);
  if (!el) return;
  const src = `./assets/art/spirit_${spiritId || fallbackId}.svg`;
  if (_chipCache[id] !== src) {
    _chipCache[id] = src;
    el.src = src;
  }
}

export function updateBattleHud(h) {
  document.getElementById('bt-p-name').textContent = h.p.name;
  document.getElementById('bt-e-name').textContent = h.e.name;
  document.getElementById('bt-p-spirit').textContent = h.p.spirit.name.toUpperCase();
  document.getElementById('bt-e-spirit').textContent = h.e.spirit.name.toUpperCase();
  _updateChipImg('bt-p-chip', h.p.spirit?.id, 'bozkurt');
  _updateChipImg('bt-e-chip', h.e.spirit?.id, 'erlik');
  document.getElementById('bt-arena-name').textContent = h.arenaName.toUpperCase();
  document.getElementById('bt-round-label').textContent = `RAUNT ${h.round}`;

  const mins = Math.floor(h.timer / 60);
  const secs = Math.floor(h.timer % 60);
  document.getElementById('bt-timer').textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const pRpm = Math.round((h.p.rpm / h.p.maxRpm) * 100);
  const eRpm = Math.round((h.e.rpm / h.e.maxRpm) * 100);
  document.getElementById('bt-p-rpm').style.width = `${Math.min(100, pRpm)}%`;
  document.getElementById('bt-p-rpm-txt').textContent = `${pRpm}% RPM`;
  document.getElementById('bt-e-rpm').style.width = `${Math.min(100, eRpm)}%`;
  document.getElementById('bt-e-rpm-txt').textContent = `${eRpm}% RPM`;

  document.getElementById('bt-p-hp').style.width = `${Math.max(0, (h.p.hp / h.p.maxHp) * 100)}%`;
  document.getElementById('bt-e-hp').style.width = `${Math.max(0, (h.e.hp / h.e.maxHp) * 100)}%`;

  document.getElementById('bt-p-energy').style.width = `${h.p.energy}%`;
  document.getElementById('bt-p-energy-txt').textContent = `RUH %${Math.floor(h.p.energy)}`;
  document.getElementById('bt-e-energy').style.width = `${h.e.energy}%`;
  document.getElementById('bt-e-energy-txt').textContent = `RUH %${Math.floor(h.e.energy)}`;

  document.getElementById('bt-p-pips').innerHTML = [0, 1].map(i => `<span class="pip${i < h.pWins ? ' won' : ''}"></span>`).join('');
  document.getElementById('bt-e-pips').innerHTML = [0, 1].map(i => `<span class="pip${i < h.eWins ? ' won' : ''}"></span>`).join('');

  _updateBuffStrip('bt-p-buffs', h.pBuffs);
  _updateBuffStrip('bt-e-buffs', h.eBuffs);

  const hz = document.getElementById('bt-hazard-alert');
  if (h.hazardAlert) {
    hz.classList.remove('hidden'); hz.textContent = h.hazardAlert;
  } else {
    hz.classList.add('hidden'); hz.textContent = '';
  }

  // Clash Combo Badge
  const comboEl = document.getElementById('bt-combo-badge');
  if (comboEl) {
    if ((h.clashCombo || 0) >= 2) {
      comboEl.textContent = `${h.clashCombo}x ÇARPIŞMA KOMBO!`;
      comboEl.classList.remove('hidden');
    } else {
      comboEl.classList.add('hidden');
    }
  }

  // Launch timing bar & post-launch rating banner
  const launchEl = document.getElementById('bt-launch-ui');
  const launchResEl = document.getElementById('bt-launch-result');
  if (h.phase === 'launch') {
    launchEl.classList.remove('hidden', 'result-only');
    document.getElementById('bt-launch-needle').style.left = `${h.launchNeedle * 100}%`;
    if (launchResEl) {
      launchResEl.textContent = h.launchResult || '';
      launchResEl.className = 'launch-result' + (h.launchResultKind ? ` ${h.launchResultKind}` : '');
    }
  } else if (h.launchResult) {
    launchEl.classList.remove('hidden');
    launchEl.classList.add('result-only');
    if (launchResEl) {
      launchResEl.textContent = h.launchResult;
      launchResEl.className = 'launch-result' + (h.launchResultKind ? ` ${h.launchResultKind}` : '');
    }
  } else {
    launchEl.classList.add('hidden');
    launchEl.classList.remove('result-only');
    if (launchResEl) {
      launchResEl.textContent = '';
      launchResEl.className = 'launch-result';
    }
  }

  // Live Tactical Arena Mini-Radar
  _drawRadar(h);

  // Skills
  document.getElementById('sk-q-name').textContent = h.p.spirit.skills.q.short;
  document.getElementById('sk-e-name').textContent = h.p.spirit.skills.e.short;
  document.getElementById('sk-r-name').textContent = h.p.spirit.skills.r.short;

  _updateSlot('sk-dash', h.p.dashCd, 1.8);
  _updateSlot('sk-q', h.p.qCd, h.p.spirit.skills.q.cd);
  _updateSlot('sk-e', h.p.eCd, h.p.spirit.skills.e.cd);

  const rSlot = document.getElementById('sk-r');
  rSlot.classList.toggle('ready', h.p.energy >= 100);
  rSlot.querySelector('.sk-cd').style.height = `${Math.max(0, 100 - h.p.energy)}%`;
  rSlot.querySelector('.sk-cd-txt').textContent = h.p.energy >= 100 ? 'HAZIR!' : `%${Math.floor(h.p.energy)}`;
}

const _buffCache = {};

function _updateBuffStrip(id, buffs) {
  const el = document.getElementById(id);
  if (!el) return;
  const list = Array.isArray(buffs) ? buffs : [];
  const html = list.map(b => {
    if (typeof b === 'string') {
      const cls = b === 'ATK+' ? 'buff-atk' : b === 'ZIRH' ? 'buff-armor' : b === 'YANSIT' ? 'buff-reflect' : b === 'YAVAŞ' ? 'debuff-slow' : 'debuff-poison';
      return `<span class="buff-pill ${cls}">${b}</span>`;
    }
    const cls = b.cls || 'buff-atk';
    const rem = typeof b.rem === 'number' && b.rem > 0 ? ` ${b.rem.toFixed(1)}s` : '';
    return `<span class="buff-pill ${cls}">${b.label}${rem}</span>`;
  }).join('');
  if (_buffCache[id] !== html) {
    _buffCache[id] = html;
    el.innerHTML = html;
  }
}

function _drawRadar(h) {
  const canvas = document.getElementById('bt-radar');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const ht = canvas.height;
  const cx = w * 0.5;
  const cy = ht * 0.5;
  const outerArenaR = h.radarRadius || 46;
  const basinArenaR = h.basinRadius || 22;
  const drawR = Math.min(cx, cy) - 5;
  const scale = drawR / outerArenaR;
  const basinR = basinArenaR * scale;

  ctx.clearRect(0, 0, w, ht);

  // Subtle radar backdrop & crosshairs
  ctx.beginPath();
  ctx.arc(cx, cy, drawR, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10, 18, 32, 0.72)';
  ctx.fill();

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - drawR, cy);
  ctx.lineTo(cx + drawR, cy);
  ctx.moveTo(cx, cy - drawR);
  ctx.lineTo(cx, cy + drawR);
  ctx.stroke();

  // Sunken central pool (R=22m)
  ctx.beginPath();
  ctx.arc(cx, cy, basinR, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(46, 230, 214, 0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(46, 230, 214, 0.34)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Outer stadium boundary (R=46m)
  ctx.beginPath();
  ctx.arc(cx, cy, drawR, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(212, 168, 75, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Arena hazards (steam, lava, lightning telegraph)
  const hazards = h.radarHazards || [];
  for (const hz of hazards) {
    const hx = cx + hz.x * scale;
    const hy = cy + hz.z * scale;
    const hr = Math.max(3, (hz.r || 2.5) * scale);
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    if (hz.type === 'lava') {
      ctx.fillStyle = 'rgba(255, 109, 0, 0.45)';
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
    } else if (hz.type === 'lightning') {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.28)';
      ctx.strokeStyle = '#fde047';
    } else {
      ctx.fillStyle = hz.active ? 'rgba(217, 249, 240, 0.55)' : 'rgba(148, 163, 184, 0.22)';
      ctx.strokeStyle = hz.active ? 'rgba(224, 242, 254, 0.95)' : 'rgba(148, 163, 184, 0.5)';
    }
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Boost strips
  const boosters = h.radarBoosters || [];
  for (const bo of boosters) {
    const bx = cx + bo.x * scale;
    const by = cy + bo.z * scale;
    const ang = Math.atan2(bo.dirZ || 0, bo.dirX || 1);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(0, 229, 255, 0.78)';
    ctx.fillRect(-4.5, -2, 9, 4);
    ctx.restore();
  }

  // Energy orb
  if (h.radarOrb) {
    const ox = cx + h.radarOrb.x * scale;
    const oy = cy + h.radarOrb.z * scale;
    const pulse = 3.2 + Math.sin(performance.now() * 0.008) * 0.9;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#38d39f';
    ctx.strokeStyle = '#ecfdf5';
    ctx.lineWidth = 0.8;
    ctx.fillRect(-pulse * 0.65, -pulse * 0.65, pulse * 1.3, pulse * 1.3);
    ctx.strokeRect(-pulse * 0.65, -pulse * 0.65, pulse * 1.3, pulse * 1.3);
    ctx.restore();
  }

  // Helper to clamp dots neatly inside the radar rim
  const toRadar = pos => {
    let dx = (pos?.x || 0) * scale;
    let dy = (pos?.z || 0) * scale;
    const d = Math.hypot(dx, dy);
    const maxD = drawR - 2;
    if (d > maxD) {
      dx = (dx / d) * maxD;
      dy = (dy / d) * maxD;
    }
    return [cx + dx, cy + dy];
  };

  // Enemy Topaç (crimson dot)
  if (h.ePos) {
    const [ex, ey] = toRadar(h.ePos);
    ctx.beginPath();
    ctx.arc(ex, ey, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#e84855';
    ctx.fill();
    ctx.strokeStyle = '#120f1a';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Player Topaç (turquoise dot + facing arrow from camYaw)
  if (h.pPos) {
    const [px, py] = toRadar(h.pPos);
    const yaw = h.camYaw || 0;
    const fx = -Math.sin(yaw);
    const fy = -Math.cos(yaw);
    const ang = Math.atan2(fy, fx);

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(9.5, 0);
    ctx.lineTo(3.0, -4.0);
    ctx.lineTo(4.2, 0);
    ctx.lineTo(3.0, 4.0);
    ctx.closePath();
    ctx.fillStyle = '#7ef9ee';
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(px, py, 4.4, 0, Math.PI * 2);
    ctx.fillStyle = '#2ee6d6';
    ctx.fill();
    ctx.strokeStyle = '#07131a';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}

function _updateSlot(id, cd, maxCd) {
  const el = document.getElementById(id);
  const pct = maxCd > 0 ? Math.min(100, (cd / maxCd) * 100) : 0;
  el.querySelector('.sk-cd').style.height = `${pct}%`;
  el.querySelector('.sk-cd-txt').textContent = cd > 0.05 ? `${cd.toFixed(1)}s` : 'HAZIR';
}

export function showToast(text) {
  const cont = document.getElementById('toast-container');
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = text;
  cont.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}
