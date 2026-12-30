import * as THREE from 'three';
import { buildCharacter } from '../models/characterBuilder.js';
import { buildSpiritAvatar } from '../models/spiritBuilder.js';
import { NPC_SPAWNS, WILD_SPIRIT_SPAWNS, LORE_TABLETS, RIVALS } from '../data/story.js';
import { SPIRIT_MAP } from '../data/spirits.js';
import { WorldCollider } from '../world/collision.js';
import { buildHadrianGate } from '../world/hadrianGate.js';
import { buildKaleici } from '../world/kaleiciBuilder.js';
import { buildModernAntalya } from '../world/cityGenerator.js';
import { buildStreetProps } from '../world/streetProps.js';
import { createAnimeSkyDome } from '../engine/toonStyle.js';

export function getTerrainHeight(x, z) {
  // Smooth raised kilit parke sidewalks & ceremonial plaza vs asphalt road level
  if (z < -11) return 0.05; // Kaleiçi Arnavut kaldırımı
  const onAtaturkRoad = Math.abs(z - 2) < 7.0;
  const onIsiklarRoad = Math.abs(x) < 7.0 && z > 2;
  const onSouthAve = Math.abs(z - 68) < 6.0;
  const onWestRoad = Math.abs(x + 68) < 6.0 && z > -5;
  const onEastRoad = Math.abs(x - 68) < 6.0 && z > -5;
  if (onAtaturkRoad || onIsiklarRoad || onSouthAve || onWestRoad || onEastRoad) return 0.04;
  return 0.16;
}

export function getBiomeAt(x, z) {
  if (z < -92 && Math.abs(x) < 68) return { id: 'celestial', name: 'KALEİÇİ YAT LİMANI' };
  if (Math.abs(z + 14) < 12 && Math.abs(x) < 22) return { id: 'ruins', name: 'ÜÇ KAPILAR — HADRİAN KAPISI' };
  if (z < -16 && Math.abs(x) < 68) return { id: 'forest', name: 'KALEİÇİ TARİHİ SOKAKLAR' };
  if (Math.abs(z - 2) < 12) return { id: 'city', name: 'ATATÜRK BULVARI' };
  if (Math.abs(x) < 18 && z > 8) return { id: 'city', name: 'IŞIKLAR CADDESİ' };
  if (x < -56 && z > 8) return { id: 'harbor', name: 'KONYAALTI MEYDANI' };
  if (x > 56 && z > 8) return { id: 'desert', name: 'LARA BULVARI' };
  return { id: 'city', name: 'ANTALYA MERKEZ' };
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export class OpenWorldEngine {
  constructor(state, callbacks) {
    this.state = state;
    this.cb = callbacks; // { onInteractNpc, onWildSpirit, onCollect, onToast, onSendPos }

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#d8b08a');
    this.scene.fog = new THREE.FogExp2('#e4b98d', 0.0036);

    this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 520);
    // Start facing NORTH straight toward Üç Kapılar (Hadrian's Gate) for a postcard opening view!
    this.camYaw = 0;
    this.camPitch = 0.26;
    this.isDragging = false;
    this.lastMouse = { x: 0, y: 0 };

    this.playerPos = new THREE.Vector3(0, 0.04, 14);
    this.playerVel = new THREE.Vector3();
    this.moveVel = new THREE.Vector2();
    this.playerRot = Math.PI;
    this.grounded = true;

    this.keys = {};
    this.interactTarget = null;
    this.npcs = [];
    this.spirits = [];
    this.tablets = [];
    this.resources = [];
    this.fxParticles = [];
    this.dustTimer = 0;
    this.remotePlayers = new Map();
    this.posSendTimer = 0;
    this.lastSent = { x: 999, y: 999, z: 999, r: 999, a: '' };
    this.elapsed = 0;

    this.collider = new WorldCollider();
    this._buildSkyAndLights();
    this._buildAntalyaWorld();
    this._bindEvents();
  }

  _buildSkyAndLights() {
    // 1999-2005 Beyblade Anime Sky Dome with fluffy cel-shaded cumulus clouds!
    this.scene.add(createAnimeSkyDome('#1a5fb4', '#4aa8e8', '#ffd28a', '#fff9ed', 380));

    // Warm Golden-Hour Mediterranean Sunlight + Soft Shadows + Hemisphere + Rim Light
    const hemi = new THREE.HemisphereLight('#9bd0ff', '#b88558', 0.68);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#ffe0a8', 1.75);
    sun.position.set(78, 56, -42);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -95;
    sun.shadow.camera.right = 95;
    sun.shadow.camera.top = 95;
    sun.shadow.camera.bottom = -95;
    sun.shadow.bias = -0.0006;
    this.scene.add(sun);

    // Subtle Rim Light separating characters & marble arches from backdrop
    const rim = new THREE.DirectionalLight('#ffc987', 0.55);
    rim.position.set(-60, 28, 80);
    this.scene.add(rim);
  }

  _buildAntalyaWorld() {
    buildHadrianGate(this.scene, this.collider);
    this.kaleici = buildKaleici(this.scene, this.collider);
    buildModernAntalya(this.scene, this.collider);
    buildStreetProps(this.scene, this.collider);

    // Online Arena Portal Ring placed cleanly on the East Forecourt Plaza
    const portal = new THREE.Mesh(
      new THREE.TorusGeometry(2.3, 0.24, 12, 32),
      new THREE.MeshStandardMaterial({ color: '#2ee6d6', emissive: '#2ee6d6', emissiveIntensity: 1.55 })
    );
    portal.position.set(16.5, 2.55, -7.8);
    portal.rotation.y = -Math.PI / 5;
    this.scene.add(portal);
    this.portalMesh = portal;

    // Player Character
    this.rebuildPlayerAvatar();

    // NPCs placed on open plazas/streets
    for (const sp of NPC_SPAWNS) {
      const rival = RIVALS[sp.rivalId] || RIVALS.demir_usta;
      const mesh = buildCharacter(rival.avatar);
      const y = getTerrainHeight(sp.pos.x, sp.pos.z);
      mesh.position.set(sp.pos.x, y, sp.pos.z);
      this.scene.add(mesh);
      const marker = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.38, 0),
        new THREE.MeshBasicMaterial({ color: sp.role === 'duel' ? '#f97316' : sp.role === 'workshop' ? '#facc15' : '#2ee6d6' })
      );
      marker.position.set(sp.pos.x, y + 3.2, sp.pos.z);
      this.scene.add(marker);
      this.npcs.push({ ...sp, mesh, marker });
    }

    // Wild Spirit Anomalies (8 Sacred Beasts across Antalya!)
    for (const ws of WILD_SPIRIT_SPAWNS) {
      const y = getTerrainHeight(ws.pos.x, ws.pos.z);
      const avatar = buildSpiritAvatar(ws.spiritId, 0.9);
      avatar.position.set(ws.pos.x, y + 2.35, ws.pos.z);
      this.scene.add(avatar);
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 1.9, 14, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: SPIRIT_MAP[ws.spiritId].primaryColor,
          transparent: true,
          opacity: 0.14,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      pillar.position.set(ws.pos.x, y + 7, ws.pos.z);
      this.scene.add(pillar);
      this.spirits.push({ ...ws, mesh: avatar, pillar });
    }

    // 10 Kadim Yazıt (Lore Tablets) placed neatly along plazas & streets
    for (const lt of LORE_TABLETS) {
      const y = getTerrainHeight(lt.pos.x, lt.pos.z);
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 2.2, 0.34),
        new THREE.MeshStandardMaterial({ color: '#475569', emissive: '#2ee6d6', emissiveIntensity: 0.55 })
      );
      slab.position.set(lt.pos.x, y + 1.1, lt.pos.z);
      slab.castShadow = true;
      this.scene.add(slab);
      this.tablets.push({ ...lt, mesh: slab });
    }

    // Resource Nodes (placed strictly on open sidewalks & boulevard pockets)
    const resCoords = [
      [-14, 12], [14, 12], [-26, -8], [26, -8], [-5, -34], [5, -60],
      [-28, 3], [28, 3], [-48, 3], [48, 3], [-6, 40], [6, 52],
      [-24, 68], [24, 68], [-68, 34], [68, 34], [-68, 86], [68, 86],
      [-5, -90], [5, -90], [-42, -48], [42, -48], [-12, 92], [12, 92],
    ];
    resCoords.forEach(([rx, rz], i) => {
      const ry = getTerrainHeight(rx, rz);
      const isShard = i % 3 === 0;
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        new THREE.MeshStandardMaterial({
          color: isShard ? '#2ee6d6' : '#f59e0b',
          emissive: isShard ? '#2ee6d6' : '#d97706',
          emissiveIntensity: 0.9,
          roughness: 0.22,
        })
      );
      mesh.position.set(rx, ry + 0.72, rz);
      this.scene.add(mesh);
      this.resources.push({ id: `res_${i}`, kind: isShard ? 'shards' : 'ore', x: rx, z: rz, mesh, cooldown: 0 });
    });
  }

  _spawnBurst(x, y, z, color = '#ffe5a3', count = 10, speed = 4.2) {
    const geo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.88 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      this.scene.add(m);
      this.fxParticles.push({
        mesh: m,
        vx: Math.cos(a) * speed * (0.4 + Math.random() * 0.7),
        vy: 1.2 + Math.random() * speed * 0.65,
        vz: Math.sin(a) * speed * (0.4 + Math.random() * 0.7),
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.65,
      });
    }
  }

  rebuildPlayerAvatar() {
    if (this.playerMesh) this.scene.remove(this.playerMesh);
    this.playerMesh = buildCharacter(this.state.avatar);
    this.playerMesh.position.copy(this.playerPos);
    this.scene.add(this.playerMesh);
  }

  teleportTo(x, z) {
    const pos = new THREE.Vector3(x, getTerrainHeight(x, z), z);
    this.collider.resolve(pos, 0.75);
    this.playerPos.set(pos.x, getTerrainHeight(pos.x, pos.z), pos.z);
    this.playerVel.set(0, 0, 0);
    this.moveVel.set(0, 0);
    if (this.playerMesh) this.playerMesh.position.copy(this.playerPos);
    this._spawnBurst(pos.x, pos.y + 1.0, pos.z, '#2ee6d6', 14, 5.0);
  }

  updateRemotePlayer(data) {
    if (!data || !data.id) return;
    let entry = this.remotePlayers.get(data.id);
    if (!entry) {
      const mesh = buildCharacter(data.avatar || {});
      this.scene.add(mesh);
      const start = data.pos || { x: 0, y: 0.04, z: 14 };
      entry = { id: data.id, name: data.name || 'Oyuncu', mesh, targetPos: new THREE.Vector3(start.x, start.y || 0, start.z), rotY: 0, anim: 'idle' };
      mesh.position.copy(entry.targetPos);
      this.remotePlayers.set(data.id, entry);
    }
    if (data.pos) entry.targetPos.set(data.pos.x, data.pos.y, data.pos.z);
    if (data.x !== undefined) entry.targetPos.x = data.x;
    if (data.y !== undefined) entry.targetPos.y = data.y;
    if (data.z !== undefined) entry.targetPos.z = data.z;
    if (data.rotY !== undefined) entry.rotY = data.rotY;
    if (data.anim) entry.anim = data.anim;
  }

  removeRemotePlayer(id) {
    const entry = this.remotePlayers.get(id);
    if (entry) {
      this.scene.remove(entry.mesh);
      this.remotePlayers.delete(id);
    }
  }

  _bindEvents() {
    this._onKeyDown = e => {
      if (this._isTyping()) return;
      this.keys[e.code] = true;
      const interactKey = window.__topacSettings?.keybinds?.interact || 'KeyF';
      if (e.code === interactKey && this.interactTarget) {
        this._triggerInteract();
      }
    };
    this._onKeyUp = e => { this.keys[e.code] = false; };
    this._onMouseDown = e => {
      if (e.target.id === 'game-canvas') { this.isDragging = true; this.lastMouse = { x: e.clientX, y: e.clientY }; }
    };
    this._onMouseMove = e => {
      if (!this.isDragging) return;
      const s = window.__topacSettings;
      const sens = s?.mouseSensitivity ?? 1.0;
      const invY = s?.invertY ? -1 : 1;
      const dx = e.clientX - this.lastMouse.x;
      const dy = e.clientY - this.lastMouse.y;
      this.lastMouse = { x: e.clientX, y: e.clientY };
      this.camYaw -= dx * 0.006 * sens;
      this.camPitch = Math.max(0.1, Math.min(0.88, this.camPitch + dy * 0.005 * sens * invY));
    };
    this._onMouseUp = () => { this.isDragging = false; };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('mouseup', this._onMouseUp);
  }

  applySettings(settings) {
    if (!settings) return;
    if (typeof settings.fov === 'number') {
      this.camera.fov = settings.fov;
      this.camera.updateProjectionMatrix();
    }
  }

  _isTyping() {
    const tag = document.activeElement?.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  }

  _triggerInteract() {
    const t = this.interactTarget;
    if (!t) return;
    if (t.kind === 'npc') {
      this._spawnBurst(t.data.pos.x, this.playerPos.y + 1.5, t.data.pos.z, '#f4d27d', 10, 3.2);
      this.cb.onInteractNpc?.(t.data);
    } else if (t.kind === 'spirit') {
      this._spawnBurst(t.data.pos.x, this.playerPos.y + 1.8, t.data.pos.z, SPIRIT_MAP[t.data.spiritId].primaryColor, 14, 4.5);
      this.cb.onWildSpirit?.(t.data);
    } else if (t.kind === 'tablet') {
      if (!this.state.collectedLore.includes(t.data.id)) {
        this.state.collectedLore.push(t.data.id);
        t.data.mesh.material.emissiveIntensity = 0.08;
        this._spawnBurst(t.data.pos.x, this.playerPos.y + 1.4, t.data.pos.z, '#2ee6d6', 16, 4.8);
        this.cb.onCollect?.('lore', t.data);
      } else {
        this.cb.onToast?.(`Yazıt: ${t.data.title}`);
      }
    } else if (t.kind === 'resource') {
      t.data.cooldown = 35;
      t.data.mesh.visible = false;
      this._spawnBurst(t.data.x, this.playerPos.y + 0.8, t.data.z, t.data.kind === 'shards' ? '#2ee6d6' : '#f59e0b', 12, 4.2);
      this.cb.onCollect?.(t.data.kind, t.data);
    }
  }

  update(dt, active = true) {
    if (!active) return;
    this.elapsed += dt;

    // Update Game-Feel VFX particles
    for (let i = this.fxParticles.length - 1; i >= 0; i--) {
      const p = this.fxParticles[i];
      p.life -= dt;
      p.vy -= 10 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const s = Math.max(0.01, p.life / p.maxLife);
      p.mesh.scale.setScalar(s);
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.fxParticles.splice(i, 1);
      }
    }

    // Camera Q/E rotation
    if (!this._isTyping()) {
      if (this.keys['KeyQ']) this.camYaw += dt * 1.9;
      if (this.keys['KeyE']) this.camYaw -= dt * 1.9;
    }

    // Smooth spring-damped movement
    let ix = 0, iz = 0;
    if (!this._isTyping()) {
      if (this.keys['KeyW'] || this.keys['ArrowUp']) iz -= 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) iz += 1;
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) ix -= 1;
      if (this.keys['KeyD'] || this.keys['ArrowRight']) ix += 1;
    }

    const moving = ix !== 0 || iz !== 0;
    const sprinting = !!(this.keys['ShiftLeft'] || this.keys['ShiftRight']);
    const targetSpeed = sprinting ? 18.5 : 11.2;

    let tx = 0, tz = 0;
    if (moving) {
      const len = Math.hypot(ix, iz);
      ix /= len; iz /= len;
      const sin = Math.sin(this.camYaw), cos = Math.cos(this.camYaw);
      tx = (ix * cos + iz * sin) * targetSpeed;
      tz = (-ix * sin + iz * cos) * targetSpeed;
      this.playerRot = lerpAngle(this.playerRot, Math.atan2(tx, tz), Math.min(1, dt * 12));
    }

    const spring = Math.min(1, dt * 14);
    this.moveVel.x += (tx - this.moveVel.x) * spring;
    this.moveVel.y += (tz - this.moveVel.y) * spring;
    this.playerPos.x += this.moveVel.x * dt;
    this.playerPos.z += this.moveVel.y * dt;

    // Sprint footstep dust puffs
    if (moving && sprinting && this.grounded) {
      this.dustTimer -= dt;
      if (this.dustTimer <= 0) {
        this.dustTimer = 0.16;
        this._spawnBurst(this.playerPos.x, this.playerPos.y + 0.12, this.playerPos.z, '#e8d7be', 2, 1.5);
      }
    }

    // Jump & gravity
    if (!this._isTyping() && this.keys['Space'] && this.grounded) {
      this.playerVel.y = 11.2;
      this.grounded = false;
      this._spawnBurst(this.playerPos.x, this.playerPos.y + 0.15, this.playerPos.z, '#f0e2ca', 5, 2.5);
    }
    this.playerVel.y -= 28 * dt;
    this.playerPos.y += this.playerVel.y * dt;

    // Smooth sliding collision against Hadrian's Gate piers, Kaleiçi walls & Antalya buildings!
    this.collider.resolve(this.playerPos, 0.65);

    const gH = getTerrainHeight(this.playerPos.x, this.playerPos.z);
    if (this.playerPos.y <= gH) {
      if (!this.grounded && this.playerVel.y < -8) {
        this._spawnBurst(this.playerPos.x, gH + 0.15, this.playerPos.z, '#e8d7be', 6, 2.8);
      }
      this.playerPos.y = gH;
      this.playerVel.y = 0;
      this.grounded = true;
    }

    const animState = !this.grounded ? 'jump' : moving ? (sprinting ? 'run' : 'walk') : 'idle';
    this.playerMesh.position.copy(this.playerPos);
    this.playerMesh.rotation.y = this.playerRot;
    this.playerMesh.userData.updateAnimation(dt, animState);

    // Smooth follow camera
    const camDist = 11.2;
    const targetCam = new THREE.Vector3(
      this.playerPos.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * camDist,
      this.playerPos.y + 3.0 + Math.sin(this.camPitch) * camDist,
      this.playerPos.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * camDist
    );
    this.camera.position.lerp(targetCam, Math.min(1, dt * 8));
    this.camera.lookAt(this.playerPos.x, this.playerPos.y + 2.0, this.playerPos.z);

    // Animate world elements
    this.kaleici?.update(this.elapsed);
    if (this.portalMesh) this.portalMesh.rotation.z += dt * 1.1;
    for (const n of this.npcs) {
      n.mesh.userData.updateAnimation(dt, 'idle');
      n.marker.rotation.y += dt * 2.2;
      n.marker.position.y = getTerrainHeight(n.pos.x, n.pos.z) + 3.2 + Math.sin(this.elapsed * 3) * 0.18;
    }
    for (const s of this.spirits) {
      s.mesh.userData.update(dt, this.elapsed);
      const owned = this.state.unlockedSpirits.includes(s.spiritId);
      s.pillar.material.opacity = owned ? 0.05 : 0.14;
    }
    for (const r of this.resources) {
      if (r.cooldown > 0) {
        r.cooldown -= dt;
        if (r.cooldown <= 0) r.mesh.visible = true;
      } else {
        r.mesh.rotation.y += dt * 1.5;
      }
    }
    for (const rp of this.remotePlayers.values()) {
      rp.mesh.position.lerp(rp.targetPos, Math.min(1, dt * 9));
      rp.mesh.rotation.y = lerpAngle(rp.mesh.rotation.y, rp.rotY, Math.min(1, dt * 10));
      rp.mesh.userData.updateAnimation(dt, rp.anim);
    }

    // Closest interactable
    this.interactTarget = null;
    let bestD = 5.4;
    for (const n of this.npcs) {
      const d = Math.hypot(n.pos.x - this.playerPos.x, n.pos.z - this.playerPos.z);
      if (d < bestD) { bestD = d; this.interactTarget = { kind: 'npc', data: n, prompt: `${n.name} — ${n.label}` }; }
    }
    for (const s of this.spirits) {
      const d = Math.hypot(s.pos.x - this.playerPos.x, s.pos.z - this.playerPos.z);
      if (d < 6.0 && d < bestD) {
        bestD = d;
        const sp = SPIRIT_MAP[s.spiritId];
        const own = this.state.unlockedSpirits.includes(s.spiritId) ? '(Tekrar Savaş)' : '(Bağ Kur!)';
        this.interactTarget = { kind: 'spirit', data: s, prompt: `Kutsal Ruh: ${sp.name} ${own}` };
      }
    }
    for (const t of this.tablets) {
      const d = Math.hypot(t.pos.x - this.playerPos.x, t.pos.z - this.playerPos.z);
      if (d < 4.5 && d < bestD) {
        bestD = d;
        this.interactTarget = { kind: 'tablet', data: t, prompt: `Kadim Yazıt: ${t.title}` };
      }
    }
    for (const r of this.resources) {
      if (r.cooldown > 0) continue;
      const d = Math.hypot(r.x - this.playerPos.x, r.z - this.playerPos.z);
      if (d < 4.0 && d < bestD) {
        bestD = d;
        this.interactTarget = { kind: 'resource', data: r, prompt: r.kind === 'shards' ? 'Ruh Parçası Topla' : 'Meteor Demiri Topla' };
      }
    }

    // Compact Delta WebSocket Transmission (short keys t:"wp", only changed fields!)
    this.posSendTimer += dt;
    if (this.posSendTimer >= 0.08) {
      this.posSendTimer = 0;
      const cx = +this.playerPos.x.toFixed(2);
      const cy = +this.playerPos.y.toFixed(2);
      const cz = +this.playerPos.z.toFixed(2);
      const cr = +this.playerRot.toFixed(2);
      const pkt = { t: 'wp' };
      let changed = false;
      if (Math.abs(cx - this.lastSent.x) >= 0.03) { pkt.x = cx; this.lastSent.x = cx; changed = true; }
      if (Math.abs(cy - this.lastSent.y) >= 0.03) { pkt.y = cy; this.lastSent.y = cy; changed = true; }
      if (Math.abs(cz - this.lastSent.z) >= 0.03) { pkt.z = cz; this.lastSent.z = cz; changed = true; }
      if (Math.abs(cr - this.lastSent.r) >= 0.04) { pkt.r = cr; this.lastSent.r = cr; changed = true; }
      if (animState !== this.lastSent.a) { pkt.a = animState; this.lastSent.a = animState; changed = true; }
      if (changed) this.cb.onSendPos?.(pkt);
    }
  }

  renderMinimap(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#192638';
    ctx.fillRect(0, 0, w, h);

    const scale = 0.72;
    const cx = w / 2, cy = h / 2;
    const toX = wx => cx + (wx - this.playerPos.x) * scale;
    const toY = wz => cy + (wz - this.playerPos.z) * scale;

    // Mediterranean Sea North
    ctx.fillStyle = '#0e7490';
    ctx.fillRect(0, 0, w, Math.max(0, toY(-106)));

    // Kaleiçi historic stone district
    ctx.fillStyle = '#8a6f52';
    ctx.fillRect(toX(-68), toY(-106), 136 * scale, 92 * scale);

    // Antalya Modern Boulevards
    ctx.fillStyle = '#334155';
    ctx.fillRect(toX(-130), toY(-5), 260 * scale, 14 * scale);
    ctx.fillRect(toX(-7), toY(2), 14 * scale, 120 * scale);
    ctx.fillRect(toX(-125), toY(62), 250 * scale, 12 * scale);

    // Hadrian's Gate Gold Landmark
    ctx.fillStyle = '#f4d27d';
    ctx.fillRect(toX(-10.5), toY(-16.5), 21 * scale, 5 * scale);

    // Wild spirits
    for (const s of this.spirits) {
      ctx.fillStyle = this.state.unlockedSpirits.includes(s.spiritId) ? '#38d39f' : '#fde047';
      ctx.beginPath(); ctx.arc(toX(s.pos.x), toY(s.pos.z), 4.0, 0, Math.PI * 2); ctx.fill();
    }

    // NPCs
    for (const n of this.npcs) {
      ctx.fillStyle = n.role === 'duel' ? '#f97316' : '#2ee6d6';
      ctx.beginPath(); ctx.arc(toX(n.pos.x), toY(n.pos.z), 3.4, 0, Math.PI * 2); ctx.fill();
    }

    // Online players
    for (const rp of this.remotePlayers.values()) {
      ctx.fillStyle = '#ec4899';
      ctx.beginPath(); ctx.arc(toX(rp.mesh.position.x), toY(rp.mesh.position.z), 4.4, 0, Math.PI * 2); ctx.fill();
    }

    // Player arrow
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-this.playerRot);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -7); ctx.lineTo(5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5, 6);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('mouseup', this._onMouseUp);
  }
}
