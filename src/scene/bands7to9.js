import * as THREE from 'three';
import {
  PALETTE,
  clamp01,
  smoothstep,
  createLaptopCodeTexture,
  createSodaLabelTexture,
} from './sharedAssets.js';

// Band 7: Spinning Disco Ball, Fizzy Soda Pop & Radial Fireworks (Semester End Celebration)
export function createBand7(materials) {
  const root = new THREE.Group();

  // Faceted mirror disco ball spinning 360 deg + sweeping coloured point lights
  const discoGroup = new THREE.Group();
  discoGroup.position.set(0, 1.35, -0.2);
  root.add(discoGroup);

  const discoBall = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.18, 2),
    new THREE.MeshStandardMaterial({
      color: 0xe6ecff,
      metalness: 0.96,
      roughness: 0.08,
      flatShading: true,
    })
  );
  discoGroup.add(discoBall);

  const discoCord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8),
    materials.gunmetal
  );
  discoCord.position.y = 1.8;
  discoGroup.add(discoCord);

  const sweepRig = new THREE.Group();
  discoGroup.add(sweepRig);
  const discoLightGold = new THREE.PointLight(PALETTE.gold, 4.2, 14, 1.6);
  discoLightGold.position.set(2.8, -0.4, 2.2);
  const discoLightEmerald = new THREE.PointLight(PALETTE.emerald, 4.2, 14, 1.6);
  discoLightEmerald.position.set(-2.8, -0.4, -1.8);
  sweepRig.add(discoLightGold, discoLightEmerald);

  // Tilted classic curvy FIZZ SODA bottle (LatheGeometry) launching a plastic twist cap
  const bottleGroup = new THREE.Group();
  bottleGroup.position.set(-2.15, -1.05, 0.85);
  bottleGroup.rotation.z = -0.58;
  bottleGroup.rotation.x = 0.22;
  root.add(bottleGroup);

  // Classic curvy PET soda bottle silhouette (fluted base -> waist -> flared upper -> screw collar)
  const sodaShellProfile = [
    new THREE.Vector2(0.0, -1.2),
    new THREE.Vector2(0.42, -1.2),
    new THREE.Vector2(0.5, -1.02),
    new THREE.Vector2(0.5, -0.35),
    new THREE.Vector2(0.4, -0.05),
    new THREE.Vector2(0.51, 0.35),
    new THREE.Vector2(0.46, 0.65),
    new THREE.Vector2(0.22, 1.05),
    new THREE.Vector2(0.18, 1.32),
    new THREE.Vector2(0.22, 1.36),
    new THREE.Vector2(0.17, 1.44),
    new THREE.Vector2(0.14, 1.44),
  ];
  const bottleShell = new THREE.Mesh(
    new THREE.LatheGeometry(sodaShellProfile, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0xdff6ff,
      metalness: 0.05,
      roughness: 0.1,
      transparent: true,
      opacity: 0.48,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })
  );
  bottleGroup.add(bottleShell);

  // Sparkling amber-orange soda liquid inside the clear contoured bottle
  const sodaLiquidProfile = [
    new THREE.Vector2(0.0, -1.14),
    new THREE.Vector2(0.39, -1.14),
    new THREE.Vector2(0.45, -0.98),
    new THREE.Vector2(0.45, -0.35),
    new THREE.Vector2(0.36, -0.05),
    new THREE.Vector2(0.46, 0.35),
    new THREE.Vector2(0.41, 0.62),
    new THREE.Vector2(0.24, 0.88),
    new THREE.Vector2(0.0, 0.88),
  ];
  const sodaLiquid = new THREE.Mesh(
    new THREE.LatheGeometry(sodaLiquidProfile, 22),
    new THREE.MeshStandardMaterial({
      color: 0xff7b29,
      emissive: 0xff5a1f,
      emissiveIntensity: 0.42,
      roughness: 0.22,
      metalness: 0.12,
    })
  );
  bottleGroup.add(sodaLiquid);

  // Wrap-around bright FIZZ SODA label around the middle band
  const sodaLabel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.51, 0.51, 0.62, 24, 1, true),
    new THREE.MeshStandardMaterial({
      map: createSodaLabelTexture(),
      roughness: 0.35,
      metalness: 0.15,
    })
  );
  sodaLabel.position.y = -0.62;
  sodaLabel.rotation.y = -Math.PI * 0.45;
  bottleGroup.add(sodaLabel);

  // Bright coral-red plastic twist cap popping off along 3D arc on scroll
  const capGroup = new THREE.Group();
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xff4757,
    emissive: 0x450910,
    emissiveIntensity: 0.3,
    roughness: 0.35,
    metalness: 0.1,
  });
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.22, 18), capMat);
  const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.03, 8, 18), capMat);
  capRing.rotation.x = Math.PI / 2;
  capRing.position.y = -0.09;
  capGroup.add(capTop, capRing);
  root.add(capGroup);

  // Rising sparkling soda fizz bubbles (InstancedMesh) from bottle mouth
  const bubbleCount = 85;
  const bubbleMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.062, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    bubbleCount
  );
  bubbleMesh.frustumCulled = false;
  root.add(bubbleMesh);

  const fizzColors = [
    new THREE.Color(0x9bf6ff),
    new THREE.Color(PALETTE.gold),
    new THREE.Color(PALETTE.ivory),
    new THREE.Color(0xff9f43),
  ];
  const bubbleSeeds = Array.from({ length: bubbleCount }, (_, i) => {
    bubbleMesh.setColorAt(i, fizzColors[i % fizzColors.length]);
    return {
      phase: i / bubbleCount,
      vx: (Math.random() - 0.35) * 1.45,
      vz: (Math.random() - 0.5) * 1.25,
      speed: 0.68 + Math.random() * 0.72,
      scale: 0.45 + Math.random() * 0.9,
    };
  });
  if (bubbleMesh.instanceColor) bubbleMesh.instanceColor.needsUpdate = true;

  // 3 staggered radial firework bursts using InstancedMesh spark trails
  const bursts = [
    { center: new THREE.Vector3(2.45, 1.55, 0.4), color: PALETTE.gold, offset: 0.0 },
    { center: new THREE.Vector3(-2.4, 2.05, -1.2), color: PALETTE.emerald, offset: 0.33 },
    { center: new THREE.Vector3(1.5, -0.35, -1.5), color: PALETTE.amber, offset: 0.66 },
  ];
  const sparksPerBurst = 54;
  const totalSparks = bursts.length * sparksPerBurst;
  const sparkGeo = new THREE.CylinderGeometry(0.015, 0.032, 0.45, 6);
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const fireworkInstanced = new THREE.InstancedMesh(sparkGeo, sparkMat, totalSparks);
  fireworkInstanced.frustumCulled = false;
  root.add(fireworkInstanced);

  const sparkDirs = [];
  const tempColor = new THREE.Color();
  for (let b = 0; b < bursts.length; b += 1) {
    tempColor.setHex(bursts[b].color);
    for (let s = 0; s < sparksPerBurst; s += 1) {
      const idx = b * sparksPerBurst + s;
      fireworkInstanced.setColorAt(idx, tempColor);
      const phi = Math.acos(1 - (2 * (s + 0.5)) / sparksPerBurst);
      const theta = Math.PI * (1 + Math.sqrt(5)) * s;
      sparkDirs.push(
        new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta)
        )
      );
    }
  }
  if (fireworkInstanced.instanceColor) fireworkInstanced.instanceColor.needsUpdate = true;

  const dummy = new THREE.Object3D();
  const upVec = new THREE.Vector3(0, 1, 0);
  const tempVec = new THREE.Vector3();

  return {
    group: root,
    update(localT, elapsed, idleScale) {
      // Disco ball 360° + continuous spin
      const discoAngle = localT * Math.PI * 2 + elapsed * 0.75 * idleScale;
      discoBall.rotation.y = discoAngle;
      sweepRig.rotation.y = -discoAngle * 1.4;

      // Plastic soda cap trajectory: 360° spin along 3D arc
      const arcT = clamp01(localT * 1.2);
      capGroup.position.set(
        -1.35 + arcT * 3.15,
        0.15 + Math.sin(arcT * Math.PI) * 2.1 - arcT * 0.55,
        0.95 + Math.sin(arcT * Math.PI * 0.8) * 1.4
      );
      capGroup.rotation.set(
        arcT * Math.PI * 4 + elapsed * 1.4 * idleScale,
        arcT * Math.PI * 2,
        arcT * Math.PI * 3
      );

      // Rising fizzy soda bubbles from bottle nozzle (-1.35, 0.15, 0.95)
      for (let i = 0; i < bubbleCount; i += 1) {
        const b = bubbleSeeds[i];
        const life = (b.phase + elapsed * 0.55 * b.speed * idleScale + localT * 0.6) % 1;
        dummy.position.set(
          -1.38 + b.vx * life + Math.sin(life * 7 + i) * 0.12,
          0.12 + life * 3.1,
          0.95 + b.vz * life
        );
        const s = b.scale * Math.sin(life * Math.PI);
        dummy.scale.setScalar(Math.max(0.01, s));
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        bubbleMesh.setMatrixAt(i, dummy.matrix);
      }
      bubbleMesh.instanceMatrix.needsUpdate = true;

      // Staggered radial firework bursts
      for (let b = 0; b < bursts.length; b += 1) {
        const burst = bursts[b];
        const cycle = (burst.offset + elapsed * 0.42 * idleScale + localT * 0.9) % 1;
        const radius = 0.25 + Math.pow(cycle, 0.62) * 2.15;
        const gravity = cycle * cycle * 0.75;
        const scaleLen = Math.max(0.02, (1 - cycle) * 1.25);

        for (let s = 0; s < sparksPerBurst; s += 1) {
          const idx = b * sparksPerBurst + s;
          const dir = sparkDirs[idx];
          tempVec.copy(dir).multiplyScalar(radius);
          dummy.position.set(
            burst.center.x + tempVec.x,
            burst.center.y + tempVec.y - gravity,
            burst.center.z + tempVec.z
          );
          dummy.quaternion.setFromUnitVectors(upVec, dir);
          dummy.scale.set(1, scaleLen, 1);
          dummy.updateMatrix();
          fireworkInstanced.setMatrixAt(idx, dummy.matrix);
        }
      }
      fireworkInstanced.instanceMatrix.needsUpdate = true;
    },
  };
}

// Band 8: Orbiting Laptop, Sorting Array Bars & Linked-List Chain
export function createBand8(materials) {
  const root = new THREE.Group();

  // Hinged low-poly laptop opening 110 deg on scroll while rotating 180 deg
  const laptopGroup = new THREE.Group();
  laptopGroup.position.set(0, -0.3, 0.2);
  root.add(laptopGroup);

  const laptopBase = new THREE.Mesh(
    new THREE.BoxGeometry(2.75, 0.12, 1.85),
    materials.gunmetal
  );
  laptopGroup.add(laptopBase);

  const keyboardDeck = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 1.05),
    materials.darkSlateMetal
  );
  keyboardDeck.rotation.x = -Math.PI / 2;
  keyboardDeck.position.set(0, 0.065, -0.16);
  laptopGroup.add(keyboardDeck);

  const touchpad = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, 0.52),
    new THREE.MeshStandardMaterial({ color: 0x263147, roughness: 0.3, metalness: 0.5 })
  );
  touchpad.rotation.x = -Math.PI / 2;
  touchpad.position.set(0, 0.066, 0.56);
  laptopGroup.add(touchpad);

  // Rear lid hinge
  const screenPivot = new THREE.Group();
  screenPivot.position.set(0, 0.06, -0.92);
  laptopGroup.add(screenPivot);

  const lidShell = new THREE.Mesh(
    new THREE.BoxGeometry(2.75, 0.08, 1.8),
    materials.gunmetal
  );
  lidShell.position.set(0, 0.04, 0.9);
  screenPivot.add(lidShell);

  const screenDisplay = new THREE.Mesh(
    new THREE.PlaneGeometry(2.52, 1.58),
    new THREE.MeshStandardMaterial({
      map: createLaptopCodeTexture(),
      emissive: PALETTE.emerald,
      emissiveMap: createLaptopCodeTexture(),
      emissiveIntensity: 0.72,
      roughness: 0.22,
    })
  );
  // Facing downward when closed (rotation.x = 0) so opening -110 deg faces front camera!
  screenDisplay.rotation.x = Math.PI / 2;
  screenDisplay.position.set(0, -0.005, 0.9);
  screenPivot.add(screenDisplay);

  // 8 glowing 3D array bars physically swapping & rising in height as scroll advances
  const arrayGroup = new THREE.Group();
  arrayGroup.position.set(0, -1.75, -1.2);
  root.add(arrayGroup);

  const initialOrder = [5, 2, 8, 1, 7, 3, 6, 4];
  const barGeo = new THREE.BoxGeometry(0.42, 1.0, 0.42);
  const bars = initialOrder.map((val, startIdx) => {
    const mat = new THREE.MeshStandardMaterial({
      color: PALETTE.amber,
      emissive: PALETTE.amber,
      emissiveIntensity: 0.4,
      metalness: 0.35,
      roughness: 0.25,
    });
    const bar = new THREE.Mesh(barGeo, mat);
    arrayGroup.add(bar);
    return {
      mesh: bar,
      mat,
      val,
      startIdx,
      targetIdx: val - 1, // Sorted ascending [1..8]
    };
  });

  // Curved chain of glass cube nodes linked by rotating pointer arrows
  const chainGroup = new THREE.Group();
  chainGroup.position.set(0, 1.75, -0.9);
  root.add(chainGroup);

  const nodes = [];
  const pointers = [];
  const nodeBoxGeo = new THREE.BoxGeometry(0.62, 0.62, 0.62);
  const coreGeo = new THREE.SphereGeometry(0.18, 12, 12);

  for (let i = 0; i < 5; i += 1) {
    const t = i / 4;
    const x = -2.4 + t * 4.8;
    const y = Math.sin(t * Math.PI) * 0.65;
    const z = Math.cos(t * Math.PI) * 0.5;

    const node = new THREE.Group();
    node.position.set(x, y, z);
    const glassCube = new THREE.Mesh(nodeBoxGeo, materials.darkGlass);
    const core = new THREE.Mesh(coreGeo, i % 2 === 0 ? materials.emeraldMetal : materials.goldMetal);
    node.add(glassCube, core);
    chainGroup.add(node);
    nodes.push(node);

    if (i < 4) {
      const nextT = (i + 1) / 4;
      const nx = -2.4 + nextT * 4.8;
      const ny = Math.sin(nextT * Math.PI) * 0.65;
      const nz = Math.cos(nextT * Math.PI) * 0.5;

      const p1 = new THREE.Vector3(x, y, z);
      const p2 = new THREE.Vector3(nx, ny, nz);
      const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
      const dir = new THREE.Vector3().subVectors(p2, p1).normalize();

      const arrow = new THREE.Group();
      arrow.position.copy(mid);
      arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.48, 8), materials.goldMetal);
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 10), materials.emeraldMetal);
      head.position.y = 0.28;
      arrow.add(shaft, head);
      chainGroup.add(arrow);
      pointers.push(arrow);
    }
  }

  const amberColor = new THREE.Color(PALETTE.amber);
  const emeraldColor = new THREE.Color(PALETTE.emerald);

  return {
    group: root,
    update(localT, elapsed, idleScale) {
      // Laptop opens 110 deg & rotates 180 deg across Band 8
      const openFactor = smoothstep(0.05, 0.78, localT);
      screenPivot.rotation.x = -(0.2 + openFactor * ((110 * Math.PI) / 180));
      laptopGroup.rotation.y = -Math.PI * 0.5 + localT * Math.PI + Math.sin(elapsed * 0.8) * 0.08 * idleScale;

      // Array bars physically swap horizontal X/Z positions & scale in height
      const sortT = smoothstep(0.1, 0.9, localT);
      bars.forEach((b) => {
        const curIdx = THREE.MathUtils.lerp(b.startIdx, b.targetIdx, sortT);
        const arcSwap = Math.sin(sortT * Math.PI) * (b.startIdx % 2 === 0 ? 0.55 : -0.55);
        const x = -2.45 + curIdx * 0.7;
        const h = 0.35 + b.val * 0.23 * (0.45 + 0.55 * sortT);
        b.mesh.position.set(x, h * 0.5, arcSwap);
        b.mesh.scale.y = h;
        b.mat.color.copy(amberColor).lerp(emeraldColor, sortT);
        b.mat.emissive.copy(amberColor).lerp(emeraldColor, sortT);
      });

      // Linked list chain floats & pointer arrows spin around link axis
      chainGroup.rotation.y = (localT - 0.5) * 0.95;
      nodes.forEach((n, idx) => {
        n.rotation.x = elapsed * 0.75 * idleScale + idx * 0.4;
        n.rotation.y = elapsed * 0.95 * idleScale + idx * 0.4;
      });
      pointers.forEach((p, idx) => {
        p.rotateY(0.04 * idleScale);
        const pulse = 1 + Math.sin(elapsed * 3.5 + idx) * 0.14 * idleScale;
        p.scale.set(pulse, 1, pulse);
      });
    },
  };
}

// Band 9: Glowing 3D Binary Tree & Crown Finale
export function createBand9(materials) {
  const root = new THREE.Group();

  const treeGroup = new THREE.Group();
  treeGroup.position.set(0, -0.35, 0);
  root.add(treeGroup);

  // Z-layered 3D Binary Tree: 4 levels (1 -> 2 -> 4 -> 8) = 15 nodes
  const levels = [
    [{ x: 0, y: 1.7, z: 0 }],
    [
      { x: -1.45, y: 0.6, z: 0.55 },
      { x: 1.45, y: 0.6, z: -0.55 },
    ],
    [
      { x: -2.25, y: -0.55, z: 1.05 },
      { x: -0.75, y: -0.55, z: 0.1 },
      { x: 0.75, y: -0.55, z: -0.1 },
      { x: 2.25, y: -0.55, z: -1.05 },
    ],
    [
      { x: -2.75, y: -1.7, z: 1.35 },
      { x: -1.8, y: -1.7, z: 0.75 },
      { x: -1.1, y: -1.7, z: 0.4 },
      { x: -0.35, y: -1.7, z: -0.2 },
      { x: 0.35, y: -1.7, z: 0.2 },
      { x: 1.1, y: -1.7, z: -0.4 },
      { x: 1.8, y: -1.7, z: -0.75 },
      { x: 2.75, y: -1.7, z: -1.35 },
    ],
  ];

  const nodeGeo = new THREE.SphereGeometry(0.24, 16, 16);
  const edgeGeo = new THREE.CylinderGeometry(0.032, 0.032, 1, 8);
  const up = new THREE.Vector3(0, 1, 0);

  const treeNodes = [];
  const treeEdges = [];

  levels.forEach((levelNodes, lvlIdx) => {
    levelNodes.forEach((coord, idx) => {
      const mat = new THREE.MeshStandardMaterial({
        color: 0x5c4b2c,
        emissive: PALETTE.gold,
        emissiveIntensity: 0.15,
        metalness: 0.7,
        roughness: 0.25,
      });
      const sphere = new THREE.Mesh(nodeGeo, mat);
      sphere.position.set(coord.x, coord.y, coord.z);
      treeGroup.add(sphere);
      treeNodes.push({ mesh: sphere, mat, level: lvlIdx, idx });

      if (lvlIdx > 0) {
        const parentCoord = levels[lvlIdx - 1][Math.floor(idx / 2)];
        const p1 = new THREE.Vector3(parentCoord.x, parentCoord.y, parentCoord.z);
        const p2 = new THREE.Vector3(coord.x, coord.y, coord.z);
        const len = p1.distanceTo(p2);
        const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
        const dir = new THREE.Vector3().subVectors(p2, p1).normalize();

        const edgeMat = new THREE.MeshStandardMaterial({
          color: 0x3b445c,
          emissive: PALETTE.emerald,
          emissiveIntensity: 0.1,
          metalness: 0.65,
          roughness: 0.3,
        });
        const edge = new THREE.Mesh(edgeGeo, edgeMat);
        edge.position.copy(mid);
        edge.scale.y = len;
        edge.quaternion.setFromUnitVectors(up, dir);
        treeGroup.add(edge);
        treeEdges.push({ mat: edgeMat, level: lvlIdx });
      }
    });
  });

  // Slowly spinning bevelled gold crown torus-ring floating above root node
  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, 2.48, 0);
  treeGroup.add(crownGroup);

  const crownRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.14, 14, 36),
    materials.goldMetal
  );
  crownRing.rotation.x = Math.PI / 2;
  crownGroup.add(crownRing);

  const spireGeo = new THREE.ConeGeometry(0.14, 0.48, 6);
  const jewelGeo = new THREE.OctahedronGeometry(0.1, 0);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const spire = new THREE.Mesh(spireGeo, materials.goldMetal);
    spire.position.set(Math.cos(a) * 0.74, 0.28, Math.sin(a) * 0.74);
    crownGroup.add(spire);

    const jewel = new THREE.Mesh(
      jewelGeo,
      i % 2 === 0 ? materials.emeraldMetal : materials.amberGlow
    );
    jewel.position.set(Math.cos(a) * 0.74, 0.54, Math.sin(a) * 0.74);
    crownGroup.add(jewel);
  }

  // Celebratory gold & emerald halo rings
  const haloA = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.04, 10, 64), materials.goldMetal);
  haloA.rotation.x = 1.1;
  const haloB = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.035, 10, 64), materials.emeraldMetal);
  haloB.rotation.y = 0.8;
  root.add(haloA, haloB);

  const dormantColor = new THREE.Color(0x4e4228);
  const goldColor = new THREE.Color(PALETTE.gold);
  const emeraldColor = new THREE.Color(PALETTE.emerald);

  return {
    group: root,
    update(localT, elapsed, idleScale) {
      // Rotate ~200 deg around Y as scroll reaches 1.0
      treeGroup.rotation.y = localT * ((Math.PI * 200) / 180) + elapsed * 0.28 * idleScale;

      // Level-by-level light-up from root (0) -> children (1, 2) -> leaves (3)
      const thresholds = [0.02, 0.2, 0.4, 0.6];
      treeNodes.forEach((n) => {
        const lit = smoothstep(thresholds[n.level], thresholds[n.level] + 0.16, localT);
        const targetCol = n.level === 3 ? emeraldColor : goldColor;
        n.mat.color.copy(dormantColor).lerp(targetCol, lit);
        n.mat.emissive.copy(targetCol);
        const pulse = lit > 0.1 ? 0.4 + Math.sin(elapsed * 3.4 - n.level * 0.9) * 0.3 * idleScale : 0;
        n.mat.emissiveIntensity = 0.15 + lit * (1.2 + pulse);
        const scale = 0.88 + lit * 0.3 + Math.sin(elapsed * 3.0 + n.idx) * 0.08 * lit * idleScale;
        n.mesh.scale.setScalar(scale);
      });

      treeEdges.forEach((e) => {
        const lit = smoothstep(thresholds[e.level] - 0.08, thresholds[e.level] + 0.12, localT);
        e.mat.color.copy(dormantColor).lerp(emeraldColor, lit);
        e.mat.emissiveIntensity = 0.1 + lit * 0.95;
      });

      crownGroup.rotation.y = -elapsed * 0.85 * idleScale - localT * Math.PI;
      crownGroup.position.y = 2.48 + Math.sin(elapsed * 1.9 * idleScale) * 0.12;

      haloA.rotation.z = elapsed * 0.25 * idleScale;
      haloB.rotation.x = elapsed * 0.22 * idleScale;
    },
  };
}
