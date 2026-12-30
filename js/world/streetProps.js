import * as THREE from 'three';
import { makeDurSignTexture, makeStreetSignTexture } from '../engine/textures.js';

// Instanced Antalya Palmiyeleri, Turunç Ağaçları, Sokak Lambaları, Rögar Kapakları, Kasisler, DUR/Sokak Tabelaları & Çay Ocağı Tabureleri
export function buildStreetProps(scene, collider) {
  const group = new THREE.Group();
  const dummy = new THREE.Object3D();

  // --- 1. Palmiye Ağaçları (Atatürk Bulvarı & Işıklar Caddesi) ---
  const palmPositions = [];
  for (let x = -112; x <= 112; x += 18) {
    if (Math.abs(x) < 16) continue; // Keep Hadrian's Gate sightline wide open!
    palmPositions.push([x, 10.6]);
    if (x < -18 || x > 18) palmPositions.push([x, -6.2]);
  }
  for (let z = 18; z <= 116; z += 18) {
    palmPositions.push([-8.5, z]);
    palmPositions.push([8.5, z]);
  }

  const palmTrunkMat = new THREE.MeshStandardMaterial({ color: '#7a5c41', roughness: 0.92 });
  const palmLeafMat = new THREE.MeshStandardMaterial({ color: '#2c7a3f', roughness: 0.72, side: THREE.DoubleSide });
  const palmTrunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.42, 7.6, 8), palmTrunkMat, palmPositions.length);
  palmTrunkInst.castShadow = true;
  const frondsPerPalm = 7;
  const palmFrondInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.85, 4.2, 4), palmLeafMat, palmPositions.length * frondsPerPalm);
  palmFrondInst.castShadow = true;

  let fi = 0;
  palmPositions.forEach(([px, pz], i) => {
    const hScale = 0.88 + (i % 3) * 0.14;
    dummy.position.set(px, 3.8 * hScale, pz);
    dummy.rotation.set(0, i * 0.7, (i % 2 === 0 ? 1 : -1) * 0.04);
    dummy.scale.set(1, hScale, 1);
    dummy.updateMatrix();
    palmTrunkInst.setMatrixAt(i, dummy.matrix);

    const topY = 7.45 * hScale;
    for (let f = 0; f < frondsPerPalm; f++) {
      const a = (f / frondsPerPalm) * Math.PI * 2 + i * 0.4;
      dummy.position.set(px + Math.cos(a) * 1.95, topY - 0.12, pz + Math.sin(a) * 1.95);
      dummy.rotation.set(0, -a, -Math.PI / 1.85);
      dummy.scale.set(0.75, 1.08, 0.36);
      dummy.updateMatrix();
      palmFrondInst.setMatrixAt(fi++, dummy.matrix);
    }
    collider.addCylinder(px, pz, 0.42, 7);
  });
  palmTrunkInst.instanceMatrix.needsUpdate = true;
  palmFrondInst.instanceMatrix.needsUpdate = true;
  group.add(palmTrunkInst, palmFrondInst);

  // --- 2. Turunç Ağaçları (Antalya Bitter Orange Trees) ---
  const turuncPositions = [
    [-12, -2], [12, -2], [-22, -2], [22, -2],
    [-28, 12], [28, 12], [-42, 12], [42, 12],
    [-12, 30], [12, 30], [-12, 58], [12, 58],
    [-24, -48], [24, -48], [-11, -60], [11, -60],
  ];
  const tTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.28, 2.5, 8), new THREE.MeshStandardMaterial({ color: '#5b3d28', roughness: 0.9 }), turuncPositions.length);
  const tCrown = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.55, 1), new THREE.MeshStandardMaterial({ color: '#2b6e35', roughness: 0.82 }), turuncPositions.length);
  tCrown.castShadow = true;
  const fruitsPerTree = 5;
  const tFruit = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.4 }), turuncPositions.length * fruitsPerTree);

  let oi = 0;
  turuncPositions.forEach(([tx, tz], i) => {
    dummy.position.set(tx, 1.3, tz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    tTrunk.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 3.25, tz);
    dummy.scale.set(1.05, 0.92, 1.05);
    dummy.updateMatrix();
    tCrown.setMatrixAt(i, dummy.matrix);

    for (let k = 0; k < fruitsPerTree; k++) {
      const a = (k / fruitsPerTree) * Math.PI * 2 + i;
      dummy.position.set(tx + Math.cos(a) * 1.15, 2.9 + (k % 2) * 0.6, tz + Math.sin(a) * 1.15);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tFruit.setMatrixAt(oi++, dummy.matrix);
    }
    collider.addCylinder(tx, tz, 0.34, 4);
  });
  tTrunk.instanceMatrix.needsUpdate = true;
  tCrown.instanceMatrix.needsUpdate = true;
  tFruit.instanceMatrix.needsUpdate = true;
  group.add(tTrunk, tCrown, tFruit);

  // --- 3. Boulevard Streetlamps (InstancedMesh) ---
  const lampPos = [];
  for (let x = -100; x <= 100; x += 24) {
    lampPos.push([x, 9.6, 0]);
    lampPos.push([x, -5.6, Math.PI]);
  }
  for (let z = 24; z <= 112; z += 24) {
    lampPos.push([-7.4, z, Math.PI / 2]);
    lampPos.push([7.4, z, -Math.PI / 2]);
  }
  const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4, metalness: 0.85 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#fff7e0', emissive: '#ffcf78', emissiveIntensity: 1.4 });
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.14, 6.2, 8), poleMat, lampPos.length);
  const arms = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 1.5), poleMat, lampPos.length);
  const heads = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.16, 0.72), headMat, lampPos.length);

  lampPos.forEach(([lx, lz, rot], i) => {
    dummy.position.set(lx, 3.1, lz);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);

    const dx = -Math.sin(rot) * 0.7, dz = -Math.cos(rot) * 0.7;
    dummy.position.set(lx + dx, 6.1, lz + dz);
    dummy.updateMatrix();
    arms.setMatrixAt(i, dummy.matrix);
    heads.setMatrixAt(i, dummy.matrix);
  });
  poles.instanceMatrix.needsUpdate = true;
  arms.instanceMatrix.needsUpdate = true;
  heads.instanceMatrix.needsUpdate = true;
  group.add(poles, arms, heads);

  // --- 4. Rögar Kapakları (Manhole Covers) & Sarı-Siyah Hız Kesici Kasisler ---
  const manholes = [[-30, 2], [-6, 2], [22, 2], [50, 2], [0, 32], [0, 56], [0, 92]];
  const mhInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.04, 16),
    new THREE.MeshStandardMaterial({ color: '#1e2024', roughness: 0.65, metalness: 0.85 }),
    manholes.length
  );
  manholes.forEach(([mx, mz], i) => {
    dummy.position.set(mx, 0.055, mz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    mhInst.setMatrixAt(i, dummy.matrix);
  });
  mhInst.instanceMatrix.needsUpdate = true;
  group.add(mhInst);

  // Sarı-Siyah Hız Kesici Kasisler
  const bumpMatY = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.65 });
  const bumpMatB = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.7 });
  const speedBumps = [
    { x: -18, z: 2, horiz: false },
    { x: 18, z: 2, horiz: false },
    { x: 0, z: 22, horiz: true },
    { x: 0, z: 58, horiz: true },
  ];
  for (const sb of speedBumps) {
    for (let s = -4; s <= 4; s++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(sb.horiz ? 1.15 : 0.9, 0.14, sb.horiz ? 0.9 : 1.15), s % 2 === 0 ? bumpMatY : bumpMatB);
      seg.position.set(sb.horiz ? sb.x + s * 1.15 : sb.x, 0.07, sb.horiz ? sb.z : sb.z + s * 1.15);
      group.add(seg);
    }
  }

  // --- 5. Turkish "DUR" Signs & Mavi-Beyaz Sokak Tabelaları ---
  const durTex = makeDurSignTexture();
  const durMat = new THREE.MeshStandardMaterial({ map: durTex, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide });
  const signPoleMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.75, roughness: 0.35 });

  function addDurSign(x, z, rotY) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.7, 8), signPoleMat);
    p.position.set(x, 1.35, z);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), durMat);
    face.position.set(x, 2.75, z);
    face.rotation.y = rotY;
    group.add(p, face);
  }
  addDurSign(-7.8, 10.2, 0);
  addDurSign(7.8, 10.2, 0);
  addDurSign(-7.8, 61.5, Math.PI);
  addDurSign(7.8, 61.5, Math.PI);

  function addStreetSign(x, z, text, rotY = 0) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.1, 8), signPoleMat);
    p.position.set(x, 1.55, z);
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.52, 0.08),
      new THREE.MeshStandardMaterial({ map: makeStreetSignTexture(text), roughness: 0.45 })
    );
    plaque.position.set(x, 3.15, z);
    plaque.rotation.y = rotY;
    group.add(p, plaque);
  }
  addStreetSign(-14, 9.8, 'ATATÜRK CD.', 0);
  addStreetSign(8.2, 16, 'IŞIKLAR CD.', Math.PI / 2);
  addStreetSign(-9.5, -21, 'HESAPÇI SK.', Math.PI / 2);
  addStreetSign(9.5, -21, 'ÜÇ KAPILAR', -Math.PI / 2);

  // --- 6. Municipal Trash Dumpsters (Belediye Çöp Konteynerleri) & Çay Ocağı Tabureleri ---
  const dumpsters = [[-57, 13], [57, 13], [-56, 76], [56, 76]];
  const dumpMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.55, metalness: 0.72 });
  const dumpInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 1.15, 1.05), dumpMat, dumpsters.length);
  dumpsters.forEach(([dx, dz], i) => {
    dummy.position.set(dx, 0.74, dz);
    dummy.rotation.set(0, 0.1, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dumpInst.setMatrixAt(i, dummy.matrix);
    collider.addBox(dx, dz, 1.5, 1.2, 1.5);
  });
  dumpInst.instanceMatrix.needsUpdate = true;
  group.add(dumpInst);

  // Çay Ocağı Tabureleri & Alçak Masalar (outside Kahvehane & Kaleiçi Kafe!)
  const tablePos = [
    [-11.2, 34], [-11.2, 38], [-9.2, -26], [-9.2, -30], [9.2, -54], [9.2, -58],
  ];
  const stoolMat = new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.75 });
  const tableMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.7 });
  const tablesInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.58, 0.9), tableMat, tablePos.length);
  const stoolsInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.44, 0.42), stoolMat, tablePos.length * 4);

  let si = 0;
  tablePos.forEach(([tx, tz], i) => {
    dummy.position.set(tx, 0.45, tz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    tablesInst.setMatrixAt(i, dummy.matrix);
    for (const [ox, oz] of [[-0.85, 0], [0.85, 0], [0, -0.85], [0, 0.85]]) {
      dummy.position.set(tx + ox, 0.36, tz + oz);
      dummy.updateMatrix();
      stoolsInst.setMatrixAt(si++, dummy.matrix);
    }
  });
  tablesInst.instanceMatrix.needsUpdate = true;
  stoolsInst.instanceMatrix.needsUpdate = true;
  group.add(tablesInst, stoolsInst);

  scene.add(group);
  return { group };
}
