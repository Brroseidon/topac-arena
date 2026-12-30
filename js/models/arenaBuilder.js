import * as THREE from 'three';
import { ARENA_MAP } from '../data/arenas.js';
import { getTexture, getNormalTexture, getRoughnessTexture, createTrailCanvas } from '../engine/textures.js';
import { createAnimeMaterial, addMangaOutline, createAnimeSkyDome, createAnimeWaterMaterial, createAnimeLavaMaterial, createAnimeIceMaterial } from '../engine/toonStyle.js';

export const STADIUM_RADIUS = 46.0; // Vast playable real-terrain arena radius (11x larger area!)
export const BASIN_RADIUS = 22.0;   // Central sunken battle pool radius
export const WORLD_GROUND_SIZE = 220;
export const TRAIL_WORLD_SIZE = 104;

// Smoothstep helper
function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// 1999 Bakuten Shoot Beystadium tactical floor markings (transparent decal, crisp ink outlines)
function createStadiumTacticalTexture(arenaId, cfg) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  const cx = 512, cy = 512;

  const isLightFloor = arenaId === 'glacier' || arenaId === 'celestial';
  const isWarmFloor = arenaId === 'desert' || arenaId === 'ruins';
  const ink = '#120f1a';
  const primary =
    arenaId === 'desert' ? '#fef08a' :
    arenaId === 'volcano' ? '#ff9e2c' :
    arenaId === 'sewer' ? '#a3e635' :
    arenaId === 'glacier' ? '#0284c7' :
    arenaId === 'celestial' ? '#d97706' :
    arenaId === 'swamp' ? '#6ee7b7' :
    (cfg.palette?.[1] || '#38bdf8');
  const secondary =
    arenaId === 'volcano' ? '#ef4444' :
    arenaId === 'desert' ? '#f97316' :
    arenaId === 'sewer' ? '#38bdf8' :
    isLightFloor ? '#1e3a8a' : '#f8fafc';
  const zoneTint = isLightFloor ? 'rgba(14, 116, 144, 0.08)' : isWarmFloor ? 'rgba(250, 204, 21, 0.08)' : 'rgba(255, 255, 255, 0.06)';
  const outerRingAlpha = arenaId === 'sewer' || arenaId === 'swamp' ? 0.68 : 0.84;

  ctx.clearRect(0, 0, 1024, 1024);
  ctx.save();
  ctx.globalAlpha = outerRingAlpha;

  // Subtle tinted inner attack zone ring
  ctx.fillStyle = zoneTint;
  ctx.beginPath();
  ctx.arc(cx, cy, 315, 0, Math.PI * 2);
  ctx.arc(cx, cy, 126, 0, Math.PI * 2, true);
  ctx.fill();

  const drawInkedRing = (radius, lineWidth, color, inkExtra = 8, dash = []) => {
    ctx.save();
    ctx.setLineDash(dash);
    ctx.lineCap = 'butt';
    ctx.strokeStyle = ink;
    ctx.lineWidth = lineWidth + inkExtra;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  // Outer defense perimeter ring (just inside basin rim)
  drawInkedRing(472, 16, primary, 12);
  drawInkedRing(442, 7, secondary, 6, [36, 22]);

  // Mid clash ring separating Attack / Defense zones
  drawInkedRing(314, 14, secondary, 10);
  drawInkedRing(286, 5, primary, 4, [24, 18]);

  // 4 painted diagonal sector divider ticks between defense & attack zones
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.fillStyle = primary;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(328, -14);
    ctx.lineTo(426, -22);
    ctx.lineTo(426, 22);
    ctx.lineTo(328, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 4 bold directional triangle arrows (N/S/E/W pointing into center clash zone)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);

    // Outer large inward arrow
    ctx.fillStyle = primary;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 10;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(222, 0);
    ctx.lineTo(362, -52);
    ctx.lineTo(338, 0);
    ctx.lineTo(362, 52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner bright cel arrow stripe
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.moveTo(254, 0);
    ctx.lineTo(330, -24);
    ctx.lineTo(318, 0);
    ctx.lineTo(330, 24);
    ctx.closePath();
    ctx.fill();

    // Small chevron near outer perimeter
    ctx.fillStyle = secondary;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(384, 0);
    ctx.lineTo(428, -28);
    ctx.lineTo(428, 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // Center crisp inked launch circle + crosshair ticks
  drawInkedRing(126, 13, primary, 10);
  drawInkedRing(92, 6, secondary, 5);
  ctx.fillStyle = isLightFloor ? 'rgba(255, 255, 255, 0.25)' : 'rgba(18, 15, 26, 0.32)';
  ctx.beginPath();
  ctx.arc(cx, cy, 88, 0, Math.PI * 2);
  ctx.fill();

  // Sharp 4-point launch star cross inside center circle
  ctx.fillStyle = primary;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 8;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? 78 : 26;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Thin crisp axis lines joining center circle to mid clash ring
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(132, 0);
    ctx.lineTo(208, 0);
    ctx.stroke();
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(132, 0);
    ctx.lineTo(208, 0);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// Deterministic real-terrain height function shared between arena mesh & Topaç physics!
export function getTerrainHeightAt(arenaId, x, z) {
  const r = Math.hypot(x, z);

  // Central sunken battle pool / basin (-2.6m deep at center, rising smoothly to 0m rim at r=22m)
  const basin = -2.65 * (1 - smoothstep(0, BASIN_RADIUS, r));

  // Keep player standoff launch platforms at (0, ±24.5) level & crisp
  const platS = Math.hypot(x, z - 24.5);
  const platN = Math.hypot(x, z + 24.5);
  const platMask = smoothstep(3.5, 9.0, Math.min(platS, platN));

  // Arena-specific outer natural relief
  let relief = 0;
  const outer = smoothstep(14, 42, r);
  const farCliff = smoothstep(45, 72, r) * 14.0;

  if (arenaId === 'desert') {
    const dune = Math.sin(x * 0.09 + Math.cos(z * 0.07) * 1.4) * 1.85 + Math.cos(z * 0.11 - x * 0.04) * 1.1;
    // Slight soft sand drift banks entering inside the pool too!
    const innerDrift = (Math.sin(x * 0.15 + z * 0.12) * 0.35 + 0.25) * smoothstep(5, 19, r);
    relief = (dune * outer + innerDrift) * platMask + farCliff * 0.85;
  } else if (arenaId === 'glacier') {
    const drift = Math.sin(x * 0.11) * Math.cos(z * 0.09) * 1.65;
    relief = drift * outer * platMask + farCliff * 1.35;
  } else if (arenaId === 'volcano') {
    relief = (Math.sin(x * 0.12 + z * 0.08) * 1.4 + Math.cos(r * 0.2) * 0.5) * outer * platMask + farCliff * 1.25;
  } else if (arenaId === 'sewer') {
    // Wide sunken storm-drain channel with raised concrete ledges on far sides
    const sideBank = smoothstep(26, 40, Math.abs(x)) * 1.15;
    relief = sideBank * platMask + smoothstep(46, 56, r) * 8.0;
  } else if (arenaId === 'swamp') {
    relief = (Math.sin(x * 0.1 + z * 0.1) * 0.75) * outer * platMask + farCliff * 0.55;
  } else if (arenaId === 'city' || arenaId === 'harbor') {
    relief = smoothstep(46, 58, r) * 3.0;
  } else if (arenaId === 'celestial') {
    relief = Math.sin(x * 0.08) * Math.cos(z * 0.08) * 0.65 * outer * platMask;
  } else {
    // forest / ruins
    relief = (Math.sin(x * 0.085) * Math.cos(z * 0.075) * 1.35) * outer * platMask + farCliff * 0.85;
  }

  return basin + relief;
}

// Backwards-compatible fallback helper
export function getBowlHeight(x, z, arenaId = 'desert') {
  return getTerrainHeightAt(arenaId, x, z);
}

// Sewer & rainy puddle layout (shared between visual glossy puddles and splash physics!)
export const ARENA_PUDDLES = {
  sewer: [
    { x: 0, z: 0, r: 10.5 },
    { x: -15, z: -8, r: 6.8 },
    { x: 14, z: 9, r: 7.4 },
    { x: -12, z: 16, r: 6.2 },
    { x: 18, z: -15, r: 6.6 },
    { x: 0, z: -30, r: 7.2 },
    { x: 0, z: 32, r: 6.8 },
  ],
  swamp: [
    { x: -8, z: -4, r: 8.2 },
    { x: 11, z: 7, r: 7.6 },
    { x: -18, z: 14, r: 6.8 },
    { x: 16, z: -16, r: 7.2 },
  ],
  city: [
    { x: -9, z: 6, r: 6.4 },
    { x: 10, z: -8, r: 5.8 },
    { x: -4, z: -18, r: 5.5 },
  ],
  harbor: [
    { x: 0, z: 0, r: 7.8 },
    { x: -16, z: -10, r: 6.2 },
    { x: 17, z: 12, r: 6.0 },
  ],
};

export function getSurfaceTypeAt(arenaId, x, z) {
  const r = Math.hypot(x, z);
  // Check water puddles first so droplets splash cleanly!
  const puddles = ARENA_PUDDLES[arenaId];
  if (puddles) {
    for (const p of puddles) {
      if (Math.hypot(x - p.x, z - p.z) < p.r) return 'water';
    }
  }
  if (arenaId === 'desert') return 'sand';
  if (arenaId === 'glacier') return r < 18 ? 'ice' : 'snow';
  if (arenaId === 'swamp') return r < 16 ? 'mud' : 'dirt';
  if (arenaId === 'volcano') return (r > 18 && r < 24 && Math.sin(x * 0.25) > 0.55) ? 'lava' : 'rock';
  if (arenaId === 'sewer') return 'wetconcrete';
  if (arenaId === 'forest') return r < 16 ? 'dirt' : 'grass';
  return 'stone';
}

export function buildArena(arenaId = 'desert') {
  const cfg = ARENA_MAP[arenaId] || ARENA_MAP.desert;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(cfg.skyTop);
  scene.fog = new THREE.FogExp2(cfg.fogColor, arenaId === 'sewer' ? 0.011 : 0.0052);

  // Vibrant Painted 1999-2005 Anime Sky Dome with cel-shaded cumulus clouds!
  const cloudHex = arenaId === 'desert' ? '#fff0d1' : arenaId === 'volcano' ? '#ffae78' : arenaId === 'sewer' ? '#243026' : '#fffaf0';
  const midHex = arenaId === 'desert' ? '#f0a85a' : arenaId === 'forest' ? '#58a8ea' : cfg.skyBottom;
  scene.add(createAnimeSkyDome(cfg.skyTop, midHex, cfg.skyBottom, cloudHex, 290));

  // Grounded Cinematic Natural Lighting
  const hemi = new THREE.HemisphereLight(
    arenaId === 'sewer' ? '#58695e' : cfg.palette[1],
    arenaId === 'desert' ? '#9e6b3b' : '#262b2f',
    arenaId === 'sewer' ? 0.72 : 0.66
  );
  scene.add(hemi);

  const dir = new THREE.DirectionalLight(arenaId === 'desert' ? '#ffe2b0' : arenaId === 'glacier' ? '#e8f5ff' : '#fff0d6', arenaId === 'sewer' ? 0.85 : 1.75);
  dir.position.set(48, 52, -38);
  dir.castShadow = true;
  dir.shadow.mapSize.set(2048, 2048);
  dir.shadow.camera.left = -62; dir.shadow.camera.right = 62;
  dir.shadow.camera.top = 62; dir.shadow.camera.bottom = -62;
  dir.shadow.bias = -0.0005;
  scene.add(dir);

  const rimLight = new THREE.DirectionalLight(arenaId === 'sewer' ? '#84cc16' : cfg.palette[1], 0.42);
  rimLight.position.set(-46, 26, 48);
  scene.add(rimLight);

  const stadiumGroup = new THREE.Group();
  scene.add(stadiumGroup);

  // --- 1. Massive High-Resolution Real Terrain Mesh (220x220m, 136x136 grid!) ---
  const seg = 136;
  const terrGeo = new THREE.PlaneGeometry(WORLD_GROUND_SIZE, WORLD_GROUND_SIZE, seg, seg);
  terrGeo.rotateX(-Math.PI / 2);
  const pos = terrGeo.attributes.position;
  const vCols = new Float32Array(pos.count * 3);
  const tmpC = new THREE.Color();

  const poolColor = new THREE.Color(
    arenaId === 'desert' ? '#b8814a' :
    arenaId === 'sewer' ? '#363d35' :
    arenaId === 'glacier' ? '#8ccae6' :
    arenaId === 'volcano' ? '#241e1d' :
    arenaId === 'swamp' ? '#293d2d' :
    arenaId === 'city' ? '#2a313c' :
    arenaId === 'harbor' ? '#3d4752' :
    arenaId === 'forest' ? '#4a3d2f' :
    arenaId === 'celestial' ? '#dfd6c2' : '#585d63'
  );
  const outerColor = new THREE.Color(
    arenaId === 'desert' ? '#d49d5e' :
    arenaId === 'sewer' ? '#42463d' :
    arenaId === 'glacier' ? '#dcecf5' :
    arenaId === 'volcano' ? '#302724' :
    arenaId === 'swamp' ? '#334d35' :
    arenaId === 'city' ? '#353d4a' :
    arenaId === 'harbor' ? '#4b5563' :
    arenaId === 'forest' ? '#355c32' :
    arenaId === 'celestial' ? '#ece5d6' : '#736c61'
  );

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeightAt(arenaId, x, z);
    pos.setY(i, y);

    const r = Math.hypot(x, z);
    const t = smoothstep(10, 28, r);
    tmpC.copy(poolColor).lerp(outerColor, t);
    // Natural tonal mottling (avoids sterile uniform look!)
    const n = (Math.sin(x * 0.14 + z * 0.11) * 0.04 + Math.cos(x * 0.29 - z * 0.21) * 0.03);
    tmpC.offsetHSL(0, 0, n);
    vCols[i * 3] = tmpC.r;
    vCols[i * 3 + 1] = tmpC.g;
    vCols[i * 3 + 2] = tmpC.b;
  }
  terrGeo.setAttribute('color', new THREE.BufferAttribute(vCols, 3));
  terrGeo.computeVertexNormals();

  const normKey =
    arenaId === 'desert' ? 'sandDunes' :
    arenaId === 'sewer' ? 'wetSewer' :
    arenaId === 'glacier' ? 'glacierIce' :
    arenaId === 'volcano' ? 'volcanicRock' :
    arenaId === 'swamp' ? 'mudSwamp' :
    arenaId === 'forest' ? 'forestSoil' :
    arenaId === 'celestial' ? 'celestialMarble' :
    arenaId === 'ruins' ? 'ancientStone' : 'cityAsphalt';

  const terrMat = createAnimeMaterial({
    vertexColors: true,
    normalMap: getNormalTexture(normKey, arenaId === 'desert' ? 3.4 : 2.6, 16),
    normalScale: new THREE.Vector2(arenaId === 'desert' ? 1.25 : 0.9, arenaId === 'desert' ? 1.25 : 0.9),
  });

  const terrainMesh = new THREE.Mesh(terrGeo, terrMat);
  terrainMesh.receiveShadow = true;
  stadiumGroup.add(terrainMesh);

  // --- 2. 1999 Beystadium Painted Tactical Basin Rings (zero Z-fighting conforming decal!) ---
  const decalSize = BASIN_RADIUS * 1.94;
  const decalSeg = 52;
  const decalGeo = new THREE.PlaneGeometry(decalSize, decalSize, decalSeg, decalSeg);
  decalGeo.rotateX(-Math.PI / 2);
  const dp = decalGeo.attributes.position;
  for (let i = 0; i < dp.count; i++) {
    const x = dp.getX(i), z = dp.getZ(i);
    dp.setY(i, getTerrainHeightAt(arenaId, x, z) + 0.03);
  }
  decalGeo.computeVertexNormals();
  const tacticalTex = createStadiumTacticalTexture(arenaId, cfg);
  const tacticalDecal = new THREE.Mesh(
    decalGeo,
    new THREE.MeshBasicMaterial({
      map: tacticalTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      opacity: arenaId === 'sewer' || arenaId === 'swamp' ? 0.78 : 0.9,
    })
  );
  tacticalDecal.name = 'stadiumTacticalRings';
  tacticalDecal.renderOrder = 1;
  stadiumGroup.add(tacticalDecal);

  // --- 3. Live Carved Trail Overlay Mesh (sand furrows / snow tracks / mud ruts!) ---
  const trail = createTrailCanvas(512);
  const tSeg = 64;
  const trailGeo = new THREE.PlaneGeometry(TRAIL_WORLD_SIZE, TRAIL_WORLD_SIZE, tSeg, tSeg);
  trailGeo.rotateX(-Math.PI / 2);
  const tp = trailGeo.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), z = tp.getZ(i);
    tp.setY(i, getTerrainHeightAt(arenaId, x, z) + 0.05);
  }
  trailGeo.computeVertexNormals();
  const trailMesh = new THREE.Mesh(
    trailGeo,
    new THREE.MeshBasicMaterial({
      map: trail.texture,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      opacity: arenaId === 'desert' || arenaId === 'glacier' || arenaId === 'swamp' ? 0.92 : 0.65,
    })
  );
  trailMesh.renderOrder = 2;
  stadiumGroup.add(trailMesh);

  // --- 3. Subtle Carved Basin Rim Ring (marks the central sunken battle pool!) ---
  const rimRingPts = [];
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const x = Math.cos(a) * BASIN_RADIUS;
    const z = Math.sin(a) * BASIN_RADIUS;
    rimRingPts.push(new THREE.Vector3(x, getTerrainHeightAt(arenaId, x, z) + 0.06, z));
  }
  const rimCurve = new THREE.CatmullRomCurve3(rimRingPts, true);
  const rimMesh = new THREE.Mesh(
    new THREE.TubeGeometry(rimCurve, 72, 0.28, 8, true),
    createAnimeMaterial({
      color: arenaId === 'desert' ? '#9e7044' : arenaId === 'sewer' ? '#5a5f54' : cfg.rimColor,
    })
  );
  addMangaOutline(rimMesh, 0.045, '#120f1a');
  rimMesh.receiveShadow = true;
  stadiumGroup.add(rimMesh);

  // --- 4. Opposing Face-to-Face Blader Launch Platforms (South +24.5 & North -24.5) ---
  const platMat = createAnimeMaterial({
    color: arenaId === 'desert' ? '#c9a675' : '#5b6675',
    normalMap: getNormalTexture('ancientStone', 1.8, 3),
  });
  for (const pz of [24.5, -24.5]) {
    const py = getTerrainHeightAt(arenaId, 0, pz);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 0.45, 20), platMat);
    addMangaOutline(pad, 0.055, '#120f1a');
    pad.position.set(0, py + 0.14, pz);
    pad.receiveShadow = true;
    pad.castShadow = true;
    stadiumGroup.add(pad);
  }

  // --- 5. Animated GLSL Reflective Water Puddles (Sewer, Swamp, City, Harbor!) ---
  const puddleMeshes = [];
  const puddles = ARENA_PUDDLES[arenaId] || [];
  for (const p of puddles) {
    const py = getTerrainHeightAt(arenaId, p.x, p.z);
    const pMat = createAnimeWaterMaterial(
      arenaId === 'sewer' ? '#1f4d42' : arenaId === 'swamp' ? '#243b2a' : '#1f5270',
      arenaId === 'sewer' ? '#9be8d8' : arenaId === 'swamp' ? '#8bd19e' : '#c8f0ff'
    );
    const pm = new THREE.Mesh(new THREE.CircleGeometry(p.r, 40), pMat);
    pm.rotation.x = -Math.PI / 2;
    // Follow lowest point across the puddle so it pools realistically inside the terrain!
    const lowY = Math.min(py, getTerrainHeightAt(arenaId, p.x, p.z));
    pm.position.set(p.x, lowY + 0.075, p.z);
    pm.renderOrder = 3;
    pm.receiveShadow = true;
    stadiumGroup.add(pm);
    puddleMeshes.push(pm);
  }

  // --- 6. Arena Props, Bumpers & Natural Landmarks (Huge Open Terrain!) ---
  const hazards = [];
  const boosters = [];
  const bumpers = [];
  const dynamicMeshes = [];

  if (arenaId === 'ruins') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const x = Math.cos(a) * 14.5, z = Math.sin(a) * 14.5;
      const y = getTerrainHeightAt(arenaId, x, z);
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.35, 6.2, 12),
        new THREE.MeshStandardMaterial({ color: '#6b675f', normalMap: getNormalTexture('ancientStone', 2.2, 2), roughness: 0.88 })
      );
      col.position.set(x, y + 3.0, z);
      col.castShadow = true;
      col.receiveShadow = true;
      stadiumGroup.add(col);
      bumpers.push({ x, z, r: 1.4 });
    }
  } else if (arenaId === 'city') {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const x = Math.cos(a) * 14, z = Math.sin(a) * 14;
      const y = getTerrainHeightAt(arenaId, x, z);
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(5.5, 2.2),
        new THREE.MeshBasicMaterial({ color: '#00e5ff', transparent: true, opacity: 0.55, side: THREE.DoubleSide })
      );
      strip.rotation.x = -Math.PI / 2;
      strip.rotation.z = -a;
      strip.position.set(x, y + 0.09, z);
      stadiumGroup.add(strip);
      boosters.push({ x, z, r: 3.0, dirX: -Math.sin(a), dirZ: Math.cos(a) });
      dynamicMeshes.push(strip);
    }
  } else if (arenaId === 'sewer') {
    // Vaulted underground concrete ribs arching over the entire massive sewer chamber!
    const archMat = new THREE.MeshStandardMaterial({ color: '#3b3e37', normalMap: getNormalTexture('wetSewer', 2.4, 4), roughness: 0.86 });
    for (let z = -42; z <= 42; z += 14) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(49, 2.2, 10, 32, Math.PI), archMat);
      arch.position.set(0, -1, z);
      stadiumGroup.add(arch);
    }
    // Steam vents launching Topaçs airborne
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const x = Math.cos(a) * 14, z = Math.sin(a) * 14;
      const y = getTerrainHeightAt(arenaId, x, z);
      const grate = new THREE.Mesh(
        new THREE.CylinderGeometry(2.1, 2.2, 0.25, 16),
        new THREE.MeshStandardMaterial({ color: '#3b3b3b', metalness: 0.8, roughness: 0.45 })
      );
      grate.position.set(x, y + 0.12, z);
      stadiumGroup.add(grate);
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 1.9, 10, 14, 1, true),
        new THREE.MeshBasicMaterial({ color: '#d9e8dc', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
      );
      col.position.set(x, y + 5.2, z);
      stadiumGroup.add(col);
      hazards.push({ type: 'steam', x, z, r: 2.3, mesh: col, phase: i * 2.1, active: false });
    }
  } else if (arenaId === 'volcano') {
    const lavaMat = createAnimeLavaMaterial();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.6;
      const x = Math.cos(a) * 16, z = Math.sin(a) * 16;
      const y = getTerrainHeightAt(arenaId, x, z);
      const lava = new THREE.Mesh(
        new THREE.CircleGeometry(4.6, 32),
        lavaMat
      );
      lava.rotation.x = -Math.PI / 2;
      lava.position.set(x, y + 0.08, z);
      stadiumGroup.add(lava);
      hazards.push({ type: 'lava', x, z, r: 4.4, mesh: lava });
    }
  } else if (arenaId === 'glacier') {
    const iceMat = createAnimeIceMaterial();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.25;
      const x = Math.cos(a) * 19, z = Math.sin(a) * 19;
      const y = getTerrainHeightAt(arenaId, x, z);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.8 + (i % 2) * 0.7, 0), iceMat);
      crystal.scale.set(0.85, 2.2, 0.85);
      crystal.position.set(x, y + 1.5, z);
      crystal.rotation.set(Math.sin(i) * 0.15, i * 0.9, Math.cos(i) * 0.15);
      stadiumGroup.add(crystal);
      bumpers.push({ x, z, r: 1.4 });
      puddleMeshes.push(crystal);
    }
  }

  // Championship stadium spotlight pylons on major arenas for anime grandeur
  if (['city', 'celestial', 'ruins', 'desert'].includes(arenaId)) {
    const spotCol = arenaId === 'desert' ? '#ffd98e' : arenaId === 'city' ? '#2ee6d6' : '#fef08a';
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const sx = Math.cos(a) * 44, sz = Math.sin(a) * 44;
      const sy = getTerrainHeightAt(arenaId, sx, sz);
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 2.2, 34, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: spotCol, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
      );
      beam.position.set(sx, sy + 16, sz);
      beam.rotation.z = Math.cos(a) * 0.25;
      beam.rotation.x = -Math.sin(a) * 0.25;
      stadiumGroup.add(beam);
    }
  }

  // Surrounding distant landmarks outside the playable R=46m zone
  const outerMat = createAnimeMaterial({
    color: arenaId === 'desert' ? '#c98648' : arenaId === 'glacier' ? '#e0f2fe' : arenaId === 'volcano' ? '#2c2220' : '#4b5563',
  });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + Math.sin(i * 5) * 0.1;
    const dist = 54 + (i % 4) * 16;
    const px = Math.cos(a) * dist, pz = Math.sin(a) * dist;
    const py = getTerrainHeightAt(arenaId, px, pz);

    if (arenaId === 'city') {
      const h = 24 + (i % 5) * 14;
      const b = new THREE.Mesh(new THREE.BoxGeometry(10, h, 10), createAnimeMaterial({ color: '#273248' }));
      addMangaOutline(b, 0.18, '#120f1a');
      b.position.set(px, h * 0.4, pz);
      stadiumGroup.add(b);
    } else if (arenaId === 'forest' || arenaId === 'swamp') {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 8, 7), createAnimeMaterial({ color: '#5c3c24' }));
      addMangaOutline(tr, 0.08, '#120f1a');
      tr.position.set(px, py + 4, pz);
      const lf = new THREE.Mesh(new THREE.ConeGeometry(4.2, 13, 8), createAnimeMaterial({ color: arenaId === 'swamp' ? '#2c5434' : '#247539' }));
      addMangaOutline(lf, 0.12, '#120f1a');
      lf.position.set(px, py + 11.5, pz);
      lf.castShadow = true;
      stadiumGroup.add(tr, lf);
    } else if (arenaId !== 'sewer') {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(4.5 + (i % 3) * 3.2, 1), outerMat);
      addMangaOutline(rock, 0.16, '#120f1a');
      rock.scale.set(1.2, 0.9 + (i % 4) * 0.35, 1.0);
      rock.position.set(px, py + 1.8, pz);
      stadiumGroup.add(rock);
    }
  }

  // Subtle ambient atmosphere motes
  const pCount = arenaId === 'desert' ? 320 : arenaId === 'glacier' ? 340 : 180;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 100;
    pPos[i * 3 + 1] = Math.random() * 20;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 100;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const particles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({
      color: arenaId === 'desert' ? '#e8c48d' : arenaId === 'volcano' ? '#ff6d00' : '#f1f5f9',
      size: arenaId === 'desert' ? 0.24 : 0.22,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  scene.add(particles);

  return {
    cfg,
    arenaId,
    scene,
    stadiumGroup,
    stadiumRadius: STADIUM_RADIUS,
    basinRadius: BASIN_RADIUS,
    trail,
    hazards,
    boosters,
    bumpers,
    getHeight: (x, z) => getTerrainHeightAt(arenaId, x, z),
    getSurface: (x, z) => getSurfaceTypeAt(arenaId, x, z),
    update(dt, time) {
      particles.rotation.y += dt * (arenaId === 'desert' ? 0.14 : 0.025);
      for (const pm of puddleMeshes) {
        if (pm.material?.uniforms?.uTime) {
          pm.material.uniforms.uTime.value = time;
        }
      }
      for (const dm of dynamicMeshes) {
        dm.material.opacity = 0.42 + Math.sin(time * 5.5) * 0.2;
      }
      for (const h of hazards) {
        if (h.type === 'steam') {
          const cyc = (time + h.phase) % 5.0;
          h.active = cyc > 3.5;
          h.mesh.material.opacity = h.active ? 0.45 : 0.0;
        } else if (h.type === 'lava' && h.mesh.material?.uniforms?.uTime) {
          h.mesh.material.uniforms.uTime.value = time;
        }
      }
    }
  };
}
