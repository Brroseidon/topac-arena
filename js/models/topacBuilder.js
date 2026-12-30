import * as THREE from 'three';
import { RING_MAP, DISK_MAP, TIP_MAP, FINISH_MAP, ATTACK_RINGS, WEIGHT_DISKS, SPIN_TIPS, METAL_FINISHES } from '../data/parts.js';
import { SPIRIT_MAP } from '../data/spirits.js';
import { getTexture } from '../engine/textures.js';
import { createAnimeMaterial, addMangaOutline, loadBitChipTexture } from '../engine/toonStyle.js';

const _topacTexCache = new Map();

function _makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

// Dranzer S inspired curved broad phoenix-wing flame sticker (red -> orange -> gold + crisp white stripe)
function getFlameWingTexture(primaryHex, secondaryHex, isSun = false) {
  const key = `flameWing_${primaryHex}_${secondaryHex}_${isSun ? 1 : 0}`;
  if (_topacTexCache.has(key)) return _topacTexCache.get(key);

  const [c, ctx] = _makeCanvas(256, 128);
  ctx.clearRect(0, 0, 256, 128);

  // Outer inked wing silhouette
  ctx.beginPath();
  ctx.moveTo(14, 96);
  ctx.quadraticCurveTo(44, 18, 152, 16);
  ctx.lineTo(244, 24);
  ctx.lineTo(206, 52);
  ctx.lineTo(234, 68);
  ctx.lineTo(176, 86);
  ctx.quadraticCurveTo(106, 114, 14, 96);
  ctx.closePath();

  const grad = ctx.createLinearGradient(18, 96, 240, 22);
  if (isSun) {
    grad.addColorStop(0.0, '#dc2626');
    grad.addColorStop(0.45, '#f59e0b');
    grad.addColorStop(1.0, '#fef08a');
  } else {
    grad.addColorStop(0.0, '#b91c1c');
    grad.addColorStop(0.42, '#f97316');
    grad.addColorStop(0.88, '#fde047');
    grad.addColorStop(1.0, '#fef9c3');
  }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#120f1a';
  ctx.stroke();

  // Sharp inner anime flame tongue cut
  ctx.beginPath();
  ctx.moveTo(38, 86);
  ctx.quadraticCurveTo(96, 40, 198, 36);
  ctx.quadraticCurveTo(138, 66, 78, 88);
  ctx.closePath();
  ctx.fillStyle = '#fffbeb';
  ctx.fill();

  // Crisp secondary accent feather notch
  ctx.beginPath();
  ctx.moveTo(74, 70);
  ctx.lineTo(170, 56);
  ctx.lineTo(126, 78);
  ctx.closePath();
  ctx.fillStyle = '#ef4444';
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _topacTexCache.set(key, tex);
  return tex;
}

// Sharp trapezoid shoulder sticker (Dranzer S yellow / Draciel S orange+black chevron)
function getTrapezoidStickerTexture(bgHex = '#facc15', stripeHex = '#120f1a', coreHex = '#ffffff') {
  const key = `trap_${bgHex}_${stripeHex}_${coreHex}`;
  if (_topacTexCache.has(key)) return _topacTexCache.get(key);

  const [c, ctx] = _makeCanvas(128, 64);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 128, 64);

  // Diagonal anime warning/racing chevrons
  ctx.fillStyle = stripeHex;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(36, 0); ctx.lineTo(20, 64); ctx.lineTo(0, 64); ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(86, 0); ctx.lineTo(128, 0); ctx.lineTo(128, 64); ctx.lineTo(106, 64); ctx.closePath();
  ctx.fill();

  // Crisp center slash
  ctx.fillStyle = coreHex;
  ctx.beginPath();
  ctx.moveTo(50, 14); ctx.lineTo(78, 14); ctx.lineTo(72, 50); ctx.lineTo(44, 50); ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#120f1a';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 120, 56);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _topacTexCache.set(key, tex);
  return tex;
}

// Draciel S recessed white/navy shield-crest insert
function getShieldCrestTexture(accentHex = '#1e3a8a', coreHex = '#38bdf8') {
  const key = `shield_${accentHex}_${coreHex}`;
  if (_topacTexCache.has(key)) return _topacTexCache.get(key);

  const [c, ctx] = _makeCanvas(128, 128);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = '#120f1a';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 118, 118);

  // Inner shield crest polygon
  ctx.beginPath();
  ctx.moveTo(24, 22);
  ctx.lineTo(104, 22);
  ctx.lineTo(104, 68);
  ctx.lineTo(64, 108);
  ctx.lineTo(24, 68);
  ctx.closePath();
  ctx.fillStyle = accentHex;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#120f1a';
  ctx.stroke();

  // Bold center chevron / crystal diamond
  ctx.beginPath();
  ctx.moveTo(64, 34);
  ctx.lineTo(84, 60);
  ctx.lineTo(64, 88);
  ctx.lineTo(44, 60);
  ctx.closePath();
  ctx.fillStyle = coreHex;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _topacTexCache.set(key, tex);
  return tex;
}

// 1999 Bakuten Shoot 4-tier horizontal anime motion-streak texture mapped to LatheGeometry UV V [0..1]
// Canvas y=0 -> v=1 (top Attack Ring rim), y=h -> v=0 (bottom Spin Tip).
function getSpinStreakTexture(primaryHex, secondaryHex, metalHex, isWood = false) {
  const key = `streak_${primaryHex}_${secondaryHex}_${metalHex}_${isWood ? 1 : 0}`;
  if (_topacTexCache.has(key)) return _topacTexCache.get(key);

  const [c, ctx] = _makeCanvas(512, 256);
  ctx.clearRect(0, 0, 512, 256);

  const pCol = new THREE.Color(primaryHex);
  const sCol = new THREE.Color(secondaryHex);
  const mCol = new THREE.Color(metalHex);
  const darkP = '#' + pCol.clone().multiplyScalar(0.55).getHexString();
  const brightP = '#' + pCol.clone().lerp(new THREE.Color('#ffffff'), 0.55).getHexString();
  const midM = '#' + mCol.clone().multiplyScalar(0.88).getHexString();
  const darkM = '#' + mCol.clone().multiplyScalar(0.38).getHexString();
  const brightM = '#' + mCol.clone().lerp(new THREE.Color('#ffffff'), 0.72).getHexString();
  const secStr = '#' + sCol.getHexString();

  // Horizontal band helper aligned with LatheGeometry point ratios (v=1 at top y=0)
  const band = (y0, y1, color, alpha = 1) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(0, y0, 512, y1 - y0);
    ctx.globalAlpha = 1;
  };

  // Tier 1: Attack Ring streak band (y = 0 .. 84, top v = 1.0 .. 0.67)
  band(0, 14, brightP, 0.92);
  band(14, 52, isWood ? '#c48f4f' : primaryHex, 0.96);
  band(52, 70, isWood ? '#784c24' : darkP, 0.95);
  band(70, 84, '#120f1a', 0.92);

  // Crisp 1999 cel-animated dashed horizontal speed streaks across Attack Ring band
  for (let i = 0; i < 18; i++) {
    const sy = 6 + (i * 4.1) % 68;
    const sx = (i * 97) % 512;
    const sw = 54 + (i * 31) % 130;
    const sh = i % 3 === 0 ? 5 : 3;
    ctx.fillStyle = i % 4 === 0 ? '#ffffff' : (i % 2 === 0 ? secStr : brightP);
    ctx.globalAlpha = i % 4 === 0 ? 0.88 : 0.68;
    ctx.fillRect(sx, sy, sw, sh);
    if (sx + sw > 512) ctx.fillRect(0, sy, (sx + sw) - 512, sh);
  }
  ctx.globalAlpha = 1;

  // Tier 2: Exposed Metallic Weight Disk groove band (y = 84 .. 148, v = 0.67 .. 0.42)
  band(84, 96, brightM, 0.94);
  band(96, 126, midM, 0.95);
  band(126, 140, darkM, 0.96);
  band(140, 148, '#120f1a', 0.92);
  for (let i = 0; i < 12; i++) {
    const sx = (i * 83 + 22) % 512;
    const sw = 48 + (i * 29) % 90;
    const sy = 90 + (i * 11) % 44;
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#334155';
    ctx.globalAlpha = 0.72;
    ctx.fillRect(sx, sy, sw, 4);
    if (sx + sw > 512) ctx.fillRect(0, sy, (sx + sw) - 512, 4);
  }
  ctx.globalAlpha = 1;

  // Tier 3: Narrower Blade Base / Spin Gear streak band (y = 148 .. 198, v = 0.42 .. 0.22)
  band(148, 162, brightP, 0.92);
  band(162, 186, isWood ? '#9c6731' : secStr, 0.94);
  band(186, 198, '#120f1a', 0.88);
  for (let i = 0; i < 10; i++) {
    const sx = (i * 113 + 40) % 512;
    const sw = 44 + (i * 23) % 80;
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : darkP;
    ctx.globalAlpha = 0.66;
    ctx.fillRect(sx, 155 + (i % 3) * 9, sw, 3);
    if (sx + sw > 512) ctx.fillRect(0, 155 + (i % 3) * 9, (sx + sw) - 512, 3);
  }
  ctx.globalAlpha = 1;

  // Tier 4: Compact Spin Tip blur cone (y = 198 .. 256, v = 0.22 .. 0.0)
  band(198, 224, midM, 0.92);
  band(224, 246, isWood ? '#6b421f' : darkP, 0.94);
  band(246, 256, '#ffffff', 0.85);
  for (let i = 0; i < 6; i++) {
    const sx = (i * 101) % 512;
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.55;
    ctx.fillRect(sx, 206 + (i % 2) * 14, 52, 3);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _topacTexCache.set(key, tex);
  return tex;
}

// Helper: punch a curved kidney-shaped hollow cutout window into a THREE.Shape
// so the gleaming wide metallic Weight Disk underneath visibly peeks through!
function _addCutoutWindow(shape, angleCenter, innerR, outerR, halfSpan, steps = 7) {
  const hole = new THREE.Path();
  for (let i = 0; i <= steps; i++) {
    const a = angleCenter - halfSpan + (i / steps) * (halfSpan * 2);
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) hole.moveTo(x, y); else hole.lineTo(x, y);
  }
  for (let i = steps; i >= 0; i--) {
    const a = angleCenter - halfSpan + (i / steps) * (halfSpan * 2);
    const x = Math.cos(a) * innerR;
    const y = Math.sin(a) * innerR;
    hole.lineTo(x, y);
  }
  hole.closePath();
  shape.holes.push(hole);
}

// Sculpted flat-topped ExtrudeGeometry Attack Rings (rotated flat X -> world X, Y -> -Z, +Z depth -> +Y height)
function _buildSculptedRingShape(geomType) {
  const shape = new THREE.Shape();

  if (geomType === 'wolf' || geomType === 'demon') {
    // Dragoon S / Weiss Tiger style: 4 swept tangential curved scythe/claw blades + 4 hollow cutout windows
    const blades = 4;
    const segs = 96;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const sector = ((a % (Math.PI * 2 / blades)) + Math.PI * 2 / blades) % (Math.PI * 2 / blades);
      const t = sector / (Math.PI * 2 / blades); // 0..1 within one blade sector
      // Sharp swept forward leading tooth rising to R=1.28, then scooped cutaway notch down to R=0.92
      let r = 0.96;
      if (t < 0.12) {
        r = 0.94 + (t / 0.12) * 0.34;
      } else if (t < 0.56) {
        const k = (t - 0.12) / 0.44;
        r = 1.28 - k * 0.18 + Math.sin(k * Math.PI) * 0.04;
      } else if (t < 0.72) {
        const k = (t - 0.56) / 0.16;
        r = 1.10 - k * 0.19;
      } else {
        const k = (t - 0.72) / 0.28;
        r = 0.91 + k * 0.05;
      }
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
    shape.closePath();

    // Inner circular recess for Bit-Chip housing
    const innerHole = new THREE.Path();
    innerHole.absarc(0, 0, 0.50, 0, Math.PI * 2, true);
    shape.holes.push(innerHole);

    // 4 curved hollow cutout windows showing exposed metallic Weight Disk beneath
    for (let i = 0; i < 4; i++) {
      _addCutoutWindow(shape, i * (Math.PI / 2) + 0.62, 0.68, 0.87, 0.34);
    }
  } else if (geomType === 'wing' || geomType === 'sun') {
    // Dranzer S style: deep molded flat-topped ring with twin broad swept phoenix-wing lobes
    const segs = 96;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const c2 = Math.cos(a * 2);
      const s4 = Math.sin(a * 4);
      let r;
      if (geomType === 'sun') {
        // 8 crisp radiant notched sun lobes atop wide twin wing flanks
        r = 1.07 + 0.11 * Math.cos(a * 8) + 0.07 * Math.max(0, c2);
      } else {
        // Broad twin phoenix wings along ±X, sleek notched beak/tail ribs on ±Z
        const broad = Math.pow(Math.max(0, Math.abs(Math.cos(a))), 1.35);
        r = 1.02 + broad * 0.24 + Math.max(0, -c2) * 0.05 - Math.abs(s4) * 0.04;
      }
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
    shape.closePath();

    const innerHole = new THREE.Path();
    innerHole.absarc(0, 0, 0.50, 0, Math.PI * 2, true);
    shape.holes.push(innerHole);

    // 4 broad curved cutaway slots exposing the gleaming octagonal Weight Disk!
    for (let i = 0; i < 4; i++) {
      _addCutoutWindow(shape, i * (Math.PI / 2) + Math.PI / 4, 0.70, 0.90, 0.36);
    }
  } else {
    // Draciel S style (fortress / iron / lotus / spiral): chunky armored ring + 8 serrated gear lugs
    const lugs = 8;
    const segs = 96;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const sector = ((a % (Math.PI * 2 / lugs)) + Math.PI * 2 / lugs) % (Math.PI * 2 / lugs);
      const t = sector / (Math.PI * 2 / lugs);
      // Squared chunky outer gear tooth profile
      const tooth = (t > 0.16 && t < 0.62) ? 0.15 : (t > 0.08 && t <= 0.16) ? ((t - 0.08) / 0.08) * 0.15 : (t >= 0.62 && t < 0.70) ? ((0.70 - t) / 0.08) * 0.15 : 0;
      const baseR = geomType === 'lotus' ? 1.03 : 1.07;
      const r = baseR + tooth;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
    shape.closePath();

    const innerHole = new THREE.Path();
    innerHole.absarc(0, 0, 0.50, 0, Math.PI * 2, true);
    shape.holes.push(innerHole);

    // 4 recessed cutout windows exposing gleaming silver Weight Disk!
    for (let i = 0; i < 4; i++) {
      _addCutoutWindow(shape, i * (Math.PI / 2) + Math.PI / 4, 0.72, 0.90, 0.28);
    }
  }

  return shape;
}

// 1999 Bakuten Shoot Beyblade Cel-Shaded Topaç Builder
// Features: sculpted ExtrudeGeometry Attack Rings with hollow cutouts, Dranzer/Dragoon/Draciel
// silhouettes, round notched Bit-Chip + horizontal Bit-Protector locking bridge,
// 4-tier mechanical profile, and authentic 1999 anime spinning motion-streak shell!
export function buildTopac(config = {}) {
  const ring = RING_MAP[config.ring] || ATTACK_RINGS[0];
  const disk = DISK_MAP[config.disk] || WEIGHT_DISKS[0];
  const tip = TIP_MAP[config.tip] || SPIN_TIPS[0];
  const spirit = SPIRIT_MAP[config.spirit] || SPIRIT_MAP.bozkurt;
  const finish = FINISH_MAP[config.finish] || METAL_FINISHES[0];
  const lvl = config.upgradeLevel || 1;

  const isWood = config.ring === 'ring_wood' || spirit.id === 'none';

  // Pick bold authentic 1999 toy palette per archetype while respecting player color choices
  const defaultPrimary = isWood
    ? '#c48f4f'
    : (ring.geom === 'wing' ? '#1d4ed8' : (ring.geom === 'fortress' || ring.geom === 'iron' ? '#1e3a5f' : (ring.geom === 'wolf' ? '#e2e8f0' : spirit.primaryColor)));
  const defaultSecondary = isWood
    ? '#784c24'
    : (ring.geom === 'wolf' ? '#10b981' : spirit.secondaryColor);

  const primaryCol = new THREE.Color(config.primaryColor || defaultPrimary);
  const secondaryCol = new THREE.Color(config.secondaryColor || defaultSecondary);
  const metalCol = new THREE.Color(isWood ? '#a56e37' : finish.color);
  const goldCol = new THREE.Color('#f6cf65');
  const wakeCol = isWood ? goldCol.clone() : new THREE.Color(spirit.primaryColor || primaryCol);

  const root = new THREE.Group();
  const body = new THREE.Group(); // tilts with gyro wobble
  const spinner = new THREE.Group(); // spins rapidly around Y
  body.add(spinner);
  root.add(body);

  // Crisp 1999 Cel-Shaded Anime Materials
  const ringBodyMat = createAnimeMaterial({
    color: isWood ? '#b98346' : primaryCol,
    map: isWood ? getTexture('wood') : undefined,
    emissive: isWood ? '#000000' : primaryCol,
    emissiveIntensity: isWood ? 0 : 0.05,
  });
  const metalMat = createAnimeMaterial({
    color: isWood ? '#9c6630' : metalCol.clone().lerp(new THREE.Color('#f8fafc'), 0.25),
    map: getTexture(isWood ? 'wood' : (finish.tex || 'brushedMetal')),
  });
  const brightSilverMat = createAnimeMaterial({
    color: isWood ? '#c8a052' : '#e5ebf5',
    map: getTexture(isWood ? 'wood' : 'brushedMetal'),
  });
  const accentMat = createAnimeMaterial({
    color: secondaryCol,
    emissive: isWood ? '#000000' : secondaryCol,
    emissiveIntensity: isWood ? 0 : 0.14 + (lvl - 1) * 0.015,
  });
  const ventDarkMat = createAnimeMaterial({ color: '#1a1e2e' });
  const gemMat = createAnimeMaterial({
    color: ring.geom === 'demon' ? '#ef4444' : (ring.geom === 'wolf' ? '#10b981' : secondaryCol),
    emissive: ring.geom === 'demon' ? '#ef4444' : (ring.geom === 'wolf' ? '#10b981' : primaryCol),
    emissiveIntensity: 0.42,
  });
  const goldBoltMat = createAnimeMaterial({
    color: goldCol,
    emissive: goldCol,
    emissiveIntensity: 0.28 + (lvl >= 7 ? 0.18 : 0),
  });

  const ink = (m, w = 0.025) => {
    addMangaOutline(m, w, '#120f1a');
    return m;
  };

  // ===========================================================================
  // TIER 1: ATTACK RING (Sculpted ExtrudeGeometry with bevels & hollow cutouts)
  // ===========================================================================
  const ringGroup = new THREE.Group();
  ringGroup.position.y = 0.34;

  if (isWood) {
    // Authentic hand-turned Kızılçam wooden starter Topaç!
    const woodMain = ink(new THREE.Mesh(
      new THREE.CylinderGeometry(1.14, 1.02, 0.24, 24),
      ringBodyMat
    ), 0.028);
    woodMain.position.y = 0.11;
    woodMain.castShadow = true;
    ringGroup.add(woodMain);

    const woodRim = ink(new THREE.Mesh(
      new THREE.TorusGeometry(1.09, 0.08, 10, 28),
      createAnimeMaterial({ color: '#784c24', map: getTexture('wood') })
    ), 0.02);
    woodRim.rotation.x = Math.PI / 2;
    woodRim.position.y = 0.13;
    ringGroup.add(woodRim);

    const latheRing = ink(new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.04, 8, 24),
      createAnimeMaterial({ color: '#5c3818', map: getTexture('wood') })
    ), 0.015);
    latheRing.rotation.x = Math.PI / 2;
    latheRing.position.y = 0.23;
    ringGroup.add(latheRing);

    const brassBand = ink(new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.036, 8, 24),
      createAnimeMaterial({ color: '#c8a052', emissive: '#6e4e18', emissiveIntensity: 0.06 })
    ), 0.014);
    brassBand.rotation.x = Math.PI / 2;
    brassBand.position.y = 0.245;
    ringGroup.add(brassBand);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const dot = ink(new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.065, 0.04, 8),
        accentMat
      ), 0.01);
      dot.position.set(Math.cos(a) * 0.96, 0.24, Math.sin(a) * 0.96);
      ringGroup.add(dot);
    }
  } else {
    // Authentic molded 1999 sculpted Attack Ring with bevel & hollow cutout windows!
    const ringShape = _buildSculptedRingShape(ring.geom);
    const ringGeo = new THREE.ExtrudeGeometry(ringShape, {
      depth: 0.20,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.024,
      bevelSegments: 2,
      curveSegments: 16,
    });
    const moldedRing = ink(new THREE.Mesh(ringGeo, ringBodyMat), 0.026);
    moldedRing.rotation.x = -Math.PI / 2;
    moldedRing.position.y = 0.02;
    moldedRing.castShadow = true;
    ringGroup.add(moldedRing);

    // Subtle dark mechanical inner rim ring lining the cutout recess
    const innerRim = ink(new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.038, 8, 28),
      ventDarkMat
    ), 0.014);
    innerRim.rotation.x = Math.PI / 2;
    innerRim.position.y = 0.22;
    ringGroup.add(innerRim);

    // Archetype-specific 1999 stickers, louvers, shoulder gems & crest inserts!
    if (ring.geom === 'wolf' || ring.geom === 'demon') {
      // Dragoon S / Weiss Tiger: 4 swept louvers (3 dark intake ribs) + diamond shoulder gems
      for (let i = 0; i < 4; i++) {
        const a = i * (Math.PI / 2) + 0.14;
        const holder = new THREE.Group();
        holder.rotation.y = a;

        // 3 crisp angled dark louver groove ribs on each swept claw blade
        for (let l = 0; l < 3; l++) {
          const rib = new THREE.Mesh(
            new THREE.BoxGeometry(0.18 - l * 0.025, 0.032, 0.045),
            ventDarkMat
          );
          rib.position.set(1.01 + l * 0.04, 0.245, -0.06 - l * 0.11);
          rib.rotation.y = 0.35;
          holder.add(rib);
        }

        // Contrasting diamond vent/gem insert inside inked bezel
        const bezel = ink(new THREE.Mesh(
          new THREE.BoxGeometry(0.20, 0.045, 0.13),
          ventDarkMat
        ), 0.012);
        bezel.position.set(0.84, 0.24, 0.16);
        bezel.rotation.y = -0.5;
        holder.add(bezel);

        const gem = ink(new THREE.Mesh(
          new THREE.OctahedronGeometry(0.065, 0),
          gemMat
        ), 0.01);
        gem.scale.set(1.35, 0.55, 0.85);
        gem.position.set(0.84, 0.268, 0.16);
        gem.rotation.y = -0.5;
        holder.add(gem);

        // Swept silver chamfer fang trim on blade leading edge
        const fangTrim = ink(new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.055, 0.08),
          brightSilverMat
        ), 0.014);
        fangTrim.position.set(1.09, 0.235, 0.18);
        fangTrim.rotation.y = -0.52;
        holder.add(fangTrim);

        ringGroup.add(holder);
      }
    } else if (ring.geom === 'wing' || ring.geom === 'sun') {
      // Dranzer S style: twin broad phoenix-wing flame decals + yellow shoulder trapezoids!
      const flameTex = getFlameWingTexture('#' + primaryCol.getHexString(), '#' + secondaryCol.getHexString(), ring.geom === 'sun');
      const flameMat = new THREE.MeshBasicMaterial({ map: flameTex, transparent: true, side: THREE.DoubleSide });
      const trapTex = getTrapezoidStickerTexture('#facc15', '#120f1a', '#ffffff');
      const trapMat = new THREE.MeshBasicMaterial({ map: trapTex, side: THREE.DoubleSide });

      for (let i = 0; i < 2; i++) {
        const wingHolder = new THREE.Group();
        wingHolder.rotation.y = i * Math.PI;

        // Broad curved red->orange->yellow flame wing sticker laid flat atop the lobe
        const decal = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.36), flameMat);
        decal.rotation.x = -Math.PI / 2;
        decal.rotation.z = -0.22;
        decal.position.set(0.92, 0.258, 0.14);
        wingHolder.add(decal);

        // Mirror tail feather sticker on trailing side of lobe
        const decalB = new THREE.Mesh(new THREE.PlaneGeometry(0.60, 0.28), flameMat);
        decalB.rotation.x = -Math.PI / 2;
        decalB.rotation.z = 2.65;
        decalB.position.set(0.88, 0.256, -0.20);
        wingHolder.add(decalB);

        // Contrasting yellow shoulder trapezoid decal
        const trap = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.16), trapMat);
        trap.rotation.x = -Math.PI / 2;
        trap.position.set(0, 0.258, 0.90);
        wingHolder.add(trap);

        // Crisp raised ridge bumper behind sticker
        const crestFin = ink(new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.08, 0.44),
          brightSilverMat
        ), 0.014);
        crestFin.position.set(1.16, 0.18, 0);
        wingHolder.add(crestFin);

        ringGroup.add(wingHolder);
      }
    } else {
      // Draciel S style: 4 orange/black corner trapezoid decals + 4 white/navy shield-crest inserts
      const trapTex = getTrapezoidStickerTexture('#f97316', '#120f1a', '#fef08a');
      const trapMat = new THREE.MeshBasicMaterial({ map: trapTex, side: THREE.DoubleSide });
      const shieldTex = getShieldCrestTexture(
        ring.geom === 'lotus' ? '#047857' : '#1e3a8a',
        '#' + secondaryCol.getHexString()
      );
      const shieldMat = new THREE.MeshBasicMaterial({ map: shieldTex, side: THREE.DoubleSide });

      for (let i = 0; i < 4; i++) {
        const holder = new THREE.Group();
        holder.rotation.y = i * (Math.PI / 2);

        // Corner orange/black trapezoid sticker
        const cornerSticker = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.17), trapMat);
        cornerSticker.rotation.x = -Math.PI / 2;
        cornerSticker.rotation.z = Math.PI / 4;
        cornerSticker.position.set(0.74, 0.258, 0.74);
        holder.add(cornerSticker);

        // Recessed white/navy shield-crest insert between gear lugs
        const shieldInsert = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), shieldMat);
        shieldInsert.rotation.x = -Math.PI / 2;
        shieldInsert.rotation.z = -Math.PI / 2;
        shieldInsert.position.set(0.95, 0.258, 0);
        holder.add(shieldInsert);

        // Molded bumper lip on outer lug face
        const bumper = ink(new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 0.09, 0.34),
          brightSilverMat
        ), 0.013);
        bumper.position.set(1.16, 0.14, 0);
        holder.add(bumper);

        ringGroup.add(holder);
      }
    }
  }

  // --- Upgrade Evolution Lv.4+: Metallic Gold Shoulder Bolts / Orkhon Lock Studs ---
  let runeStudsGroup = null;
  if (lvl >= 4) {
    runeStudsGroup = new THREE.Group();
    const studCount = lvl >= 7 ? 8 : 6;
    for (let i = 0; i < studCount; i++) {
      const a = (i / studCount) * Math.PI * 2 + Math.PI / studCount;
      const sh = new THREE.Group();
      sh.rotation.y = a;

      const bezel = ink(new THREE.Mesh(
        new THREE.CylinderGeometry(0.082, 0.098, 0.055, 6),
        ventDarkMat
      ), 0.012);
      bezel.position.set(0.94, 0.255, 0);
      sh.add(bezel);

      const bolt = ink(new THREE.Mesh(
        new THREE.OctahedronGeometry(0.068, 0),
        goldBoltMat
      ), 0.013);
      bolt.scale.set(1.0, 1.15, 0.9);
      bolt.position.set(0.94, 0.295, 0);
      sh.add(bolt);

      if (lvl >= 6) {
        const bar = ink(new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 0.03, 0.036),
          goldBoltMat
        ), 0.01);
        bar.position.set(0.94, 0.278, 0);
        bar.rotation.y = Math.PI / 2;
        sh.add(bar);
      }
      runeStudsGroup.add(sh);
    }
    ringGroup.add(runeStudsGroup);
  }

  // --- Circular Notched Bit-Chip + Horizontal Bit-Protector Locking Bridge (Dragoon S!) ---
  const chipBezel = ink(new THREE.Mesh(
    new THREE.CylinderGeometry(0.53, 0.56, 0.14, 32),
    isWood ? createAnimeMaterial({ color: '#784c24', map: getTexture('wood') }) : brightSilverMat
  ), 0.02);
  chipBezel.position.y = 0.22;
  ringGroup.add(chipBezel);

  // 4 authentic Bit-Chip locking tab notches around the circular rim (N/S/E/W)
  for (let i = 0; i < 4; i++) {
    const a = i * (Math.PI / 2);
    const tab = ink(new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.08, 0.11),
      isWood ? createAnimeMaterial({ color: '#c8a052' }) : accentMat
    ), 0.012);
    tab.position.set(Math.cos(a) * 0.53, 0.275, Math.sin(a) * 0.53);
    tab.rotation.y = -a + Math.PI / 2;
    ringGroup.add(tab);
  }

  // Round circular Bit-Chip face sticker
  const bitChipSticker = new THREE.Mesh(
    new THREE.CircleGeometry(0.47, 32),
    new THREE.MeshBasicMaterial({ map: loadBitChipTexture(spirit) })
  );
  bitChipSticker.rotation.x = -Math.PI / 2;
  bitChipSticker.position.y = 0.296;
  ringGroup.add(bitChipSticker);

  // Iconic horizontal silver/white Bit-Protector locking bridge spanning left-to-right!
  if (!isWood) {
    for (const s of [-1, 1]) {
      const bridgeArm = ink(new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.065, 0.19),
        brightSilverMat
      ), 0.014);
      bridgeArm.position.set(s * 0.69, 0.26, 0);
      ringGroup.add(bridgeArm);

      const lockClip = ink(new THREE.Mesh(
        new THREE.BoxGeometry(0.085, 0.11, 0.13),
        ventDarkMat
      ), 0.01);
      lockClip.position.set(s * 0.85, 0.245, 0);
      ringGroup.add(lockClip);
    }
  }

  spinner.add(ringGroup);

  // ===========================================================================
  // TIER 2: GLEAMING WIDE METALLIC WEIGHT DISK (visibly exposed under cutouts!)
  // ===========================================================================
  const diskGroup = new THREE.Group();
  diskGroup.position.y = 0.14;

  const diskSides = disk.sides || 8;
  const diskCore = ink(new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.02, 0.19, diskSides),
    metalMat
  ), 0.024);
  diskCore.castShadow = true;
  diskGroup.add(diskCore);

  // Upper gleaming beveled steel lip visible straight through Attack Ring cutout windows
  const diskTopLip = ink(new THREE.Mesh(
    new THREE.CylinderGeometry(0.90, 0.96, 0.055, diskSides),
    brightSilverMat
  ), 0.016);
  diskTopLip.position.y = 0.11;
  diskGroup.add(diskTopLip);

  // Machined dark mid-rim groove accent
  const diskGroove = new THREE.Mesh(
    new THREE.TorusGeometry(0.985, 0.026, 6, Math.max(diskSides, 16)),
    ventDarkMat
  );
  diskGroove.rotation.x = Math.PI / 2;
  diskGroup.add(diskGroove);

  spinner.add(diskGroup);

  // ===========================================================================
  // TIER 3: BLADE BASE / SPIN GEAR HOUSING (narrower tier with dual locking clips)
  // ===========================================================================
  const baseGroup = new THREE.Group();
  baseGroup.position.y = -0.02;

  const baseHousing = ink(new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.48, 0.19, 16),
    isWood ? createAnimeMaterial({ color: '#8f5a2a', map: getTexture('wood') }) : accentMat
  ), 0.022);
  baseHousing.castShadow = true;
  baseGroup.add(baseHousing);

  // Dual opposing horizontal Blade Base locking clips
  for (const s of [-1, 1]) {
    const clip = ink(new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.09, 0.24),
      brightSilverMat
    ), 0.014);
    clip.position.set(s * 0.61, 0.02, 0);
    baseGroup.add(clip);
  }
  spinner.add(baseGroup);

  // ===========================================================================
  // TIER 4: COMPACT SPIN TIP
  // ===========================================================================
  const tipGroup = new THREE.Group();
  tipGroup.position.y = -0.18;
  let tipMesh;
  if (tip.shape === 'flat') {
    tipMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.28, 14), brightSilverMat);
  } else if (tip.shape === 'ball') {
    const shaft = ink(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.20, 0.16, 12), metalMat), 0.018);
    shaft.position.y = 0.06;
    tipGroup.add(shaft);
    tipMesh = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), brightSilverMat);
    tipMesh.position.y = -0.05;
  } else if (tip.shape === 'spring') {
    const coil = ink(new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 16), goldBoltMat), 0.014);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = 0.03;
    tipGroup.add(coil);
    tipMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.24, 12), brightSilverMat);
    tipMesh.position.y = -0.05;
  } else if (tip.shape === 'spike') {
    tipMesh = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.34, 12), brightSilverMat);
    tipMesh.rotation.x = Math.PI;
  } else if (tip.shape === 'mag') {
    const halo = ink(new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 20), gemMat), 0.013);
    halo.rotation.x = Math.PI / 2;
    tipGroup.add(halo);
    tipMesh = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.32, 14), brightSilverMat);
    tipMesh.rotation.x = Math.PI;
  } else {
    tipMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.34, 0.28, 14),
      isWood ? createAnimeMaterial({ color: '#784c24', map: getTexture('wood') }) : brightSilverMat
    );
    tipMesh.rotation.x = Math.PI;
  }
  tipMesh.castShadow = true;
  ink(tipMesh, 0.02);
  tipGroup.add(tipMesh);
  spinner.add(tipGroup);

  // ===========================================================================
  // 1999 ANIME 4-TIER SPINNING MOTION-STREAK SHELL (cross-fades at rpmRatio >= 0.25!)
  // ===========================================================================
  const spinBlurShell = new THREE.Group();
  spinBlurShell.visible = false;

  // Profile coordinates precisely matching the 4-tier Topaç silhouette (bottom -> top)
  const lathePts = [
    new THREE.Vector2(0.08, -0.34), // 0  tip bottom
    new THREE.Vector2(0.24, -0.24), // 1  tip mid
    new THREE.Vector2(0.36, -0.14), // 2  tip shoulder
    new THREE.Vector2(0.42, -0.09), // 3  base bottom tuck
    new THREE.Vector2(0.55, -0.06), // 4  blade base lower
    new THREE.Vector2(0.70,  0.02), // 5  blade base mid
    new THREE.Vector2(0.76,  0.06), // 6  blade base upper
    new THREE.Vector2(0.99,  0.08), // 7  weight disk lower lip
    new THREE.Vector2(1.06,  0.14), // 8  weight disk outer rim
    new THREE.Vector2(1.04,  0.22), // 9  weight disk upper bevel
    new THREE.Vector2(1.01,  0.26), // 10 disk/ring waist groove
    new THREE.Vector2(1.24,  0.29), // 11 attack ring lower skirt
    new THREE.Vector2(1.30,  0.39), // 12 attack ring outer streak
    new THREE.Vector2(1.28,  0.49), // 13 attack ring upper shoulder
    new THREE.Vector2(1.18,  0.54), // 14 attack ring top bevel
    new THREE.Vector2(0.98,  0.58), // 15 top chamfer cap
  ];
  const shellGeo = new THREE.LatheGeometry(lathePts, 40);
  const streakTex = getSpinStreakTexture(
    '#' + primaryCol.getHexString(),
    '#' + secondaryCol.getHexString(),
    '#' + metalCol.getHexString(),
    isWood
  );
  const shellMat = new THREE.MeshBasicMaterial({
    map: streakTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shellMesh = new THREE.Mesh(shellGeo, shellMat);
  spinBlurShell.add(shellMesh);

  // Matching fading black anime manga ink hull outline (never leaves ghost silhouette at rest!)
  const shellOutlineMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uWidth: { value: 0.042 },
      uColor: { value: new THREE.Color('#120f1a') },
      uOpacity: { value: 0.0 },
    },
    vertexShader: `
      uniform float uWidth;
      void main() {
        vec3 extruded = position + normalize(normal) * uWidth;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(extruded, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() {
        gl_FragColor = vec4(uColor, uOpacity);
      }
    `,
  });
  const shellOutline = new THREE.Mesh(shellGeo, shellOutlineMat);
  spinBlurShell.add(shellOutline);

  // Subtle grounded contact blur ring for backwards compat (hidden below rpmRatio 0.30)
  const blurRing = new THREE.Mesh(
    new THREE.RingGeometry(0.98, 1.38, 36),
    new THREE.MeshBasicMaterial({
      color: isWood ? '#e6ba7d' : primaryCol,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  blurRing.rotation.x = -Math.PI / 2;
  blurRing.position.y = 0.04;
  spinBlurShell.add(blurRing);

  body.add(spinBlurShell);

  // --- Subtle Upgrade Evolution Lv.7+: Sleek Twin Anime Wind-Slash Streak Arcs ---
  let cycloneGroup = null;
  let cycloneArcA = null;
  let cycloneArcB = null;
  if (lvl >= 7) {
    cycloneGroup = new THREE.Group();
    cycloneGroup.position.y = 0.38;

    const cycMatA = createAnimeMaterial({
      color: isWood ? goldCol : primaryCol,
      emissive: isWood ? goldCol : primaryCol,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.84,
    });
    const cycMatB = createAnimeMaterial({
      color: goldCol,
      emissive: goldCol,
      emissiveIntensity: 0.62,
      transparent: true,
      opacity: 0.82,
    });

    cycloneArcA = new THREE.Group();
    cycloneArcB = new THREE.Group();
    for (let i = 0; i < 2; i++) {
      const s1 = new THREE.Mesh(
        new THREE.TorusGeometry(1.42, 0.036, 6, 26, Math.PI * 0.56),
        cycMatA
      );
      s1.rotation.x = Math.PI / 2 + 0.10;
      s1.rotation.z = i * Math.PI;
      ink(s1, 0.013);
      cycloneArcA.add(s1);

      const s2 = new THREE.Mesh(
        new THREE.TorusGeometry(1.56, 0.028, 6, 28, Math.PI * 0.44),
        cycMatB
      );
      s2.rotation.x = Math.PI / 2 - 0.12;
      s2.rotation.z = i * Math.PI + Math.PI * 0.5;
      ink(s2, 0.011);
      cycloneArcB.add(s2);
    }
    cycloneGroup.add(cycloneArcA, cycloneArcB);
    body.add(cycloneGroup);
  }

  // ===========================================================================
  // SACRED SPIRIT AWAKENING AURA (ONLY ignites when energyRatio >= 0.99 for [R]!)
  // ===========================================================================
  const awakeningGroup = new THREE.Group();
  awakeningGroup.position.y = 0.32;
  awakeningGroup.visible = false;

  const wakeDiscMat = new THREE.MeshBasicMaterial({
    color: wakeCol,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const wakeDisc = new THREE.Mesh(new THREE.RingGeometry(1.42, 1.92, 40), wakeDiscMat);
  wakeDisc.rotation.x = -Math.PI / 2;
  awakeningGroup.add(wakeDisc);

  const wakeRuneMat = new THREE.MeshBasicMaterial({
    map: getTexture('runeRing'),
    color: goldCol,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const wakeRune = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 3.9), wakeRuneMat);
  wakeRune.rotation.x = -Math.PI / 2;
  wakeRune.position.y = 0.04;
  awakeningGroup.add(wakeRune);

  const wakeCrownMat = createAnimeMaterial({
    color: goldCol,
    emissive: wakeCol,
    emissiveIntensity: 0.92,
    transparent: true,
    opacity: 0.92,
  });
  const wakeTorusMain = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.056, 8, 36), wakeCrownMat);
  wakeTorusMain.rotation.x = Math.PI / 2;
  wakeTorusMain.position.y = 0.06;
  ink(wakeTorusMain, 0.016);
  awakeningGroup.add(wakeTorusMain);

  const wakeTorusTilt = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.036, 8, 36), wakeCrownMat);
  wakeTorusTilt.rotation.x = Math.PI / 2 + 0.34;
  wakeTorusTilt.position.y = 0.16;
  awakeningGroup.add(wakeTorusTilt);

  const wakeShards = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const shard = ink(new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), wakeCrownMat), 0.016);
    shard.scale.set(0.85, 1.85, 0.65);
    shard.position.set(Math.cos(a) * 1.82, 0.24, Math.sin(a) * 1.82);
    wakeShards.add(shard);
  }
  awakeningGroup.add(wakeShards);
  body.add(awakeningGroup);

  const glowLight = new THREE.PointLight(isWood ? goldCol : wakeCol, isWood ? 0.28 : 0.62, 6.0);
  glowLight.position.y = 0.9;
  root.add(glowLight);

  let spinTime = 0;

  root.userData = {
    body,
    spinner,
    ringGroup,
    diskGroup,
    baseGroup,
    tipGroup,
    blurRing,
    spinBlurShell,
    cycloneGroup,
    awakeningGroup,
    glowLight,
    spirit,
    isWood,
    upgradeLevel: lvl,
    setExploded(val) {
      const t = val ? 1 : 0;
      ringGroup.position.y = 0.34 + t * 0.72;
      diskGroup.position.y = 0.14 + t * 0.14;
      baseGroup.position.y = -0.02 - t * 0.30;
      tipGroup.position.y = -0.18 - t * 0.68;
    },
    updateSpin(dt, rpmRatio = 1, wobble = 0, energyRatio = 0) {
      const safeDt = Math.min(dt, 0.08);
      spinTime += safeDt;
      const rpm = Math.max(0, rpmRatio);
      const speed = 28 * Math.max(0.05, rpm);
      spinner.rotation.y += speed * safeDt;

      // 1999 Anime 4-tier spinning motion-streak shell:
      // Hidden cleanly at rest/Workshop/low RPM (< 0.25) so all sculpted details shine!
      // Smoothly cross-fades in above rpmRatio 0.25..0.52 during battle spin!
      const rawT = Math.max(0, Math.min(1, (rpm - 0.25) / 0.28));
      const blurBlend = rawT * rawT * (3 - 2 * rawT); // smoothstep
      if (blurBlend > 0.005) {
        spinBlurShell.visible = true;
        const shellAlpha = isWood ? blurBlend * 0.78 : blurBlend * 0.92;
        shellMat.opacity = shellAlpha;
        shellOutlineMat.uniforms.uOpacity.value = blurBlend * 0.88;
        blurRing.material.opacity = (isWood ? 0.14 : 0.22) * blurBlend;

        // Scroll horizontal speed-streak texture & spin shell fast
        streakTex.offset.x = (streakTex.offset.x - (1.4 + rpm * 3.8) * safeDt) % 1;
        shellMesh.rotation.y -= (6.5 + rpm * 14.0) * safeDt;

        // Slight energetic radial flare at peak RPM
        const stretchX = 1.0 + rpm * 0.035 + Math.sin(spinTime * 28) * 0.012 * rpm;
        const stretchZ = 1.0 + rpm * 0.025 + Math.cos(spinTime * 24) * 0.012 * rpm;
        spinBlurShell.scale.set(stretchX, 1.0, stretchZ);
      } else {
        spinBlurShell.visible = false;
        shellMat.opacity = 0;
        shellOutlineMat.uniforms.uOpacity.value = 0;
        blurRing.material.opacity = 0;
      }

      // Lv.7+ sleek twin wind-slash streak arcs
      if (cycloneGroup && cycloneArcA && cycloneArcB) {
        cycloneArcA.rotation.y += (3.2 + rpm * 7.8) * safeDt;
        cycloneArcB.rotation.y -= (2.6 + rpm * 6.2) * safeDt;
        cycloneGroup.scale.setScalar(0.96 + rpm * 0.10 + Math.sin(spinTime * 9) * 0.02);
        cycloneGroup.rotation.z = Math.sin(spinTime * 5) * 0.04 * rpm;
      }

      // Dramatic Sacred Spirit Awakening Aura (ONLY when energyRatio >= 0.99!)
      const isAwakened = energyRatio >= 0.99;
      awakeningGroup.visible = isAwakened;
      let wakeLightBoost = 0;
      if (isAwakened) {
        const pulse = Math.sin(spinTime * 11.5);
        const fastPulse = Math.sin(spinTime * 21.0);
        const s = 1.0 + pulse * 0.095;
        awakeningGroup.scale.set(s, 1.0 + fastPulse * 0.08, s);
        awakeningGroup.position.y = 0.30 + pulse * 0.08;
        wakeRune.rotation.z += 2.8 * safeDt;
        wakeTorusTilt.rotation.z -= 4.2 * safeDt;
        wakeShards.rotation.y += 5.4 * safeDt;
        wakeDiscMat.opacity = 0.62 + (pulse * 0.5 + 0.5) * 0.32;
        wakeRuneMat.opacity = 0.72 + (fastPulse * 0.5 + 0.5) * 0.26;
        wakeCrownMat.emissiveIntensity = 0.88 + (pulse * 0.5 + 0.5) * 0.55;
        wakeLightBoost = 2.2 + (pulse * 0.5 + 0.5) * 1.1;
      }

      glowLight.intensity = (isWood ? 0.16 + rpm * 0.24 : 0.32 + rpm * 0.72) + wakeLightBoost;

      if (wobble > 0.001) {
        body.rotation.x = Math.sin(spinTime * 25.0) * wobble;
        body.rotation.z = Math.cos(spinTime * 22.0) * wobble;
      } else {
        body.rotation.x *= 0.85;
        body.rotation.z *= 0.85;
      }
    }
  };

  return root;
}
