import * as THREE from 'three';
import { getTexture, getBumpTexture, makeShopSignTexture } from '../engine/textures.js';

// Hadrian Kapısı (Üç Kapılar) — Yüksek detaylı pahlı Roma zafer takı + tarihi Antalya surları
export function buildHadrianGate(scene, collider) {
  const group = new THREE.Group();
  const GATE_Z = -14;
  group.position.set(0, 0, GATE_Z);

  const marbleMat = new THREE.MeshStandardMaterial({
    map: getTexture('antalyaMarble'),
    bumpMap: getBumpTexture('marble'),
    bumpScale: 0.04,
    color: '#f3ebd8',
    roughness: 0.42,
    metalness: 0.08,
  });

  const warmMarbleMat = new THREE.MeshStandardMaterial({
    map: getTexture('antalyaMarble'),
    color: '#e5d4b3',
    roughness: 0.5,
    metalness: 0.06,
  });

  const stoneMat = new THREE.MeshStandardMaterial({
    map: getTexture('stoneWall'),
    bumpMap: getBumpTexture('stoneWall'),
    bumpScale: 0.14,
    color: '#c9b595',
    roughness: 0.88,
    metalness: 0.04,
  });

  // 1. Stepped monumental paved apron beneath the 3 arches
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(24, 0.14, 13.5),
    new THREE.MeshStandardMaterial({
      map: getTexture('antalyaMarble'),
      bumpMap: getBumpTexture('pavingStone'),
      bumpScale: 0.04,
      color: '#dfd5c0',
      roughness: 0.55,
    })
  );
  apron.position.y = 0.05;
  apron.receiveShadow = true;
  group.add(apron);

  // 2. Sculpted 3-Arch Roman Facade Body using ExtrudeGeometry with bevel!
  // Total span: x = -10.2 to +10.2 (width 20.4), height up to 8.4m
  // 3 arch openings centered at x = -5.4, 0, +5.4 (each radius 1.85m, springing at y = 3.2m)
  const archCenters = [-5.5, 0, 5.5];
  const archR = 1.82;
  const springY = 3.25;
  const gateDepth = 4.6;

  const shape = new THREE.Shape();
  shape.moveTo(-10.2, 0);
  // Trace bottom piers & semicircular arches left-to-right
  for (const cx of archCenters) {
    shape.lineTo(cx - archR, 0);
    shape.lineTo(cx - archR, springY);
    shape.absarc(cx, springY, archR, Math.PI, 0, true);
    shape.lineTo(cx + archR, 0);
  }
  shape.lineTo(10.2, 0);
  shape.lineTo(10.2, 7.6);
  shape.lineTo(-10.2, 7.6);
  shape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: gateDepth,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.07,
    bevelSegments: 3,
    curveSegments: 24,
  });
  bodyGeo.translate(0, 0, -gateDepth * 0.5);
  const bodyMesh = new THREE.Mesh(bodyGeo, marbleMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // 3. Molded Archivolts, Keystones & Coffered Vault Ribs for all 3 arches
  for (const cx of archCenters) {
    for (const faceZ of [-gateDepth * 0.5 - 0.14, gateDepth * 0.5 + 0.14]) {
      const archivolt = new THREE.Mesh(
        new THREE.TorusGeometry(archR + 0.18, 0.16, 12, 32, Math.PI),
        warmMarbleMat
      );
      archivolt.position.set(cx, springY, faceZ);
      archivolt.castShadow = true;
      group.add(archivolt);

      // Carved keystone
      const key = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.38), warmMarbleMat);
      key.position.set(cx, springY + archR + 0.18, faceZ);
      group.add(key);
    }

    // Coffered ceiling ribs inside each vault
    for (let i = -2; i <= 2; i++) {
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(archR - 0.04, 0.065, 8, 24, Math.PI),
        warmMarbleMat
      );
      rib.position.set(cx, springY, i * 0.85);
      group.add(rib);
    }

    // Impost moldings where arches spring
    for (const sx of [-1, 1]) {
      const imp = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.24, gateDepth + 0.42), warmMarbleMat);
      imp.position.set(cx + sx * (archR + 0.1), springY, 0);
      group.add(imp);
    }
  }

  // 4. Stepped Plinths & 8 Fluted Corinthian/Ionic Columns (4 south + 4 north)
  const pierXs = [-8.75, -2.75, 2.75, 8.75];
  const colShaftGeo = new THREE.CylinderGeometry(0.32, 0.37, 5.1, 24);
  const torusBaseGeo = new THREE.TorusGeometry(0.42, 0.09, 10, 20);
  const voluteGeo = new THREE.CylinderGeometry(0.5, 0.34, 0.56, 12);

  for (const px of pierXs) {
    // Stepped pier pedestal base
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, gateDepth + 0.6), warmMarbleMat);
    pBase.position.set(px, 0.28, 0);
    pBase.receiveShadow = true;
    group.add(pBase);

    for (const side of [-1, 1]) {
      const colZ = side * (gateDepth * 0.5 + 0.92);
      // Tall marble podium under column
      const podium = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.75, 1.32), marbleMat);
      podium.position.set(px, 0.88, colZ);
      podium.castShadow = true;
      podium.receiveShadow = true;
      group.add(podium);

      const podCap = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.22, 1.52), warmMarbleMat);
      podCap.position.set(px, 1.82, colZ);
      group.add(podCap);

      // Column torus base
      const cBase = new THREE.Mesh(torusBaseGeo, warmMarbleMat);
      cBase.rotation.x = Math.PI / 2;
      cBase.position.set(px, 2.02, colZ);
      group.add(cBase);

      // Fluted shaft (24 seg)
      const shaft = new THREE.Mesh(colShaftGeo, marbleMat);
      shaft.position.set(px, 4.62, colZ);
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      group.add(shaft);

      // Corinthian/Ionic capital + abacus
      const cap = new THREE.Mesh(voluteGeo, warmMarbleMat);
      cap.position.set(px, 7.28, colZ);
      group.add(cap);
      const abacus = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 1.18), warmMarbleMat);
      abacus.position.set(px, 7.62, colZ);
      group.add(abacus);
    }
  }

  // 5. Projecting Multi-Stepped Entablature, Dentil Cornice & Inscription Frieze
  const ent1 = new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.72, gateDepth + 2.6), warmMarbleMat);
  ent1.position.y = 8.05;
  ent1.castShadow = true;
  group.add(ent1);

  const frieze = new THREE.Mesh(new THREE.BoxGeometry(21.0, 0.9, gateDepth + 2.1), marbleMat);
  frieze.position.y = 8.84;
  group.add(frieze);

  // Dentil cornice blocks (instanced!)
  const dentilGeo = new THREE.BoxGeometry(0.28, 0.24, 0.34);
  const dentilCount = 64;
  const dentils = new THREE.InstancedMesh(dentilGeo, warmMarbleMat, dentilCount);
  const dummy = new THREE.Object3D();
  let di = 0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 32; i++) {
      dummy.position.set(-9.9 + i * 0.64, 9.42, side * (gateDepth * 0.5 + 1.25));
      dummy.updateMatrix();
      dentils.setMatrixAt(di++, dummy.matrix);
    }
  }
  dentils.instanceMatrix.needsUpdate = true;
  group.add(dentils);

  const topCornice = new THREE.Mesh(new THREE.BoxGeometry(22.2, 0.48, gateDepth + 3.1), warmMarbleMat);
  topCornice.position.y = 9.72;
  topCornice.castShadow = true;
  group.add(topCornice);

  // Attic inscription panel ("ÜÇ KAPILAR — HADRİAN")
  const signTex = makeShopSignTexture('ÜÇ KAPILAR', 'HADRİANUS ZAFER TAKI • MS 130', '#dfd2b8', '#423523', '#b8945a');
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.65, metalness: 0.05 });
  for (const side of [-1, 1]) {
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.35, 0.22), signMat);
    plaque.position.set(0, 8.85, side * (gateDepth * 0.5 + 1.12));
    group.add(plaque);
  }

  // 6. Flanking Historic Fortress Towers (Julia Sancta Tower & North Tower) & Crenelated Walls
  for (const sx of [-1, 1]) {
    const towerX = sx * 13.8;
    const towerH = sx < 0 ? 11.4 : 10.6;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(7.2, towerH, 7.6), stoneMat);
    tower.position.set(towerX, towerH * 0.5, 0.3);
    tower.castShadow = true;
    tower.receiveShadow = true;
    group.add(tower);

    // Beveled stone belt course
    const belt = new THREE.Mesh(new THREE.BoxGeometry(7.55, 0.36, 7.95), warmMarbleMat);
    belt.position.set(towerX, 5.2, 0.3);
    group.add(belt);

    // Battlements (crenelations)
    for (let bx = -2.8; bx <= 2.8; bx += 1.4) {
      for (const bz of [-3.4, 3.8]) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.9, 0.72), stoneMat);
        m.position.set(towerX + bx, towerH + 0.45, bz);
        group.add(m);
      }
    }

    // Slit arched windows on towers
    const winMat = new THREE.MeshStandardMaterial({ color: '#1c1814', emissive: '#ffaa4c', emissiveIntensity: 0.3 });
    for (const wz of [-3.82, 4.12]) {
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.5, 0.14), winMat);
      slit.position.set(towerX, 7.6, wz);
      group.add(slit);
    }

    // Extending ancient city curtain walls to East & West
    const wallLen = 50;
    const wallX = sx * (17.4 + wallLen * 0.5);
    const curtain = new THREE.Mesh(new THREE.BoxGeometry(wallLen, 6.2, 3.0), stoneMat);
    curtain.position.set(wallX, 3.1, 0.4);
    curtain.castShadow = true;
    curtain.receiveShadow = true;
    group.add(curtain);
    const wallTop = new THREE.Mesh(new THREE.BoxGeometry(wallLen, 0.4, 3.4), warmMarbleMat);
    wallTop.position.set(wallX, 6.35, 0.4);
    group.add(wallTop);
  }

  // 7. Warm Architectural Ground Uplights on South & North facades
  const uplightMat = new THREE.MeshBasicMaterial({ color: '#ffbb66' });
  for (const px of pierXs) {
    for (const side of [-1, 1]) {
      const fix = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.35), uplightMat);
      fix.position.set(px, 0.16, side * (gateDepth * 0.5 + 1.9));
      group.add(fix);
    }
  }
  for (const lx of [-5.5, 0, 5.5]) {
    const pl = new THREE.PointLight('#ffaa50', 1.8, 13, 1.8);
    pl.position.set(lx, 1.2, 3.8);
    group.add(pl);
  }
  const northGlow = new THREE.PointLight('#ffba66', 2.0, 15, 1.6);
  northGlow.position.set(0, 4.5, -4.5);
  group.add(northGlow);

  scene.add(group);

  // 8. Exact Walkable Colliders (ONLY piers & walls; all 3 arches OPEN!)
  const pierBounds = [
    [-10.3, -7.35],
    [-3.68, -1.82],
    [1.82, 3.68],
    [7.35, 10.3],
  ];
  for (const [minX, maxX] of pierBounds) {
    collider.addBoxBounds(minX, maxX, GATE_Z - 3.6, GATE_Z + 3.6, 12);
  }
  // Flanking towers & historic city walls (leave outer boulevard bypass beyond x = ±68)
  collider.addBoxBounds(-68, -10.2, GATE_Z - 3.6, GATE_Z + 4.3, 14);
  collider.addBoxBounds(10.2, 68, GATE_Z - 3.6, GATE_Z + 4.3, 14);

  return group;
}
