import * as THREE from 'three';
import { buildTopac } from '../models/topacBuilder.js';
import { ATTACK_RINGS, WEIGHT_DISKS, SPIN_TIPS, METAL_FINISHES, computeTopacStats, getUpgradeCost } from '../data/parts.js';
import { SPIRITS, SPIRIT_MAP } from '../data/spirits.js';

export class WorkshopController {
  constructor(state, callbacks) {
    this.state = state;
    this.cb = callbacks; // { onClose, onSave, onTestBattle, onToast, onUpgraded }

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0c111d');
    this.scene.fog = new THREE.FogExp2('#0c111d', 0.045);
    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 80);
    this.camera.position.set(0, 3.8, 7.6);
    this.camera.lookAt(0, 0.35, 0);

    const hemi = new THREE.HemisphereLight('#ffe9c2', '#172554', 1.1);
    this.scene.add(hemi);
    const key = new THREE.DirectionalLight('#ffffff', 2.4);
    key.position.set(4, 7, 5);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight('#2ee6d6', 1.3);
    rim.position.set(-4, 2, -4);
    this.scene.add(rim);

    // Forged Anvil Pedestal
    const anvil = new THREE.Mesh(
      new THREE.CylinderGeometry(1.65, 1.9, 0.4, 32),
      new THREE.MeshStandardMaterial({ color: '#1e2433', metalness: 0.8, roughness: 0.35 })
    );
    anvil.position.y = -0.42;
    this.scene.add(anvil);

    this.currentTab = 'ring';
    this.exploded = false;
    this.spinTest = false;
    this.topacMesh = null;

    this._bindUI();
    this.refresh();
  }

  getActiveLoadout() {
    return this.state.loadouts[this.state.activeLoadout];
  }

  rebuildModel() {
    if (this.topacMesh) this.scene.remove(this.topacMesh);
    this.topacMesh = buildTopac(this.getActiveLoadout());
    this.topacMesh.scale.setScalar(1.0);
    this.topacMesh.position.y = 0.3;
    this.topacMesh.userData.setExploded(this.exploded);
    this.scene.add(this.topacMesh);
  }

  _bindUI() {
    document.getElementById('ws-close').onclick = () => this.cb.onClose?.();
    document.getElementById('ws-battle-test').onclick = () => this.cb.onTestBattle?.();

    const expBtn = document.getElementById('ws-explode');
    expBtn.onclick = () => {
      this.exploded = !this.exploded;
      expBtn.classList.toggle('active', this.exploded);
      this.topacMesh?.userData.setExploded(this.exploded);
    };
    const spBtn = document.getElementById('ws-spin-test');
    spBtn.onclick = () => {
      this.spinTest = !this.spinTest;
      spBtn.classList.toggle('active', this.spinTest);
    };

    document.querySelectorAll('.loadout-btn').forEach(btn => {
      btn.onclick = () => {
        this.state.activeLoadout = Number(btn.dataset.slot);
        document.querySelectorAll('.loadout-btn').forEach(b => b.classList.toggle('active', b === btn));
        this.cb.onSave?.();
        this.refresh();
      };
    });

    document.querySelectorAll('.ws-tab').forEach(tab => {
      tab.onclick = () => {
        this.currentTab = tab.dataset.tab;
        document.querySelectorAll('.ws-tab').forEach(t => t.classList.toggle('active', t === tab));
        this.renderList();
      };
    });

    document.getElementById('ws-upgrade-btn').onclick = () => {
      const l = this.getActiveLoadout();
      if ((l.upgradeLevel || 1) >= 10) return;
      const cost = getUpgradeCost(l.upgradeLevel || 1);
      if (this.state.gold < cost.gold || this.state.ore < cost.ore || this.state.shards < cost.shards) {
        this.cb.onToast?.('Yetersiz kaynak! Görev ve maçlardan kaynak topla.');
        return;
      }
      this.state.gold -= cost.gold;
      this.state.ore -= cost.ore;
      this.state.shards -= cost.shards;
      l.upgradeLevel = (l.upgradeLevel || 1) + 1;
      this.cb.onToast?.(`Topaç Sv. ${l.upgradeLevel} seviyesine yükseldi!`);
      this.cb.onUpgraded?.(l.upgradeLevel);
      this.cb.onSave?.();
      this.refresh();
    };
  }

  refresh() {
    this.rebuildModel();
    this.renderResources();
    this.renderList();
    this.renderStats();
  }

  renderResources() {
    document.getElementById('ws-resources').innerHTML = `
      <span>◈ Altın: <b>${this.state.gold}</b></span>
      <span>⬡ Demir: <b>${this.state.ore}</b></span>
      <span>✦ Parça: <b>${this.state.shards}</b></span>
    `;
  }

  renderList() {
    const el = document.getElementById('ws-part-list');
    el.innerHTML = '';
    const l = this.getActiveLoadout();

    if (this.currentTab === 'ring') {
      for (const r of ATTACK_RINGS) {
        const unlocked = r.unlock === 'free' || this.state.unlockedParts.includes(r.id);
        this._addPartCard(el, r.name, `SLD ${r.atk} • SVN ${r.def} • DYN ${r.sta}`, r.desc, l.ring === r.id, unlocked, () => {
          l.ring = r.id; this.cb.onSave?.(); this.refresh();
        });
      }
    } else if (this.currentTab === 'disk') {
      for (const d of WEIGHT_DISKS) {
        const unlocked = d.unlock === 'free' || this.state.unlockedParts.includes(d.id);
        this._addPartCard(el, d.name, `Ağırlık ${d.weight}g • SLD ${d.atk} • DYN ${d.sta}`, '', l.disk === d.id, unlocked, () => {
          l.disk = d.id; this.cb.onSave?.(); this.refresh();
        });
      }
    } else if (this.currentTab === 'tip') {
      for (const t of SPIN_TIPS) {
        const unlocked = t.unlock === 'free' || this.state.unlockedParts.includes(t.id);
        this._addPartCard(el, t.name, `Hız x${t.moveMult} • Zıplama x${t.jumpMult}`, t.desc, l.tip === t.id, unlocked, () => {
          l.tip = t.id; this.cb.onSave?.(); this.refresh();
        });
      }
    } else if (this.currentTab === 'spirit') {
      for (const s of SPIRITS) {
        const unlocked = this.state.unlockedSpirits.includes(s.id);
        this._addPartCard(el, `${s.name}`, s.role, unlocked ? s.title : `Kilitli: ${s.unlockHint}`, l.spirit === s.id, unlocked, () => {
          l.spirit = s.id;
          l.primaryColor = s.primaryColor;
          l.secondaryColor = s.secondaryColor;
          this.cb.onSave?.();
          this.refresh();
        }, `./assets/art/spirit_${s.id}.svg`);
      }
    } else if (this.currentTab === 'paint') {
      for (const f of METAL_FINISHES) {
        this._addPartCard(el, f.name, `Alaşım Kaplaması`, '', l.finish === f.id, true, () => {
          l.finish = f.id; this.cb.onSave?.(); this.refresh();
        });
      }
    }
  }

  _addPartCard(parent, title, meta, desc, active, unlocked, onPick, imgSrc = null) {
    const c = document.createElement('div');
    c.className = 'part-card' + (active ? ' active' : '') + (!unlocked ? ' locked' : '');
    const inner = `
      <div class="p-head"><span>${title}</span><span>${unlocked ? (active ? 'TAKILI' : '') : '🔒'}</span></div>
      <div class="p-meta">${meta}</div>
      ${desc ? `<div class="p-meta">${desc}</div>` : ''}
    `;
    c.innerHTML = imgSrc ? `<div class="art-row"><img class="art-thumb" src="${imgSrc}" alt="${title}" /><div style="flex:1;">${inner}</div></div>` : inner;
    if (unlocked) c.onclick = onPick;
    parent.appendChild(c);
  }

  renderStats() {
    const l = this.getActiveLoadout();
    const st = computeTopacStats(l, SPIRIT_MAP);
    const sp = SPIRIT_MAP[l.spirit] || SPIRIT_MAP.bozkurt;

    document.getElementById('ws-topac-name').textContent = `${sp.name.toUpperCase()} TOPACI`;
    document.getElementById('ws-spirit-role').textContent = `${sp.role} • Ağırlık: ${st.weight}g`;

    const bars = [
      ['Saldırı', st.atk, 100, '#e84855'],
      ['Savunma', st.def, 100, '#f59e0b'],
      ['Dayanıklılık', st.sta, 100, '#38d39f'],
      ['Hız', st.spd, 100, '#38bdf8'],
      ['Ruh Gücü', st.spi, 80, '#d4a84b'],
    ];
    document.getElementById('ws-stats').innerHTML = bars.map(([lbl, val, max, col]) => `
      <div class="stat-row">
        <div class="s-lbl"><span>${lbl}</span><b>${val}</b></div>
        <div class="stat-track"><div class="stat-fill" style="width:${Math.min(100, (val / max) * 100)}%; background:${col}"></div></div>
      </div>
    `).join('');

    document.getElementById('ws-spirit-skills').innerHTML = `
      <div class="sk-prev"><b>[Q]</b> ${sp.skills.q.name}: ${sp.skills.q.desc}</div>
      <div class="sk-prev"><b>[E]</b> ${sp.skills.e.name}: ${sp.skills.e.desc}</div>
      <div class="sk-prev"><b>[R]</b> ${sp.skills.r.name}: ${sp.skills.r.desc}</div>
    `;

    const lvl = l.upgradeLevel || 1;
    document.getElementById('ws-level-label').textContent = `Sv. ${lvl} / 10`;
    const cost = getUpgradeCost(lvl);
    const btn = document.getElementById('ws-upgrade-btn');
    if (lvl >= 10) {
      document.getElementById('ws-upgrade-cost').textContent = 'Maksimum seviyeye ulaşıldı!';
      btn.disabled = true;
    } else {
      document.getElementById('ws-upgrade-cost').innerHTML = `
        <span>◈ ${cost.gold}</span><span>⬡ ${cost.ore}</span><span>✦ ${cost.shards}</span>
      `;
      btn.disabled = false;
    }
  }

  update(dt) {
    if (!this.topacMesh) return;
    if (this.spinTest) {
      this.topacMesh.userData.updateSpin(dt, 1.0, 0.02);
    } else {
      this.topacMesh.rotation.y += dt * 0.65;
      this.topacMesh.userData.updateSpin(dt, 0.14, 0);
    }
  }
}
