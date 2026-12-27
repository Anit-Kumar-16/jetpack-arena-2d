import * as THREE from 'three';

export const PALETTE = {
  midnight: 0x05070f,
  gold: 0xf5c563,
  amber: 0xff9f43,
  violet: 0x7c6cff,
  emerald: 0x2ecc71,
  ivory: 0xf8f6f0,
  crimson: 0xe04f5f,
  slate: 0x161d33,
};

export function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

// Reusable shared materials to minimize shader compilations & memory
export function createSharedMaterials() {
  return {
    goldMetal: new THREE.MeshStandardMaterial({
      color: PALETTE.gold,
      metalness: 0.86,
      roughness: 0.22,
      emissive: 0x2b1a04,
      emissiveIntensity: 0.35,
    }),
    amberGlow: new THREE.MeshStandardMaterial({
      color: PALETTE.amber,
      metalness: 0.45,
      roughness: 0.3,
      emissive: PALETTE.amber,
      emissiveIntensity: 0.75,
    }),
    emeraldMetal: new THREE.MeshStandardMaterial({
      color: PALETTE.emerald,
      metalness: 0.55,
      roughness: 0.25,
      emissive: 0x0a381d,
      emissiveIntensity: 0.55,
    }),
    violetAccent: new THREE.MeshStandardMaterial({
      color: PALETTE.violet,
      metalness: 0.4,
      roughness: 0.28,
      emissive: PALETTE.violet,
      emissiveIntensity: 0.65,
    }),
    darkGlass: new THREE.MeshPhysicalMaterial({
      color: 0x0a1022,
      metalness: 0.15,
      roughness: 0.12,
      transmission: 0.48,
      thickness: 0.5,
      transparent: true,
      opacity: 0.86,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    }),
    darkSlateMetal: new THREE.MeshStandardMaterial({
      color: 0x11172a,
      metalness: 0.75,
      roughness: 0.32,
    }),
    bronzeGear: new THREE.MeshStandardMaterial({
      color: 0xc8923f,
      metalness: 0.84,
      roughness: 0.28,
    }),
    gunmetal: new THREE.MeshStandardMaterial({
      color: 0x3b455e,
      metalness: 0.82,
      roughness: 0.3,
    }),
    ivoryMatte: new THREE.MeshStandardMaterial({
      color: PALETTE.ivory,
      metalness: 0.08,
      roughness: 0.68,
    }),
    woodMahogany: new THREE.MeshStandardMaterial({
      color: 0x6b2f1b,
      metalness: 0.12,
      roughness: 0.52,
    }),
  };
}

// Extruded involute-like toothed gear wheel
export function createGearGeometry(outerRadius, innerRadius, teeth, depth = 0.22) {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i += 1) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.32;
    const a3 = a0 + step * 0.58;
    const a4 = a0 + step * 0.72;

    const rBase = innerRadius;
    const rTip = outerRadius;

    const p0x = Math.cos(a0) * rBase;
    const p0y = Math.sin(a0) * rBase;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);

    shape.lineTo(Math.cos(a1) * rBase, Math.sin(a1) * rBase);
    shape.lineTo(Math.cos(a2) * rTip, Math.sin(a2) * rTip);
    shape.lineTo(Math.cos(a3) * rTip, Math.sin(a3) * rTip);
    shape.lineTo(Math.cos(a4) * rBase, Math.sin(a4) * rBase);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, innerRadius * 0.42, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.center();
  return geo;
}

// Procedural CanvasTexture helpers (zero external assets)
export function createFlipDigitTexture(digit, isGold = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 360);
  if (isGold) {
    grad.addColorStop(0, '#2a200d');
    grad.addColorStop(0.5, '#191308');
    grad.addColorStop(1, '#31230b');
  } else {
    grad.addColorStop(0, '#141a2e');
    grad.addColorStop(0.5, '#0b0f1e');
    grad.addColorStop(1, '#12182b');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 360);

  ctx.strokeStyle = isGold ? '#f5c563' : 'rgba(248, 246, 240, 0.22)';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 236, 340);

  ctx.fillStyle = isGold ? '#f5c563' : '#f8f6f0';
  ctx.font = 'bold 210px "Avenir Next", "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (isGold) {
    ctx.shadowColor = 'rgba(245, 197, 99, 0.85)';
    ctx.shadowBlur = 24;
  }
  ctx.fillText(digit, 128, 188);

  // Split-flap horizontal seam
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(5, 7, 15, 0.82)';
  ctx.fillRect(0, 177, 256, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLabScreenTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#090e14';
  ctx.fillRect(0, 0, 512, 320);

  // Red panic top bar
  ctx.fillStyle = '#991f2e';
  ctx.fillRect(0, 0, 512, 36);
  ctx.fillStyle = '#f8f6f0';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('LAB_EVAL_04.C   •   VIVA IN 02:00', 16, 24);

  // Oscilloscope grid
  ctx.strokeStyle = 'rgba(46, 204, 113, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 20; x < 500; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 44);
    ctx.lineTo(x, 190);
    ctx.stroke();
  }
  for (let y = 52; y < 190; y += 28) {
    ctx.beginPath();
    ctx.moveTo(20, y);
    ctx.lineTo(492, y);
    ctx.stroke();
  }

  // Jagged unstable waveform
  ctx.strokeStyle = '#ff9f43';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 24; x <= 488; x += 12) {
    const spike = Math.sin(x * 0.18) * 38 + Math.cos(x * 0.43) * 18;
    const y = 118 + spike;
    if (x === 24) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Error console text
  ctx.fillStyle = '#ff5c6c';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('ERROR: SEGFAULT (CORE DUMPED)', 24, 232);

  ctx.fillStyle = '#f5c563';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('TA: "SHOW ME WORKING OUTPUT"', 24, 272);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBreadboardTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#efeadd';
  ctx.fillRect(0, 0, 256, 360);

  // Power rails
  ctx.strokeStyle = '#d94848';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(20, 20);
  ctx.lineTo(20, 340);
  ctx.moveTo(236, 20);
  ctx.lineTo(236, 340);
  ctx.stroke();

  ctx.strokeStyle = '#2e72c9';
  ctx.beginPath();
  ctx.moveTo(34, 20);
  ctx.lineTo(34, 340);
  ctx.moveTo(222, 20);
  ctx.lineTo(222, 340);
  ctx.stroke();

  // Center trench
  ctx.fillStyle = '#cfc9b8';
  ctx.fillRect(118, 18, 20, 324);

  // Pin holes grid
  ctx.fillStyle = '#232836';
  for (let row = 30; row <= 330; row += 18) {
    for (let col = 54; col <= 106; col += 13) {
      ctx.fillRect(col, row, 5, 5);
      ctx.fillRect(col + 92, row, 5, 5);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLabRecordTexture(variant = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 340;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f5f1e6';
  ctx.fillRect(0, 0, 256, 340);

  // Ruled lines
  ctx.strokeStyle = 'rgba(92, 134, 196, 0.35)';
  ctx.lineWidth = 2;
  for (let y = 52; y < 320; y += 22) {
    ctx.beginPath();
    ctx.moveTo(18, y);
    ctx.lineTo(238, y);
    ctx.stroke();
  }

  // Red margin line
  ctx.strokeStyle = 'rgba(218, 82, 82, 0.65)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(46, 18);
  ctx.lineTo(46, 326);
  ctx.stroke();

  ctx.fillStyle = '#1b2238';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(variant % 2 === 0 ? 'LAB RECORD #4' : 'VIVA CIRCUIT', 56, 36);

  // Mini circuit/flowchart diagram
  ctx.strokeStyle = '#1d3258';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(64, 70, 62, 42);
  ctx.strokeRect(156, 70, 62, 42);
  ctx.beginPath();
  ctx.moveTo(126, 91);
  ctx.lineTo(156, 91);
  ctx.moveTo(95, 112);
  ctx.lineTo(95, 150);
  ctx.lineTo(187, 150);
  ctx.lineTo(187, 112);
  ctx.stroke();

  ctx.fillStyle = '#243056';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('LOGIC', 75, 96);
  ctx.fillText('FAIL?', 167, 96);

  // Red ink stamp
  ctx.save();
  ctx.translate(154, 246);
  ctx.rotate(-0.2);
  ctx.strokeStyle = '#d63b4b';
  ctx.lineWidth = 4;
  ctx.strokeRect(-68, -20, 136, 40);
  ctx.fillStyle = '#d63b4b';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(variant % 2 === 0 ? 'REDO LAB!' : 'NO OUTPUT!', 0, 6);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStopwatchDialTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#faf5e8';
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fill();

  // Panic red last-quarter arc
  ctx.strokeStyle = 'rgba(224, 79, 95, 0.35)';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(128, 128, 96, -Math.PI, -Math.PI / 2);
  ctx.stroke();

  ctx.strokeStyle = '#b48735';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 60; i += 1) {
    const angle = (i / 60) * Math.PI * 2;
    const inner = i % 5 === 0 ? 92 : 104;
    ctx.strokeStyle = i % 5 === 0 ? '#111629' : '#656c7d';
    ctx.lineWidth = i % 5 === 0 ? 3.5 : 1.5;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(angle) * inner, 128 + Math.sin(angle) * inner);
    ctx.lineTo(128 + Math.cos(angle) * 114, 128 + Math.sin(angle) * 114);
    ctx.stroke();
  }

  ctx.fillStyle = '#c42d3e';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('LAB TIMER', 128, 174);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBookCoverTexture(title, bgHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 340;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 340);

  ctx.strokeStyle = '#f5c563';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, 220, 304);

  ctx.fillStyle = '#f8f6f0';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 128, 145);

  ctx.fillStyle = '#f5c563';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('NO STUDYING', 128, 210);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHorrorScreenTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 300;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(256, 150, 20, 256, 150, 270);
  grad.addColorStop(0, '#271e5c');
  grad.addColorStop(0.55, '#120e2e');
  grad.addColorStop(1, '#05060d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 300);

  // Subtle scanlines
  ctx.fillStyle = 'rgba(124, 108, 255, 0.1)';
  for (let y = 0; y < 300; y += 6) {
    ctx.fillRect(0, y, 512, 2);
  }

  // Spooky glowing silhouette eyes
  ctx.fillStyle = '#c8c2ff';
  ctx.shadowColor = '#7c6cff';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.ellipse(216, 134, 16, 9, 0.15, 0, Math.PI * 2);
  ctx.ellipse(296, 134, 16, 9, -0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#f8f6f0';
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('02:00 AM · PLAY', 256, 224);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPopcornStripeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const stripes = 8;
  const w = 256 / stripes;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#d94848' : '#f8f6f0';
    ctx.fillRect(i * w, 0, w, 256);
  }

  ctx.fillStyle = '#f5c563';
  ctx.fillRect(0, 0, 256, 22);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFlashlightBeamTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255, 224, 150, 0.72)');
  grad.addColorStop(0.55, 'rgba(180, 175, 255, 0.25)');
  grad.addColorStop(1, 'rgba(124, 108, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLaptopCodeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#07111b';
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = '#112233';
  ctx.fillRect(0, 0, 512, 32);

  ctx.fillStyle = '#2ecc71';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('sem2_dsa.cpp  •  04:45 AM', 18, 22);

  const lines = [
    { text: 'struct Node { int val; Node* next; };', color: '#7c6cff' },
    { text: 'void solveForLegends(vector<int>& a) {', color: '#f5c563' },
    { text: '  sort(a.begin(), a.end()); // O(n log n)', color: '#2ecc71' },
    { text: '  if (semicolonMissing) cryUntilSunrise();', color: '#ff9f43' },
    { text: '  return cgpaUp(2027);', color: '#f8f6f0' },
    { text: '}', color: '#f5c563' },
  ];
  ctx.font = '18px monospace';
  lines.forEach((line, idx) => {
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, 22, 74 + idx * 36);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSodaLabelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#00b4d8');
  grad.addColorStop(0.5, '#0077b6');
  grad.addColorStop(1, '#2ecc71');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 192);

  ctx.fillStyle = '#f5c563';
  ctx.fillRect(0, 0, 512, 18);
  ctx.fillRect(0, 174, 512, 18);

  ctx.fillStyle = 'rgba(248, 246, 240, 0.28)';
  [
    [60, 55, 16],
    [95, 125, 11],
    [415, 62, 18],
    [445, 128, 12],
    [135, 70, 8],
    [380, 130, 9],
  ].forEach(([bx, by, br]) => {
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#f8f6f0';
  ctx.font = 'bold 54px "Avenir Next", "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FIZZ SODA', 256, 98);

  ctx.fillStyle = '#ffdf7e';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('SEM 1 SURVIVOR POP • 0% ALCOHOL', 256, 142);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
