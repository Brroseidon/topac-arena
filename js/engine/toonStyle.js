import * as THREE from 'three';

let _gradMap = null;
const _texCache = new Map();

// 3-band punchy 1999 Bakuten Shoot hard cel-shading gradient map
export function getToonGradientMap() {
  if (_gradMap) return _gradMap;
  const data = new Uint8Array([
    72, 72, 72, 255,
    178, 178, 178, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  _gradMap = tex;
  return tex;
}

export function createAnimeMaterial(opts = {}) {
  const params = {
    color: opts.color ?? '#ffffff',
    gradientMap: getToonGradientMap(),
    side: opts.side ?? THREE.FrontSide,
  };
  if (opts.map) params.map = opts.map;
  if (opts.normalMap) params.normalMap = opts.normalMap;
  if (opts.normalScale) params.normalScale = opts.normalScale;
  if (opts.emissive !== undefined) params.emissive = opts.emissive;
  if (opts.emissiveIntensity !== undefined) params.emissiveIntensity = opts.emissiveIntensity;
  if (opts.transparent) params.transparent = true;
  if (opts.opacity !== undefined) params.opacity = opts.opacity;
  if (opts.vertexColors) params.vertexColors = true;
  return new THREE.MeshToonMaterial(params);
}

// Hand-inked black manga outline using vertex normal extrusion on BackSide
export function addMangaOutline(mesh, width = 0.022, color = '#120f1a') {
  if (!mesh || !mesh.geometry) return null;
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: true,
    uniforms: {
      uWidth: { value: width },
      uColor: { value: new THREE.Color(color) },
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
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
  });
  const outline = new THREE.Mesh(mesh.geometry, mat);
  outline.name = 'mangaOutline';
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
  return outline;
}

// Crisp 1999 Bakuten Shoot Beyblade Shonen Anime Face Texture
export function makeAnimeFaceTexture(skinHex = '#f1cbb0', eyeHex = '#2563eb', gender = 'male', opts = {}) {
  const eb = opts.eyebrows || 'Sert Çatık';
  const ns = opts.nose || 'Anime Çizgi';
  const mt = opts.mouth || 'Sırıtma (Smirk)';
  const bd = opts.beard || 'Yok (Traşlı)';
  const fm = opts.faceMark || 'Yok';
  const key = `animeFace_${skinHex}_${eyeHex}_${gender}_${eb}_${ns}_${mt}_${bd}_${fm}`;
  if (_texCache.has(key)) return _texCache.get(key);

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const isFem = gender === 'female';

  // Clean full skin base fill (zero UV seam against 3D skull)
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 512, 512);

  // Cheek blush: soft rosy anime heroine blush + delicate diagonal strokes on female; subtle flat cel on male
  if (isFem) {
    ctx.fillStyle = 'rgba(244, 114, 152, 0.28)';
    ctx.beginPath();
    ctx.ellipse(134, 326, 48, 22, -0.08, 0, Math.PI * 2);
    ctx.ellipse(378, 326, 48, 22, 0.08, 0, Math.PI * 2);
    ctx.fill();

    // 2 delicate diagonal anime blush strokes per cheek
    ctx.strokeStyle = 'rgba(232, 78, 118, 0.42)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(116, 336); ctx.lineTo(130, 316);
    ctx.moveTo(138, 338); ctx.lineTo(152, 318);
    ctx.moveTo(396, 336); ctx.lineTo(382, 316);
    ctx.moveTo(374, 338); ctx.lineTo(360, 318);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(190, 92, 72, 0.12)';
    ctx.beginPath();
    ctx.ellipse(144, 326, 44, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(368, 326, 44, 17, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const drawEye = (cx, cy, flip = 1) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(flip, 1);

    const col = new THREE.Color(eyeHex);
    const irisDark = '#' + col.clone().multiplyScalar(0.28).getHexString();
    const irisBright = '#' + col.clone().lerp(new THREE.Color('#ffffff'), isFem ? 0.68 : 0.62).getHexString();

    if (isFem) {
      // Taller, larger, rounder sparkling 1999 anime heroine eye (Hilary / Mariah / Salima style)
      // In local coords with scale(flip, 1), -X is ALWAYS outer corner, +X is ALWAYS inner nose corner!
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-66, -10);
      ctx.bezierCurveTo(-52, -62, 22, -70, 62, -22);
      ctx.bezierCurveTo(68, 22, 42, 58, -4, 58);
      ctx.bezierCurveTo(-48, 56, -66, 26, -66, -10);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.clip();

      // Gentle upper eyelid shadow band
      ctx.fillStyle = 'rgba(40, 32, 68, 0.12)';
      ctx.fillRect(-76, -74, 152, 34);

      // Larger luminous 3-step cel-shaded vertical iris
      const grad = ctx.createLinearGradient(0, -50, 0, 56);
      grad.addColorStop(0.0, irisDark);
      grad.addColorStop(0.30, irisDark);
      grad.addColorStop(0.31, eyeHex);
      grad.addColorStop(0.66, eyeHex);
      grad.addColorStop(0.67, irisBright);
      grad.addColorStop(1.0, irisBright);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(2, 4, 42, 52, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp dark iris rim
      ctx.strokeStyle = '#120f1a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(2, 4, 42, 52, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Deep expressive heroine pupil
      ctx.fillStyle = '#0e0b18';
      ctx.beginPath();
      ctx.ellipse(2, 4, 17, 25, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3 crisp heroine specular highlights: bright lower crescent + large top-left dot + small lower-right sparkle
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.ellipse(2, 34, 24, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-16, -21, 15, 13, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(22, 18, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Lush thick curved upper eyelash line
      ctx.fillStyle = '#120f1a';
      ctx.beginPath();
      ctx.moveTo(-72, -10);
      ctx.bezierCurveTo(-56, -70, 22, -78, 66, -24);
      ctx.lineTo(59, -14);
      ctx.bezierCurveTo(18, -60, -44, -52, -62, 0);
      ctx.closePath();
      ctx.fill();

      // 3 distinct upturned outer wing-eyelash flicks (-X outer corner!)
      ctx.beginPath();
      ctx.moveTo(-64, -22); ctx.quadraticCurveTo(-82, -32, -90, -48); ctx.quadraticCurveTo(-72, -36, -58, -32);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-67, -6); ctx.quadraticCurveTo(-86, -12, -94, -24); ctx.quadraticCurveTo(-76, -16, -63, -12);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-64, 10); ctx.quadraticCurveTo(-80, 10, -86, 2); ctx.quadraticCurveTo(-72, 2, -61, 4);
      ctx.closePath();
      ctx.fill();

      // Delicate upper eyelid crease line
      ctx.strokeStyle = '#3a2220';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-40, -72);
      ctx.quadraticCurveTo(4, -84, 42, -62);
      ctx.stroke();

      // Delicate lower lash accent + 2 subtle outer lower lash ticks
      ctx.strokeStyle = '#120f1a';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-42, 50);
      ctx.quadraticCurveTo(4, 62, 42, 48);
      ctx.stroke();
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-38, 52); ctx.lineTo(-46, 61);
      ctx.moveTo(-24, 56); ctx.lineTo(-30, 65);
      ctx.stroke();

      // Noticeably thinner gracefully arched heroine eyebrows (~0.55x male width)
      ctx.strokeStyle = '#120f1a';
      ctx.lineWidth = eb === 'Kalın Savaşçı' ? 8.8 : eb === 'İnce Kavisli' ? 3.8 : 5.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (eb === 'Düz Klasik') {
        ctx.moveTo(-60, -74);
        ctx.quadraticCurveTo(0, -80, 52, -72);
      } else if (eb === 'İnce Kavisli') {
        ctx.moveTo(-62, -68);
        ctx.quadraticCurveTo(-4, -96, 54, -74);
      } else if (eb === 'Kalın Savaşçı') {
        ctx.moveTo(-62, -80);
        ctx.quadraticCurveTo(-6, -90, 54, -64);
      } else {
        ctx.moveTo(-62, -76);
        ctx.quadraticCurveTo(-6, -94, 54, -68);
      }
      ctx.stroke();
    } else {
      // Fierce narrower angular 1999 shonen male eye (Kai / Tyson / Ray style)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-66, -12);
      ctx.lineTo(-26, -54);
      ctx.quadraticCurveTo(20, -56, 62, -26);
      ctx.lineTo(66, 22);
      ctx.quadraticCurveTo(32, 49, -18, 48);
      ctx.quadraticCurveTo(-50, 42, -66, -12);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.clip();

      // Subtle upper cel eyelid cast shadow across top of sclera
      ctx.fillStyle = 'rgba(30, 41, 59, 0.15)';
      ctx.fillRect(-74, -64, 150, 32);

      // Rich 3-step cel-shaded vertical iris
      const grad = ctx.createLinearGradient(0, -40, 0, 46);
      grad.addColorStop(0.0, irisDark);
      grad.addColorStop(0.32, irisDark);
      grad.addColorStop(0.33, eyeHex);
      grad.addColorStop(0.68, eyeHex);
      grad.addColorStop(0.69, irisBright);
      grad.addColorStop(1.0, irisBright);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(4, 3, 39, 46, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp outer iris ink rim
      ctx.strokeStyle = '#120f1a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(4, 3, 39, 46, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Sharp vertical deep pupil
      ctx.fillStyle = '#0b0912';
      ctx.beginPath();
      ctx.ellipse(4, 2, 16, 23, 0, 0, Math.PI * 2);
      ctx.fill();

      // Bright lower crescent iris reflection
      ctx.fillStyle = 'rgba(255, 255, 255, 0.64)';
      ctx.beginPath();
      ctx.ellipse(4, 28, 22, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Twin crisp white anime specular highlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-15, -18, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(21, 15, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Thick fierce angular black upper eyelash ink stroke + outer wing
      ctx.fillStyle = '#120f1a';
      ctx.beginPath();
      ctx.moveTo(-74, -10);
      ctx.lineTo(-28, -58);
      ctx.quadraticCurveTo(22, -62, 68, -28);
      ctx.lineTo(62, -16);
      ctx.quadraticCurveTo(18, -46, -24, -44);
      ctx.lineTo(-64, -2);
      ctx.closePath();
      ctx.fill();

      // Subtle upper eyelid crease line
      ctx.strokeStyle = '#2a1c17';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-40, -64);
      ctx.quadraticCurveTo(4, -74, 42, -52);
      ctx.stroke();

      // Crisp outer lower lid line
      ctx.strokeStyle = '#120f1a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-38, 42);
      ctx.quadraticCurveTo(6, 52, 46, 36);
      ctx.stroke();

      // Side corner shadow tick for classic 1999 hand-inked grit
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(64, -22);
      ctx.lineTo(68, 20);
      ctx.stroke();

      // Thick bold angled male eyebrow
      ctx.strokeStyle = '#120f1a';
      ctx.lineWidth = eb === 'Kalın Savaşçı' ? 16 : eb === 'İnce Kavisli' ? 6.5 : 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (eb === 'Düz Klasik') {
        ctx.moveTo(-66, -62);
        ctx.lineTo(60, -58);
      } else if (eb === 'İnce Kavisli') {
        ctx.moveTo(-66, -54);
        ctx.quadraticCurveTo(0, -80, 58, -56);
      } else if (eb === 'Kalın Savaşçı') {
        ctx.moveTo(-68, -72);
        ctx.lineTo(62, -46);
      } else {
        ctx.moveTo(-68, -70);
        ctx.lineTo(60, -42);
      }
      ctx.stroke();
    }

    // Scarred eyebrow notch on right eye
    if (eb === 'Yara İzli' && flip === -1) {
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = isFem ? 6 : 8;
      ctx.beginPath();
      ctx.moveTo(8, isFem ? -96 : -86);
      ctx.lineTo(24, isFem ? -32 : -24);
      ctx.stroke();
      ctx.strokeStyle = '#f3cbb4';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(11, isFem ? -96 : -86);
      ctx.lineTo(27, isFem ? -32 : -24);
      ctx.stroke();
    }

    ctx.restore();
  };

  drawEye(156, isFem ? 242 : 246, 1);
  drawEye(356, isFem ? 242 : 246, -1);

  // Iconic 1999 Anime Face Marks (opts.faceMark)
  if (fm === 'Savaş Boyası') {
    // Kai Hiwatari's dual cheek triangle war-paint stripes (angled cobalt-indigo + crisp ink edge)
    const drawCheekTriangles = (mirror = 1) => {
      ctx.save();
      ctx.translate(256, 0);
      ctx.scale(mirror, 1);

      const drawStripe = (pts) => {
        ctx.fillStyle = '#3b5598';
        ctx.strokeStyle = '#120f1a';
        ctx.lineWidth = 5;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        ctx.lineTo(pts[1][0], pts[1][1]);
        ctx.lineTo(pts[2][0], pts[2][1]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Crisp upper cel highlight sliver
        ctx.fillStyle = '#6d8be0';
        ctx.beginPath();
        ctx.moveTo(pts[0][0] + 6, pts[0][1] + 5);
        ctx.lineTo(pts[1][0] - 12, pts[1][1] + 2);
        ctx.lineTo(pts[0][0] + 10, pts[0][1] + 12);
        ctx.closePath();
        ctx.fill();
      };

      // Upper cheek triangle pointing inward
      drawStripe([[-178, 314], [-86, 332], [-174, 344]]);
      // Lower cheek triangle pointing inward
      drawStripe([[-168, 352], [-96, 366], [-162, 378]]);
      ctx.restore();
    };
    drawCheekTriangles(1);
    drawCheekTriangles(-1);
  } else if (fm === 'Çiller') {
    // Max Tate's energetic anime freckles across cheeks & nose bridge
    ctx.fillStyle = '#8a4b2c';
    const dots = [
      [126, 318, 4.2], [148, 312, 3.6], [170, 322, 4.0], [138, 336, 3.4], [162, 342, 3.8], [116, 334, 3.2],
      [386, 318, 4.2], [364, 312, 3.6], [342, 322, 4.0], [374, 336, 3.4], [350, 342, 3.8], [396, 334, 3.2],
      [234, 290, 3.0], [256, 286, 3.2], [278, 292, 3.0],
    ];
    for (const [fx, fy, fr] of dots) {
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (fm === 'Yara İzi') {
    // Bold anime diagonal cheek scar with cel pale edge & stitch ticks
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#f8cab5';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(316, 298);
    ctx.lineTo(408, 362);
    ctx.stroke();

    ctx.strokeStyle = '#8c2323';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(314, 296);
    ctx.lineTo(406, 360);
    ctx.stroke();

    // Subtle crisp stitch cross-marks
    ctx.strokeStyle = '#4a1414';
    ctx.lineWidth = 3.5;
    for (let k = 0.25; k <= 0.78; k += 0.26) {
      const sx = 314 + (406 - 314) * k;
      const sy = 296 + (360 - 296) * k;
      ctx.beginPath();
      ctx.moveTo(sx - 6, sy + 9);
      ctx.lineTo(sx + 6, sy - 9);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Nose: dainty minimal anime dot/shadow for female; angular manga bridge line for male
  if (isFem) {
    ctx.fillStyle = 'rgba(155, 86, 68, 0.24)';
    ctx.beginPath();
    ctx.moveTo(256, 316);
    ctx.lineTo(249, 336);
    ctx.lineTo(262, 333);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#4a2822';
    ctx.beginPath();
    ctx.arc(258, 334, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(130, 74, 48, 0.36)';
    ctx.beginPath();
    if (ns === 'Geniş') {
      ctx.moveTo(256, 290); ctx.lineTo(236, 344); ctx.lineTo(276, 344);
    } else if (ns === 'Küçük') {
      ctx.moveTo(256, 314); ctx.lineTo(247, 336); ctx.lineTo(263, 334);
    } else {
      ctx.moveTo(256, 292); ctx.lineTo(244, 344); ctx.lineTo(264, 340);
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#201518';
    ctx.lineWidth = ns === 'Keskin' || ns === 'Kemerli' ? 5.5 : 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (ns === 'Kemerli') {
      ctx.moveTo(256, 294); ctx.quadraticCurveTo(268, 318, 261, 342);
    } else {
      ctx.moveTo(256, ns === 'Küçük' ? 316 : 294); ctx.lineTo(263, 342);
    }
    ctx.stroke();
  }

  // Optional Beard / Mustache (automatically skipped when isFem is true!)
  if (!isFem && bd && bd !== 'Yok (Traşlı)') {
    ctx.fillStyle = bd === 'Kirli Sakal' ? 'rgba(30, 22, 18, 0.34)' : '#1e1614';
    if (bd === 'Kirli Sakal') {
      ctx.beginPath();
      ctx.ellipse(256, 428, 98, 54, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (bd === 'Top Sakal') {
      ctx.beginPath();
      ctx.moveTo(220, 422); ctx.lineTo(292, 422); ctx.lineTo(274, 478); ctx.lineTo(238, 478);
      ctx.closePath(); ctx.fill();
    } else if (bd === 'Göktürk Bıyığı') {
      ctx.strokeStyle = '#1e1614';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(256, 378); ctx.quadraticCurveTo(208, 374, 178, 434);
      ctx.moveTo(256, 378); ctx.quadraticCurveTo(304, 374, 334, 434);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(256, 440, 86, 46, 0, 0, Math.PI);
      ctx.fill();
    }
  }

  // Expressive 1999 Bakuten Shoot mouth (soft rose-tinted lip gloss on female; bold un-tinted on male)
  const mouthInk = isFem ? '#9e324f' : '#120f1a';
  const drawLipGloss = (gx, gy, rx = 18, ry = 5.5) => {
    ctx.fillStyle = 'rgba(244, 114, 152, 0.38)';
    ctx.beginPath();
    ctx.ellipse(gx, gy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
    ctx.beginPath();
    ctx.ellipse(gx - 4, gy - 1.5, rx * 0.42, ry * 0.42, -0.1, 0, Math.PI * 2);
    ctx.fill();
  };

  ctx.strokeStyle = mouthInk;
  ctx.lineWidth = isFem ? 5.2 : 6.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (mt === 'Savaş Çığlığı') {
    // Wide open enthusiastic 1999 shonen shout/grin with upper teeth row & pink cel tongue!
    const traceShoutMouth = () => {
      ctx.beginPath();
      ctx.moveTo(isFem ? 204 : 192, 386);
      ctx.quadraticCurveTo(256, 376, isFem ? 308 : 320, 386);
      ctx.quadraticCurveTo(isFem ? 302 : 312, isFem ? 440 : 446, 256, isFem ? 444 : 450);
      ctx.quadraticCurveTo(isFem ? 210 : 200, isFem ? 440 : 446, isFem ? 204 : 192, 386);
      ctx.closePath();
    };
    ctx.save();
    traceShoutMouth();
    ctx.fillStyle = isFem ? '#7f1d38' : '#5a1220';
    ctx.fill();

    ctx.save();
    ctx.clip();
    // Crisp white upper teeth row
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(188, 376, 136, 24);
    ctx.strokeStyle = '#120f1a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(188, 400);
    ctx.lineTo(324, 400);
    ctx.stroke();
    // Cel-shaded pink tongue
    ctx.fillStyle = isFem ? '#f47298' : '#ef6f82';
    ctx.beginPath();
    ctx.ellipse(256, 442, 42, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fecdd3';
    ctx.beginPath();
    ctx.ellipse(244, 430, 17, 7.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    traceShoutMouth();
    ctx.strokeStyle = mouthInk;
    ctx.lineWidth = isFem ? 5.6 : 6.5;
    ctx.stroke();
    if (isFem) drawLipGloss(256, 452, 20, 4.5);
    ctx.restore();
  } else if (mt === 'Kararlı Düz' || mt === 'Ciddi') {
    ctx.beginPath();
    if (isFem) {
      ctx.moveTo(222, 404);
      ctx.quadraticCurveTo(256, 400, 290, 402);
      ctx.stroke();
      drawLipGloss(256, 412, 16, 4.8);
    } else {
      ctx.moveTo(212, 406);
      ctx.lineTo(300, 402);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(130, 74, 48, 0.45)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(240, 418);
      ctx.lineTo(272, 417);
      ctx.stroke();
    }
  } else if (mt === 'Tebessüm') {
    ctx.beginPath();
    if (isFem) {
      ctx.moveTo(216, 396);
      ctx.quadraticCurveTo(256, 432, 296, 396);
      ctx.stroke();
      drawLipGloss(256, 422, 18, 5.2);
    } else {
      ctx.moveTo(210, 398);
      ctx.quadraticCurveTo(256, 434, 302, 398);
      ctx.stroke();
    }
  } else {
    // Confident smirk: dainty rosy tint + gloss on female; bold tooth-flash smirk on male
    ctx.beginPath();
    ctx.moveTo(isFem ? 218 : 208, 406);
    ctx.quadraticCurveTo(262, 420, isFem ? 302 : 312, 393);
    ctx.stroke();
    if (isFem) {
      drawLipGloss(258, 420, 17, 4.8);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(262, 405);
      ctx.quadraticCurveTo(288, 404, 302, 396);
      ctx.quadraticCurveTo(284, 416, 262, 405);
      ctx.fill();
      ctx.strokeStyle = '#120f1a';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _texCache.set(key, tex);
  return tex;
}

// Classic 1999-2005 Beyblade Bit-Chip Sticker Texture
export function makeBitChipTexture(spirit = { id: 'bozkurt', name: 'Bozkurt', primaryColor: '#2ee6d6', secondaryColor: '#cbd5e1' }) {
  const key = `bitchip_${spirit.id}`;
  if (_texCache.has(key)) return _texCache.get(key);

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const cx = 128, cy = 128;

  ctx.fillStyle = '#120f1a';
  ctx.fillRect(0, 0, 256, 256);

  // Sunburst anime background inside octagonal Bit-Chip
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const x = cx + Math.cos(a) * 116;
    const y = cy + Math.sin(a) * 116;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = spirit.primaryColor || '#2ee6d6';
  ctx.fill();
  ctx.clip();

  // Alternating anime speedburst rays
  ctx.fillStyle = spirit.secondaryColor || '#fef08a';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 130, a, a + 0.24);
    ctx.closePath();
    ctx.fill();
  }

  // Bold inked geometric Bit-Beast emblem center
  ctx.fillStyle = '#120f1a';
  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = spirit.primaryColor || '#2ee6d6';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.beginPath();
  if (spirit.id === 'bozkurt' || spirit.id === 'erlik') {
    ctx.moveTo(cx, cy - 48);
    ctx.lineTo(cx + 42, cy + 16);
    ctx.lineTo(cx + 12, cy + 44);
    ctx.lineTo(cx, cy + 20);
    ctx.lineTo(cx - 12, cy + 44);
    ctx.lineTo(cx - 42, cy + 16);
  } else if (spirit.id === 'tulpar' || spirit.id === 'ulgen') {
    ctx.moveTo(cx - 52, cy - 28);
    ctx.lineTo(cx, cy - 8);
    ctx.lineTo(cx + 52, cy - 28);
    ctx.lineTo(cx + 28, cy + 42);
    ctx.lineTo(cx, cy + 14);
    ctx.lineTo(cx - 28, cy + 42);
  } else {
    ctx.arc(cx, cy, 38, 0, Math.PI * 2);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bold 2-letter anime emblem monogram
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#120f1a';
  ctx.lineWidth = 8;
  ctx.font = '900 54px Outfit, Arial Black, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tag = (spirit.name || 'TP').slice(0, 2).toUpperCase();
  ctx.strokeText(tag, cx, cy + 2);
  ctx.fillText(tag, cx, cy + 2);
  ctx.restore();

  // Outer inked rim
  ctx.strokeStyle = '#f4d27d';
  ctx.lineWidth = 14;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const x = cx + Math.cos(a) * 114;
    const y = cy + Math.sin(a) * 114;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _texCache.set(key, tex);
  return tex;
}

// Vivid 1999 Bakuten Shoot Anime Sky Dome with crisp cel-painted stylized cloud bands
export function createAnimeSkyDome(topHex = '#1a5fb4', midHex = '#4ea7eb', horizonHex = '#ffe29f', cloudHex = '#fffaf0', radius = 340) {
  const geo = new THREE.SphereGeometry(radius, 36, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(topHex) },
      midColor: { value: new THREE.Color(midHex) },
      horizonColor: { value: new THREE.Color(horizonHex) },
      cloudColor: { value: new THREE.Color(cloudHex) },
      sunDir: { value: new THREE.Vector3(0.55, 0.34, -0.76).normalize() },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 cloudColor;
      uniform vec3 sunDir;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0,0.0)), hash(i + vec2(1.0,0.0)), u.x),
          mix(hash(i + vec2(0.0,1.0)), hash(i + vec2(1.0,1.0)), u.x),
          u.y
        );
      }
      vec3 saturateBoost(vec3 c, float amount) {
        float l = dot(c, vec3(0.299, 0.587, 0.114));
        return clamp(mix(vec3(l), c, amount), 0.0, 1.0);
      }

      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        // Vivid 1999 cel-animated layered sky gradient (crisp horizon, rich mid, bold zenith)
        vec3 topViv = saturateBoost(topColor, 1.24);
        vec3 midViv = saturateBoost(midColor, 1.18);
        vec3 horViv = saturateBoost(horizonColor, 1.14);

        vec3 col = mix(horViv, midViv, smoothstep(0.0, 0.18, h));
        // Subtle 1999 painted step-band transition across mid sky
        float skyStep = mix(smoothstep(0.18, 0.72, h), floor(clamp(h * 4.5, 0.0, 3.0)) / 3.0, 0.22);
        col = mix(col, topViv, skyStep);
        // Luminous crisp horizon ribbon
        col = mix(col, mix(horViv, cloudColor, 0.35), (1.0 - smoothstep(0.0, 0.09, h)) * 0.42);

        // Stylised 1999 anime cumulus cloud bands (hard 3-band cel painting!)
        if (h > 0.025 && h < 0.62) {
          float az = atan(vDir.z, vDir.x);
          vec2 uv = vec2(az * 2.25, h * 4.2);
          // Broad billowing lower horizon cumulus bank
          float nLow = noise(uv * vec2(1.9, 1.3)) * 0.58 + noise(uv * vec2(4.1, 2.8) + 1.7) * 0.30 + noise(uv * 8.2 - 0.8) * 0.12;
          float lowEnv = smoothstep(0.03, 0.11, h) * (1.0 - smoothstep(0.20, 0.34, h));
          float lowShape = nLow * lowEnv + lowEnv * 0.24;

          // Higher sweeping cel cloud streak band
          vec2 uvHi = vec2(az * 1.65 + 2.4, (h - 0.28) * 5.0);
          float nHi = noise(uvHi * vec2(2.4, 1.2)) * 0.65 + noise(uvHi * vec2(5.2, 2.4) + 3.1) * 0.35;
          float hiEnv = smoothstep(0.26, 0.36, h) * (1.0 - smoothstep(0.42, 0.56, h));
          float hiShape = nHi * hiEnv + hiEnv * 0.16;

          float shape = max(lowShape, hiShape);
          float mask = step(0.54, shape);
          float midBand = step(0.61, shape);
          float litBand = step(0.69, shape);

          // Cool anime cel shadow belly -> warm crisp midtone -> bright sunlit rim
          vec3 cShadow = mix(midViv * 0.72, topViv * 0.84, 0.45);
          vec3 cMid = mix(cloudColor, midViv, 0.24);
          vec3 cLit = mix(cloudColor, vec3(1.0, 0.99, 0.94), 0.72);
          // Flatter underside shadow for authentic 1999 background-art feel
          vec3 cloudCol = mix(cShadow, cMid, midBand);
          cloudCol = mix(cloudCol, cLit, litBand * smoothstep(0.06, 0.26, h + 0.08));
          // Slight sunlit rim edge facing the sun
          float sunEdge = max(dot(vDir, sunDir), 0.0);
          cloudCol += vec3(1.0, 0.90, 0.66) * litBand * pow(sunEdge, 6.0) * 0.22;
          col = mix(col, cloudCol, mask * 0.94);
        }

        // Crisp hard-edged 1999 anime sun disc with stepped corona rings
        float sunDot = max(dot(vDir, sunDir), 0.0);
        col += vec3(1.0, 0.86, 0.48) * step(0.978, sunDot) * 0.22;
        col += vec3(1.0, 0.94, 0.70) * step(0.990, sunDot) * 0.36;
        col = mix(col, vec3(1.0, 0.98, 0.86), step(0.9955, sunDot));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

// Animated shimmering GLSL anime water shader for Sewer, Swamp, City, Harbor puddles
export function createAnimeWaterMaterial(colorHex = '#1f5c63', foamHex = '#a8f0f0') {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uFoamColor: { value: new THREE.Color(foamHex) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform vec3 uFoamColor;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormal;

      void main() {
        vec2 c = vUv - vec2(0.5);
        float d = length(c) * 2.0;
        float wave1 = sin(d * 18.0 - uTime * 3.1) * 0.5 + 0.5;
        float wave2 = sin(vWorldPos.x * 0.9 + uTime * 1.8) * cos(vWorldPos.z * 0.85 - uTime * 1.5);
        float caustic = smoothstep(0.62, 0.92, wave1 * 0.6 + (wave2 * 0.5 + 0.5) * 0.5);
        float edgeRing = smoothstep(0.76, 0.96, d);

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, vNormal), 0.0), 2.5);

        vec3 col = mix(uColor, uFoamColor, caustic * 0.36 + edgeRing * 0.42 + fresnel * 0.35);
        float alpha = (1.0 - smoothstep(0.92, 1.0, d)) * (0.78 + fresnel * 0.16);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

// Volumetric rising spiral plasma pillar for Sacred Spirit [R] Ultimate summons
export function createSpiritBeamMaterial(colorHex = '#2ee6d6') {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: 0.72 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        float spiral = sin(vUv.x * 37.7 + vUv.y * 16.0 - uTime * 9.5) * 0.5 + 0.5;
        float bands = sin(vUv.y * 28.0 - uTime * 11.0) * 0.5 + 0.5;
        float energy = pow(spiral, 1.6) * 0.7 + bands * 0.35;
        float rim = pow(1.0 - abs(dot(vNormal, vViewDir)), 1.4);
        float vertFade = smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.68, 1.0, vUv.y));
        vec3 col = mix(uColor, vec3(1.0, 0.98, 0.92), energy * 0.48);
        float alpha = (0.35 + energy * 0.55 + rim * 0.45) * vertFade * uOpacity;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
      }
    `,
  });
}

// Cached TextureLoader for generated 1999-2005 SVG Bit-Chip emblems
const _loader = new THREE.TextureLoader();
export function loadBitChipTexture(spirit = { id: 'none' }) {
  const sid = spirit?.id || 'none';
  const key = `svg_chip_${sid}`;
  if (_texCache.has(key)) return _texCache.get(key);
  const tex = _loader.load(`./assets/art/spirit_${sid}.svg`, (loaded) => {
    loaded.colorSpace = THREE.SRGBColorSpace;
    loaded.needsUpdate = true;
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  _texCache.set(key, tex);
  return tex;
}

// Flowing incandescent GLSL lava shader for Nemrut Krateri
export function createAnimeLavaMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vec2 c = vUv - vec2(0.5);
        float d = length(c) * 2.0;
        float n = sin(vWorldPos.x * 1.15 + uTime * 1.4) * cos(vWorldPos.z * 1.1 - uTime * 1.2)
                + sin((vWorldPos.x + vWorldPos.z) * 0.7 - uTime * 1.9) * 0.5;
        float vein = smoothstep(0.1, 0.85, n * 0.5 + 0.5);
        vec3 crust = vec3(0.26, 0.06, 0.03);
        vec3 magma = vec3(1.0, 0.34, 0.04);
        vec3 core = vec3(1.0, 0.90, 0.36);
        vec3 col = mix(crust, magma, vein);
        col = mix(col, core, smoothstep(0.76, 0.98, vein));
        col += vec3(0.35, 0.08, 0.0) * (1.0 - smoothstep(0.0, 1.0, d));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

// Shimmering crystalline GLSL ice shader for Erciyes Zirvesi
export function createAnimeIceMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float fres = pow(1.0 - abs(dot(vNormal, vViewDir)), 2.2);
        float shimmer = sin(vUv.x * 16.0 + vUv.y * 12.0 + uTime * 2.4) * 0.5 + 0.5;
        vec3 col = mix(vec3(0.45, 0.78, 0.96), vec3(0.92, 0.98, 1.0), fres * 0.7 + shimmer * 0.25);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}
