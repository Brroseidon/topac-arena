import * as THREE from 'three';
import { getTexture, getBumpTexture, makeAwningTexture, makeShopSignTexture } from '../engine/textures.js';

// Kaleiçi Tarihi Semti: Arnavut kaldırımı, cumbalı evler, begonviller, ferforje fenerler & Akdeniz falezi
export function buildKaleici(scene, collider) {
  const group = new THREE.Group();
  const dummy = new THREE.Object3D();

  // Shared PBR Materials
  const cobbleMat = new THREE.MeshStandardMaterial({
    map: getTexture('cobblestone'),
    bumpMap: getBumpTexture('cobblestone'),
    bumpScale: 0.1,
    color: '#d2c9bc',
    roughness: 0.82,
    metalness: 0.06,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: getTexture('stoneWall'),
    bumpMap: getBumpTexture('stoneWall'),
    bumpScale: 0.12,
    color: '#d6c5a9',
    roughness: 0.88,
  });
  const stuccoMats = [
    new THREE.MeshStandardMaterial({ color: '#f6efe2', map: getTexture('stucco'), bumpMap: getBumpTexture('stucco'), bumpScale: 0.04, roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#f2e0c2', map: getTexture('stucco'), bumpMap: getBumpTexture('stucco'), bumpScale: 0.04, roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#e9c8a6', map: getTexture('stucco'), bumpMap: getBumpTexture('stucco'), bumpScale: 0.04, roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#f2d9d5', map: getTexture('stucco'), bumpMap: getBumpTexture('stucco'), bumpScale: 0.04, roughness: 0.86 }),
  ];
  const woodMat = new THREE.MeshStandardMaterial({
    map: getTexture('woodTimber'),
    color: '#6b4228',
    roughness: 0.78,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: getTexture('terracotta'),
    bumpMap: getBumpTexture('terracotta'),
    bumpScale: 0.14,
    color: '#d1613b',
    roughness: 0.72,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: '#202630',
    emissive: '#ffbc6b',
    emissiveIntensity: 0.42,
    roughness: 0.25,
    metalness: 0.35,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: '#1b1d22',
    roughness: 0.42,
    metalness: 0.85,
  });

  // 1. Arnavut Kaldırımı Ground Layer (z: -106 .. -14, x: -68 .. +68)
  const kFloor = new THREE.Mesh(new THREE.PlaneGeometry(136, 92), cobbleMat);
  kFloor.rotation.x = -Math.PI / 2;
  kFloor.position.set(0, 0.05, -60);
  kFloor.receiveShadow = true;
  group.add(kFloor);

  // 2. Central Kaleiçi Square Marble Fountain (Çeşme / Süs Havuzu) at (0, -48)
  const ftnX = 0, ftnZ = -48;
  const ftnMat = new THREE.MeshStandardMaterial({ map: getTexture('antalyaMarble'), color: '#f0e6d2', roughness: 0.38 });
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.5, 0.75, 8), ftnMat);
  basin.position.set(ftnX, 0.42, ftnZ);
  basin.castShadow = true;
  basin.receiveShadow = true;
  group.add(basin);
  const waterMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(3.65, 3.65, 0.12, 24),
    new THREE.MeshStandardMaterial({ color: '#18b9b5', emissive: '#0e7490', emissiveIntensity: 0.22, roughness: 0.12, metalness: 0.65 })
  );
  waterMesh.position.set(ftnX, 0.74, ftnZ);
  group.add(waterMesh);
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.68, 2.2, 16), ftnMat);
  pillar.position.set(ftnX, 1.45, ftnZ);
  group.add(pillar);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 0.42, 0.48, 16), ftnMat);
  bowl.position.set(ftnX, 2.5, ftnZ);
  group.add(bowl);
  collider.addCylinder(ftnX, ftnZ, 4.4, 3);

  // Helper to build a 2-story Cumbalı Antalya/Ottoman House
  const bougSpots = [];
  const lanternSpots = [];

  function addHouse(x, z, rotY, w, d, variant, shopSign = null) {
    const h = new THREE.Group();
    h.position.set(x, 0.05, z);
    h.rotation.y = rotY;

    // Ground stone floor
    const gf = new THREE.Mesh(new THREE.BoxGeometry(w, 3.4, d), stoneMat);
    gf.position.y = 1.7;
    gf.castShadow = true;
    gf.receiveShadow = true;
    h.add(gf);

    // Timber belt course
    const belt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.26, d + 0.24), woodMat);
    belt.position.y = 3.45;
    h.add(belt);

    // Upper floor stucco
    const ufMat = stuccoMats[variant % stuccoMats.length];
    const uf = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 3.6, d + 0.1), ufMat);
    uf.position.y = 5.35;
    uf.castShadow = true;
    uf.receiveShadow = true;
    h.add(uf);

    // Projecting Cumba (Bay Window) cantilevered on wooden brackets (payandalar)
    const cumbaW = w * 0.54;
    const cumbaD = 1.05;
    const cumba = new THREE.Mesh(new THREE.BoxGeometry(cumbaW, 3.1, cumbaD), ufMat);
    cumba.position.set(0, 5.25, d * 0.5 + cumbaD * 0.5);
    cumba.castShadow = true;
    h.add(cumba);

    // Cumba corner timber pilasters
    for (const sx of [-1, 1]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 0.18), woodMat);
      pil.position.set(sx * cumbaW * 0.5, 5.25, d * 0.5 + cumbaD);
      h.add(pil);
      // Curved-feel angled wooden bracket (payanda)
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.35, 0.24), woodMat);
      br.position.set(sx * (cumbaW * 0.36), 3.15, d * 0.5 + 0.45);
      br.rotation.x = 0.62;
      h.add(br);
    }

    // Cumba glowing windows + wooden shutters
    for (const wx of [-cumbaW * 0.24, cumbaW * 0.24]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.45, 0.1), windowMat);
      win.position.set(wx, 5.35, d * 0.5 + cumbaD + 0.02);
      h.add(win);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.12, 0.18), woodMat);
      frame.position.set(wx, 4.58, d * 0.5 + cumbaD + 0.04);
      h.add(frame);
    }

    // Arched wooden doorway on ground floor
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.35, 0.16), woodMat);
    door.position.set(0, 1.2, d * 0.5 + 0.06);
    h.add(door);
    const doorArch = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.16, 16), woodMat);
    doorArch.rotation.x = Math.PI / 2;
    doorArch.position.set(0, 2.35, d * 0.5 + 0.06);
    h.add(doorArch);

    // Optional boutique cafe / shop awning & sign
    if (shopSign) {
      const aw = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.68, 0.14, 1.8),
        new THREE.MeshStandardMaterial({ map: makeAwningTexture(shopSign.cA, shopSign.cB), roughness: 0.75 })
      );
      aw.position.set(0, 3.05, d * 0.5 + 0.9);
      aw.rotation.x = 0.28;
      h.add(aw);
      const sb = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.9, 0.14),
        new THREE.MeshStandardMaterial({ map: makeShopSignTexture(shopSign.title, shopSign.sub, shopSign.bg, '#fff', shopSign.cA) })
      );
      sb.position.set(0, 3.5, d * 0.5 + 0.28);
      h.add(sb);
    }

    // Pitched red terracotta kiremit roof with overhanging wooden eaves
    const roofH = 2.4;
    const roofGeo = new THREE.ConeGeometry(Math.hypot(w, d) * 0.58, roofH, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.scale.set((w + 1.4) / Math.hypot(w, d) * 1.25, 1, (d + 1.8) / Math.hypot(w, d) * 1.25);
    roof.position.y = 7.15 + roofH * 0.5;
    roof.castShadow = true;
    h.add(roof);

    // Record garden wall & begonvil anchor points in world space
    const sin = Math.sin(rotY), cos = Math.cos(rotY);
    const toWorld = (lx, ly, lz) => new THREE.Vector3(x + lx * cos + lz * sin, ly, z - lx * sin + lz * cos);

    bougSpots.push(toWorld(-w * 0.35, 3.8, d * 0.5 + 0.65));
    bougSpots.push(toWorld(w * 0.32, 3.6, d * 0.5 + 0.75));
    bougSpots.push(toWorld(0, 6.7, d * 0.5 + cumbaD + 0.2));
    lanternSpots.push(toWorld(w * 0.42, 3.0, d * 0.5 + 0.55));

    group.add(h);

    // Register AABB collider matching rotated footprint
    const rotSwap = Math.abs(Math.sin(rotY)) > 0.7;
    collider.addBox(x, z, rotSwap ? d + 0.3 : w + 0.3, rotSwap ? w + 0.3 : d + 0.3, 10);
  }

  // Hand-placed picturesque Kaleiçi houses framing narrow winding lanes!
  const houseSpecs = [
    // West flank of main lane from Hadrian Gate
    [-14.5, -28, Math.PI / 2, 10.5, 8.2, 0, { title: 'KALEİÇİ KAFE', sub: 'TÜRK KAHVESİ', bg: '#2c1e16', cA: '#b91c1c', cB: '#fef3c7' }],
    [-15.2, -41, Math.PI / 2, 9.8, 8.0, 1, null],
    [-17.5, -56, Math.PI / 2, 10.2, 8.5, 2, { title: 'ÇARŞI PANSİYON', sub: 'KALEİÇİ', bg: '#1e3a5f', cA: '#0284c7', cB: '#ffffff' }],
    [-16.0, -72, Math.PI / 2, 10.4, 8.2, 3, null],
    [-15.5, -86, Math.PI / 2, 9.6, 7.8, 0, { title: 'SEMA KÜLTÜR', sub: 'HEDİYELİK', bg: '#3f2e21', cA: '#d97706', cB: '#fef9c3' }],
    // East flank of main lane
    [14.5, -28, -Math.PI / 2, 10.4, 8.2, 2, { title: 'LOKUMCU', sub: 'ANTALYA LEZZETİ', bg: '#4c1d3d', cA: '#be185d', cB: '#fce7f3' }],
    [15.4, -41, -Math.PI / 2, 9.8, 8.0, 0, null],
    [17.5, -56, -Math.PI / 2, 10.5, 8.4, 3, { title: 'ÇAY BAHÇESİ', sub: 'TARİHİ AVLU', bg: '#14532d', cA: '#16a34a', cB: '#ecfccb' }],
    [15.8, -72, -Math.PI / 2, 10.2, 8.2, 1, null],
    [15.2, -86, -Math.PI / 2, 9.4, 7.8, 2, null],
    // Outer West lane (Hesapçı Sokak)
    [-34, -30, 0, 11.2, 8.4, 1, null],
    [-48, -32, 0, 10.0, 8.0, 3, { title: 'SANAT EVİ', sub: 'SERAMİK & CAM', bg: '#1e293b', cA: '#0891b2', cB: '#e0f2fe' }],
    [-36, -62, Math.PI, 10.8, 8.4, 0, null],
    [-50, -64, Math.PI, 10.2, 8.2, 2, null],
    [-38, -88, 0, 11.0, 8.2, 3, null],
    // Outer East lane (Hıdırlık Sokak)
    [34, -30, 0, 11.0, 8.4, 0, null],
    [48, -32, 0, 10.0, 8.0, 2, { title: 'BAHARATÇI', sub: 'AKDENİZ OTU', bg: '#451a03', cA: '#ea580c', cB: '#ffedd5' }],
    [36, -62, Math.PI, 10.6, 8.2, 1, null],
    [50, -64, Math.PI, 10.4, 8.4, 3, null],
    [38, -88, 0, 11.0, 8.2, 1, null],
  ];
  for (const hs of houseSpecs) addHouse(...hs);

  // Stone Courtyard Garden Walls linking Kaleiçi houses
  const gWalls = [
    [-9.8, -34.5, 0.9, 12], [-9.8, -64, 0.9, 12],
    [9.8, -34.5, 0.9, 12], [9.8, -64, 0.9, 12],
    [-25, -44, 10, 0.9], [25, -44, 10, 0.9],
  ];
  for (const [wx, wz, ww, wd] of gWalls) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(ww, 2.35, wd), stoneMat);
    wall.position.set(wx, 1.22, wz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.2, 0.18, wd + 0.2), roofMat);
    cap.position.set(wx, 2.45, wz);
    group.add(cap);
    collider.addBox(wx, wz, ww, wd, 3);
    bougSpots.push(new THREE.Vector3(wx, 2.55, wz));
    bougSpots.push(new THREE.Vector3(wx + (ww > wd ? 2.5 : 0), 2.4, wz + (wd > ww ? 2.5 : 0)));
  }

  // 3. Instanced Vibrant Begonvil (Bougainvillea) Clusters & Foliage!
  const petalGeo = new THREE.DodecahedronGeometry(0.65, 1);
  const leafGeo = new THREE.DodecahedronGeometry(0.75, 0);
  const petalMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#276134', roughness: 0.85 });

  const totalBlooms = bougSpots.length * 7;
  const bloomMesh = new THREE.InstancedMesh(petalGeo, petalMat, totalBlooms);
  const leafMesh = new THREE.InstancedMesh(leafGeo, leafMat, bougSpots.length * 4);
  const bougPalette = [new THREE.Color('#db2777'), new THREE.Color('#e11d48'), new THREE.Color('#c026d3'), new THREE.Color('#f43f5e')];

  let bi = 0, li = 0;
  for (const spot of bougSpots) {
    for (let k = 0; k < 4; k++) {
      dummy.position.set(spot.x + (Math.random() - 0.5) * 1.9, spot.y + (Math.random() - 0.5) * 0.8, spot.z + (Math.random() - 0.5) * 1.6);
      dummy.scale.set(0.8 + Math.random() * 0.5, 0.65 + Math.random() * 0.4, 0.8 + Math.random() * 0.5);
      dummy.rotation.set(Math.random(), Math.random(), Math.random());
      dummy.updateMatrix();
      leafMesh.setMatrixAt(li++, dummy.matrix);
    }
    for (let k = 0; k < 7; k++) {
      const droop = k > 3 ? -0.9 - Math.random() * 0.7 : 0;
      dummy.position.set(spot.x + (Math.random() - 0.5) * 2.2, spot.y + 0.15 + Math.random() * 0.9 + droop, spot.z + (Math.random() - 0.5) * 1.8);
      const s = 0.45 + Math.random() * 0.45;
      dummy.scale.set(s * 1.15, s * 0.9, s);
      dummy.rotation.set(Math.random(), Math.random(), Math.random());
      dummy.updateMatrix();
      bloomMesh.setMatrixAt(bi, dummy.matrix);
      bloomMesh.setColorAt(bi, bougPalette[Math.floor(Math.random() * bougPalette.length)]);
      bi++;
    }
  }
  bloomMesh.instanceMatrix.needsUpdate = true;
  if (bloomMesh.instanceColor) bloomMesh.instanceColor.needsUpdate = true;
  leafMesh.instanceMatrix.needsUpdate = true;
  group.add(leafMesh, bloomMesh);

  // 4. Instanced Kaleiçi Wrought-Iron Wall Lanterns
  const lBracket = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.14, 0.6), ironMat, lanternSpots.length);
  const globeInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.22, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#fff3cc', emissive: '#ffaa44', emissiveIntensity: 1.65 }),
    lanternSpots.length
  );
  lanternSpots.forEach((sp, i) => {
    dummy.position.set(sp.x, sp.y + 0.35, sp.z);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    lBracket.setMatrixAt(i, dummy.matrix);
    dummy.position.set(sp.x, sp.y + 0.12, sp.z);
    dummy.updateMatrix();
    globeInst.setMatrixAt(i, dummy.matrix);
  });
  lBracket.instanceMatrix.needsUpdate = true;
  globeInst.instanceMatrix.needsUpdate = true;
  group.add(lBracket, globeInst);

  // 5. Northern Sea Cliff Parapet (Falezler) & Turquoise Mediterranean Sea Vista!
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(136, 1.35, 1.4), stoneMat);
  parapet.position.set(0, 0.72, -106.5);
  parapet.castShadow = true;
  parapet.receiveShadow = true;
  group.add(parapet);
  collider.addBoxBounds(-68, 68, -108, -105.5, 4);

  const seaMat = new THREE.MeshStandardMaterial({
    color: '#0e9ab8',
    emissive: '#074e63',
    emissiveIntensity: 0.25,
    roughness: 0.18,
    metalness: 0.55,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(520, 220), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -14, -216);
  group.add(sea);

  // Cliff face dropping to sea
  const cliff = new THREE.Mesh(new THREE.BoxGeometry(280, 15, 6), stoneMat);
  cliff.position.set(0, -7.5, -110);
  group.add(cliff);

  // Distant Beydağları Mountain Range silhouettes across Antalya Bay
  const mtnMat = new THREE.MeshStandardMaterial({ color: '#5f738a', roughness: 0.95 });
  for (let i = 0; i < 9; i++) {
    const peak = new THREE.Mesh(new THREE.ConeGeometry(42 + (i % 3) * 18, 48 + (i % 4) * 16, 6), mtnMat);
    peak.position.set(-180 + i * 48, 8, -280 - (i % 2) * 35);
    group.add(peak);
  }

  scene.add(group);

  return {
    update(time) {
      waterMesh.material.emissiveIntensity = 0.2 + Math.sin(time * 2.5) * 0.06;
      sea.position.y = -14 + Math.sin(time * 0.9) * 0.22;
    },
  };
}
