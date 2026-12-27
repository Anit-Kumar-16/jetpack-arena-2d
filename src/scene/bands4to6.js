import * as THREE from 'three';
import {
  PALETTE,
  clamp01,
  smoothstep,
  createHorrorScreenTexture,
  createPopcornStripeTexture,
  createFlashlightBeamTexture,
} from './sharedAssets.js';

// Band 4: 2 AM Horror Cinema Screen, Peeking Ghost & Popcorn Bucket
export function createBand4(materials) {
  const root = new THREE.Group();

  // Angled glowing mini cinema screen
  const screenGroup = new THREE.Group();
  screenGroup.position.set(0.4, 0.35, -0.25);
  screenGroup.rotation.y = -0.34;
  root.add(screenGroup);

  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(4.15, 2.55, 0.2),
    materials.darkSlateMetal
  );
  screenGroup.add(bezel);

  const screenPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.85, 2.25),
    new THREE.MeshStandardMaterial({
      map: createHorrorScreenTexture(),
      emissive: PALETTE.violet,
      emissiveMap: createHorrorScreenTexture(),
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  screenPlane.position.z = 0.11;
  screenGroup.add(screenPlane);

  // Flickering violet point light cast onto ghost & popcorn
  const cinemaLight = new THREE.PointLight(PALETTE.violet, 4.5, 11, 1.8);
  cinemaLight.position.set(0.3, 0.4, 1.6);
  root.add(cinemaLight);

  // Cute low-poly sheet ghost rotating 180 deg to peek out and spin back
  const ghostOrbit = new THREE.Group();
  ghostOrbit.position.set(-1.75, -0.1, 0.65);
  root.add(ghostOrbit);

  const ghostMeshGroup = new THREE.Group();
  ghostOrbit.add(ghostMeshGroup);

  const ghostGeo = new THREE.SphereGeometry(0.78, 16, 14);
  const gPos = ghostGeo.attributes.position;
  for (let i = 0; i < gPos.count; i += 1) {
    const vx = gPos.getX(i);
    const vy = gPos.getY(i);
    const vz = gPos.getZ(i);
    if (vy < 0.05) {
      const angle = Math.atan2(vz, vx);
      const flare = 1 + (-vy) * 0.42;
      const wave = Math.sin(angle * 7) * 0.14 * (-vy + 0.2);
      gPos.setXYZ(i, vx * flare, vy * 1.45 - wave, vz * flare);
    } else {
      gPos.setY(i, vy * 1.15);
    }
  }
  ghostGeo.computeVertexNormals();

  const ghostMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbe2ff,
    emissive: PALETTE.violet,
    emissiveIntensity: 0.35,
    roughness: 0.35,
    transparent: true,
    opacity: 0.9,
  });
  const ghostBody = new THREE.Mesh(ghostGeo, ghostMat);
  ghostMeshGroup.add(ghostBody);

  const eyeGeo = new THREE.SphereGeometry(0.1, 10, 10);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x05070f });
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.22, 0.28, 0.66);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.22, 0.28, 0.66);
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), eyeMat);
  mouth.scale.set(0.8, 1.35, 0.5);
  mouth.position.set(0, 0.04, 0.72);
  ghostMeshGroup.add(leftEye, rightEye, mouth);

  // Striped popcorn bucket spilling tumbling golden popcorn spheres
  const bucketGroup = new THREE.Group();
  bucketGroup.position.set(2.35, -1.15, 0.95);
  bucketGroup.rotation.z = 0.28;
  root.add(bucketGroup);

  const bucketBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.78, 0.52, 1.38, 16),
    new THREE.MeshStandardMaterial({
      map: createPopcornStripeTexture(),
      roughness: 0.55,
    })
  );
  bucketGroup.add(bucketBody);

  const popcornMat = new THREE.MeshStandardMaterial({
    color: 0xffdf85,
    emissive: PALETTE.amber,
    emissiveIntensity: 0.22,
    roughness: 0.6,
  });
  const popGeo = new THREE.DodecahedronGeometry(0.16, 0);

  // Top popcorn mound
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    const r = (i % 3) * 0.22;
    const puff = new THREE.Mesh(popGeo, popcornMat);
    puff.position.set(Math.cos(a) * r, 0.76 + (i % 2) * 0.14, Math.sin(a) * r);
    puff.scale.setScalar(0.85 + (i % 3) * 0.25);
    bucketGroup.add(puff);
  }

  // Tumbling spilled popcorn puffs
  const spilledPopcorn = [];
  for (let i = 0; i < 14; i += 1) {
    const puff = new THREE.Mesh(popGeo, popcornMat);
    root.add(puff);
    spilledPopcorn.push({
      mesh: puff,
      phase: i / 14,
      spreadX: (Math.sin(i * 2.3) - 0.3) * 1.4,
      spreadZ: Math.cos(i * 1.7) * 0.9,
    });
  }

  // Slowly rotating film reel (perforated circular discs)
  const reelGroup = new THREE.Group();
  reelGroup.position.set(-2.5, 1.65, -0.75);
  root.add(reelGroup);

  const reelShape = new THREE.Shape();
  reelShape.absarc(0, 0, 1.05, 0, Math.PI * 2, false);
  const centerHole = new THREE.Path();
  centerHole.absarc(0, 0, 0.18, 0, Math.PI * 2, true);
  reelShape.holes.push(centerHole);
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const punch = new THREE.Path();
    punch.absarc(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.21, 0, Math.PI * 2, true);
    reelShape.holes.push(punch);
  }
  const discGeo = new THREE.ExtrudeGeometry(reelShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 1,
  });
  discGeo.center();

  const frontDisc = new THREE.Mesh(discGeo, materials.gunmetal);
  frontDisc.position.z = 0.22;
  const backDisc = new THREE.Mesh(discGeo, materials.gunmetal);
  backDisc.position.z = -0.22;
  const filmSpool = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 0.38, 20),
    materials.darkSlateMetal
  );
  filmSpool.rotation.x = Math.PI / 2;
  reelGroup.add(frontDisc, backDisc, filmSpool);

  return {
    group: root,
    update(localT, elapsed, idleScale) {
      // Cinema screen tilt & subtle violet flicker
      screenGroup.rotation.y = -0.45 + localT * 0.85;
      cinemaLight.intensity = 3.6 + Math.sin(elapsed * 13.0 * idleScale) * 0.9 + Math.cos(elapsed * 7.3) * 0.45;

      // Ghost peeks out & spins 180 deg across scroll
      const peekArc = Math.sin(localT * Math.PI);
      ghostOrbit.position.x = -1.75 - peekArc * 0.9;
      ghostOrbit.position.z = 0.55 + peekArc * 1.1;
      ghostOrbit.position.y = -0.1 + Math.sin(elapsed * 2.4 * idleScale) * 0.22;
      ghostMeshGroup.rotation.y = localT * Math.PI + Math.sin(elapsed * 1.7) * 0.22 * idleScale;

      // Popcorn bucket tilt & tumbling puffs
      bucketGroup.rotation.y = localT * Math.PI * 1.2 + elapsed * 0.4 * idleScale;
      spilledPopcorn.forEach((p, idx) => {
        const life = (p.phase + elapsed * 0.48 * idleScale + localT * 0.7) % 1;
        p.mesh.position.set(
          2.25 + p.spreadX * life,
          -0.4 + Math.sin(life * Math.PI) * 1.15 - life * 1.2,
          0.95 + p.spreadZ * life
        );
        p.mesh.rotation.set(elapsed * 2.5 + idx, elapsed * 1.9 + idx, 0);
        const s = Math.sin(life * Math.PI);
        p.mesh.scale.setScalar(Math.max(0.01, s));
      });

      // Film reel steady spin
      reelGroup.rotation.z = -(elapsed * 0.85 * idleScale + localT * Math.PI * 1.5);
      reelGroup.rotation.y = 0.3 + localT * 0.9;
    },
  };
}

// Band 5: Spinning Ceiling Fan, Flashlight Cone & Sky Lanterns
export function createBand5(materials) {
  const root = new THREE.Group();

  // Overhead 3-blade ceiling fan spinning fast on Y
  const fanGroup = new THREE.Group();
  fanGroup.position.set(0, 2.35, -0.3);
  root.add(fanGroup);

  const downrod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.9, 10),
    materials.gunmetal
  );
  downrod.position.y = 0.45;
  fanGroup.add(downrod);

  const motorHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.52, 0.32, 18),
    materials.bronzeGear
  );
  fanGroup.add(motorHub);

  const bladesPivot = new THREE.Group();
  fanGroup.add(bladesPivot);

  const bladeGeo = new THREE.BoxGeometry(2.35, 0.04, 0.42);
  for (let i = 0; i < 3; i += 1) {
    const holder = new THREE.Group();
    holder.rotation.y = (i / 3) * Math.PI * 2;
    const blade = new THREE.Mesh(bladeGeo, materials.darkSlateMetal);
    blade.position.x = 1.45;
    blade.rotation.x = 0.22;
    holder.add(blade);
    bladesPivot.add(holder);
  }

  // Sweeping volumetric flashlight cone across shadowy hallway doors
  const doorsGroup = new THREE.Group();
  doorsGroup.position.set(0.3, -0.55, -1.8);
  root.add(doorsGroup);

  for (let i = 0; i < 3; i += 1) {
    const doorUnit = new THREE.Group();
    doorUnit.position.set(-2.3 + i * 2.3, 0, -i * 0.45);
    doorUnit.rotation.y = (i - 1) * -0.18;

    const doorFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 2.95, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x0c1020, roughness: 0.75 })
    );
    const doorPanel = new THREE.Mesh(
      new THREE.BoxGeometry(1.32, 2.75, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x181f38, roughness: 0.6, metalness: 0.15 })
    );
    doorPanel.position.z = 0.04;
    // Slightly ajar
    doorPanel.rotation.y = i === 1 ? -0.25 : 0.08;

    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), materials.goldMetal);
    knob.position.set(0.45, -0.05, 0.15);
    doorPanel.add(knob);

    doorUnit.add(doorFrame, doorPanel);
    doorsGroup.add(doorUnit);
  }

  const flashlightPivot = new THREE.Group();
  flashlightPivot.position.set(-1.6, -1.35, 1.55);
  root.add(flashlightPivot);

  const torchBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.14, 0.95, 14),
    materials.gunmetal
  );
  torchBody.rotation.x = Math.PI / 2;
  flashlightPivot.add(torchBody);

  const torchLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.18, 0.18, 14),
    materials.amberGlow
  );
  torchLens.rotation.x = Math.PI / 2;
  torchLens.position.z = -0.52;
  flashlightPivot.add(torchLens);

  const beamMat = new THREE.MeshBasicMaterial({
    map: createFlashlightBeamTexture(),
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamCone = new THREE.Mesh(new THREE.ConeGeometry(1.65, 5.2, 24, 1, true), beamMat);
  beamCone.rotation.x = Math.PI / 2;
  beamCone.position.z = -3.15;
  flashlightPivot.add(beamCone);

  const torchLight = new THREE.PointLight(PALETTE.amber, 2.5, 9, 1.6);
  torchLight.position.set(0, 0, -2.5);
  flashlightPivot.add(torchLight);

  // 10 warm amber sky lanterns drifting at staggered Z-depths
  const lanterns = [];
  const lanternBodyGeo = new THREE.CylinderGeometry(0.32, 0.2, 0.58, 6);
  const lanternMat = new THREE.MeshStandardMaterial({
    color: PALETTE.amber,
    emissive: PALETTE.amber,
    emissiveIntensity: 1.05,
    roughness: 0.45,
    transparent: true,
    opacity: 0.92,
  });

  for (let i = 0; i < 10; i += 1) {
    const lantern = new THREE.Group();
    const shell = new THREE.Mesh(lanternBodyGeo, lanternMat);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 12), materials.darkSlateMetal);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.28;
    lantern.add(shell, rim);

    const baseX = ((i % 5) - 2) * 1.65 + (i % 2 === 0 ? 0.35 : -0.35);
    const baseY = -1.6 + (i % 4) * 1.05;
    const baseZ = -3.4 + (i / 9) * 6.8;
    lantern.position.set(baseX, baseY, baseZ);
    root.add(lantern);
    lanterns.push({ mesh: lantern, baseX, baseY, baseZ, idx: i });
  }

  return {
    group: root,
    update(localT, elapsed, idleScale) {
      // Fast spinning ceiling fan + suspicious creak wobble
      bladesPivot.rotation.y = elapsed * 10.5 * idleScale + localT * Math.PI * 6;
      fanGroup.rotation.z = Math.sin(elapsed * 2.7 * idleScale) * 0.06;

      // Sweeping flashlight cone across hallway doors
      const sweep = Math.sin(localT * Math.PI * 2 + elapsed * 1.15 * idleScale);
      flashlightPivot.rotation.y = -0.35 + sweep * 0.58;
      flashlightPivot.rotation.x = 0.12 + Math.cos(elapsed * 1.5 * idleScale) * 0.08;

      // Slight hero orbit of hallway group on scroll
      doorsGroup.rotation.y = (localT - 0.5) * 0.65;

      // 10 sky lanterns bobbing & drifting at staggered Z-depths
      lanterns.forEach((l) => {
        const drift = (elapsed * 0.32 * idleScale + l.idx * 0.17) % 1;
        l.mesh.position.y = l.baseY + Math.sin(elapsed * 1.2 + l.idx) * 0.35 + (drift - 0.5) * 0.8;
        l.mesh.position.x = l.baseX + Math.cos(elapsed * 0.85 + l.idx * 1.4) * 0.25;
        l.mesh.rotation.y = elapsed * 0.5 * idleScale + l.idx;
      });
    },
  };
}

// Band 6: Tiered Birthday Cake, Opening Gift Boxes & Floating Balloons
export function createBand6(materials) {
  const root = new THREE.Group();

  // 3-tier low-poly birthday cake rotating 200 deg on scroll
  const cakeGroup = new THREE.Group();
  cakeGroup.position.set(0, -0.45, 0);
  root.add(cakeGroup);

  const frostingCream = new THREE.MeshStandardMaterial({
    color: 0xf9eedb,
    roughness: 0.52,
    metalness: 0.05,
  });
  const berryFrosting = new THREE.MeshStandardMaterial({
    color: 0xc94a6a,
    roughness: 0.42,
    metalness: 0.1,
  });

  const tiers = [
    { r: 1.55, h: 0.72, y: 0, mat: frostingCream, trimMat: materials.goldMetal },
    { r: 1.12, h: 0.65, y: 0.68, mat: berryFrosting, trimMat: frostingCream },
    { r: 0.74, h: 0.58, y: 1.28, mat: frostingCream, trimMat: materials.goldMetal },
  ];

  tiers.forEach((t) => {
    const tierMesh = new THREE.Mesh(new THREE.CylinderGeometry(t.r, t.r, t.h, 18), t.mat);
    tierMesh.position.y = t.y;
    cakeGroup.add(tierMesh);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(t.r * 0.98, 0.06, 8, 22), t.trimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = t.y + t.h / 2;
    cakeGroup.add(rim);
  });

  // 5 candles + flickering flames
  const flames = [];
  const candleGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.48, 10);
  const flameGeo = new THREE.SphereGeometry(0.075, 10, 10);
  flameGeo.scale(0.8, 1.85, 0.8);
  const flameMat = new THREE.MeshBasicMaterial({ color: PALETTE.amber });

  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const r = i === 0 ? 0 : 0.44;
    const cx = Math.cos(a) * r;
    const cz = Math.sin(a) * r;

    const candle = new THREE.Mesh(candleGeo, i % 2 === 0 ? materials.goldMetal : berryFrosting);
    candle.position.set(cx, 1.8, cz);
    cakeGroup.add(candle);

    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(cx, 2.16, cz);
    cakeGroup.add(flame);
    flames.push({ mesh: flame, idx: i });
  }

  const cakeLight = new THREE.PointLight(PALETTE.amber, 2.8, 9, 1.7);
  cakeLight.position.set(0, 2.3, 0.6);
  cakeGroup.add(cakeLight);

  // 3 ribbon-wrapped gift boxes whose lids swing open on back hinges at staggered offsets
  const giftSpecs = [
    { x: -2.45, y: -1.1, z: 0.9, boxColor: 0x1d4f91, ribbonMat: materials.goldMetal, offset: 0.12 },
    { x: 2.35, y: -1.05, z: 0.7, boxColor: 0x8a2846, ribbonMat: materials.goldMetal, offset: 0.36 },
    { x: 1.95, y: -1.25, z: -1.4, boxColor: 0x197050, ribbonMat: materials.amberGlow, offset: 0.58 },
  ];

  const gifts = giftSpecs.map((spec) => {
    const gift = new THREE.Group();
    gift.position.set(spec.x, spec.y, spec.z);
    gift.rotation.y = spec.x < 0 ? 0.42 : -0.38;

    const boxMat = new THREE.MeshStandardMaterial({ color: spec.boxColor, roughness: 0.42, metalness: 0.18 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.75, 0.95), boxMat);
    gift.add(base);

    const ribA = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.76, 0.16), spec.ribbonMat);
    const ribB = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.76, 0.98), spec.ribbonMat);
    gift.add(ribA, ribB);

    // Back hinge pivot at rear top edge
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.375, -0.475);
    gift.add(lidPivot);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.18, 1.04), boxMat);
    lid.position.set(0, 0.09, 0.475);
    lidPivot.add(lid);

    const bowLoopL = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 8, 16), spec.ribbonMat);
    bowLoopL.position.set(-0.14, 0.25, 0.475);
    bowLoopL.rotation.y = 0.5;
    const bowLoopR = bowLoopL.clone();
    bowLoopR.position.x = 0.14;
    bowLoopR.rotation.y = -0.5;
    lidPivot.add(bowLoopL, bowLoopR);

    root.add(gift);
    return { mesh: gift, lidPivot, offset: spec.offset };
  });

  // Ring of glossy pastel-gold balloons tethered by curved thin tubes
  const balloonRing = new THREE.Group();
  root.add(balloonRing);

  const balloonColors = [PALETTE.gold, 0xffc68a, PALETTE.ivory, PALETTE.emerald];
  const balloonGeo = new THREE.SphereGeometry(0.45, 16, 14);
  balloonGeo.scale(0.88, 1.15, 0.88);

  const balloons = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const r = 3.15;
    const bGroup = new THREE.Group();
    bGroup.position.set(Math.cos(a) * r, 1.45 + (i % 2) * 0.55, Math.sin(a) * r * 0.85);

    const mat = new THREE.MeshPhysicalMaterial({
      color: balloonColors[i % balloonColors.length],
      roughness: 0.16,
      metalness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });
    const bulb = new THREE.Mesh(balloonGeo, mat);
    bGroup.add(bulb);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.5, 0),
      new THREE.Vector3(0.08, -1.0, 0.06),
      new THREE.Vector3(-0.07, -1.5, -0.05),
      new THREE.Vector3(0, -2.05, 0),
    ]);
    const stringMesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 12, 0.015, 6, false),
      materials.ivoryMatte
    );
    bGroup.add(stringMesh);

    balloonRing.add(bGroup);
    balloons.push({ mesh: bGroup, baseY: bGroup.position.y, idx: i });
  }

  return {
    group: root,
    update(localT, elapsed, idleScale) {
      // Rotate cake ~200 deg across Band 6
      cakeGroup.rotation.y = localT * ((Math.PI * 200) / 180) + elapsed * 0.35 * idleScale;

      flames.forEach((f) => {
        const flicker = 0.88 + Math.sin(elapsed * 14.0 + f.idx * 2.1) * 0.18;
        f.mesh.scale.set(1, flicker, 1);
      });
      cakeLight.intensity = 2.4 + Math.sin(elapsed * 11) * 0.45;

      // Gift boxes swing lids open at staggered scroll offsets
      gifts.forEach((g, idx) => {
        const openT = smoothstep(g.offset, g.offset + 0.28, localT);
        g.lidPivot.rotation.x = -openT * 1.65;
        g.mesh.position.y = (idx === 2 ? -1.25 : -1.08) + Math.sin(elapsed * 1.4 + idx) * 0.08 * idleScale;
      });

      // Balloon ring bobbing & turning in 3D
      balloonRing.rotation.y = localT * Math.PI * 1.1 + elapsed * 0.28 * idleScale;
      balloons.forEach((b) => {
        b.mesh.position.y = b.baseY + Math.sin(elapsed * 1.5 * idleScale + b.idx) * 0.26;
        b.mesh.rotation.z = Math.sin(elapsed * 1.1 + b.idx) * 0.1;
      });
    },
  };
}
