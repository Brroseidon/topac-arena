import * as THREE from 'three';
import {
  getTexture,
  getBumpTexture,
  makeShopSignTexture,
  makePharmacyESignTexture,
  makeAwningTexture,
} from '../engine/textures.js';

// Modern Antalya Bulvarları, 4-7 Katlı Akdeniz Apartmanları, Güneş Enerjisi/Klima (InstancedMesh) & Türkçe Esnaf
export function buildModernAntalya(scene, collider) {
  const group = new THREE.Group();
  const dummy = new THREE.Object3D();

  // Strict Y-Layering to eliminate Z-fighting:
  // base earth: y=0.0 | asphalt: y=0.04 | lane markings: y=0.068 | sidewalks: y=0.16
  const baseMat = new THREE.MeshStandardMaterial({
    color: '#c8b89a',
    roughness: 0.92,
  });
  const baseGround = new THREE.Mesh(new THREE.PlaneGeometry(360, 260), baseMat);
  baseGround.rotation.x = -Math.PI / 2;
  baseGround.position.set(0, 0, 18);
  baseGround.receiveShadow = true;
  group.add(baseGround);

  const asphaltMat = new THREE.MeshStandardMaterial({
    map: getTexture('asphalt'),
    bumpMap: getBumpTexture('asphalt'),
    bumpScale: 0.07,
    color: '#343840',
    roughness: 0.88,
    metalness: 0.06,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: getTexture('pavingStone'),
    bumpMap: getBumpTexture('pavingStone'),
    bumpScale: 0.06,
    color: '#c8c2b7',
    roughness: 0.8,
  });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#9c968c', roughness: 0.78 });
  const dashMat = new THREE.MeshBasicMaterial({ color: '#f1f5f9' });
  const yellowLineMat = new THREE.MeshBasicMaterial({ color: '#f5b935' });

  function addRoad(cx, cz, w, d, horiz = true) {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(w, d), asphaltMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(cx, 0.04, cz);
    road.receiveShadow = true;
    group.add(road);

    // Center dashed lane divider
    const len = horiz ? w : d;
    const steps = Math.floor(len / 8);
    for (let i = 0; i < steps; i++) {
      const off = -len * 0.5 + 4 + i * 8;
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(horiz ? 3.8 : 0.28, horiz ? 0.28 : 3.8), dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(horiz ? cx + off : cx, 0.068, horiz ? cz : cz + off);
      group.add(dash);
    }

    // Zebra crosswalk near Hadrian's Gate plaza
    if (horiz && Math.abs(cz - 2) < 1) {
      for (const zx of [-10, 10]) {
        for (let s = -5; s <= 5; s += 2) {
          const zbar = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.9), dashMat);
          zbar.rotation.x = -Math.PI / 2;
          zbar.position.set(zx, 0.072, cz + s);
          group.add(zbar);
        }
      }
    }
  }

  function addSidewalkBlock(minX, maxX, minZ, maxZ) {
    const w = maxX - minX, d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5, cz = (minZ + maxZ) * 0.5;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), sidewalkMat);
    slab.position.set(cx, 0.08, cz);
    slab.receiveShadow = true;
    group.add(slab);
    const border = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.12, d + 0.14), curbMat);
    border.position.set(cx, 0.06, cz);
    group.add(border);
  }

  // Primary Antalya Boulevards
  addRoad(0, 2, 260, 14, true);     // Atatürk Bulvarı (East-West right in front of Üç Kapılar)
  addRoad(0, 64, 14, 120, false);   // Işıklar Caddesi (North-South)
  addRoad(0, 68, 250, 12, true);    // Secondary E-W Avenue
  addRoad(-68, 60, 12, 130, false); // West Lara Connector
  addRoad(68, 60, 12, 130, false);  // East Konyaaltı Connector

  // Kilit Parke Sidewalk Platforms (clean urban blocks)
  addSidewalkBlock(-62, -7, 9, 62);
  addSidewalkBlock(7, 62, 9, 62);
  addSidewalkBlock(-62, -7, 74, 122);
  addSidewalkBlock(7, 62, 74, 122);
  addSidewalkBlock(-124, -74, 9, 122);
  addSidewalkBlock(74, 124, 9, 122);
  // Wide ceremonial pedestrian plaza facing Hadrian's Gate
  addSidewalkBlock(-24, 24, -11, -5);

  // Collectors for InstancedMesh Mediterranean Details!
  const balconyMatrices = [];
  const railMatrices = [];
  const acMatrices = [];
  const solarPanelMatrices = [];
  const solarTankMatrices = [];
  const dishMatrices = [];
  const windowMatrices = [];
  const shutterMatrices = [];

  const facadePalette = ['#f5efe6', '#f2e7d3', '#ecd8b0', '#e5b898', '#eae4da', '#f0d9c0'];
  const facadeMats = facadePalette.map(col => new THREE.MeshStandardMaterial({
    color: col,
    map: getTexture('stucco'),
    bumpMap: getBumpTexture('stucco'),
    bumpScale: 0.03,
    roughness: 0.85,
  }));
  const trimMat = new THREE.MeshStandardMaterial({ color: '#dcd2c2', roughness: 0.65 });
  const roofFloorMat = new THREE.MeshStandardMaterial({ color: '#b4aca0', roughness: 0.9 });

  const shopDefs = [
    { title: 'FIRIN', sub: 'SICAK EKMEK & SİMİT', bg: '#7c2d12', acc: '#f59e0b', cA: '#b45309', cB: '#fef3c7' },
    { title: 'ECZANE', sub: 'NÖBETÇİ • 7/24', bg: '#ffffff', acc: '#dc2626', fg: '#dc2626', cA: '#dc2626', cB: '#ffffff', isPharmacy: true },
    { title: 'BAKKAL', sub: 'MANAV & İÇECEK', bg: '#14532d', acc: '#4ade80', cA: '#15803d', cB: '#dcfce7' },
    { title: 'KAHVEHANE', sub: 'DEMLİ ÇAY & TAVLA', bg: '#3f2e21', acc: '#d4a84b', cA: '#78350f', cB: '#fef08a' },
    { title: 'DÖNERCİ', sub: 'ANTALYA USULÜ', bg: '#7f1d1d', acc: '#facc15', cA: '#b91c1c', cB: '#fde047' },
    { title: 'TOPAÇ OCAĞI', sub: 'ATÖLYE & PARÇA', bg: '#0f172a', acc: '#2ee6d6', cA: '#0891b2', cB: '#e0f2fe' },
  ];

  function addApartment(cx, cz, w, d, floors, frontSide = 'z+', shopIdx = -1, useLOD = false) {
    const floorH = 3.2;
    const totalH = 3.8 + (floors - 1) * floorH;
    const mat = facadeMats[Math.floor((Math.abs(cx * 3 + cz * 7)) % facadeMats.length)];

    const bldg = new THREE.Group();
    bldg.position.set(cx, 0.16, cz);

    // Core massing
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, d), mat);
    body.position.y = totalH * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    bldg.add(body);

    // Beveled roof cornice + parapet wall
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.42, d + 0.45), trimMat);
    cornice.position.y = totalH + 0.15;
    bldg.add(cornice);
    const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, 0.15, d - 0.5), roofFloorMat);
    roofDeck.position.y = totalH + 0.08;
    bldg.add(roofDeck);

    // Floor stringcourse bands
    for (let f = 1; f < floors; f++) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.16, d + 0.18), trimMat);
      band.position.y = 3.8 + (f - 1) * floorH;
      bldg.add(band);
    }

    // Ground Floor Esnaf Shopfront facing boulevard!
    if (shopIdx >= 0) {
      const sd = shopDefs[shopIdx % shopDefs.length];
      const fRot = frontSide === 'z-' ? Math.PI : frontSide === 'x+' ? Math.PI / 2 : frontSide === 'x-' ? -Math.PI / 2 : 0;
      const distF = (frontSide === 'x+' || frontSide === 'x-') ? w * 0.5 : d * 0.5;

      const sGroup = new THREE.Group();
      sGroup.rotation.y = fRot;
      const shopFace = new THREE.Group();
      shopFace.position.set(0, 0, distF);
      sGroup.add(shopFace);

      // Warm illuminated shop display window
      const vitrine = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(w, d) * 0.72, 2.35, 0.14),
        new THREE.MeshStandardMaterial({
          color: '#1e2430',
          emissive: sd.isPharmacy ? '#fef2f2' : '#ffcf86',
          emissiveIntensity: 0.78,
          roughness: 0.15,
          metalness: 0.4,
        })
      );
      vitrine.position.set(0, 1.35, 0.06);
      shopFace.add(vitrine);

      // Striped colorful awning
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(w, d) * 0.84, 0.14, 2.05),
        new THREE.MeshStandardMaterial({ map: makeAwningTexture(sd.cA, sd.cB), roughness: 0.76 })
      );
      awning.position.set(0, 2.85, 1.0);
      awning.rotation.x = 0.28;
      awning.castShadow = true;
      shopFace.add(awning);

      // Crisp Turkish signboard
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(w, d) * 0.82, 1.05, 0.18),
        new THREE.MeshStandardMaterial({
          map: makeShopSignTexture(sd.title, sd.sub, sd.bg, sd.fg || '#ffffff', sd.acc),
          emissive: sd.isPharmacy ? '#ffffff' : '#221c12',
          emissiveMap: makeShopSignTexture(sd.title, sd.sub, sd.bg, sd.fg || '#ffffff', sd.acc),
          emissiveIntensity: sd.isPharmacy ? 0.55 : 0.2,
          roughness: 0.4,
        })
      );
      sign.position.set(0, 3.42, 0.22);
      shopFace.add(sign);

      // Iconic glowing red Turkish Pharmacy "E" protruding lightbox!
      if (sd.isPharmacy) {
        const eMat = new THREE.MeshStandardMaterial({
          map: makePharmacyESignTexture(),
          emissive: '#ef4444',
          emissiveMap: makePharmacyESignTexture(),
          emissiveIntensity: 1.55,
          roughness: 0.2,
        });
        const eBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 1.05), eMat);
        eBox.position.set(Math.min(w, d) * 0.38, 3.9, 1.15);
        shopFace.add(eBox);
      }

      bldg.add(sGroup);
    }

    // Collect instanced balconies, windows, shutters, AC units & rooftop solar heaters!
    const faces = [
      { ang: 0, span: w, dist: d * 0.5 },
      { ang: Math.PI, span: w, dist: d * 0.5 },
      { ang: Math.PI / 2, span: d, dist: w * 0.5 },
      { ang: -Math.PI / 2, span: d, dist: w * 0.5 },
    ];
    for (const fc of faces) {
      const cols = Math.max(1, Math.floor(fc.span / 5.2));
      const sin = Math.sin(fc.ang), cos = Math.cos(fc.ang);
      for (let f = 1; f < floors; f++) {
        const fy = 0.16 + 3.8 + (f - 1) * floorH + 1.55;
        for (let c = 0; c < cols; c++) {
          const lx = (c - (cols - 1) * 0.5) * 4.4;
          const lz = fc.dist;
          const wx = cx + lx * cos + lz * sin;
          const wz = cz - lx * sin + lz * cos;

          // Window
          dummy.position.set(wx, fy, wz + 0.02 * cos);
          dummy.position.x = cx + lx * cos + (lz + 0.06) * sin;
          dummy.position.z = cz - lx * sin + (lz + 0.06) * cos;
          dummy.rotation.set(0, fc.ang, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          windowMatrices.push(dummy.matrix.clone());

          // Panjur shutter above window
          dummy.position.y = fy + 0.86;
          dummy.updateMatrix();
          shutterMatrices.push(dummy.matrix.clone());

          // Balcony on alternating/front bays
          if (c % 2 === 0 || cols === 1) {
            dummy.position.set(cx + lx * cos + (lz + 0.65) * sin, fy - 1.38, cz - lx * sin + (lz + 0.65) * cos);
            dummy.updateMatrix();
            balconyMatrices.push(dummy.matrix.clone());

            dummy.position.set(cx + lx * cos + (lz + 1.18) * sin, fy - 0.86, cz - lx * sin + (lz + 1.18) * cos);
            dummy.updateMatrix();
            railMatrices.push(dummy.matrix.clone());

            // AC outdoor unit (klima dış ünitesi) mounted beside balcony!
            if ((f + c) % 2 === 1) {
              dummy.position.set(cx + (lx + 1.75) * cos + (lz + 0.34) * sin, fy - 0.72, cz - (lx + 1.75) * sin + (lz + 0.34) * cos);
              dummy.updateMatrix();
              acMatrices.push(dummy.matrix.clone());
            }
          }
        }
      }
    }

    // Antalya signature rooftop solar water heaters (güneş enerjisi) & satellite dishes!
    const roofY = 0.16 + totalH + 0.25;
    const sCount = Math.max(2, Math.floor((w * d) / 68));
    for (let s = 0; s < sCount; s++) {
      const sx = cx + ((s % 2) - 0.5) * (w * 0.45);
      const sz = cz + (Math.floor(s / 2) - 0.5) * (d * 0.38);
      dummy.position.set(sx, roofY + 0.72, sz);
      dummy.rotation.set(-0.48, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      solarPanelMatrices.push(dummy.matrix.clone());

      dummy.position.set(sx, roofY + 1.38, sz - 0.65);
      dummy.rotation.set(0, 0, Math.PI / 2);
      dummy.updateMatrix();
      solarTankMatrices.push(dummy.matrix.clone());
    }
    dummy.position.set(cx + w * 0.28, roofY + 0.9, cz + d * 0.25);
    dummy.rotation.set(0.35, 0.8, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dishMatrices.push(dummy.matrix.clone());

    if (useLOD) {
      const lod = new THREE.LOD();
      lod.addLevel(bldg, 0);
      const lowBox = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, d), new THREE.MeshLambertMaterial({ color: mat.color }));
      lowBox.position.set(cx, 0.16 + totalH * 0.5, cz);
      lod.addLevel(lowBox, 112);
      bldg.position.set(0, 0.16, 0);
      const wrap = new THREE.Group();
      wrap.position.set(cx, 0, cz);
      bldg.position.set(0, 0.16, 0);
      lowBox.position.set(0, 0.16 + totalH * 0.5, 0);
      const lod2 = new THREE.LOD();
      lod2.addLevel(bldg, 0);
      lod2.addLevel(lowBox, 118);
      wrap.add(lod2);
      group.add(wrap);
    } else {
      group.add(bldg);
    }

    collider.addBox(cx, cz, w + 0.3, d + 0.3, totalH + 2);
  }

  // City Block Buildings (Bitişik nizam Warm Mediterranean Apartments + Esnaf!)
  const blocks = [
    // South-West of Atatürk & Işıklar (facing North boulevard)
    [-20, 19, 13, 12, 5, 'z-', 0], // FIRIN
    [-34, 19, 13, 12, 6, 'z-', 1], // ECZANE ("E")
    [-49, 19, 14, 12, 5, 'z-', 2], // BAKKAL
    [-19, 36, 13, 12, 4, 'x+', 3], // KAHVEHANE
    [-19, 50, 13, 12, 5, 'x+', 4], // DÖNERCİ
    [-44, 44, 18, 16, 6, 'z+', -1],

    // South-East of Atatürk & Işıklar (facing North boulevard)
    [20, 19, 13, 12, 5, 'z-', 5],  // TOPAÇ OCAĞI
    [34, 19, 13, 12, 6, 'z-', 4],  // DÖNERCİ
    [49, 19, 14, 12, 5, 'z-', 1],  // ECZANE
    [19, 36, 13, 12, 5, 'x-', 2],  // BAKKAL
    [19, 50, 13, 12, 4, 'x-', 0],  // FIRIN
    [44, 44, 18, 16, 6, 'z+', -1],

    // Southern Blocks (z = 82..112)
    [-22, 85, 14, 12, 6, 'z-', 3],
    [-42, 85, 16, 12, 5, 'z-', 0],
    [22, 85, 14, 12, 6, 'z-', 2],
    [42, 85, 16, 12, 7, 'z-', 5],
    [-32, 108, 22, 14, 6, 'z-', -1, true],
    [32, 108, 22, 14, 7, 'z-', -1, true],

    // Outer West & East Skyline (with LOD!)
    [-92, 24, 18, 16, 6, 'x+', 1, true],
    [-96, 52, 18, 16, 5, 'x+', 0, true],
    [-94, 92, 20, 18, 7, 'x+', -1, true],
    [92, 24, 18, 16, 6, 'x-', 4, true],
    [96, 52, 18, 16, 7, 'x-', 3, true],
    [94, 92, 20, 18, 6, 'x-', -1, true],
  ];

  for (const b of blocks) addApartment(...b);

  // Build All Shared InstancedMeshes (Huge 60 FPS Win!)
  function addInst(geo, mat, matrices) {
    if (!matrices.length) return;
    const im = new THREE.InstancedMesh(geo, mat, matrices.length);
    im.castShadow = false;
    im.receiveShadow = true;
    for (let i = 0; i < matrices.length; i++) im.setMatrixAt(i, matrices[i]);
    im.instanceMatrix.needsUpdate = true;
    group.add(im);
  }

  addInst(new THREE.BoxGeometry(2.8, 0.2, 1.25), trimMat, balconyMatrices);
  addInst(
    new THREE.BoxGeometry(2.8, 0.92, 0.08),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.35, metalness: 0.72, transparent: true, opacity: 0.8 }),
    railMatrices
  );
  addInst(
    new THREE.BoxGeometry(1.45, 1.65, 0.12),
    new THREE.MeshStandardMaterial({ color: '#1f2a3d', emissive: '#ffce8a', emissiveIntensity: 0.22, roughness: 0.2, metalness: 0.55 }),
    windowMatrices
  );
  addInst(
    new THREE.BoxGeometry(1.6, 0.26, 0.18),
    new THREE.MeshStandardMaterial({ color: '#9a9389', roughness: 0.65 }),
    shutterMatrices
  );
  addInst(
    new THREE.BoxGeometry(0.88, 0.62, 0.42),
    new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.5, metalness: 0.2 }),
    acMatrices
  );
  addInst(
    new THREE.BoxGeometry(1.65, 0.08, 1.85),
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.18, metalness: 0.85 }),
    solarPanelMatrices
  );
  addInst(
    new THREE.CylinderGeometry(0.32, 0.32, 1.65, 12),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.22, metalness: 0.9 }),
    solarTankMatrices
  );
  addInst(
    new THREE.SphereGeometry(0.55, 10, 6, 0, Math.PI * 2, 0, 0.6),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.4, metalness: 0.45, side: THREE.DoubleSide }),
    dishMatrices
  );

  // Yellow speed-bump strips reference helper line on Atatürk Bulvarı edges
  const curbLine = new THREE.Mesh(new THREE.PlaneGeometry(240, 0.22), yellowLineMat);
  curbLine.rotation.x = -Math.PI / 2;
  curbLine.position.set(0, 0.068, 8.7);
  group.add(curbLine);
  const curbLine2 = curbLine.clone();
  curbLine2.position.z = -4.7;
  group.add(curbLine2);

  scene.add(group);
  return { group };
}
