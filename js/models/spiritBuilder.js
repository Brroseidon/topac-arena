import * as THREE from 'three';
import { SPIRIT_MAP } from '../data/spirits.js';
import { getTexture } from '../engine/textures.js';
import { createAnimeMaterial, addMangaOutline, loadBitChipTexture } from '../engine/toonStyle.js';

// 8 Türk Mitolojisi Kutsal Canavarının 1999-2005 Anime Bit-Beast 3D Temsili
// Cel-shaded energy wings, inked aura filaments & dramatic [R] summoning rise/pulse!
export function buildSpiritAvatar(spiritId = 'bozkurt', scale = 1) {
  const spirit = SPIRIT_MAP[spiritId] || SPIRIT_MAP.bozkurt;
  const sid = spirit.id === 'none' ? 'bozkurt' : spirit.id;
  const col1 = new THREE.Color(spirit.primaryColor);
  const col2 = new THREE.Color(spirit.secondaryColor);
  const goldCol = new THREE.Color('#fef08a');

  const root = new THREE.Group();
  const baseScale = scale;
  root.scale.setScalar(baseScale);

  const holoMat = createAnimeMaterial({
    color: col1,
    emissive: col1,
    emissiveIntensity: 0.78,
    transparent: true,
    opacity: 0.88,
  });

  const accentMat = createAnimeMaterial({
    color: col2,
    emissive: col2,
    emissiveIntensity: 0.70,
    transparent: true,
    opacity: 0.94,
  });

  const wingMat = createAnimeMaterial({
    color: col2,
    emissive: col1,
    emissiveIntensity: 0.82,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
  });

  const filamentMat = createAnimeMaterial({
    color: col1,
    emissive: col2,
    emissiveIntensity: 0.86,
    transparent: true,
    opacity: 0.82,
  });

  const form = new THREE.Group();
  root.add(form);

  const ink = (mesh, w = 0.048) => {
    if (mesh?.isMesh && mesh.geometry && mesh.material?.type === 'MeshToonMaterial') {
      addMangaOutline(mesh, w, '#120f1a');
    }
    return mesh;
  };

  const origAdd = form.add.bind(form);
  form.add = (...objs) => {
    for (const o of objs) {
      ink(o, 0.048);
    }
    return origAdd(...objs);
  };

  // Track articulated energy wings & extra orbiting filaments for dynamic animation
  let wingLeft = null;
  let wingRight = null;
  const spinSubgroups = [];
  const filamentsGroup = new THREE.Group();
  root.add(filamentsGroup);

  // Helper to build bold layered cel-shaded anime feather/blade wings
  const buildWingPair = ({
    y = 0.35,
    z = -0.35,
    span = 1.65,
    feathers = 4,
    bladeLen = 1.45,
    sweep = 0.32,
    sharp = false,
    material = wingMat,
    outCol = '#120f1a',
    pivotX = 0.65,
  } = {}) => {
    const mkSide = (dir) => {
      const pivot = new THREE.Group();
      pivot.position.set(dir * pivotX, y, z);
      for (let i = 0; i < feathers; i++) {
        const f = i / Math.max(1, feathers - 1);
        const len = bladeLen * (1.0 - f * 0.34);
        const thick = sharp ? 0.14 : 0.12;
        const w = sharp ? 0.24 + (1 - f) * 0.16 : 0.34 - f * 0.08;
        const geom = sharp
          ? new THREE.ConeGeometry(w * 0.68, len, 4)
          : new THREE.BoxGeometry(len, thick, w);
        const blade = new THREE.Mesh(geom, material);
        if (sharp) {
          blade.rotation.z = -dir * (Math.PI / 2 - 0.18 + f * 0.34);
          blade.position.set(dir * (len * 0.48), (1 - f) * 0.46 - 0.18, -f * 0.18);
        } else {
          blade.position.set(dir * (len * 0.5 + f * 0.08), (1 - f) * 0.55 - 0.24, -f * 0.22);
          blade.rotation.z = dir * (0.42 - f * 0.38);
          blade.rotation.y = -dir * (sweep + f * 0.1);
        }
        addMangaOutline(blade, 0.042, outCol);
        pivot.add(blade);
      }
      // Bold glowing energy edge arc across top of wing
      const edgeArc = new THREE.Mesh(
        new THREE.TorusGeometry(span * 0.58, 0.055, 6, 18, Math.PI * 0.68),
        filamentMat
      );
      edgeArc.position.set(dir * span * 0.34, 0.32, 0.04);
      edgeArc.rotation.z = dir > 0 ? 0.3 : Math.PI - 0.3;
      addMangaOutline(edgeArc, 0.03, outCol);
      pivot.add(edgeArc);
      return pivot;
    };
    const wl = mkSide(-1);
    const wr = mkSide(1);
    form.add(wl, wr);
    wingLeft = wl;
    wingRight = wr;
  };

  if (sid === 'bozkurt') {
    // Bozkurt: fierce celestial wolf skull, snarling snout, huge spiky mane & spectral wind-blade wings
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.62, 6), holoMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.18, 0.96);
    form.add(snout);

    const lowerJaw = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.05, 5), accentMat);
    lowerJaw.rotation.x = Math.PI / 2 + 0.28;
    lowerJaw.position.set(0, -0.22, 0.78);
    form.add(lowerJaw);

    const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(1.02, 0), holoMat);
    form.add(skull);

    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.15, 4), accentMat);
      ear.position.set(s * 0.66, 1.24, -0.06);
      ear.rotation.z = -s * 0.24;
      form.add(ear);

      const cheek = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.92, 4), accentMat);
      cheek.position.set(s * 0.88, -0.04, 0.12);
      cheek.rotation.z = -s * Math.PI * 0.44;
      form.add(cheek);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
      eye.position.set(s * 0.39, 0.3, 0.84);
      form.add(eye);
    }

    // Thick sweeping cel-shaded mane crest
    for (let i = 0; i < 8; i++) {
      const mane = new THREE.Mesh(new THREE.ConeGeometry(0.27, 1.25, 4), i % 2 ? accentMat : filamentMat);
      const a = (i / 8) * Math.PI * 2;
      mane.position.set(Math.cos(a) * 1.02, Math.sin(a) * 0.98, -0.45);
      mane.rotation.x = -Math.PI / 2.15;
      mane.rotation.z = a - Math.PI / 2;
      form.add(mane);
    }

    // Bold swept wind-blade shoulder wings!
    buildWingPair({ y: 0.28, z: -0.58, span: 1.9, feathers: 4, bladeLen: 1.75, sharp: true, pivotX: 0.85 });

  } else if (sid === 'tulpar') {
    // Tulpar: soaring sky horse with proud neck, horn crest & grand feathered energy wings
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.58, 1.48, 6, 12), holoMat);
    body.rotation.z = Math.PI / 2;
    form.add(body);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 1.05, 8), holoMat);
    neck.position.set(0.86, 0.56, 0);
    neck.rotation.z = -0.48;
    form.add(neck);

    const head = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.18, 6), accentMat);
    head.position.set(1.26, 0.96, 0);
    head.rotation.z = -1.1;
    form.add(head);

    // Swept Pegasus sky-mane tail crest
    for (let i = 0; i < 3; i++) {
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22 - i * 0.04, 1.35, 4), i % 2 ? accentMat : filamentMat);
      tail.position.set(-1.35 - i * 0.22, -0.15 + i * 0.22, 0);
      tail.rotation.z = Math.PI / 2.2 - i * 0.16;
      form.add(tail);
    }

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    eyeL.position.set(1.22, 1.04, 0.22);
    const eyeR = eyeL.clone();
    eyeR.position.z = -0.22;
    form.add(eyeL, eyeR);

    // Massive angelic cel-shaded sky wings mounted cleanly on horse flanks (±Z)!
    buildWingPair({ y: 0.52, z: 0, span: 2.35, feathers: 5, bladeLen: 2.25, sweep: 0.24, sharp: false, pivotX: 0 });
    if (wingLeft && wingRight) {
      wingLeft.position.set(0.05, 0.52, -0.44);
      wingRight.position.set(0.05, 0.52, 0.44);
      wingLeft.rotation.y = -Math.PI / 2;
      wingRight.rotation.y = -Math.PI / 2;
    }

  } else if (sid === 'umay') {
    // Umay Ana: radiant Tree-of-Life guardian with emerald-gold lotus aura & feathered life wings
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.88, 1), holoMat);
    form.add(core);

    const mantle = new THREE.Mesh(new THREE.ConeGeometry(1.02, 1.45, 7), accentMat);
    mantle.position.y = -0.55;
    form.add(mantle);

    const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.095, 10, 28), accentMat);
    crownHalo.position.y = 0.25;
    form.add(crownHalo);

    // Radiant lotus petal halo ring (slowly spinning)
    const lotusRing = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const petal = ink(new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.92, 4), i % 2 ? accentMat : filamentMat), 0.036);
      petal.position.set(Math.cos(a) * 1.56, Math.sin(a) * 1.56 + 0.22, -0.18);
      petal.rotation.z = a - Math.PI / 2;
      lotusRing.add(petal);
    }
    form.add(lotusRing);
    spinSubgroups.push({ grp: lotusRing, speedZ: 0.9 });

    // Golden-emerald radiant wings
    buildWingPair({ y: 0.35, z: -0.35, span: 2.05, feathers: 5, bladeLen: 1.95, sweep: 0.28, sharp: false, pivotX: 0.62 });

  } else if (sid === 'sahmeran') {
    // Şahmeran: emerald-violet coiled serpent queen with golden crown, cobra frill & venom wings
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      const seg = new THREE.Mesh(
        new THREE.SphereGeometry(0.5 - t * 0.16, 10, 10),
        i % 2 ? holoMat : accentMat
      );
      seg.position.set(
        Math.sin(t * Math.PI * 2.75) * 0.92,
        t * 2.15 - 0.95,
        Math.cos(t * Math.PI * 2.75) * 0.92
      );
      form.add(seg);
    }

    // Queenly cobra hood crest behind top segment
    const headBase = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), holoMat);
    headBase.position.set(0.25, 1.15, 0.45);
    form.add(headBase);

    for (const s of [-1, 1]) {
      const hoodFin = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.15, 4), accentMat);
      hoodFin.position.set(0.25 + s * 0.72, 1.25, 0.32);
      hoodFin.rotation.z = -s * 0.85;
      form.add(hoodFin);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: '#4ade80' }));
      eye.position.set(0.25 + s * 0.22, 1.22, 0.94);
      form.add(eye);
    }

    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.88, 5), new THREE.MeshBasicMaterial({ color: goldCol }));
    crown.position.set(0.25, 1.88, 0.45);
    form.add(crown);

    // Sweeping emerald-violet spirit-serpent wing fins
    buildWingPair({ y: 0.42, z: -0.25, span: 1.95, feathers: 4, bladeLen: 1.85, sharp: true, pivotX: 0.75 });

  } else if (sid === 'tepegoz') {
    // Tepegöz: colossal rock cyclops with glowing iris, floating stone pauldrons & jagged magma fins
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1.32, 0), holoMat);
    form.add(rock);

    const eyeRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.095, 10, 20), accentMat);
    eyeRing.position.set(0, 0.26, 1.18);
    form.add(eyeRing);

    const eyeCore = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 12), new THREE.MeshBasicMaterial({ color: '#fef08a' }));
    eyeCore.position.set(0, 0.26, 1.16);
    form.add(eyeCore);

    // Jagged rocky crown horns
    for (let i = 0; i < 5; i++) {
      const a = -0.8 + i * 0.4;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 5), accentMat);
      spike.position.set(Math.sin(a) * 1.1, 1.12 + Math.cos(a) * 0.25, 0.05);
      spike.rotation.z = -a * 0.72;
      form.add(spike);
    }

    // Floating boulder shoulder pauldrons
    for (const s of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), accentMat);
      pauldron.position.set(s * 1.65, 0.45, 0.08);
      form.add(pauldron);
    }

    // Heavy jagged amber-stone energy crest wings
    buildWingPair({ y: 0.55, z: -0.5, span: 1.9, feathers: 3, bladeLen: 1.85, sharp: true, pivotX: 1.15 });

  } else if (sid === 'ulgen') {
    // Ülgen: Ak Bulutların Şimşek Hanı — crowned lightning deity with jagged thunder-wings
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.02, 0), holoMat);
    form.add(core);

    const helm = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.2, 6), accentMat);
    helm.position.y = 1.05;
    form.add(helm);

    const stormHalo = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.11, 10, 32), filamentMat);
    form.add(stormHalo);

    const boltRing = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const ray = ink(new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.15, 4), i % 2 ? accentMat : holoMat), 0.036);
      ray.position.set(Math.cos(a) * 1.92, Math.sin(a) * 1.92, 0);
      ray.rotation.z = a - Math.PI / 2;
      boltRing.add(ray);
    }
    form.add(boltRing);
    spinSubgroups.push({ grp: boltRing, speedZ: -1.35 });

    // Bold jagged golden thunderbolt wings
    buildWingPair({ y: 0.32, z: -0.28, span: 2.35, feathers: 5, bladeLen: 2.25, sharp: true, pivotX: 0.72 });

  } else if (sid === 'erlik') {
    // Erlik Han: Dark Iron Lord of Tamag — horned obsidian titan with crimson demon wings
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(1.16, 0), holoMat);
    form.add(torso);

    const shoulderBar = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.42, 0.72), accentMat);
    shoulderBar.position.y = 0.58;
    form.add(shoulderBar);

    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.15, 8, 18, Math.PI * 1.2), accentMat);
      horn.position.set(s * 0.72, 1.12, 0.04);
      horn.rotation.z = s > 0 ? -0.35 : Math.PI + 0.35;
      form.add(horn);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshBasicMaterial({ color: '#ff2a2a' }));
      eye.position.set(s * 0.42, 0.28, 1.02);
      form.add(eye);
    }

    // Crimson hellfire jagged iron wings
    buildWingPair({ y: 0.62, z: -0.45, span: 2.35, feathers: 5, bladeLen: 2.25, sharp: true, pivotX: 0.92, material: holoMat });

  } else {
    // Kayra Han: Supreme Sky Creator — twin celestial halos, astral crown & grand 6-feather radiant wings
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.08, 1), holoMat);
    form.add(core);

    const innerCrown = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.10, 10, 32), accentMat);
    form.add(innerCrown);

    const outerAstrolabe = new THREE.Group();
    const outerRing = ink(new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.085, 10, 36), filamentMat), 0.036);
    outerRing.rotation.x = 0.5;
    outerAstrolabe.add(outerRing);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const star = ink(new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), accentMat), 0.028);
      star.position.set(Math.cos(a) * 2.05, Math.sin(a) * 2.05 * Math.cos(0.5), Math.sin(a) * 2.05 * Math.sin(0.5));
      outerAstrolabe.add(star);
    }
    form.add(outerAstrolabe);
    spinSubgroups.push({ grp: outerAstrolabe, speedZ: 0.85, speedY: 0.55 });

    // Grand sovereign celestial wings
    buildWingPair({ y: 0.35, z: -0.4, span: 2.55, feathers: 6, bladeLen: 2.45, sweep: 0.22, sharp: false, pivotX: 0.72 });
  }

  // --- Shared Cel-Shaded Orbiting Aura Filaments (classic anime energy ribbons!) ---
  const ribbonA = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.055, 8, 32, Math.PI * 0.82),
    filamentMat
  );
  ribbonA.rotation.set(Math.PI / 2 - 0.35, 0, 0.4);
  addMangaOutline(ribbonA, 0.028, '#120f1a');
  filamentsGroup.add(ribbonA);

  const ribbonB = new THREE.Mesh(
    new THREE.TorusGeometry(2.42, 0.048, 8, 32, Math.PI * 0.72),
    accentMat
  );
  ribbonB.rotation.set(Math.PI / 2 + 0.38, 0, Math.PI + 0.2);
  addMangaOutline(ribbonB, 0.025, '#120f1a');
  filamentsGroup.add(ribbonB);

  // Orbiting primary Orkhon rune seal below
  const runeRingMat = new THREE.MeshBasicMaterial({
    map: getTexture('runeRing'),
    color: col1,
    transparent: true,
    opacity: 0.74,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const runeRing = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 4.9), runeRingMat);
  runeRing.rotation.x = -Math.PI / 2;
  runeRing.position.y = -1.35;
  root.add(runeRing);

  // Expanding summoning shockwave ring (pulses upward during [R] summon!)
  const pulseRingMat = new THREE.MeshBasicMaterial({
    color: col2,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const pulseRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.25, 36), pulseRingMat);
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.position.y = -1.1;
  root.add(pulseRing);

  // Floating glowing Bit-Chip anime crest halo behind the 3D Beast
  const crestMat = new THREE.MeshBasicMaterial({
    map: loadBitChipTexture(spirit),
    transparent: true,
    opacity: 0.50,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const crestPlane = new THREE.Mesh(new THREE.CircleGeometry(2.45, 24), crestMat);
  crestPlane.position.set(0, 0.28, -1.85);
  root.add(crestPlane);

  // Animation state for dramatic summoning rise & pulse
  let age = 0;
  let initialLife = null;

  const easeOutBack = (x) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };

  root.userData.update = (dt, t = 0) => {
    const safeDt = Math.min(dt || 0.016, 0.08);
    age += safeDt;

    const life = root.userData.life;
    const isSummoned = life !== undefined;
    if (isSummoned && initialLife === null) {
      initialLife = Math.max(0.5, life);
    }

    let riseY = 0;
    let scaleMult = 1.0;
    let alphaMult = 1.0;
    let energyFlare = 0;

    if (isSummoned) {
      // Dramatic [R] Summoning Rise (0 -> 0.55s) with ease-out-back overshoot!
      const riseT = Math.min(1, age / 0.55);
      const eased = easeOutBack(riseT);
      riseY = -2.6 * (1 - eased);
      scaleMult = 0.42 + eased * 0.64; // surges past 1.06 then settles
      if (age < 0.7) {
        energyFlare = 1 - age / 0.7;
      }

      // Dramatic pulse wave ring expanding upward
      const wavePhase = (age * 1.45) % 1;
      pulseRing.scale.setScalar(0.85 + wavePhase * 2.1);
      pulseRing.position.y = -1.25 + wavePhase * 2.8;
      pulseRingMat.opacity = (1 - wavePhase) * 0.78;

      // Graceful exit dissolve in final 0.4s
      if (life < 0.4) {
        const outT = Math.max(0, life / 0.4);
        alphaMult = outT;
        riseY += (1 - outT) * 1.15;
        scaleMult *= 1.0 + (1 - outT) * 0.22;
      }
    } else {
      // Continuous shrine / open-world floating aura pulse
      const wavePhase = (t * 0.55) % 1;
      pulseRing.scale.setScalar(0.75 + wavePhase * 0.95);
      pulseRing.position.y = -1.25 + wavePhase * 0.65;
      pulseRingMat.opacity = (1 - wavePhase) * 0.32;
    }

    const pulse = Math.sin(t * (isSummoned ? 8.5 : 3.2)) * 0.5 + 0.5;
    root.scale.setScalar(baseScale * scaleMult * (1 + (isSummoned ? pulse * 0.055 : 0)));

    form.position.y = Math.sin(t * 2.5) * 0.25 + riseY;
    form.rotation.y += safeDt * (isSummoned ? 1.65 : 0.85);

    // Dynamic energy wing-beat
    if (wingLeft && wingRight) {
      const beat = Math.sin(t * (isSummoned ? 7.2 : 2.9));
      const amp = isSummoned ? 0.34 : 0.16;
      wingLeft.rotation.z = -beat * amp;
      wingRight.rotation.z = beat * amp;
    }

    // Extra spinning sub-halos (Umäy lotus, Ülgen thunderbolts, Kayra astrolabe)
    for (const sg of spinSubgroups) {
      if (sg.speedZ) sg.grp.rotation.z += safeDt * sg.speedZ * (isSummoned ? 1.8 : 1.0);
      if (sg.speedY) sg.grp.rotation.y += safeDt * sg.speedY * (isSummoned ? 1.8 : 1.0);
    }

    // Orbiting cel-shaded aura filaments
    filamentsGroup.rotation.y -= safeDt * (isSummoned ? 3.2 : 1.35);
    ribbonA.rotation.z += safeDt * 1.4;
    ribbonB.rotation.z -= safeDt * 1.8;

    // Ground rune ring & Bit-Chip crest flare
    runeRing.rotation.z += safeDt * (isSummoned ? 2.4 : 1.1);
    runeRing.scale.setScalar(1.0 + energyFlare * 0.45 + (isSummoned ? pulse * 0.08 : 0));
    runeRingMat.opacity = (0.68 + energyFlare * 0.3) * alphaMult;

    crestPlane.rotation.z -= safeDt * (isSummoned ? 0.9 : 0.35);
    crestPlane.scale.setScalar(1.0 + energyFlare * 0.35 + pulse * 0.06);
    crestMat.opacity = (0.44 + energyFlare * 0.35 + pulse * 0.1) * alphaMult;

    // Pulse emissive intensities & opacity
    holoMat.emissiveIntensity = 0.78 + energyFlare * 0.65 + pulse * 0.22;
    accentMat.emissiveIntensity = 0.70 + energyFlare * 0.55 + pulse * 0.2;
    wingMat.emissiveIntensity = 0.82 + energyFlare * 0.6 + pulse * 0.24;
    filamentMat.emissiveIntensity = 0.86 + energyFlare * 0.7 + pulse * 0.25;

    holoMat.opacity = 0.88 * alphaMult;
    accentMat.opacity = 0.94 * alphaMult;
    wingMat.opacity = 0.86 * alphaMult;
    filamentMat.opacity = 0.82 * alphaMult;
  };

  return root;
}
