import * as THREE from 'three';
import { createAnimeMaterial, addMangaOutline, makeAnimeFaceTexture } from '../engine/toonStyle.js';

// 1999 Bakuten Shoot Beyblade Cel-Shaded 3D Blader Character Builder
// Distinct Female (Hilary / Mariah / Salima) & Male (Kai / Tyson / Max / Ray) anatomy,
// gender-tailored outfits (pleated anime battle skirt, sailor ribbons, tailored trousers),
// sculpted ExtrudeGeometry anime hair (zero floating highlight bar), iconic headgear,
// chunky 2000s male / sleek female sneakers, forearm gear, and billowing scarf/ribbon animation!
export function buildCharacter(avatar = {}) {
  const gender = avatar.gender || 'male';
  const isFem = gender === 'female';

  const skinHex = avatar.skin || '#f1cbb0';
  const hairHex = avatar.hairColor || '#1e2948';
  const eyeHex = avatar.eyeColor || '#2563eb';
  const primaryCol = new THREE.Color(avatar.primary || '#1e3a8a');
  const accentCol = new THREE.Color(avatar.accent || '#f59e0b');
  const outfit = avatar.outfit || 'gokturk';
  const hairStyle = avatar.hairStyle || 'spiky';
  const headgear = avatar.headgear || 'Yok';
  const legsStyle = avatar.legs || 'Kargo Pantolon';
  const feetStyle = avatar.feet || '2000 Sneaker';
  const handsStyle = avatar.hands || 'Parmaksız Eldiven';

  const root = new THREE.Group();
  const hips = new THREE.Group();
  const BASE_HIP_Y = isFem ? 0.905 : 0.90;
  hips.position.y = BASE_HIP_Y;
  root.add(hips);

  // Crisp Cel-Shaded Anime Materials
  const skinMat = createAnimeMaterial({ color: skinHex });
  const clothColor = outfit === 'shadow'
    ? primaryCol.clone().multiplyScalar(0.55)
    : primaryCol.clone();
  const clothMat = createAnimeMaterial({ color: clothColor });
  const clothDarkMat = createAnimeMaterial({ color: clothColor.clone().multiplyScalar(0.68) });
  const innerTeeMat = createAnimeMaterial({ color: '#f8fafc' });
  const trimMat = createAnimeMaterial({ color: accentCol });
  const trimDarkMat = createAnimeMaterial({ color: accentCol.clone().multiplyScalar(0.72) });
  const pantsBaseColor = outfit === 'shaman'
    ? clothColor.clone().lerp(new THREE.Color('#1f293d'), 0.48)
    : outfit === 'altay'
      ? primaryCol.clone()
      : new THREE.Color('#232c42');
  const pantsMat = createAnimeMaterial({ color: pantsBaseColor });
  const pantsPocketMat = createAnimeMaterial({ color: pantsBaseColor.clone().multiplyScalar(0.78) });
  const shortsLinerMat = createAnimeMaterial({ color: '#1b1d28' });
  const gloveMat = createAnimeMaterial({ color: '#1b1d28' });
  const shoeMat = createAnimeMaterial({ color: outfit === 'altay' ? accentCol : primaryCol });
  const shoeAccentMat = createAnimeMaterial({ color: accentCol });
  const hairMat = createAnimeMaterial({ color: hairHex });
  const steelMat = createAnimeMaterial({ color: '#d4dde9' });
  const goldMat = createAnimeMaterial({ color: '#f5c542' });

  const makeLathe = (pts, segs = 16) =>
    new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0.004, r), y)), segs);

  const ink = (mesh, w = 0.015) => {
    addMangaOutline(mesh, w, '#120f1a');
    return mesh;
  };

  // Sculpted curved tapered anime hair blade (ExtrudeGeometry with bevel)
  const makeHairBlade = (len = 0.30, width = 0.11, curve = 0.06, thick = 0.048, mat = hairMat, outlineW = 0.015) => {
    const sh = new THREE.Shape();
    sh.moveTo(-width * 0.5, 0);
    sh.quadraticCurveTo(-width * 0.58 + curve * 0.35, len * 0.48, curve, len);
    sh.quadraticCurveTo(width * 0.42 + curve * 0.48, len * 0.46, width * 0.5, 0);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: thick,
      bevelEnabled: true,
      bevelThickness: thick * 0.34,
      bevelSize: Math.min(0.012, width * 0.14),
      bevelSegments: 1,
      curveSegments: 8,
    });
    geo.translate(0, 0, -thick * 0.5);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    return ink(mesh, outlineW);
  };

  // Animated trailing cloth parts (scarf tails, headband ribbons, coat-tails, hair bows/tails)
  const flutterItems = [];

  // Determine whether female wears the flared pleated 1999 anime battle skirt
  const isTrousersOnly = legsStyle === 'Kargo Pantolon' || legsStyle === 'Bozkır Şalvarı';
  const hasPleatedSkirt = isFem && !isTrousersOnly && (
    legsStyle === 'Kısa Şort' ||
    legsStyle === 'Dar Eşofman' ||
    ['altay', 'neokent', 'shaman', 'champion', 'shadow'].includes(outfit)
  );

  // ===========================================================================
  // PELVIS / HIGH-WAISTED HIPS / PLEATED 1999 ANIME BATTLE SKIRT
  // ===========================================================================
  const pelvisPts = isFem
    ? [[0.01, -0.105], [0.190, -0.07], [0.198, 0.015], [0.155, 0.095], [0.120, 0.145]]
    : [[0.01, -0.10],  [0.168, -0.07], [0.190, 0.02],  [0.168, 0.12]];
  const pelvis = ink(new THREE.Mesh(
    makeLathe(pelvisPts, 18),
    hasPleatedSkirt ? shortsLinerMat : pantsMat
  ), 0.015);
  pelvis.scale.set(isFem ? 1.06 : 1.08, 1, isFem ? 0.84 : 0.78);
  pelvis.castShadow = true;
  hips.add(pelvis);

  // Waist belt / sash
  const beltRadius = isFem ? 0.132 : 0.168;
  const beltMat = outfit === 'shaman' ? trimMat : (isFem ? clothDarkMat : gloveMat);
  const belt = ink(new THREE.Mesh(
    new THREE.TorusGeometry(beltRadius, outfit === 'shaman' ? 0.032 : 0.024, 8, 22),
    beltMat
  ), 0.009);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.08, isFem ? 0.84 : 0.78, 1);
  belt.position.y = isFem ? 0.115 : 0.095;
  hips.add(belt);

  if (outfit === 'shaman') {
    const knot = ink(new THREE.Mesh(new THREE.BoxGeometry(isFem ? 0.074 : 0.088, 0.062, 0.052), trimMat), 0.009);
    knot.position.set(0, isFem ? 0.115 : 0.095, isFem ? 0.125 : 0.14);
    hips.add(knot);
    for (const s of [-1, 1]) {
      const sashPivot = new THREE.Group();
      sashPivot.position.set(s * 0.034, isFem ? 0.095 : 0.07, isFem ? 0.128 : 0.145);
      const ribbon = ink(new THREE.Mesh(new THREE.BoxGeometry(0.044, isFem ? 0.25 : 0.28, 0.016), trimMat), 0.008);
      ribbon.position.y = isFem ? -0.125 : -0.14;
      ribbon.rotation.z = s * 0.20;
      sashPivot.add(ribbon);
      hips.add(sashPivot);
      flutterItems.push({ grp: sashPivot, baseX: -0.06, amp: 0.14, phase: s * 0.9, speed: 3.1 });
    }
  } else {
    const buckle = ink(new THREE.Mesh(
      new THREE.BoxGeometry(isFem ? 0.068 : 0.088, isFem ? 0.048 : 0.058, 0.034),
      outfit === 'altay' || outfit === 'champion' ? goldMat : steelMat
    ), 0.008);
    buckle.position.set(0, isFem ? 0.115 : 0.095, isFem ? 0.122 : 0.14);
    hips.add(buckle);
  }

  // Flared Pleated 1999 Anime Battle Skirt (with accent hem stripe & bike-shorts underneath!)
  let skirtGroup = null;
  if (hasPleatedSkirt) {
    skirtGroup = new THREE.Group();
    skirtGroup.position.y = 0.095;

    const pleatCount = 12;
    const skirtMat = outfit === 'altay' ? clothMat : clothMat;
    for (let i = 0; i < pleatCount; i++) {
      const a = (i / pleatCount) * Math.PI * 2;
      const pHolder = new THREE.Group();
      pHolder.rotation.y = a;

      // Individual angled pleated flap flaring outward so legs never clip
      const pleatSh = new THREE.Shape();
      pleatSh.moveTo(-0.044, 0);
      pleatSh.lineTo(0.044, 0);
      pleatSh.lineTo(0.078, -0.255);
      pleatSh.lineTo(-0.078, -0.255);
      pleatSh.closePath();
      const pleatGeo = new THREE.ExtrudeGeometry(pleatSh, {
        depth: 0.018,
        bevelEnabled: false,
      });
      const pleat = ink(new THREE.Mesh(pleatGeo, i % 2 === 0 ? skirtMat : clothDarkMat), 0.009);
      pleat.position.set(0, 0, 0.132);
      pleat.rotation.x = -0.44;
      pleat.castShadow = true;
      pHolder.add(pleat);

      // Crisp accent hem stripe along bottom of every pleat
      const hem = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.026, 0.024), trimMat);
      hem.position.set(0, -0.212, 0.236);
      hem.rotation.x = -0.44;
      pHolder.add(hem);

      skirtGroup.add(pHolder);
    }

    // Inner skirt cone cap for zero see-through gaps
    const innerCone = ink(new THREE.Mesh(
      new THREE.CylinderGeometry(0.138, 0.242, 0.245, 16, 1, true),
      clothDarkMat
    ), 0.008);
    innerCone.material = clothDarkMat.clone();
    innerCone.material.side = THREE.DoubleSide;
    innerCone.position.y = -0.125;
    innerCone.scale.set(1.04, 1, 0.90);
    skirtGroup.add(innerCone);

    hips.add(skirtGroup);
  }

  // Flowing split coat-tails for Champion / Shadow (longer tunic peplum on female)
  if ((outfit === 'champion' || outfit === 'shadow') && !hasPleatedSkirt) {
    for (const s of [-1, 1]) {
      const tailPivot = new THREE.Group();
      tailPivot.position.set(s * 0.095, 0.08, -0.125);
      const sh = new THREE.Shape();
      sh.moveTo(-0.075, 0);
      sh.lineTo(0.075, 0);
      sh.quadraticCurveTo(0.115, -0.26, 0.085, -0.46);
      sh.lineTo(-0.045, -0.41);
      sh.closePath();
      const tailGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 1 });
      const tail = ink(new THREE.Mesh(tailGeo, clothMat), 0.012);
      tail.rotation.y = s * 0.18;
      tailPivot.add(tail);

      const trimStrip = ink(new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.034, 0.032), trimMat), 0.006);
      trimStrip.position.set(0.015, -0.37, 0.012);
      trimStrip.rotation.z = 0.24;
      tailPivot.add(trimStrip);

      hips.add(tailPivot);
      flutterItems.push({ grp: tailPivot, baseX: 0.16, amp: 0.18, phase: s * 0.7, speed: 2.6 });
    }
  } else if ((outfit === 'champion' || outfit === 'shadow') && hasPleatedSkirt) {
    // Sleek flowing heroine back-cape sash behind pleated skirt
    const capePivot = new THREE.Group();
    capePivot.position.set(0, 0.10, -0.145);
    const sh = new THREE.Shape();
    sh.moveTo(-0.11, 0);
    sh.lineTo(0.11, 0);
    sh.quadraticCurveTo(0.16, -0.22, 0.12, -0.40);
    sh.lineTo(0, -0.33);
    sh.lineTo(-0.12, -0.40);
    sh.quadraticCurveTo(-0.16, -0.22, -0.11, 0);
    sh.closePath();
    const capeMesh = ink(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.018, bevelEnabled: false }), trimMat), 0.01);
    capePivot.add(capeMesh);
    hips.add(capePivot);
    flutterItems.push({ grp: capePivot, baseX: 0.22, amp: 0.18, phase: 0, speed: 2.9 });
  }

  // ===========================================================================
  // LEGS & FOOTWEAR (sleek tapered + knee-high socks for female, chunky for male)
  // ===========================================================================
  const makeLeg = (side) => {
    const legRoot = new THREE.Group();
    legRoot.position.set(side * (isFem ? 0.098 : 0.125), -0.02, 0);

    const isCargo = legsStyle === 'Kargo Pantolon';
    const isSalwar = legsStyle === 'Bozkır Şalvarı';
    const isTight = legsStyle === 'Dar Eşofman';
    const isShort = legsStyle === 'Kısa Şort' || hasPleatedSkirt;
    const isArmorKnee = legsStyle === 'Zırhlı Dizlik';

    const genderScale = isFem ? 0.85 : 1.0;
    const thighScale = (isSalwar ? 1.28 : isCargo ? 1.12 : isTight ? 0.86 : 1.0) * genderScale;
    const calfScale = (isSalwar ? 1.22 : isCargo ? 1.16 : isTight ? 0.82 : isShort ? 0.82 : 0.98) * genderScale;

    const thighMat = (hasPleatedSkirt && legsStyle === 'Dar Eşofman')
      ? shortsLinerMat
      : (hasPleatedSkirt ? skinMat : pantsMat);

    const thigh = ink(new THREE.Mesh(
      makeLathe([
        [0.080 * thighScale, -0.40],
        [0.095 * thighScale, -0.22],
        [0.104 * thighScale, -0.06],
        [0.088 * thighScale, 0.05],
      ], 14),
      hasPleatedSkirt ? skinMat : thighMat
    ), isFem ? 0.013 : 0.015);
    thigh.castShadow = true;
    legRoot.add(thigh);

    // Rolled shorts cuff (only when bare shorts without skirt)
    if (legsStyle === 'Kısa Şort' && !hasPleatedSkirt) {
      const cuff = ink(new THREE.Mesh(new THREE.TorusGeometry(0.088 * genderScale, 0.02, 8, 16), pantsPocketMat), 0.008);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.36;
      legRoot.add(cuff);
    }

    // Protruding 3D side thigh cargo pockets on Kargo Pantolon
    if (isCargo) {
      const pkt = ink(new THREE.Mesh(new THREE.BoxGeometry(0.056 * genderScale, 0.16, 0.12), pantsPocketMat), 0.010);
      pkt.position.set(side * (isFem ? 0.088 : 0.104), -0.23, 0.01);
      pkt.rotation.z = side * 0.08;
      legRoot.add(pkt);
      const flap = ink(new THREE.Mesh(new THREE.BoxGeometry(0.066 * genderScale, 0.04, 0.128), pantsMat), 0.008);
      flap.position.set(side * (isFem ? 0.094 : 0.110), -0.155, 0.01);
      legRoot.add(flap);
    }

    const knee = new THREE.Group();
    knee.position.y = -0.40;
    legRoot.add(knee);

    if (isArmorKnee) {
      const guard = ink(new THREE.Mesh(new THREE.BoxGeometry(0.13 * genderScale, 0.13, 0.082), steelMat), 0.011);
      guard.position.set(0, 0.01, 0.078);
      knee.add(guard);
    }

    const calfPts = isSalwar
      ? [[0.066 * genderScale, -0.33], [0.108 * calfScale, -0.22], [0.104 * calfScale, -0.09], [0.082 * calfScale, 0.0]]
      : isCargo
        ? [[0.098 * calfScale, -0.34], [0.096 * calfScale, -0.20], [0.088 * calfScale, -0.08], [0.078 * calfScale, 0.0]]
        : [[0.062 * calfScale, -0.33], [0.078 * calfScale, -0.18], [0.080 * calfScale, -0.06], [0.072 * calfScale, 0.0]];

    const showBareLeg = isShort && !hasPleatedSkirt;
    const useKneeSocks = isFem && (hasPleatedSkirt || legsStyle === 'Kısa Şort');
    const calfBaseMat = (useKneeSocks && legsStyle === 'Dar Eşofman')
      ? shortsLinerMat
      : (showBareLeg || useKneeSocks ? skinMat : pantsMat);

    const calf = ink(new THREE.Mesh(makeLathe(calfPts, 14), calfBaseMat), isFem ? 0.013 : 0.015);
    calf.castShadow = true;
    knee.add(calf);

    // Cute 1999 anime knee-high sock cuffs + accent stripe for Female with skirt/shorts!
    if (useKneeSocks && legsStyle !== 'Dar Eşofman') {
      const sock = ink(new THREE.Mesh(
        new THREE.CylinderGeometry(0.068 * genderScale * 1.04, 0.056 * genderScale * 1.04, 0.25, 14),
        innerTeeMat
      ), 0.009);
      sock.position.y = -0.215;
      knee.add(sock);

      const sockBand = new THREE.Mesh(
        new THREE.TorusGeometry(0.069 * genderScale * 1.04, 0.012, 6, 16),
        trimMat
      );
      sockBand.rotation.x = Math.PI / 2;
      sockBand.position.y = -0.115;
      knee.add(sockBand);
    }

    if (isSalwar) {
      const wrap = ink(new THREE.Mesh(new THREE.CylinderGeometry(0.072 * genderScale, 0.066 * genderScale, 0.09, 12), innerTeeMat), 0.009);
      wrap.position.y = -0.30;
      knee.add(wrap);
    }

    // Footwear (scaled sleeker 0.85x on female vs chunky heavy male!)
    const footGroup = new THREE.Group();
    if (isFem) {
      footGroup.scale.set(0.84, 0.90, 0.86);
      footGroup.position.y = -0.046;
    }
    knee.add(footGroup);

    if (feetStyle === 'Bozkır Çizmesi') {
      const boot = ink(new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.080, 0.25, 12), trimDarkMat), 0.012);
      boot.position.y = -0.24;
      footGroup.add(boot);
      const cuffTop = ink(new THREE.Mesh(new THREE.TorusGeometry(0.094, 0.022, 8, 14), trimMat), 0.008);
      cuffTop.rotation.x = Math.PI / 2;
      cuffTop.position.y = -0.12;
      footGroup.add(cuffTop);
      const toe = ink(new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.11, 0.28), trimDarkMat), 0.012);
      toe.position.set(0, -0.39, 0.06);
      footGroup.add(toe);
      const sole = ink(new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.045, 0.30), gloveMat), 0.009);
      sole.position.set(0, -0.455, 0.06);
      footGroup.add(sole);
    } else if (feetStyle === 'Deri Bot') {
      const boot = ink(new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.082, 0.24, 12), gloveMat), 0.012);
      boot.position.y = -0.24;
      footGroup.add(boot);
      const strap = ink(new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.015, 6, 14), steelMat), 0.007);
      strap.rotation.x = Math.PI / 2;
      strap.position.y = -0.19;
      footGroup.add(strap);
      const toe = ink(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.115, 0.29), gloveMat), 0.012);
      toe.position.set(0, -0.39, 0.06);
      footGroup.add(toe);
      const sole = ink(new THREE.Mesh(new THREE.BoxGeometry(0.162, 0.052, 0.31), pantsPocketMat), 0.009);
      sole.position.set(0, -0.455, 0.06);
      footGroup.add(sole);
    } else if (feetStyle === 'Koşu Ayakkabısı') {
      const sh = new THREE.Shape();
      sh.moveTo(-0.062, -0.06);
      sh.quadraticCurveTo(-0.072, 0.10, -0.048, 0.21);
      sh.quadraticCurveTo(0, 0.24, 0.048, 0.21);
      sh.quadraticCurveTo(0.072, 0.10, 0.062, -0.06);
      sh.closePath();
      const sGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.012, bevelSegments: 2 });
      sGeo.rotateX(Math.PI / 2);
      const shoe = ink(new THREE.Mesh(sGeo, shoeMat), 0.012);
      shoe.position.set(0, -0.365, 0.02);
      shoe.castShadow = true;
      footGroup.add(shoe);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.024, 0.15), innerTeeMat);
      stripe.position.set(0, -0.40, 0.08);
      footGroup.add(stripe);
      const sole = ink(new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.042, 0.30), innerTeeMat), 0.008);
      sole.position.set(0, -0.45, 0.075);
      footGroup.add(sole);
    } else {
      // Oversized chunky 2000s anime sneaker (sleeker 0.84x on female via footGroup)
      const sh = new THREE.Shape();
      sh.moveTo(-0.078, -0.09);
      sh.quadraticCurveTo(-0.096, 0.10, -0.068, 0.245);
      sh.quadraticCurveTo(0, 0.29, 0.068, 0.245);
      sh.quadraticCurveTo(0.096, 0.10, 0.078, -0.09);
      sh.closePath();
      const sGeo = new THREE.ExtrudeGeometry(sh, {
        depth: 0.11,
        bevelEnabled: true,
        bevelThickness: 0.024,
        bevelSize: 0.018,
        bevelSegments: 2,
      });
      sGeo.rotateX(Math.PI / 2);
      const shoe = ink(new THREE.Mesh(sGeo, shoeMat), 0.014);
      shoe.position.set(0, -0.335, 0.02);
      shoe.castShadow = true;
      footGroup.add(shoe);

      const midsole = ink(new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.056, 0.36), innerTeeMat), 0.01);
      midsole.position.set(0, -0.448, 0.082);
      footGroup.add(midsole);

      const cuff = ink(new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.026, 8, 16), innerTeeMat), 0.01);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(0, -0.32, 0.005);
      footGroup.add(cuff);

      const tongue = ink(new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.11, 0.048), shoeAccentMat), 0.008);
      tongue.position.set(0, -0.31, 0.092);
      tongue.rotation.x = -0.32;
      footGroup.add(tongue);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.032, 0.14), shoeAccentMat);
      stripe.position.set(0, -0.39, 0.075);
      footGroup.add(stripe);
    }

    return { legRoot, knee };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  hips.add(leftLeg.legRoot, rightLeg.legRoot);

  // ===========================================================================
  // TORSO (DISTINCT MALE V-TAPER vs FEMALE BUST + NIPPED WAIST)
  // ===========================================================================
  const torso = new THREE.Group();
  torso.position.y = 0.09;
  hips.add(torso);

  const chestPts = isFem
    ? [[0.118, 0.0], [0.112, 0.125], [0.158, 0.255], [0.172, 0.35], [0.132, 0.425], [0.056, 0.465]]
    : [[0.172, 0.0], [0.176, 0.13],  [0.214, 0.28],  [0.236, 0.385], [0.198, 0.445], [0.076, 0.475]];
  const chestMat = outfit === 'altay' ? innerTeeMat : clothMat;
  const chest = ink(new THREE.Mesh(makeLathe(chestPts, 18), chestMat), 0.015);
  chest.scale.set(isFem ? 1.02 : 1.08, 1, isFem ? 0.78 : 0.72);
  chest.castShadow = true;
  torso.add(chest);

  // Subtle sculpted feminine anime bust contour under every outfit
  if (isFem) {
    const bustMat = outfit === 'altay' ? clothMat : chestMat;
    for (const s of [-1, 1]) {
      const bust = ink(new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), bustMat), 0.011);
      bust.scale.set(1.06, 0.88, 0.96);
      bust.position.set(s * 0.068, 0.285, 0.078);
      torso.add(bust);
    }
  }

  // Helper: sleek 1999 anime sailor-ribbon tie for female outfits
  const addSailorRibbon = (yPos = 0.39, zPos = 0.138) => {
    const rGroup = new THREE.Group();
    rGroup.position.set(0, yPos, zPos);
    const knot = ink(new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), trimMat), 0.007);
    rGroup.add(knot);
    for (const s of [-1, 1]) {
      const loop = ink(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.042, 0.022), trimMat), 0.006);
      loop.position.set(s * 0.052, 0.008, 0);
      loop.rotation.z = -s * 0.25;
      rGroup.add(loop);

      const tail = ink(new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.135, 0.014), trimMat), 0.006);
      tail.position.set(s * 0.028, -0.078, 0.006);
      tail.rotation.z = s * 0.26;
      rGroup.add(tail);
    }
    torso.add(rGroup);
  };

  if (outfit === 'gokturk') {
    const chestSeam = ink(new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.34, 0.03), trimMat), 0.006);
    chestSeam.position.set(0, 0.20, isFem ? 0.138 : 0.152);
    torso.add(chestSeam);

    if (isFem) {
      // Sleek fitted heroine draped scarf & sailor collar trim
      const collarRing = ink(new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.034, 8, 18), trimMat), 0.009);
      collarRing.rotation.x = Math.PI / 2;
      collarRing.position.set(0, 0.44, 0.006);
      torso.add(collarRing);
      addSailorRibbon(0.39, 0.136);
    } else {
      const collar = ink(new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.132, 0.11, 14), trimMat), 0.011);
      collar.position.set(0, 0.455, 0);
      torso.add(collar);
      const scarfRing = ink(new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.058, 10, 20), trimMat), 0.012);
      scarfRing.rotation.x = Math.PI / 2;
      scarfRing.scale.set(1.06, 0.96, 1.0);
      scarfRing.position.set(0, 0.445, 0.01);
      torso.add(scarfRing);
    }

    const scarfPivot = new THREE.Group();
    scarfPivot.position.set(isFem ? 0.065 : 0.08, 0.43, -0.09);
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.13, -0.08, -0.18),
      new THREE.Vector3(0.24, -0.22, -0.32),
      new THREE.Vector3(0.30, -0.42, -0.40),
    ]);
    const mainTail = ink(new THREE.Mesh(
      new THREE.TubeGeometry(mainCurve, 14, isFem ? 0.048 : 0.068, 6, false),
      trimMat
    ), 0.012);
    mainTail.scale.set(1.38, 1.0, 0.40);
    mainTail.castShadow = true;
    scarfPivot.add(mainTail);
    torso.add(scarfPivot);
    flutterItems.push({ grp: scarfPivot, baseX: 0.14, amp: 0.16, phase: 0, speed: 2.8 });
  } else if (outfit === 'neokent') {
    const innerPanel = new THREE.Mesh(new THREE.BoxGeometry(isFem ? 0.125 : 0.148, 0.36, 0.065), innerTeeMat);
    innerPanel.position.set(0, 0.22, isFem ? 0.118 : 0.136);
    torso.add(innerPanel);

    const teeStripe = new THREE.Mesh(new THREE.BoxGeometry(isFem ? 0.125 : 0.148, 0.05, 0.070), trimMat);
    teeStripe.position.set(0, 0.28, isFem ? 0.120 : 0.137);
    torso.add(teeStripe);

    for (const s of [-1, 1]) {
      const lapel = ink(new THREE.Mesh(new THREE.BoxGeometry(isFem ? 0.056 : 0.074, 0.34, 0.046), trimMat), 0.008);
      lapel.position.set(s * (isFem ? 0.088 : 0.108), 0.25, isFem ? 0.124 : 0.140);
      lapel.rotation.z = -s * 0.14;
      torso.add(lapel);
    }

    if (isFem) {
      addSailorRibbon(0.395, 0.142);
    } else {
      const collar = ink(new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.128, 0.12, 14, 1, true, Math.PI * 0.22, Math.PI * 1.56),
        clothMat
      ), 0.012);
      collar.position.set(0, 0.465, -0.01);
      torso.add(collar);
    }
  } else if (outfit === 'altay') {
    const ringerCollar = ink(new THREE.Mesh(new THREE.TorusGeometry(isFem ? 0.082 : 0.106, 0.020, 8, 16), trimMat), 0.008);
    ringerCollar.rotation.x = Math.PI / 2;
    ringerCollar.position.set(0, 0.44, 0);
    torso.add(ringerCollar);

    const bib = ink(new THREE.Mesh(new THREE.BoxGeometry(isFem ? 0.195 : 0.245, 0.24, 0.064), clothMat), 0.011);
    bib.position.set(0, 0.16, isFem ? 0.128 : 0.136);
    torso.add(bib);

    const bibPocket = ink(new THREE.Mesh(new THREE.BoxGeometry(isFem ? 0.11 : 0.13, 0.088, 0.032), clothDarkMat), 0.008);
    bibPocket.position.set(0, 0.185, isFem ? 0.158 : 0.170);
    torso.add(bibPocket);

    for (const s of [-1, 1]) {
      const strap = ink(new THREE.Mesh(new THREE.BoxGeometry(isFem ? 0.042 : 0.054, 0.22, 0.038), clothMat), 0.008);
      strap.position.set(s * (isFem ? 0.078 : 0.098), 0.355, isFem ? 0.108 : 0.122);
      strap.rotation.z = -s * 0.1;
      torso.add(strap);

      const strapBack = ink(new THREE.Mesh(new THREE.BoxGeometry(isFem ? 0.042 : 0.054, 0.36, 0.038), clothMat), 0.008);
      strapBack.position.set(s * (isFem ? 0.074 : 0.092), 0.255, -0.118);
      torso.add(strapBack);

      const bkl = ink(new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.038, 0.030), goldMat), 0.007);
      bkl.position.set(s * (isFem ? 0.078 : 0.098), 0.285, isFem ? 0.132 : 0.148);
      torso.add(bkl);
    }
    if (isFem) addSailorRibbon(0.415, 0.116);
  } else if (outfit === 'shaman') {
    const mandarin = ink(new THREE.Mesh(new THREE.CylinderGeometry(isFem ? 0.080 : 0.108, isFem ? 0.094 : 0.122, 0.082, 14), trimMat), 0.01);
    mandarin.position.set(0, 0.45, 0);
    torso.add(mandarin);

    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.36, 0.024), trimMat);
    seam.position.set(0, 0.22, isFem ? 0.138 : 0.150);
    torso.add(seam);

    for (let i = 0; i < 3; i++) {
      const clasp = ink(new THREE.Mesh(new THREE.BoxGeometry(isFem ? 0.12 : 0.145, 0.022, 0.032), trimMat), 0.006);
      clasp.position.set(0, 0.32 - i * 0.085, isFem ? 0.140 : 0.152);
      torso.add(clasp);
    }
    if (isFem) addSailorRibbon(0.405, 0.132);
  } else {
    // Champion / Shadow
    if (isFem) {
      const collarRing = ink(new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.028, 8, 18), trimMat), 0.009);
      collarRing.rotation.x = Math.PI / 2;
      collarRing.position.set(0, 0.44, 0);
      torso.add(collarRing);
      addSailorRibbon(0.39, 0.138);
    } else {
      const collar = ink(new THREE.Mesh(
        new THREE.CylinderGeometry(0.158, 0.126, 0.145, 14, 1, true, Math.PI * 0.2, Math.PI * 1.6),
        trimMat
      ), 0.012);
      collar.position.set(0, 0.475, -0.015);
      torso.add(collar);
    }

    const emblem = ink(new THREE.Mesh(new THREE.OctahedronGeometry(isFem ? 0.044 : 0.056, 0), outfit === 'champion' ? goldMat : trimMat), 0.008);
    emblem.scale.set(1, 1.35, 0.5);
    emblem.position.set(0, 0.28, isFem ? 0.162 : 0.160);
    torso.add(emblem);

    for (const s of [-1, 1]) {
      const pauldron = ink(new THREE.Mesh(
        new THREE.SphereGeometry(isFem ? 0.072 : 0.104, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
        trimMat
      ), 0.011);
      pauldron.position.set(s * (isFem ? 0.20 : 0.27), 0.39, 0);
      pauldron.rotation.z = -s * 0.42;
      torso.add(pauldron);
    }
  }

  // ===========================================================================
  // ARMS + FOREARM GEAR + LAUNCHER (sleeker 0.82x on female, sturdy on male)
  // ===========================================================================
  const makeArm = (side) => {
    const armScale = isFem ? 0.82 : 1.0;
    const armRoot = new THREE.Group();
    armRoot.position.set(side * (isFem ? 0.198 : 0.272), isFem ? 0.385 : 0.40, 0);

    const isShortSleeve = outfit === 'altay' || outfit === 'neokent';
    const isSleeveless = outfit === 'gokturk';

    const shoulder = ink(new THREE.Mesh(
      new THREE.SphereGeometry((outfit === 'shaman' ? 0.086 : 0.075) * armScale, 10, 8),
      outfit === 'altay' ? innerTeeMat : clothMat
    ), 0.012);
    armRoot.add(shoulder);

    const upperMat = isSleeveless ? skinMat : (outfit === 'altay' ? innerTeeMat : clothMat);
    const upperLen = isShortSleeve ? 0.135 : 0.245;
    if (isShortSleeve) {
      const sleeve = ink(new THREE.Mesh(makeLathe([[0.068 * armScale, -0.135], [0.064 * armScale, -0.05], [0.068 * armScale, 0]], 12), outfit === 'altay' ? innerTeeMat : clothMat), 0.011);
      armRoot.add(sleeve);
      const cuff = ink(new THREE.Mesh(new THREE.TorusGeometry(0.068 * armScale, 0.015 * armScale, 6, 14), outfit === 'neokent' ? innerTeeMat : trimMat), 0.007);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.132;
      armRoot.add(cuff);
      const bareUpper = ink(new THREE.Mesh(makeLathe([[0.048 * armScale, -0.245], [0.052 * armScale, -0.135]], 10), skinMat), 0.011);
      armRoot.add(bareUpper);
    } else {
      const upper = ink(new THREE.Mesh(makeLathe([[(outfit === 'shaman' ? 0.072 : 0.052) * armScale, -upperLen], [0.060 * armScale, -0.12], [0.066 * armScale, 0]], 10), upperMat), 0.011);
      upper.castShadow = true;
      armRoot.add(upper);
      if (outfit === 'shaman') {
        const trimRing = ink(new THREE.Mesh(new THREE.TorusGeometry(0.072 * armScale, 0.014, 6, 14), trimMat), 0.007);
        trimRing.rotation.x = Math.PI / 2;
        trimRing.position.y = -upperLen + 0.01;
        armRoot.add(trimRing);
      }
    }

    const elbow = new THREE.Group();
    elbow.position.y = -0.245;
    armRoot.add(elbow);

    const forearm = ink(new THREE.Mesh(makeLathe([[0.045 * armScale, -0.225], [0.049 * armScale, -0.115], [0.052 * armScale, 0]], 10), skinMat), 0.011);
    forearm.castShadow = true;
    elbow.add(forearm);

    if (handsStyle === 'Bandaj Sargılı') {
      for (let i = 0; i < 4; i++) {
        const wrap = ink(new THREE.Mesh(new THREE.CylinderGeometry(0.054 * armScale, 0.052 * armScale, 0.036, 10), innerTeeMat), 0.008);
        wrap.position.y = -0.068 - i * 0.042;
        wrap.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.08;
        elbow.add(wrap);
      }
    } else if (handsStyle === 'Çelik Muhafaza') {
      const gaunt = ink(new THREE.Mesh(new THREE.CylinderGeometry(0.058 * armScale, 0.054 * armScale, 0.16, 8), steelMat), 0.010);
      gaunt.position.y = -0.14;
      elbow.add(gaunt);
      const wing = ink(new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.145, 0.07), trimMat), 0.008);
      wing.position.set(side * (0.068 * armScale), -0.132, -0.015);
      wing.rotation.z = -side * 0.28;
      elbow.add(wing);
    } else if (handsStyle === 'Bileklikli') {
      const sleeve = ink(new THREE.Mesh(new THREE.CylinderGeometry(0.056 * armScale, 0.052 * armScale, 0.155, 10), trimMat), 0.009);
      sleeve.position.y = -0.138;
      elbow.add(sleeve);
      for (const yy of [-0.088, -0.175]) {
        const st = new THREE.Mesh(new THREE.TorusGeometry(0.055 * armScale, 0.01, 6, 12), innerTeeMat);
        st.rotation.x = Math.PI / 2;
        st.position.y = yy;
        elbow.add(st);
      }
    } else {
      const cuff = ink(new THREE.Mesh(new THREE.CylinderGeometry(0.056 * armScale, 0.052 * armScale, 0.074, 10), trimMat), 0.009);
      cuff.position.y = -0.19;
      elbow.add(cuff);
    }

    const handR = isFem ? 0.046 : 0.058;
    const hand = ink(new THREE.Mesh(new THREE.SphereGeometry(handR, 10, 8), gloveMat), 0.011);
    hand.scale.set(0.95, 1.08, 0.84);
    hand.position.y = -0.262;
    elbow.add(hand);

    if (handsStyle === 'Parmaksız Eldiven') {
      const knuckle = new THREE.Mesh(new THREE.BoxGeometry(handR * 1.55, 0.028, handR * 0.9), trimMat);
      knuckle.position.set(0, -0.262, handR * 0.58);
      elbow.add(knuckle);
    }

    if (side === 1) {
      const shooter = new THREE.Group();
      shooter.scale.setScalar(isFem ? 0.88 : 1.0);
      shooter.position.set(0.042, -0.258, 0.09);

      const shell = ink(new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.076, 0.22), clothMat), 0.01);
      shooter.add(shell);
      const rail = ink(new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.038, 0.16), steelMat), 0.008);
      rail.position.set(0, 0.042, 0.01);
      shooter.add(rail);
      const grip = ink(new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.145, 0.052), trimMat), 0.008);
      grip.position.set(0, -0.08, -0.045);
      grip.rotation.x = 0.25;
      shooter.add(grip);
      const prongs = ink(new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.042, 12), trimMat), 0.008);
      prongs.position.set(0, -0.035, 0.045);
      shooter.add(prongs);
      const cord = ink(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.016, 0.028), goldMat), 0.006);
      cord.position.set(0.11, 0.01, -0.01);
      shooter.add(cord);

      elbow.add(shooter);
    }

    return { armRoot, elbow };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torso.add(leftArm.armRoot, rightArm.armRoot);

  // ===========================================================================
  // HEAD & NECK (softer heart-shaped jaw & sleeker neck for female!)
  // ===========================================================================
  const neck = ink(new THREE.Mesh(
    new THREE.CylinderGeometry(isFem ? 0.045 : 0.062, isFem ? 0.052 : 0.068, 0.125, 12),
    skinMat
  ), 0.010);
  neck.position.y = 0.485;
  torso.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.685, 0.012);
  torso.add(head);

  const skullPts = isFem
    ? [
        [0.006, -0.168], // softer delicate anime chin
        [0.068, -0.146],
        [0.132, -0.082], // rounder heart-shaped cheek curve
        [0.168,  0.006],
        [0.172,  0.088],
        [0.148,  0.158],
        [0.086,  0.196],
        [0.006,  0.206],
      ]
    : [
        [0.006, -0.178], // sharp angular shonen chin
        [0.072, -0.152],
        [0.142, -0.086],
        [0.172,  0.005],
        [0.175,  0.088],
        [0.148,  0.160],
        [0.086,  0.198],
        [0.006,  0.208],
      ];
  const skull = ink(new THREE.Mesh(makeLathe(skullPts, 20), skinMat), 0.015);
  skull.scale.set(isFem ? 0.97 : 1.0, 1.0, 0.96);
  skull.castShadow = true;
  head.add(skull);

  for (const s of [-1, 1]) {
    const ear = ink(new THREE.Mesh(new THREE.SphereGeometry(isFem ? 0.038 : 0.044, 10, 8), skinMat), 0.010);
    ear.scale.set(0.45, 1.15, 0.72);
    ear.position.set(s * (isFem ? 0.166 : 0.174), -0.012, -0.015);
    ear.rotation.z = -s * 0.18;
    head.add(ear);
  }

  // Forward contoured 2D Anime Face Decal (forwards faceMark & gender!)
  const faceGeo = new THREE.SphereGeometry(0.179, 24, 16, -Math.PI * 0.34, Math.PI * 0.68, Math.PI * 0.28, Math.PI * 0.56);
  faceGeo.rotateY(Math.PI / 2);
  const faceMat = new THREE.MeshBasicMaterial({
    map: makeAnimeFaceTexture(skinHex, eyeHex, gender, {
      eyebrows: avatar.eyebrows,
      nose: avatar.nose,
      mouth: avatar.mouth,
      beard: avatar.beard,
      faceMark: avatar.faceMark,
    }),
    transparent: false,
  });
  const facePatch = new THREE.Mesh(faceGeo, faceMat);
  facePatch.position.set(0, 0.008, 0.004);
  facePatch.scale.set(isFem ? 0.97 : 1.0, 1.01, 0.96);
  head.add(facePatch);

  // ===========================================================================
  // SCULPTED 1999 ANIME HAIR (NO floating highlight bar! Distinct fem/male cuts!)
  // ===========================================================================
  const crown = ink(new THREE.Mesh(
    new THREE.SphereGeometry(isFem ? 0.182 : 0.186, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  ), 0.016);
  crown.position.set(0, 0.068, -0.018);
  crown.rotation.x = -0.22;
  crown.castShadow = true;
  head.add(crown);

  const placeBlade = (pos, rot, len, w, curve, thick = 0.048) => {
    const b = makeHairBlade(len, w, curve, thick, hairMat, 0.015);
    b.position.set(...pos);
    b.rotation.set(...rot);
    head.add(b);
    return b;
  };

  // Helper: cute double-loop anime hair bow (in accentCol)
  const addHairBow = (pos, scale = 1.0) => {
    const bow = new THREE.Group();
    bow.position.set(...pos);
    bow.scale.setScalar(scale);
    const knot = ink(new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), trimMat), 0.008);
    bow.add(knot);
    for (const s of [-1, 1]) {
      const wing = ink(new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.056, 0.026), trimMat), 0.008);
      wing.position.set(s * 0.065, 0.01, 0);
      wing.rotation.z = s * 0.25;
      bow.add(wing);
      const rib = ink(new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.14, 0.018), trimMat), 0.006);
      rib.position.set(s * 0.036, -0.08, -0.01);
      rib.rotation.z = s * 0.30;
      bow.add(rib);
    }
    head.add(bow);
    return bow;
  };

  // Soft graceful face-framing bangs & cheek side-locks for all female hairstyles
  const addFemFaceFraming = () => {
    placeBlade([-0.045, 0.145, 0.145], [2.44, 0.12, 0.22], 0.165, 0.092, -0.025, 0.032);
    placeBlade([0.050, 0.145, 0.145], [2.44, -0.14, -0.26], 0.172, 0.095, 0.03, 0.032);
    placeBlade([-0.158, 0.065, 0.082], [2.90, 0.24, 0.15], 0.285, 0.088, 0.03, 0.034);
    placeBlade([0.158, 0.065, 0.082], [2.90, -0.24, -0.15], 0.285, 0.088, -0.03, 0.034);
  };

  if (isFem) {
    // --- Distinct 1999 Heroine Hairstyles (Hilary / Mariah / Salima) ---
    if (hairStyle === 'long') {
      // Lush sweeping layered back hair past shoulder blades with flared ends
      for (const sx of [-0.145, -0.075, 0, 0.075, 0.145]) {
        placeBlade([sx, 0.0, -0.155], [-2.96, sx * 0.5, sx * 1.15], 0.54, 0.14, sx * 0.35, 0.048);
      }
      addFemFaceFraming();
    } else if (hairStyle === 'ponytail') {
      // Bouncy high side-ponytail with big accent double-loop bow!
      addHairBow([0.10, 0.19, -0.11], 1.15);
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0.11, 0.18, -0.12);
      const mainTail = makeHairBlade(0.46, 0.165, 0.09, 0.062, hairMat, 0.015);
      mainTail.position.set(0.02, -0.02, -0.02);
      mainTail.rotation.set(-2.35, 0.35, -0.45);
      tailPivot.add(mainTail);
      const flareTail = makeHairBlade(0.36, 0.13, -0.06, 0.052, hairMat, 0.013);
      flareTail.position.set(0.04, -0.06, -0.04);
      flareTail.rotation.set(-2.55, 0.15, -0.62);
      tailPivot.add(flareTail);
      head.add(tailPivot);
      flutterItems.push({ grp: tailPivot, baseX: 0.08, amp: 0.14, phase: 0.5, speed: 2.8 });
      addFemFaceFraming();
    } else if (hairStyle === 'braid') {
      // Twin braided tails framing both shoulders with accent ribbon ties!
      for (const s of [-1, 1]) {
        const bPivot = new THREE.Group();
        bPivot.position.set(s * 0.162, 0.02, -0.02);
        for (let i = 0; i < 5; i++) {
          const seg = ink(new THREE.Mesh(new THREE.SphereGeometry(0.048 - i * 0.005, 9, 8), hairMat), 0.011);
          seg.position.set(s * i * 0.012, -i * 0.082, 0.05 + i * 0.012);
          bPivot.add(seg);
        }
        const tie = ink(new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.014, 6, 12), trimMat), 0.007);
        tie.rotation.x = Math.PI / 2;
        tie.position.set(s * 0.048, -0.355, 0.10);
        bPivot.add(tie);
        const tuft = makeHairBlade(0.11, 0.065, 0, 0.03, hairMat, 0.010);
        tuft.position.set(s * 0.048, -0.365, 0.10);
        tuft.rotation.x = Math.PI;
        bPivot.add(tuft);
        head.add(bPivot);
        flutterItems.push({ grp: bPivot, baseX: 0.02, amp: 0.06, phase: s * 0.4, speed: 2.4 });
      }
      addFemFaceFraming();
    } else if (hairStyle === 'short') {
      // Sleek 1999 layered bob cut curving softly inward around cheeks
      for (const s of [-1, 1]) {
        placeBlade([s * 0.162, 0.06, -0.01], [3.02, -s * 0.18, -s * 0.14], 0.275, 0.125, -s * 0.04, 0.046);
      }
      for (const sx of [-0.11, -0.04, 0.04, 0.11]) {
        placeBlade([sx, 0.02, -0.155], [-2.98, 0, sx * 0.5], 0.26, 0.13, 0, 0.046);
      }
      addFemFaceFraming();
    } else if (hairStyle === 'topknot') {
      // Cute twin warrior odango buns with accent ribbon wraps & gold hairpins!
      for (const s of [-1, 1]) {
        const bun = ink(new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), hairMat), 0.014);
        bun.position.set(s * 0.155, 0.205, -0.05);
        head.add(bun);

        const wrap = ink(new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.020, 8, 14), trimMat), 0.008);
        wrap.position.set(s * 0.150, 0.182, -0.05);
        wrap.rotation.set(Math.PI / 2, 0, s * 0.35);
        head.add(wrap);

        const pin = ink(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.22, 6), goldMat), 0.005);
        pin.position.set(s * 0.155, 0.215, -0.05);
        pin.rotation.z = s * 0.85;
        head.add(pin);
      }
      addFemFaceFraming();
    } else {
      // Sleek energetic female 'spiky' silhouette with longer face-framing side locks
      placeBlade([0, 0.165, -0.03], [-0.30, 0, 0.05], 0.28, 0.13, 0.05, 0.046);
      placeBlade([-0.105, 0.135, -0.04], [-0.25, -0.32, 0.72], 0.29, 0.125, -0.06, 0.044);
      placeBlade([0.105, 0.135, -0.04], [-0.25, 0.32, -0.72], 0.29, 0.125, 0.06, 0.044);
      placeBlade([-0.145, 0.06, -0.09], [-0.45, -0.5, 1.05], 0.27, 0.12, -0.05, 0.042);
      placeBlade([0.145, 0.06, -0.09], [-0.45, 0.5, -1.05], 0.27, 0.12, 0.05, 0.042);
      placeBlade([0, 0.09, -0.155], [-1.35, 0, 0], 0.29, 0.14, 0.03, 0.046);
      addFemFaceFraming();
    }
  } else {
    // --- Bold 1999 Shonen Male Hairstyles (Kai / Tyson / Ray / Max) ---
    if (hairStyle === 'spiky') {
      placeBlade([0, 0.175, -0.02], [-0.32, 0.0, 0.06], 0.34, 0.16, 0.06, 0.056);
      placeBlade([-0.10, 0.145, -0.03], [-0.28, -0.35, 0.68], 0.36, 0.155, -0.08, 0.052);
      placeBlade([0.11, 0.150, -0.03], [-0.22, 0.35, -0.64], 0.35, 0.155, 0.09, 0.052);
      placeBlade([-0.15, 0.08, -0.08], [-0.45, -0.55, 1.05], 0.33, 0.145, -0.07, 0.048);
      placeBlade([0.15, 0.08, -0.08], [-0.45, 0.55, -1.05], 0.33, 0.145, 0.07, 0.048);
      placeBlade([0, 0.10, -0.15], [-1.22, 0, 0], 0.34, 0.18, 0.04, 0.056);
      placeBlade([-0.09, 0.04, -0.16], [-1.55, -0.25, 0.45], 0.28, 0.14, -0.05, 0.048);
      placeBlade([0.09, 0.04, -0.16], [-1.55, 0.25, -0.45], 0.28, 0.14, 0.05, 0.048);
      placeBlade([-0.05, 0.145, 0.145], [2.42, 0.12, 0.18], 0.165, 0.095, -0.03, 0.034);
      placeBlade([0.045, 0.148, 0.142], [2.38, -0.15, -0.22], 0.175, 0.10, 0.035, 0.034);
      placeBlade([-0.165, 0.05, 0.088], [2.82, 0.28, 0.22], 0.22, 0.085, 0.025, 0.032);
      placeBlade([0.165, 0.05, 0.088], [2.82, -0.28, -0.22], 0.22, 0.085, -0.025, 0.032);
    } else if (hairStyle === 'ponytail') {
      for (let i = 0; i < 6; i++) {
        const a = -1.1 + i * 0.44;
        placeBlade([Math.sin(a) * 0.12, 0.13, -0.06], [-0.45, a * 0.3, -a * 0.78], 0.27, 0.12, 0.04 * (i % 2 ? 1 : -1), 0.044);
      }
      placeBlade([-0.15, 0.04, 0.09], [2.85, 0.25, 0.2], 0.22, 0.085, 0.02, 0.032);
      placeBlade([0.15, 0.04, 0.09], [2.85, -0.25, -0.2], 0.22, 0.085, -0.02, 0.032);
      placeBlade([0.0, 0.145, 0.14], [2.42, 0, -0.12], 0.155, 0.10, 0.02, 0.034);

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.03, -0.185);
      const tie = ink(new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.020, 8, 14), trimMat), 0.009);
      tailPivot.add(tie);
      for (let i = 0; i < 4; i++) {
        const seg = ink(new THREE.Mesh(new THREE.SphereGeometry(0.064 - i * 0.009, 10, 8), hairMat), 0.013);
        seg.scale.set(0.95, 1.35, 0.85);
        seg.position.set(0, -0.08 - i * 0.105, -0.05 - i * 0.045);
        seg.rotation.x = 0.45;
        tailPivot.add(seg);
      }
      const tailTip = makeHairBlade(0.22, 0.11, 0.02, 0.04, hairMat, 0.012);
      tailTip.position.set(0, -0.45, -0.22);
      tailTip.rotation.x = -2.65;
      tailPivot.add(tailTip);
      head.add(tailPivot);
      flutterItems.push({ grp: tailPivot, baseX: 0.08, amp: 0.12, phase: 0.5, speed: 2.5 });
    } else if (hairStyle === 'braid') {
      for (let i = 0; i < 7; i++) {
        const a = -1.25 + i * 0.42;
        placeBlade([Math.sin(a) * 0.14, 0.125, 0.0], [-0.15, a * 0.25, -a * 0.86], 0.28, 0.135, 0.03, 0.046);
      }
      placeBlade([-0.06, 0.14, 0.145], [2.42, 0.1, 0.25], 0.16, 0.10, -0.025, 0.034);
      placeBlade([0.07, 0.14, 0.145], [2.42, -0.1, -0.22], 0.16, 0.10, 0.025, 0.034);
      for (let i = 0; i < 4; i++) {
        const b = ink(new THREE.Mesh(new THREE.SphereGeometry(0.046 - i * 0.005, 8, 8), hairMat), 0.011);
        b.position.set(0.165, 0.0 - i * 0.078, 0.06 + i * 0.01);
        head.add(b);
      }
      const braidTie = ink(new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.012, 6, 12), trimMat), 0.006);
      braidTie.rotation.x = Math.PI / 2;
      braidTie.position.set(0.165, -0.275, 0.09);
      head.add(braidTie);
    } else if (hairStyle === 'long') {
      for (const sx of [-0.14, -0.07, 0, 0.07, 0.14]) {
        placeBlade([sx, -0.02, -0.155], [-2.95, sx * 0.6, sx * 0.9], 0.44, 0.13, sx * 0.2, 0.046);
      }
      placeBlade([-0.175, 0.06, 0.07], [2.95, 0.25, 0.12], 0.34, 0.095, 0.03, 0.038);
      placeBlade([0.175, 0.06, 0.07], [2.95, -0.25, -0.12], 0.34, 0.095, -0.03, 0.038);
      placeBlade([0.0, 0.145, 0.145], [2.42, 0, -0.15], 0.155, 0.12, 0.03, 0.034);
    } else if (hairStyle === 'topknot') {
      for (let i = 0; i < 4; i++) {
        const a = -0.75 + i * 0.5;
        placeBlade([Math.sin(a) * 0.11, 0.12, -0.06], [-0.45, 0, -a * 0.65], 0.24, 0.125, 0, 0.042);
      }
      const knotBand = ink(new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.022, 8, 16), trimMat), 0.01);
      knotBand.rotation.x = Math.PI / 2;
      knotBand.position.set(0, 0.215, -0.06);
      head.add(knotBand);
      const knot = ink(new THREE.Mesh(new THREE.SphereGeometry(0.092, 12, 10), hairMat), 0.015);
      knot.position.set(0, 0.275, -0.07);
      head.add(knot);
    } else {
      placeBlade([-0.08, 0.155, 0.02], [-0.15, 0, 0.55], 0.24, 0.14, -0.04, 0.046);
      placeBlade([0.09, 0.155, 0.02], [-0.15, 0, -0.52], 0.24, 0.14, 0.04, 0.046);
      placeBlade([0, 0.11, -0.14], [-1.15, 0, 0], 0.25, 0.16, 0.02, 0.048);
      placeBlade([-0.04, 0.145, 0.145], [2.44, 0.12, 0.18], 0.145, 0.10, -0.025, 0.032);
      placeBlade([0.055, 0.145, 0.14], [2.44, -0.12, -0.22], 0.145, 0.10, 0.025, 0.032);
    }
  }

  // ===========================================================================
  // ICONIC 1999 HEADGEAR ('Ters Şapka' / 'Alın Bandı')
  // ===========================================================================
  if (headgear === 'Ters Şapka') {
    const capGroup = new THREE.Group();
    capGroup.position.set(0, 0.085, -0.015);
    capGroup.rotation.x = -0.18;

    const dome = ink(new THREE.Mesh(
      new THREE.SphereGeometry(isFem ? 0.190 : 0.194, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      clothMat
    ), 0.014);
    dome.castShadow = true;
    capGroup.add(dome);

    const band = ink(new THREE.Mesh(new THREE.TorusGeometry(isFem ? 0.188 : 0.192, 0.018, 8, 22), innerTeeMat), 0.008);
    band.rotation.x = Math.PI / 2;
    capGroup.add(band);

    const topBtn = ink(new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), trimMat), 0.007);
    topBtn.position.set(0, 0.196, 0);
    capGroup.add(topBtn);

    const brimSh = new THREE.Shape();
    brimSh.moveTo(-0.145, 0);
    brimSh.quadraticCurveTo(-0.165, -0.16, 0, -0.215);
    brimSh.quadraticCurveTo(0.165, -0.16, 0.145, 0);
    brimSh.closePath();
    const brimGeo = new THREE.ExtrudeGeometry(brimSh, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 1,
    });
    brimGeo.rotateX(Math.PI / 2);
    const brim = ink(new THREE.Mesh(brimGeo, trimMat), 0.012);
    brim.position.set(0, 0.018, -0.145);
    brim.rotation.x = -0.14;
    capGroup.add(brim);

    head.add(capGroup);
  } else if (headgear === 'Alın Bandı') {
    const bandGroup = new THREE.Group();
    bandGroup.position.set(0, 0.092, 0);
    bandGroup.rotation.x = -0.14;

    const strap = ink(new THREE.Mesh(
      new THREE.CylinderGeometry(isFem ? 0.185 : 0.189, isFem ? 0.183 : 0.187, 0.056, 22, 1, true),
      trimMat
    ), 0.010);
    strap.material = trimMat.clone();
    strap.material.side = THREE.DoubleSide;
    bandGroup.add(strap);

    const rim = ink(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.022, 16), steelMat), 0.007);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 0, isFem ? 0.184 : 0.188);
    bandGroup.add(rim);

    const gem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.028, 12), clothMat);
    gem.rotation.x = Math.PI / 2;
    gem.position.set(0, 0, isFem ? 0.186 : 0.190);
    bandGroup.add(gem);

    for (const s of [-1, 1]) {
      const ribPivot = new THREE.Group();
      ribPivot.position.set(s * 0.038, -0.01, isFem ? -0.182 : -0.186);
      const rib = ink(new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.28, 0.016), trimMat), 0.008);
      rib.position.y = -0.13;
      rib.rotation.z = s * 0.24;
      ribPivot.add(rib);
      bandGroup.add(ribPivot);
      flutterItems.push({ grp: ribPivot, baseX: 0.42, amp: 0.22, phase: s * 0.65, speed: 3.6 });
    }

    head.add(bandGroup);
  }

  // ===========================================================================
  // ARTICULATED ANIMATIONS (distinct heroine vs heroic male idle!)
  // ===========================================================================
  let animTime = 0;
  root.userData.updateAnimation = (dt, state = 'idle') => {
    animTime += Math.min(dt || 0.016, 0.08);

    if (state === 'run' || state === 'walk') {
      const spd = state === 'run' ? 12.2 : 7.4;
      const amp = state === 'run' ? 0.68 : 0.38;
      const s = Math.sin(animTime * spd);
      hips.rotation.z = 0;
      leftLeg.legRoot.rotation.set(s * amp, 0, 0);
      rightLeg.legRoot.rotation.set(-s * amp, 0, 0);
      leftLeg.knee.rotation.x = Math.max(0, -s * amp * 0.72);
      rightLeg.knee.rotation.x = Math.max(0, s * amp * 0.72);
      leftArm.armRoot.rotation.set(-s * amp * 0.74, 0, 0.10);
      rightArm.armRoot.rotation.set(s * amp * 0.74, 0, -0.10);
      leftArm.elbow.rotation.set(-0.36 - Math.max(0, s) * 0.34, 0, 0);
      rightArm.elbow.rotation.set(-0.36 - Math.max(0, -s) * 0.34, 0, 0);
      hips.position.y = BASE_HIP_Y + Math.abs(Math.cos(animTime * spd)) * (state === 'run' ? 0.05 : 0.024);
      torso.rotation.set(state === 'run' ? 0.16 : 0.06, 0, 0);
      if (skirtGroup) skirtGroup.rotation.x = -0.06 - (state === 'run' ? 0.08 : 0.03);
      for (const fi of flutterItems) {
        fi.grp.rotation.x = fi.baseX + (state === 'run' ? 0.48 : 0.22) + Math.abs(s) * 0.24;
      }
    } else if (state === 'jump') {
      hips.rotation.z = 0;
      leftLeg.legRoot.rotation.set(-0.46, 0, -0.05);
      rightLeg.legRoot.rotation.set(0.30, 0, 0.05);
      leftLeg.knee.rotation.x = 0.56;
      rightLeg.knee.rotation.x = 0.38;
      leftArm.armRoot.rotation.set(-0.72, 0, 0.18);
      rightArm.armRoot.rotation.set(-0.58, 0, -0.18);
      leftArm.elbow.rotation.set(-0.2, 0, 0);
      rightArm.elbow.rotation.set(-0.2, 0, 0);
      torso.rotation.set(0.11, 0, 0);
      if (skirtGroup) skirtGroup.rotation.x = 0.08;
      for (const fi of flutterItems) {
        fi.grp.rotation.x = fi.baseX + 0.58 + Math.sin(animTime * 8) * 0.08;
      }
    } else if (state === 'launch') {
      hips.rotation.z = 0;
      torso.rotation.set(0.26, -0.36, 0);
      rightArm.armRoot.rotation.set(-1.38, 0.1, -0.28);
      rightArm.elbow.rotation.set(-0.24, 0, 0);
      leftArm.armRoot.rotation.set(-0.62, -0.1, 0.42);
      leftArm.elbow.rotation.set(-0.84, 0, 0);
      leftLeg.legRoot.rotation.set(-0.34, 0, -0.10);
      rightLeg.legRoot.rotation.set(0.36, 0, 0.10);
      leftLeg.knee.rotation.x = 0.18;
      rightLeg.knee.rotation.x = 0.30;
      hips.position.y = BASE_HIP_Y - 0.05;
      if (skirtGroup) skirtGroup.rotation.x = -0.10;
      for (const fi of flutterItems) {
        fi.grp.rotation.x = fi.baseX + 0.56 + Math.sin(animTime * 9 + fi.phase) * 0.10;
      }
    } else if (isFem) {
      // Confident athletic 1999 heroine idle pose: slight hip shift, left hand on hip!
      const br = Math.sin(animTime * 2.3);
      hips.rotation.z = 0.045;
      torso.rotation.set(0.02 + br * 0.012, -0.06, -0.045);
      leftLeg.legRoot.rotation.set(-0.08, 0, -0.025);
      rightLeg.legRoot.rotation.set(0.05, 0, 0.035);
      leftLeg.knee.rotation.x = 0.16;
      rightLeg.knee.rotation.x = 0.05;
      leftArm.armRoot.rotation.set(0.06 + br * 0.02, 0, -0.52);
      leftArm.elbow.rotation.set(-0.22, 0, 0.96);
      rightArm.armRoot.rotation.set(-0.32 - br * 0.025, 0, 0.22);
      rightArm.elbow.rotation.set(-0.58, 0, -0.12);
      hips.position.y = BASE_HIP_Y - 0.008 + br * 0.007;
      if (skirtGroup) skirtGroup.rotation.x = 0;
      for (const fi of flutterItems) {
        fi.grp.rotation.x = fi.baseX + Math.sin(animTime * fi.speed + fi.phase) * fi.amp;
      }
    } else {
      // Wide-legged heroic male shonen power stance
      const br = Math.sin(animTime * 2.2);
      hips.rotation.z = 0;
      leftLeg.legRoot.rotation.set(-0.08, 0, -0.085);
      rightLeg.legRoot.rotation.set(0.06, 0, 0.085);
      leftLeg.knee.rotation.x = 0.12;
      rightLeg.knee.rotation.x = 0.10;
      leftArm.armRoot.rotation.set(br * 0.03, 0, 0.14);
      rightArm.armRoot.rotation.set(-br * 0.03, 0, -0.14);
      leftArm.elbow.rotation.set(-0.22, 0, 0);
      rightArm.elbow.rotation.set(-0.26, 0, 0);
      torso.rotation.set(0.03 + br * 0.014, 0, 0);
      hips.position.y = BASE_HIP_Y - 0.012 + br * 0.008;
      for (const fi of flutterItems) {
        fi.grp.rotation.x = fi.baseX + Math.sin(animTime * fi.speed + fi.phase) * fi.amp;
      }
    }
  };

  return root;
}
