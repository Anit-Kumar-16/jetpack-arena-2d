import * as THREE from 'three';
import {
  PALETTE,
  smoothstep,
  createGearGeometry,
  createFlipDigitTexture,
  createLabScreenTexture,
  createBreadboardTexture,
  createLabRecordTexture,
  createStopwatchDialTexture,
  createBookCoverTexture,
} from './sharedAssets.js';

// Band 1: Mechanical 2026 -> 2027 Flip Counter & Orbiting Gears
export function createBand1(materials) {
  const root = new THREE.Group();

  const housing = new THREE.Group();
  root.add(housing);

  // Recessed backplate behind the flip cards so rotating 6->7 never clips frame geometry
  const frameBack = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 2.35, 0.34),
    materials.darkSlateMetal
  );
  frameBack.position.z = -0.36;
  housing.add(frameBack);

  const darkBacking = new THREE.Mesh(
    new THREE.BoxGeometry(4.95, 2.08, 0.08),
    materials.darkGlass
  );
  darkBacking.position.z = -0.15;
  housing.add(darkBacking);

  // Perimeter bezel bars (leaving open center window so flip card swings cleanly)
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(5.48, 0.16, 0.88), materials.goldMetal);
  topRail.position.set(0, 1.24, -0.05);
  const bottomRail = topRail.clone();
  bottomRail.position.y = -1.24;
  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.48, 0.88), materials.goldMetal);
  leftPost.position.set(-2.66, 0, -0.05);
  const rightPost = leftPost.clone();
  rightPost.position.x = 2.66;
  housing.add(topRail, bottomRail, leftPost, rightPost);

  // Static digits 2, 0, 2 positioned forward at z = 0.56
  const cardGeo = new THREE.BoxGeometry(1.0, 1.36, 0.12);
  const staticDigits = ['2', '0', '2'];
  staticDigits.forEach((d, idx) => {
    const tex = createFlipDigitTexture(d, false);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.3,
      metalness: 0.25,
    });
    const tile = new THREE.Mesh(cardGeo, mat);
    tile.position.set(-1.74 + idx * 1.16, 0, 0.56);
    housing.add(tile);
  });

  // 4th digit hinged flip plate (6 front, glowing gold 7 back) with full swing clearance
  const hingeGroup = new THREE.Group();
  hingeGroup.position.set(1.74, 0, 0.56);
  housing.add(hingeGroup);

  const frontMat = new THREE.MeshStandardMaterial({
    map: createFlipDigitTexture('6', false),
    roughness: 0.28,
    metalness: 0.25,
  });
  const backTex = createFlipDigitTexture('7', true);
  const backMat = new THREE.MeshStandardMaterial({
    map: backTex,
    roughness: 0.22,
    metalness: 0.35,
    emissive: PALETTE.gold,
    emissiveMap: backTex,
    emissiveIntensity: 0.85,
  });

  const plateFront = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.36), frontMat);
  plateFront.position.z = 0.06;
  hingeGroup.add(plateFront);

  // Back face rotated PI on X: after hingeGroup.rotation.x = -PI, total rotX = 0 (upright!)
  const plateBack = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.36), backMat);
  plateBack.rotation.x = Math.PI;
  plateBack.position.z = -0.06;
  hingeGroup.add(plateBack);

  const plateCore = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.36, 0.1), materials.goldMetal);
  hingeGroup.add(plateCore);

  // Center split-flap axle pin
  const hingeRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 5.1, 12),
    materials.goldMetal
  );
  hingeRod.rotation.z = Math.PI / 2;
  hingeRod.position.set(0, 0, 0.56);
  housing.add(hingeRod);

  // 4 interlocking toothed gear wheels spinning in opposite directions
  const gearSpecs = [
    { outer: 0.92, inner: 0.72, teeth: 14, x: -2.95, y: 1.55, z: -0.35, dir: 1, speed: 1.0, mat: materials.bronzeGear },
    { outer: 0.68, inner: 0.52, teeth: 10, x: -2.05, y: 2.38, z: -0.35, dir: -1, speed: 1.4, mat: materials.gunmetal },
    { outer: 0.85, inner: 0.66, teeth: 12, x: 2.95, y: -1.45, z: -0.35, dir: 1, speed: 1.16, mat: materials.goldMetal },
    { outer: 0.62, inner: 0.46, teeth: 8, x: 2.15, y: -2.25, z: -0.35, dir: -1, speed: 1.75, mat: materials.bronzeGear },
  ];

  const gears = gearSpecs.map((spec) => {
    const gear = new THREE.Mesh(
      createGearGeometry(spec.outer, spec.inner, spec.teeth, 0.24),
      spec.mat
    );
    gear.position.set(spec.x, spec.y, spec.z);
    root.add(gear);
    return { mesh: gear, dir: spec.dir, speed: spec.speed };
  });

  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.05, 0.045, 10, 60),
    materials.goldMetal
  );
  orbitRing.rotation.x = 1.24;
  orbitRing.rotation.y = 0.22;
  root.add(orbitRing);

  return {
    group: root,
    update(localT, elapsed, idleScale) {
      // Flip 6 -> 7 smoothly over first 62% of Band 1 while still dead in view
      const flipProgress = smoothstep(0.03, 0.62, localT);
      hingeGroup.rotation.x = -flipProgress * Math.PI;
      const flipPop = 1 + Math.sin(flipProgress * Math.PI) * 0.16;
      hingeGroup.scale.setScalar(flipPop);
      backMat.emissiveIntensity = 0.55 + flipProgress * 0.65;

      // Readable yaw during flip, gently turning as camera glides toward Band 2
      const yawSweep = flipProgress * 0.18 + smoothstep(0.65, 1.0, localT) * 1.15;
      housing.rotation.y = yawSweep + Math.sin(elapsed * 0.7) * 0.07 * idleScale;
      housing.rotation.x = Math.sin(elapsed * 0.55) * 0.05 * idleScale;

      gears.forEach((g) => {
        g.mesh.rotation.z = g.dir * g.speed * (elapsed * 0.75 * idleScale + localT * Math.PI * 1.8);
      });

      orbitRing.rotation.z = elapsed * 0.32 * idleScale + localT * 1.2;
      orbitRing.rotation.x = 1.24 + Math.sin(elapsed * 0.5 * idleScale) * 0.08;
    },
  };
}

// Band 2: Tortured in Labs — Segfault CRT Monitor, Tangled Breadboard, Lab Timer & Redo Sheets
export function createBand2(materials) {
  const root = new THREE.Group();

  // Central rotating lab bench terminal & breadboard assembly
  const labHero = new THREE.Group();
  root.add(labHero);

  // CRT Lab Monitor showing live SEGFAULT & oscillating warning wave
  const monitorGroup = new THREE.Group();
  monitorGroup.position.set(0, 0.65, -0.2);
  labHero.add(monitorGroup);

  const monitorCasing = new THREE.Mesh(
    new THREE.BoxGeometry(3.1, 2.05, 0.72),
    materials.darkSlateMetal
  );
  monitorGroup.add(monitorCasing);

  const screenTex = createLabScreenTexture();
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.75, 1.7),
    new THREE.MeshStandardMaterial({
      map: screenTex,
      emissive: PALETTE.crimson,
      emissiveMap: screenTex,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    })
  );
  screenMesh.position.z = 0.37;
  monitorGroup.add(screenMesh);

  const monitorStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.48, 0.65, 14),
    materials.gunmetal
  );
  monitorStand.position.set(0, -1.25, 0);
  monitorGroup.add(monitorStand);

  const panicLight = new THREE.PointLight(PALETTE.crimson, 2.6, 8, 1.7);
  panicLight.position.set(0, 0.5, 1.6);
  labHero.add(panicLight);

  // Tangled Electronic Breadboard + IC chip + blinking red LEDs + colorful jumper wires
  const boardGroup = new THREE.Group();
  boardGroup.position.set(-1.95, -1.05, 1.05);
  boardGroup.rotation.set(-0.55, 0.35, 0.15);
  labHero.add(boardGroup);

  const boardSlab = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.16, 2.1),
    new THREE.MeshStandardMaterial({ map: createBreadboardTexture(), roughness: 0.65 })
  );
  boardGroup.add(boardSlab);

  const icChip = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.14, 0.75),
    materials.darkSlateMetal
  );
  icChip.position.y = 0.14;
  boardGroup.add(icChip);

  const errorLeds = [];
  const ledGeo = new THREE.SphereGeometry(0.085, 10, 10);
  for (let i = 0; i < 4; i += 1) {
    const ledMat = new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? PALETTE.crimson : PALETTE.amber,
      emissive: i % 2 === 0 ? PALETTE.crimson : PALETTE.amber,
      emissiveIntensity: 0.8,
      roughness: 0.2,
    });
    const led = new THREE.Mesh(ledGeo, ledMat);
    led.position.set(-0.48 + i * 0.32, 0.15, 0.76);
    boardGroup.add(led);
    errorLeds.push({ mat: ledMat, idx: i });
  }

  // Tangled colorful jumper wires arching out of the breadboard
  const wireColors = [PALETTE.crimson, PALETTE.gold, PALETTE.emerald, PALETTE.violet, PALETTE.amber];
  for (let i = 0; i < 5; i += 1) {
    const startX = -0.5 + i * 0.24;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(startX, 0.1, -0.65 + (i % 2) * 0.3),
      new THREE.Vector3(startX * 1.4, 0.75 + (i % 3) * 0.25, -0.1),
      new THREE.Vector3(-startX * 0.9, 0.52, 0.45),
      new THREE.Vector3(-startX * 0.5, 0.1, 0.55 - (i % 2) * 0.35),
    ]);
    const wire = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, 0.026, 6, false),
      new THREE.MeshStandardMaterial({ color: wireColors[i], roughness: 0.4, metalness: 0.2 })
    );
    boardGroup.add(wire);
  }

  // Swirling vortex of 12 curved Lab Record / "REDO LAB!" sheets
  const tornadoGroup = new THREE.Group();
  root.add(tornadoGroup);

  const sheetGeo = new THREE.PlaneGeometry(1.02, 1.36, 8, 6);
  const posAttr = sheetGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i += 1) {
    const px = posAttr.getX(i);
    const py = posAttr.getY(i);
    posAttr.setZ(i, Math.sin(px * 2.1) * 0.15 + Math.cos(py * 1.6) * 0.07);
  }
  sheetGeo.computeVertexNormals();

  const labPaperMats = [
    new THREE.MeshStandardMaterial({ map: createLabRecordTexture(0), roughness: 0.75, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ map: createLabRecordTexture(1), roughness: 0.75, side: THREE.DoubleSide }),
  ];

  const sheets = [];
  const totalSheets = 12;
  for (let i = 0; i < totalSheets; i += 1) {
    const u = i / (totalSheets - 1);
    const angle = u * Math.PI * 3.6;
    const radius = 2.15 + (i % 3) * 0.42;
    const sheet = new THREE.Mesh(sheetGeo, labPaperMats[i % 2]);
    sheet.position.set(
      Math.cos(angle) * radius,
      -1.85 + u * 3.7,
      Math.sin(angle) * radius
    );
    sheet.rotation.set(0.28 + (i % 3) * 0.14, -angle + Math.PI * 0.5, (i % 2 === 0 ? 1 : -1) * 0.24);
    tornadoGroup.add(sheet);
    sheets.push({ mesh: sheet, baseY: sheet.position.y, idx: i });
  }

  // Brass Lab Timer Stopwatch ticking down frantically
  const stopwatch = new THREE.Group();
  stopwatch.position.set(2.35, -0.85, 1.05);
  root.add(stopwatch);

  const watchCase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.26, 32), materials.goldMetal);
  watchCase.rotation.x = Math.PI / 2;
  stopwatch.add(watchCase);

  const watchDial = new THREE.Mesh(
    new THREE.CircleGeometry(0.84, 32),
    new THREE.MeshStandardMaterial({ map: createStopwatchDialTexture(), roughness: 0.35 })
  );
  watchDial.position.z = 0.14;
  stopwatch.add(watchDial);

  const watchRim = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.065, 12, 36), materials.bronzeGear);
  watchRim.position.z = 0.12;
  stopwatch.add(watchRim);

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.32, 14), materials.goldMetal);
  crown.position.y = 1.08;
  stopwatch.add(crown);

  const secHandPivot = new THREE.Group();
  secHandPivot.position.z = 0.17;
  stopwatch.add(secHandPivot);
  const secHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 0.7, 0.025),
    new THREE.MeshStandardMaterial({ color: PALETTE.crimson, emissive: PALETTE.crimson, emissiveIntensity: 0.45 })
  );
  secHand.position.y = 0.28;
  secHandPivot.add(secHand);

  return {
    group: root,
    update(localT, elapsed, idleScale) {
      // Sweep around front-facing (0 rad at localT=0.52) so CRT screen & breadboard read clearly
      labHero.rotation.y = (localT - 0.52) * Math.PI * 0.75 + Math.sin(elapsed * 0.9) * 0.08 * idleScale;
      panicLight.intensity = 2.0 + Math.abs(Math.sin(elapsed * 5.2 * idleScale)) * 1.6;

      errorLeds.forEach((led) => {
        const blink = Math.sin(elapsed * 7.5 * idleScale + led.idx * 1.7) > 0 ? 1.4 : 0.15;
        led.mat.emissiveIntensity = blink;
      });

      boardGroup.rotation.z = 0.15 + Math.sin(elapsed * 2.1 * idleScale) * 0.08;

      tornadoGroup.rotation.y = localT * ((Math.PI * 4) / 3) + elapsed * 0.42 * idleScale;
      sheets.forEach((s) => {
        s.mesh.position.y = s.baseY + Math.sin(elapsed * 2.2 + s.idx) * 0.14 * idleScale;
      });

      stopwatch.rotation.y = -0.25 + (localT - 0.52) * Math.PI * 0.78;
      secHandPivot.rotation.z = -(elapsed * 6.0 * idleScale + localT * Math.PI * 9);
    },
  };
}

// Band 3: Anti-Study Shield Ring, Steaming Mug & Roasting Megaphone
export function createBand3(materials) {
  const root = new THREE.Group();

  const shieldGroup = new THREE.Group();
  root.add(shieldGroup);

  const shieldRingMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.gold,
    emissive: PALETTE.amber,
    emissiveIntensity: 0.45,
    metalness: 0.65,
    roughness: 0.18,
    transparent: true,
    opacity: 0.78,
  });

  const outerGyro = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.11, 16, 64), shieldRingMat);
  outerGyro.rotation.x = 0.45;
  shieldGroup.add(outerGyro);

  const innerGyro = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.095, 16, 56), shieldRingMat);
  innerGyro.rotation.y = 0.65;
  shieldGroup.add(innerGyro);

  const shieldCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 1), materials.amberGlow);
  shieldGroup.add(shieldCore);

  const bookInfos = [
    { title: 'CH. 9', bg: '#264278', angleOffset: 0 },
    { title: 'TOPPER', bg: '#6e233b', angleOffset: 2.1 },
    { title: 'NOTES', bg: '#1e5e50', angleOffset: 4.2 },
  ];

  const books = bookInfos.map((info) => {
    const book = new THREE.Group();
    const coverMat = new THREE.MeshStandardMaterial({
      map: createBookCoverTexture(info.title, info.bg),
      roughness: 0.55,
    });
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.02, 0.24), coverMat);
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.96, 0.18), materials.ivoryMatte);
    pages.position.x = 0.05;
    book.add(cover, pages);
    root.add(book);
    return { mesh: book, angleOffset: info.angleOffset };
  });

  const mugGroup = new THREE.Group();
  mugGroup.position.set(-2.9, -0.55, 0.85);
  root.add(mugGroup);

  const mugBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.48, 1.15, 16, 1, true),
    materials.ivoryMatte
  );
  mugGroup.add(mugBody);

  const mugBottom = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 0.1, 16),
    materials.ivoryMatte
  );
  mugBottom.position.y = -0.54;
  mugGroup.add(mugBottom);

  const coffeeDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.52, 16),
    new THREE.MeshStandardMaterial({ color: 0x2c1608, roughness: 0.2, metalness: 0.1 })
  );
  coffeeDisc.rotation.x = -Math.PI / 2;
  coffeeDisc.position.y = 0.44;
  mugGroup.add(coffeeDisc);

  const mugHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.075, 10, 20, Math.PI),
    materials.goldMetal
  );
  mugHandle.rotation.z = -Math.PI / 2;
  mugHandle.position.set(0.52, 0, 0);
  mugGroup.add(mugHandle);

  const steamRings = [];
  const steamGeo = new THREE.TorusGeometry(0.28, 0.04, 8, 24);
  for (let i = 0; i < 5; i += 1) {
    const mat = new THREE.MeshBasicMaterial({
      color: PALETTE.ivory,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(steamGeo, mat);
    ring.rotation.x = Math.PI / 2;
    mugGroup.add(ring);
    steamRings.push({ mesh: ring, mat, phase: i / 5 });
  }

  const megaphoneGroup = new THREE.Group();
  megaphoneGroup.position.set(2.95, 0.65, 0.9);
  root.add(megaphoneGroup);

  const hornPoints = [
    new THREE.Vector2(0.14, -0.55),
    new THREE.Vector2(0.24, -0.15),
    new THREE.Vector2(0.68, 0.65),
  ];
  const horn = new THREE.Mesh(new THREE.LatheGeometry(hornPoints, 20), materials.amberGlow);
  horn.rotation.z = Math.PI / 2;
  megaphoneGroup.add(horn);

  const hornGrip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.16), materials.darkSlateMetal);
  hornGrip.position.set(0.2, -0.36, 0);
  hornGrip.rotation.z = 0.25;
  megaphoneGroup.add(hornGrip);

  const waveGeo = new THREE.TorusGeometry(0.5, 0.038, 8, 28);
  const soundWaves = [];
  for (let i = 0; i < 4; i += 1) {
    const mat = new THREE.MeshBasicMaterial({
      color: PALETTE.gold,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });
    const wave = new THREE.Mesh(waveGeo, mat);
    wave.rotation.y = Math.PI / 2;
    megaphoneGroup.add(wave);
    soundWaves.push({ mesh: wave, mat, phase: i / 4 });
  }

  return {
    group: root,
    update(localT, elapsed, idleScale) {
      const spin = localT * Math.PI * 2 + elapsed * 0.65 * idleScale;
      outerGyro.rotation.x = 0.45 + spin;
      outerGyro.rotation.y = spin * 0.85;
      innerGyro.rotation.y = -spin;
      innerGyro.rotation.x = -0.35 - spin * 0.75;
      shieldCore.rotation.y = elapsed * 1.1 * idleScale;
      shieldCore.rotation.z = elapsed * 0.7 * idleScale;

      books.forEach((b, idx) => {
        const orbitAngle = b.angleOffset + localT * Math.PI * 1.6 + elapsed * 0.55 * idleScale;
        const approach = Math.abs(Math.sin(elapsed * 1.45 * idleScale + localT * Math.PI * 3 + idx));
        const radius = 2.45 + (1 - Math.pow(approach, 1.5)) * 1.35;
        b.mesh.position.set(
          Math.cos(orbitAngle) * radius,
          Math.sin(orbitAngle * 1.4) * 1.35,
          Math.sin(orbitAngle) * radius * 0.75
        );
        b.mesh.rotation.set(
          elapsed * 1.7 * idleScale + localT * 5 + idx,
          elapsed * 1.3 * idleScale + localT * 4,
          Math.sin(elapsed * 2 + idx) * 0.8
        );
      });

      mugGroup.rotation.y = localT * Math.PI * 1.5 + elapsed * 0.55 * idleScale;
      steamRings.forEach((s) => {
        const life = (s.phase + elapsed * 0.42 * idleScale) % 1;
        s.mesh.position.y = 0.62 + life * 1.65;
        s.mesh.position.x = Math.sin(life * 5 + s.phase * 6) * 0.14;
        const scale = 0.55 + life * 1.45;
        s.mesh.scale.set(scale, scale, 1);
        s.mat.opacity = (1 - life) * 0.46;
      });

      megaphoneGroup.rotation.y = -0.55 + localT * Math.PI * 1.8 + Math.sin(elapsed * 1.2) * 0.18 * idleScale;
      megaphoneGroup.rotation.z = Math.sin(elapsed * 2.2) * 0.12 * idleScale;
      soundWaves.forEach((w) => {
        const life = (w.phase + elapsed * 0.75 * idleScale) % 1;
        w.mesh.position.x = -0.82 - life * 1.95;
        const scale = 0.65 + life * 1.55;
        w.mesh.scale.set(scale, scale, 1);
        w.mat.opacity = (1 - life) * 0.78;
      });
    },
  };
}
