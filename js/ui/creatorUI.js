import * as THREE from 'three';
import { buildCharacter } from '../models/characterBuilder.js';
import { SKIN_TONES, HAIR_STYLES, HAIR_COLORS, EYE_COLORS, OUTFITS, OUTFIT_PRIMARY, OUTFIT_ACCENT, EYEBROW_STYLES, NOSE_STYLES, MOUTH_STYLES, BEARD_STYLES, FACE_MARKS, HEADGEAR, LEG_STYLES, FOOT_STYLES, HAND_STYLES, VOICE_PACKS, VOICE_MAP } from '../data/cosmetics.js';
import { STARTER_SPIRITS } from '../data/spirits.js';

export class CreatorController {
  constructor(state, onConfirm, onBack) {
    this.state = state;
    this.onConfirm = onConfirm;
    this.onBack = onBack;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0c1424');
    this.scene.fog = new THREE.FogExp2('#0c1424', 0.04);
    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 80);
    this.camera.position.set(0, 1.48, 4.55);
    this.camera.lookAt(0, 1.12, 0);

    const hemi = new THREE.HemisphereLight('#fff6df', '#1e293b', 1.15);
    this.scene.add(hemi);
    const key = new THREE.DirectionalLight('#ffffff', 2.2);
    key.position.set(3, 5, 4);
    key.castShadow = true;
    this.scene.add(key);
    const rim = new THREE.DirectionalLight('#2ee6d6', 1.1);
    rim.position.set(-4, 3, -3);
    this.scene.add(rim);

    // Pedestal
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.65, 0.25, 32),
      new THREE.MeshStandardMaterial({ color: '#1b2436', metalness: 0.7, roughness: 0.3 })
    );
    ped.position.y = -0.13;
    ped.receiveShadow = true;
    this.scene.add(ped);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.03, 8, 48),
      new THREE.MeshBasicMaterial({ color: '#d4a84b' })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.01;
    this.scene.add(ring);

    this.charMesh = null;
    this.rotY = 0.25;
    this.dragging = false;
    this.lastX = 0;

    this.selectedSpirit = this.state.activeSpirit || 'bozkurt';
    this.rebuildModel();
    this._buildControls();
    this._bindDrag();
  }

  rebuildModel() {
    if (this.charMesh) this.scene.remove(this.charMesh);
    this.charMesh = buildCharacter(this.state.avatar);
    this.charMesh.rotation.y = this.rotY;
    this.scene.add(this.charMesh);
  }

  _bindDrag() {
    window.addEventListener('mousedown', e => {
      if (e.target.id === 'game-canvas') { this.dragging = true; this.lastX = e.clientX; }
    });
    window.addEventListener('mousemove', e => {
      if (!this.dragging) return;
      this.rotY += (e.clientX - this.lastX) * 0.01;
      this.lastX = e.clientX;
    });
    window.addEventListener('mouseup', () => { this.dragging = false; });
  }

  _renderSwatches(containerId, colors, current, onPick) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = '';
    for (const c of colors) {
      const btn = document.createElement('button');
      btn.className = 'swatch' + (c.toLowerCase() === (current || '').toLowerCase() ? ' active' : '');
      btn.style.background = c;
      btn.onclick = () => { onPick(c); this.rebuildModel(); this._renderSwatches(containerId, colors, c, onPick); };
      el.appendChild(btn);
    }
  }

  _buildControls() {
    const nameIn = document.getElementById('cc-name');
    nameIn.value = this.state.playerName || 'Tuğrul';
    nameIn.oninput = () => { this.state.playerName = nameIn.value.trim() || 'Tuğrul'; };

    document.querySelectorAll('#creator-ui .seg-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.gender === this.state.avatar.gender);
      btn.onclick = () => {
        this.state.avatar.gender = btn.dataset.gender;
        document.querySelectorAll('#creator-ui .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
        this._syncGenderUI();
        this.rebuildModel();
      };
    });

    this._renderSwatches('cc-skin-swatches', SKIN_TONES, this.state.avatar.skin, c => this.state.avatar.skin = c);
    this._renderSwatches('cc-hair-colors', HAIR_COLORS, this.state.avatar.hairColor, c => this.state.avatar.hairColor = c);
    this._renderSwatches('cc-eye-colors', EYE_COLORS, this.state.avatar.eyeColor, c => this.state.avatar.eyeColor = c);
    this._renderSwatches('cc-outfit-primary', OUTFIT_PRIMARY, this.state.avatar.primary, c => this.state.avatar.primary = c);
    this._renderSwatches('cc-outfit-accent', OUTFIT_ACCENT, this.state.avatar.accent, c => this.state.avatar.accent = c);

    // Granular face/body/voice selectors
    const bindSelect = (id, list, key) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      sel.innerHTML = list.map(item => `<option value="${item}">${item}</option>`).join('');
      if (this.state.avatar[key]) sel.value = this.state.avatar[key];
      sel.onchange = () => { this.state.avatar[key] = sel.value; this.rebuildModel(); };
    };
    bindSelect('cc-eyebrows', EYEBROW_STYLES, 'eyebrows');
    bindSelect('cc-nose', NOSE_STYLES, 'nose');
    bindSelect('cc-mouth', MOUTH_STYLES, 'mouth');
    bindSelect('cc-beard', BEARD_STYLES, 'beard');
    bindSelect('cc-facemark', FACE_MARKS, 'faceMark');
    bindSelect('cc-headgear', HEADGEAR, 'headgear');
    bindSelect('cc-legs', LEG_STYLES, 'legs');
    bindSelect('cc-feet', FOOT_STYLES, 'feet');
    bindSelect('cc-hands', HAND_STYLES, 'hands');

    const vsel = document.getElementById('cc-voice');
    if (vsel) {
      vsel.innerHTML = VOICE_PACKS.map(v => `<option value="${v.id}">${v.name}</option>`).join('');
      vsel.value = this.state.avatar.voiceId || VOICE_PACKS[0].id;
      vsel.onchange = () => { this.state.avatar.voiceId = vsel.value; };
    }
    this._syncGenderUI();
    const vTest = document.getElementById('cc-voice-test');
    if (vTest) {
      vTest.onclick = () => {
        const vp = VOICE_MAP[this.state.avatar.voiceId || VOICE_PACKS[0].id];
        window.__topacAudio?.unlock();
        const line = window.__topacAudio?.playVoiceShout(vp, 'r');
        vTest.textContent = '▶ Çalındı!';
        setTimeout(() => vTest.textContent = 'Dinle', 900);
      };
    }

    const hsEl = document.getElementById('cc-hair-styles');
    hsEl.innerHTML = '';
    for (const st of HAIR_STYLES) {
      const b = document.createElement('button');
      b.className = 'chip-opt' + (this.state.avatar.hairStyle === st.id ? ' active' : '');
      b.textContent = st.name;
      b.onclick = () => {
        this.state.avatar.hairStyle = st.id;
        hsEl.querySelectorAll('.chip-opt').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        this.rebuildModel();
      };
      hsEl.appendChild(b);
    }

    const outEl = document.getElementById('cc-outfits');
    outEl.innerHTML = '';
    for (const ofi of OUTFITS) {
      const b = document.createElement('button');
      b.className = 'chip-opt' + (this.state.avatar.outfit === ofi.id ? ' active' : '');
      b.textContent = ofi.name;
      b.onclick = () => {
        this.state.avatar.outfit = ofi.id;
        outEl.querySelectorAll('.chip-opt').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        this.rebuildModel();
      };
      outEl.appendChild(b);
    }

    const spEl = document.getElementById('cc-spirit-list');
    spEl.innerHTML = '';
    for (const sp of STARTER_SPIRITS) {
      const card = document.createElement('div');
      card.className = 'spirit-pick-card' + (this.selectedSpirit === sp.id ? ' active' : '');
      card.innerHTML = `
        <div class="art-row">
          <img class="art-thumb" src="./assets/art/spirit_${sp.id}.svg" alt="${sp.name}" />
          <div>
            <div class="sp-top"><span class="sp-name">${sp.name}</span><span class="sp-role">${sp.role}</span></div>
            <div class="sp-desc">${sp.lore}</div>
          </div>
        </div>
        <div class="sp-skills">
          <span>Q: ${sp.skills.q.name}</span>
          <span>E: ${sp.skills.e.name}</span>
          <span>R: ${sp.skills.r.name}</span>
        </div>
      `;
      card.onclick = () => {
        this.selectedSpirit = sp.id;
        spEl.querySelectorAll('.spirit-pick-card').forEach(x => x.classList.remove('active'));
        card.classList.add('active');
      };
      spEl.appendChild(card);
    }

    document.getElementById('cc-confirm').onclick = () => {
      this.state.playerName = document.getElementById('cc-name').value.trim() || 'Tuğrul';
      this.onConfirm?.(this.selectedSpirit);
    };
    document.getElementById('cc-back').onclick = () => this.onBack?.();
  }

  _syncGenderUI() {
    const isFem = this.state.avatar.gender === 'female';
    const beardSel = document.getElementById('cc-beard');
    const voiceSel = document.getElementById('cc-voice');
    if (isFem) {
      this.state.avatar.beard = 'Yok (Traşlı)';
      if (beardSel) {
        beardSel.value = 'Yok (Traşlı)';
        beardSel.disabled = true;
      }
      if (!this.state.avatar.voiceId || this.state.avatar.voiceId.startsWith('voice_m_')) {
        this.state.avatar.voiceId = 'voice_f_hero';
        if (voiceSel) voiceSel.value = 'voice_f_hero';
      }
    } else {
      if (beardSel) beardSel.disabled = false;
      if (!this.state.avatar.voiceId || this.state.avatar.voiceId.startsWith('voice_f_')) {
        this.state.avatar.voiceId = 'voice_m_hero';
        if (voiceSel) voiceSel.value = 'voice_m_hero';
      }
    }
  }

  update(dt) {
    if (!this.dragging) this.rotY += dt * 0.25;
    if (this.charMesh) {
      this.charMesh.rotation.y = this.rotY;
      this.charMesh.userData.updateAnimation(dt, 'idle');
    }
  }
}
