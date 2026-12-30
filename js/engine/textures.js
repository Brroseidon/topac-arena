import * as THREE from 'three';

const cache = new Map();

function makeCanvas(w = 512, h = 512) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function finalizeTex(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function getTexture(name) {
  if (cache.has(name)) return cache.get(name);

  let tex;
  if (name === 'brushedMetal') {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#aeb6c2';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 2) {
      const v = 140 + Math.floor(Math.random() * 65);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      ctx.fillRect(0, y, 512, 1.5);
    }
    tex = finalizeTex(c, 2, 2);
  } else if (name === 'damascus') {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#2f3542';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(220,232,250,0.28)';
    for (let i = 0; i < 42; i++) {
      ctx.lineWidth = 2 + (i % 3);
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 8) {
        const y = ((i * 18 + Math.sin(x * 0.03 + i * 0.5) * 28 + Math.cos(x * 0.015) * 14) % 512 + 512) % 512;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    tex = finalizeTex(c, 2, 2);
  } else if (name === 'sandstone') {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#c88b4b';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,214,153,0.16)' : 'rgba(112,56,18,0.14)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 18 + Math.random() * 40, 2 + Math.random() * 4);
    }
    ctx.strokeStyle = 'rgba(92,46,16,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(256, 256, 175, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(256, 256, 100, 0, Math.PI * 2); ctx.stroke();
    tex = finalizeTex(c, 1, 1);
  } else if (name === 'swamp') {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#243d2c';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(74,222,128,0.12)' : 'rgba(15,28,18,0.35)';
      ctx.beginPath();
      ctx.arc(Math.random() * 512, Math.random() * 512, 4 + Math.random() * 18, 0, Math.PI * 2);
      ctx.fill();
    }
    tex = finalizeTex(c, 2, 2);
  } else if (name === 'ruins') {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#535e69';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#2f3842';
    ctx.lineWidth = 4;
    for (let x = 0; x < 512; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
    }
    for (let y = 0; y < 512; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(46,230,214,0.45)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(256, 256, 180, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(256, 256, 95, 0, Math.PI * 2); ctx.stroke();
    tex = finalizeTex(c, 1, 1);
  } else if (name === 'city') {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(46,230,214,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(236,72,153,0.75)';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(256, 256, 180, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(46,230,214,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(256, 256, 110, 0, Math.PI * 2); ctx.stroke();
    tex = finalizeTex(c, 1, 1);
  } else if (name === 'sewer') {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#384038';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#1f241f';
    ctx.lineWidth = 5;
    for (let i = 0; i < 512; i += 48) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
    for (let i = 0; i < 250; i++) {
      ctx.fillStyle = 'rgba(132,204,22,0.12)';
      ctx.beginPath(); ctx.arc(Math.random() * 512, Math.random() * 512, 8 + Math.random() * 20, 0, Math.PI * 2); ctx.fill();
    }
    tex = finalizeTex(c, 2, 2);
  } else if (name === 'ice') {
    const [c, ctx] = makeCanvas(512, 512);
    const g = ctx.createRadialGradient(256, 256, 20, 256, 256, 300);
    g.addColorStop(0, '#e0f2fe'); g.addColorStop(1, '#5fb5e0');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 26; i++) {
      ctx.lineWidth = 1 + Math.random() * 2;
      ctx.beginPath();
      const x = Math.random() * 512, y = Math.random() * 512;
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 180, y + (Math.random() - 0.5) * 180);
      ctx.stroke();
    }
    tex = finalizeTex(c, 1, 1);
  } else if (name === 'volcano') {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#231d1d';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 20; i++) {
      ctx.strokeStyle = i % 2 ? 'rgba(249,115,22,0.75)' : 'rgba(220,38,38,0.55)';
      ctx.lineWidth = 2 + Math.random() * 5;
      ctx.beginPath();
      let x = Math.random() * 512, y = Math.random() * 512;
      ctx.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += (Math.random() - 0.5) * 90; y += (Math.random() - 0.5) * 90;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    tex = finalizeTex(c, 1, 1);
  } else if (name === 'wood') {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#5c4632';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(38,24,14,0.3)' : 'rgba(138,106,72,0.18)';
      ctx.fillRect(0, y, 512, 2);
    }
    ctx.strokeStyle = 'rgba(212,168,75,0.45)';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(256, 256, 175, 0, Math.PI * 2); ctx.stroke();
    tex = finalizeTex(c, 1, 1);
  } else if (name === 'marble') {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#eae5d8';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(212,168,75,0.55)';
    for (let i = 0; i < 16; i++) {
      ctx.lineWidth = 1.5 + Math.random() * 3;
      ctx.beginPath();
      ctx.moveTo(Math.random() * 512, 0);
      ctx.bezierCurveTo(Math.random() * 512, 170, Math.random() * 512, 340, Math.random() * 512, 512);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(212,168,75,0.85)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(256, 256, 180, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(256, 256, 95, 0, Math.PI * 2); ctx.stroke();
    tex = finalizeTex(c, 1, 1);
  } else if (name === 'runeRing') {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.clearRect(0, 0, 512, 512);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(256, 256, 225, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(256, 256, 190, 0, Math.PI * 2); ctx.stroke();
    const runes = ['𐰀', '𐰁', '𐰃', '𐰆', '𐰈', '𐰉', '𐰋', '𐰍', '𐰑', '𐰓', '𐰗', '𐰚', '𐰠', '𐰣', '𐰤', '𐰦'];
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < runes.length; i++) {
      const a = (i / runes.length) * Math.PI * 2;
      ctx.save();
      ctx.translate(256 + Math.cos(a) * 207, 256 + Math.sin(a) * 207);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillText('◇', 0, 0);
      ctx.restore();
    }
    tex = finalizeTex(c, 1, 1);
  } else if (name === 'antalyaMarble') {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#efe7d6';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(218,200,170,0.16)' : 'rgba(255,252,244,0.22)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 16 + Math.random() * 38, 2 + Math.random() * 4);
    }
    for (let i = 0; i < 22; i++) {
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(168,142,108,0.28)' : 'rgba(196,178,150,0.22)';
      ctx.lineWidth = 1 + Math.random() * 2.5;
      ctx.beginPath();
      let x = Math.random() * 512, y = Math.random() * 512;
      ctx.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        x += (Math.random() - 0.5) * 140;
        y += 40 + Math.random() * 90;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(148,128,100,0.34)';
    ctx.lineWidth = 2;
    for (let y = 0; y <= 512; y += 128) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
      const off = ((y / 128) % 2) * 128;
      for (let x = off; x < 512; x += 256) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 128); ctx.stroke();
      }
    }
    tex = finalizeTex(c, 1, 1);
  } else if (name === 'stoneWall') {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#9c8f7b';
    ctx.fillRect(0, 0, 512, 512);
    const rows = 8;
    const rh = 512 / rows;
    const tones = ['#c8b79d', '#bda98d', '#ccbda4', '#b09d83', '#d4c6af', '#a9977e'];
    for (let r = 0; r < rows; r++) {
      let x = (r % 2) * -48;
      while (x < 512) {
        const bw = 64 + Math.floor(Math.random() * 48);
        ctx.fillStyle = tones[Math.floor(Math.random() * tones.length)];
        ctx.fillRect(x + 3, r * rh + 3, bw - 6, rh - 6);
        for (let g = 0; g < 18; g++) {
          ctx.fillStyle = g % 2 ? 'rgba(255,248,232,0.12)' : 'rgba(62,50,36,0.14)';
          ctx.fillRect(x + 5 + Math.random() * (bw - 12), r * rh + 5 + Math.random() * (rh - 12), 4 + Math.random() * 8, 2 + Math.random() * 4);
        }
        x += bw;
      }
    }
    tex = finalizeTex(c, 2, 2);
  } else if (name === 'cobblestone') {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#3b3732';
    ctx.fillRect(0, 0, 512, 512);
    const rows = 16;
    const rh = 512 / rows;
    const shades = ['#8c8378', '#7d756b', '#9a8f80', '#706960', '#a69a8b', '#847b70'];
    for (let r = 0; r < rows; r++) {
      let x = (r % 2) * -18;
      while (x < 512) {
        const bw = 26 + Math.floor(Math.random() * 14);
        const yOff = Math.sin(x * 0.04) * 2.5;
        ctx.fillStyle = shades[Math.floor(Math.random() * shades.length)];
        ctx.beginPath();
        ctx.roundRect(x + 2, r * rh + 2 + yOff, bw - 4, rh - 4, 5);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,250,240,0.12)';
        ctx.beginPath();
        ctx.roundRect(x + 4, r * rh + 4 + yOff, bw - 10, (rh - 10) * 0.45, 3);
        ctx.fill();
        x += bw;
      }
    }
    tex = finalizeTex(c, 6, 6);
  } else if (name === 'asphalt') {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#2d3138';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4500; i++) {
      const v = 30 + Math.floor(Math.random() * 38);
      ctx.fillStyle = `rgb(${v},${v + 1},${v + 4})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    // Worn patch seams (yama izleri)
    ctx.fillStyle = 'rgba(22,24,28,0.55)';
    ctx.fillRect(62, 110, 128, 76);
    ctx.fillRect(320, 310, 110, 92);
    ctx.strokeStyle = 'rgba(18,18,22,0.75)';
    ctx.lineWidth = 3;
    ctx.strokeRect(62, 110, 128, 76);
    ctx.strokeRect(320, 310, 110, 92);
    // Subtle tar cracks
    ctx.strokeStyle = 'rgba(12,13,16,0.65)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      let x = Math.random() * 512, y = Math.random() * 512;
      ctx.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += (Math.random() - 0.5) * 60; y += (Math.random() - 0.5) * 60;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    tex = finalizeTex(c, 3, 3);
  } else if (name === 'pavingStone') {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#5c5852';
    ctx.fillRect(0, 0, 512, 512);
    const cols = 10, rows = 16;
    const cw = 512 / cols, rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let cl = -1; cl <= cols; cl++) {
        const isWarm = (r + cl) % 5 === 0;
        ctx.fillStyle = isWarm ? '#b98f79' : (cl + r) % 2 ? '#c2bdb4' : '#b5b0a7';
        ctx.fillRect(cl * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(cl * cw + off + 3, r * rh + 3, cw - 6, 4);
      }
    }
    tex = finalizeTex(c, 5, 5);
  } else if (name === 'terracotta') {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#8b3a22';
    ctx.fillRect(0, 0, 512, 512);
    const rows = 12, cols = 16;
    const rh = 512 / rows, cw = 512 / cols;
    const palette = ['#b84f2c', '#c95c34', '#a44324', '#d46b3e', '#9c3d20'];
    for (let r = 0; r < rows; r++) {
      for (let cl = 0; cl < cols; cl++) {
        const x = cl * cw, y = r * rh;
        const g = ctx.createLinearGradient(x, y, x + cw, y);
        const col = palette[(r * 3 + cl * 7) % palette.length];
        g.addColorStop(0, '#6e2816');
        g.addColorStop(0.5, col);
        g.addColorStop(1, '#5e2112');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(x + 1, y + 1, cw - 2, rh + 2, 4);
        ctx.fill();
        ctx.fillStyle = 'rgba(30,10,5,0.38)';
        ctx.fillRect(x, y + rh - 4, cw, 4);
      }
    }
    tex = finalizeTex(c, 2, 2);
  } else if (name === 'stucco') {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#e8dfd1';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6000; i++) {
      const v = 205 + Math.floor(Math.random() * 44);
      ctx.fillStyle = `rgba(${v},${v - 6},${v - 14},0.35)`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 3, 2 + Math.random() * 3);
    }
    tex = finalizeTex(c, 2, 2);
  } else if (name === 'woodTimber') {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#5a3a24';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 3) {
      ctx.fillStyle = y % 9 === 0 ? 'rgba(34,18,8,0.42)' : 'rgba(128,86,52,0.22)';
      ctx.fillRect(0, y, 512, 2);
    }
    ctx.strokeStyle = 'rgba(28,14,6,0.6)';
    ctx.lineWidth = 3;
    for (let y = 0; y < 512; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
    }
    tex = finalizeTex(c, 2, 2);
  } else {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#888'; ctx.fillRect(0, 0, 256, 256);
    tex = finalizeTex(c, 1, 1);
  }

  cache.set(name, tex);
  return tex;
}

export function getBumpTexture(name) {
  const key = `bump_${name}`;
  if (cache.has(key)) return cache.get(key);

  const [c, ctx] = makeCanvas(512, 512);
  if (name === 'cobblestone') {
    ctx.fillStyle = '#202020';
    ctx.fillRect(0, 0, 512, 512);
    const rows = 16, rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      let x = (r % 2) * -18;
      while (x < 512) {
        const bw = 26 + Math.floor(((r * 13 + x) % 14));
        const yOff = Math.sin(x * 0.04) * 2.5;
        ctx.fillStyle = '#dcdcdc';
        ctx.beginPath();
        ctx.roundRect(x + 3, r * rh + 3 + yOff, bw - 6, rh - 6, 5);
        ctx.fill();
        x += bw;
      }
    }
  } else if (name === 'stoneWall') {
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(0, 0, 512, 512);
    const rows = 8, rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      let x = (r % 2) * -48;
      while (x < 512) {
        const bw = 72 + ((r * 17 + x) % 36);
        const v = 185 + ((r * 31 + x) % 55);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x + 4, r * rh + 4, bw - 8, rh - 8);
        x += bw;
      }
    }
  } else if (name === 'terracotta') {
    ctx.fillStyle = '#333';
    ctx.fillRect(0, 0, 512, 512);
    const rows = 12, cols = 16, rh = 512 / rows, cw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      for (let cl = 0; cl < cols; cl++) {
        const g = ctx.createLinearGradient(cl * cw, 0, (cl + 1) * cw, 0);
        g.addColorStop(0, '#444');
        g.addColorStop(0.5, '#f0f0f0');
        g.addColorStop(1, '#444');
        ctx.fillStyle = g;
        ctx.fillRect(cl * cw + 1, r * rh + 2, cw - 2, rh - 3);
      }
    }
  } else if (name === 'pavingStone') {
    ctx.fillStyle = '#282828';
    ctx.fillRect(0, 0, 512, 512);
    const cols = 10, rows = 16, cw = 512 / cols, rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let cl = -1; cl <= cols; cl++) {
        ctx.fillStyle = '#d8d8d8';
        ctx.fillRect(cl * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
      }
    }
  } else if (name === 'asphalt') {
    ctx.fillStyle = '#707070';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 7000; i++) {
      const v = 50 + Math.floor(Math.random() * 145);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
  } else {
    // stucco / marble fine grain
    ctx.fillStyle = '#909090';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4500; i++) {
      const v = 110 + Math.floor(Math.random() * 80);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
  }

  const tex = finalizeTex(c, name === 'cobblestone' ? 6 : name === 'pavingStone' ? 5 : name === 'asphalt' ? 3 : 2, name === 'cobblestone' ? 6 : name === 'pavingStone' ? 5 : name === 'asphalt' ? 3 : 2, false);
  cache.set(key, tex);
  return tex;
}

export function makeShopSignTexture(title, subtitle = '', bgColor = '#1e293b', fgColor = '#ffffff', accentColor = '#f59e0b') {
  const key = `shop_${title}_${subtitle}_${bgColor}`;
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 128, 512, 32);
  ctx.fillStyle = fgColor;
  ctx.font = 'bold 68px Outfit, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, subtitle ? 68 : 74);
  if (subtitle) {
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 21px Outfit, Arial, sans-serif';
    ctx.fillText(subtitle, 256, 144);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

export function makePharmacyESignTexture() {
  const key = 'pharmacy_E';
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 24;
  ctx.strokeRect(12, 12, 232, 232);
  ctx.fillStyle = '#dc2626';
  ctx.font = '900 176px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('E', 128, 138);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function makeStreetSignTexture(streetName) {
  const key = `street_${streetName}`;
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 46px Outfit, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(streetName, 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function makeDurSignTexture() {
  const key = 'sign_DUR';
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  const cx = 128, cy = 128, r = 114;
  ctx.fillStyle = '#dc2626';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 14;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 74px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DUR', 128, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function makeAwningTexture(colorA = '#b91c1c', colorB = '#f8fafc') {
  const key = `awning_${colorA}_${colorB}`;
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(256, 128);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.fillRect(i * 32, 0, 32, 128);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, 108, 256, 20);
  const tex = finalizeTex(c, 1, 1);
  cache.set(key, tex);
  return tex;
}

// --- Tangent-Space Normal Maps (Sobel gradient from procedural heightfields) ---
function buildHeightArray(name, size = 256) {
  const h = new Float32Array(size * size);
  const rand = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      let val = 0.5;
      if (name === 'sandDunes') {
        // Wind-rippled desert dunes + fine granular sand micro-relief
        const wave = Math.sin(v * 14 + Math.sin(u * 2) * 1.15) * 0.32 + Math.sin(v * 28 + u * 3) * 0.08;
        const grain = (rand(x, y) - 0.5) * 0.24;
        val = 0.5 + wave + grain;
      } else if (name === 'wetSewer') {
        const brickY = (y % 32 < 3) ? -0.25 : 0;
        const rowOff = (Math.floor(y / 32) % 2) * 32;
        const brickX = ((x + rowOff) % 64 < 3) ? -0.25 : 0;
        val = 0.55 + brickX + brickY + (rand(x, y) - 0.5) * 0.14;
      } else if (name === 'glacierIce') {
        const f1 = Math.sin(u * 5 + v * 3) * 0.12;
        const crack = Math.abs(Math.sin(u * 4 - v * 6 + Math.sin(u * 2) * 0.8)) < 0.03 ? -0.35 : 0;
        val = 0.55 + f1 + crack + (rand(x, y) - 0.5) * 0.06;
      } else if (name === 'volcanicRock') {
        const crag = Math.sin(u * 6) * Math.cos(v * 5) * 0.22 + Math.sin(u * 13 + v * 9) * 0.12;
        val = 0.5 + crag + (rand(x, y) - 0.5) * 0.28;
      } else if (name === 'mudSwamp' || name === 'forestSoil') {
        const clump = Math.sin(u * 8 + v * 4) * 0.14 + Math.cos(u * 5 - v * 7) * 0.12;
        val = 0.5 + clump + (rand(x, y) - 0.5) * 0.26;
      } else if (name === 'ancientStone' || name === 'celestialMarble') {
        const joint = (x % 64 < 2 || y % 64 < 2) ? -0.28 : 0;
        const vein = Math.sin(u * 3 + Math.sin(v * 2) * 1.4) * 0.08;
        val = 0.55 + joint + vein + (rand(x, y) - 0.5) * 0.08;
      } else {
        // cityAsphalt / harborSteel
        val = 0.5 + (rand(x, y) - 0.5) * 0.2 + Math.sin(u * 4) * 0.04;
      }
      h[y * size + x] = Math.max(0, Math.min(1, val));
    }
  }
  return h;
}

export function getNormalTexture(name, strength = 2.6, repeat = 10) {
  const key = `norm_${name}_${repeat}`;
  if (cache.has(key)) return cache.get(key);
  const size = 256;
  const h = buildHeightArray(name, size);
  const [c, ctx] = makeCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const sample = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      let nx = -dx, ny = -dy, nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = finalizeTex(c, repeat, repeat, false);
  cache.set(key, tex);
  return tex;
}

export function getRoughnessTexture(name, repeat = 10) {
  const key = `rough_${name}_${repeat}`;
  if (cache.has(key)) return cache.get(key);
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const baseVal = name === 'glacierIce' ? 42 : name === 'wetSewer' ? 95 : name === 'harborSteel' ? 115 : name === 'celestialMarble' ? 90 : 218;
  ctx.fillStyle = `rgb(${baseVal},${baseVal},${baseVal})`;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1600; i++) {
    const jitter = name === 'sandDunes' ? (Math.random() > 0.94 ? -125 : (Math.random() - 0.5) * 32) : (Math.random() - 0.5) * 58;
    const v = Math.max(18, Math.min(248, Math.round(baseVal + jitter)));
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 6, 2 + Math.random() * 6);
  }
  const tex = finalizeTex(c, repeat, repeat, false);
  cache.set(key, tex);
  return tex;
}

// Live persistent ground trail canvas (carved sand furrows, snow tracks, mud ruts, water wakes)
export function createTrailCanvas(res = 512) {
  const [canvas, ctx] = makeCanvas(res, res);
  ctx.clearRect(0, 0, res, res);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  let dirty = false;
  return {
    canvas,
    ctx,
    texture,
    clear() {
      ctx.clearRect(0, 0, res, res);
      dirty = true;
    },
    stamp(wx, wz, worldSize, radiusM, color = '#4a351c', alpha = 0.24) {
      const u = (wx / worldSize + 0.5) * res;
      const v = (wz / worldSize + 0.5) * res;
      if (u < -8 || u > res + 8 || v < -8 || v > res + 8) return;
      const rPx = Math.max(1.8, (radiusM / worldSize) * res);
      const grad = ctx.createRadialGradient(u, v, rPx * 0.2, u, v, rPx);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(u, v, rPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      dirty = true;
    },
    flush() {
      if (dirty) {
        texture.needsUpdate = true;
        dirty = false;
      }
    },
    dispose() {
      texture.dispose();
    }
  };
}
