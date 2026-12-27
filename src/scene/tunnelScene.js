import * as THREE from 'three';
import { PALETTE, clamp01, createSharedMaterials } from './sharedAssets.js';
import { createBand1, createBand2, createBand3 } from './bands1to3.js';
import { createBand4, createBand5, createBand6 } from './bands4to6.js';
import { createBand7, createBand8, createBand9 } from './bands7to9.js';

const TUNNEL_DEPTH = 160; // z = 0 down to z = -160

function getSpinePoint(t, target = new THREE.Vector3()) {
  const x = Math.sin(t * Math.PI * 3.0) * 3.2;
  const y = Math.cos(t * Math.PI * 2.2) * 1.15 - 0.15;
  const z = -t * TUNNEL_DEPTH;
  return target.set(x, y, z);
}

function getSpineTangentX(t) {
  return Math.cos(t * Math.PI * 3.0) * (Math.PI * 3.0) * 3.2;
}

function getBandLocalProgress(bandIndex, p) {
  if (bandIndex === 0) {
    return clamp01((p - 0.004) / 0.052);
  }
  if (bandIndex === 8) {
    return clamp01((p - 0.855) / 0.145);
  }
  const center = bandIndex / 8;
  return clamp01((p - (center - 0.075)) / 0.14);
}

// Dwell slightly at Band 1 (p = 0..0.055) so the 6 -> 7 flip completes clearly before fly-through
function getTravelProgress(p) {
  if (p <= 0.055) {
    return p * 0.14;
  }
  if (p < 0.125) {
    const u = (p - 0.055) / (0.125 - 0.055);
    const smoothU = u * u * (3 - 2 * u);
    return THREE.MathUtils.lerp(0.055 * 0.14, 0.125, smoothU);
  }
  return p;
}

export class TunnelSceneController {
  constructor(canvas) {
    this.canvas = canvas;
    this.materials = createSharedMaterials();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(PALETTE.midnight);
    this.scene.fog = new THREE.FogExp2(PALETTE.midnight, 0.032);

    this.camera = new THREE.PerspectiveCamera(
      48,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      80
    );

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;

    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.pointerTarget = { x: 0, y: 0 };
    this.pointerSmooth = { x: 0, y: 0 };

    this.setupLighting();
    this.setupPersistentTunnelField();
    this.setupBands();

    this.camPos = new THREE.Vector3();
    this.lookPos = new THREE.Vector3();
    this.moodColor = new THREE.Color(PALETTE.gold);
    this.targetMoodColor = new THREE.Color(PALETTE.gold);

    this.bandMoodHex = [
      PALETTE.gold,
      PALETTE.crimson,
      PALETTE.gold,
      PALETTE.violet,
      PALETTE.violet,
      PALETTE.amber,
      PALETTE.emerald,
      PALETTE.emerald,
      PALETTE.gold,
    ];
  }

  setupLighting() {
    const hemi = new THREE.HemisphereLight(0xbcd0ff, 0x090d1c, 1.25);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe7b8, 1.75);
    keyLight.position.set(6, 10, 8);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7c6cff, 0.72);
    rimLight.position.set(-7, -4, -6);
    this.scene.add(rimLight);

    this.travelLight = new THREE.PointLight(PALETTE.gold, 3.2, 28, 1.4);
    this.scene.add(this.travelLight);
  }

  setupPersistentTunnelField() {
    // 1. Twinkling InstancedMesh stars across z = +18 down to z = -178
    this.starCount = 720;
    const starGeo = new THREE.OctahedronGeometry(0.075, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.starsMesh = new THREE.InstancedMesh(starGeo, starMat, this.starCount);
    this.starsMesh.frustumCulled = false;

    const starPalette = [
      new THREE.Color(PALETTE.ivory),
      new THREE.Color(PALETTE.gold),
      new THREE.Color(PALETTE.amber),
      new THREE.Color(PALETTE.violet),
      new THREE.Color(PALETTE.emerald),
    ];

    this.starData = [];
    const dummy = new THREE.Object3D();
    const spine = new THREE.Vector3();

    for (let i = 0; i < this.starCount; i += 1) {
      const z = 18 - (i / this.starCount) * 196;
      const t = -z / TUNNEL_DEPTH;
      getSpinePoint(t, spine);

      const angle = Math.random() * Math.PI * 2;
      const radius = 5.4 + Math.random() * 14.5;
      const x = spine.x + Math.cos(angle) * radius;
      const y = spine.y + Math.sin(angle) * radius * 0.85;

      dummy.position.set(x, y, z);
      const baseScale = 0.55 + Math.random() * 1.15;
      dummy.scale.setScalar(baseScale);
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
      dummy.updateMatrix();

      this.starsMesh.setMatrixAt(i, dummy.matrix);
      this.starsMesh.setColorAt(i, starPalette[i % starPalette.length]);

      this.starData.push({
        x,
        y,
        z,
        baseScale,
        phase: Math.random() * Math.PI * 2,
        speed: 1.5 + Math.random() * 2.8,
      });
    }
    this.starsMesh.instanceMatrix.needsUpdate = true;
    if (this.starsMesh.instanceColor) this.starsMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.starsMesh);

    // 2. Rotating polyhedral confetti shards spanning the whole Z tunnel
    this.confettiCount = 260;
    const confettiGeo = new THREE.OctahedronGeometry(0.11, 0);
    confettiGeo.scale(1.0, 1.5, 0.18);
    const confettiMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.28,
      metalness: 0.65,
    });
    this.confettiMesh = new THREE.InstancedMesh(confettiGeo, confettiMat, this.confettiCount);
    this.confettiMesh.frustumCulled = false;

    this.confettiData = [];
    for (let i = 0; i < this.confettiCount; i += 1) {
      const z = 14 - (i / this.confettiCount) * 188;
      const t = -z / TUNNEL_DEPTH;
      getSpinePoint(t, spine);

      const angle = Math.random() * Math.PI * 2;
      const radius = 3.2 + Math.random() * 8.5;
      const x = spine.x + Math.cos(angle) * radius;
      const y = spine.y + Math.sin(angle) * radius * 0.8;

      this.confettiMesh.setColorAt(i, starPalette[(i + 1) % starPalette.length]);
      this.confettiData.push({
        x,
        y,
        z,
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        sx: (Math.random() - 0.5) * 1.8,
        sy: (Math.random() - 0.5) * 1.8,
        phase: Math.random() * Math.PI * 2,
      });
    }
    if (this.confettiMesh.instanceColor) this.confettiMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.confettiMesh);

    // 3. Orbiting mini torus rings framing corridors between bands
    this.tunnelRings = [];
    const ringGeo = new THREE.TorusGeometry(5.6, 0.025, 8, 52);
    const ringMats = [
      this.materials.goldMetal,
      this.materials.violetAccent,
      this.materials.emeraldMetal,
    ];
    for (let i = 0; i < 24; i += 1) {
      const t = ((i + 0.5) / 24) * 1.04 - 0.02;
      getSpinePoint(t, spine);
      const ring = new THREE.Mesh(ringGeo, ringMats[i % ringMats.length]);
      ring.position.copy(spine);
      ring.rotation.set(Math.sin(i) * 0.18, Math.cos(i) * 0.18, i * 0.4);
      this.scene.add(ring);
      this.tunnelRings.push({ mesh: ring, idx: i });
    }
  }

  setupBands() {
    const creators = [
      createBand1,
      createBand2,
      createBand3,
      createBand4,
      createBand5,
      createBand6,
      createBand7,
      createBand8,
      createBand9,
    ];

    this.bands = creators.map((createFn, index) => {
      const band = createFn(this.materials);
      const t = index / 8;
      getSpinePoint(t, band.group.position);
      this.scene.add(band.group);
      // Initial pose so first render frame is clean even for culled bands
      band.update(0, 0, 1);
      return band;
    });
  }

  setPointerNormalized(nx, ny) {
    this.pointerTarget.x = Math.max(-1, Math.min(1, nx));
    this.pointerTarget.y = Math.max(-1, Math.min(1, ny));
  }

  setReducedMotion(enabled) {
    this.reducedMotion = Boolean(enabled);
  }

  resize(width, height) {
    const safeH = Math.max(1, height);
    this.camera.aspect = width / safeH;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(width, safeH, false);
  }

  render(smoothProgress, elapsed) {
    const idleScale = this.reducedMotion ? 0.06 : 1.0;
    const parallaxScale = this.reducedMotion ? 0.25 : 1.0;

    this.pointerSmooth.x += (this.pointerTarget.x - this.pointerSmooth.x) * 0.08;
    this.pointerSmooth.y += (this.pointerTarget.y - this.pointerSmooth.y) * 0.08;

    const travelT = getTravelProgress(smoothProgress);
    const width = window.innerWidth;
    const isDesktop = width >= 900;
    const camDistance = isDesktop ? 11.8 : 15.2;
    const camT = travelT - camDistance / TUNNEL_DEPTH;

    getSpinePoint(camT, this.camPos);
    getSpinePoint(travelT, this.lookPos);

    // Responsive screen framing offset so 3D scenes stay clear of overlay text
    const desktopShiftX = isDesktop ? (width >= 1100 ? -2.45 : -2.1) : 0;
    const mobileShiftY = isDesktop ? 0.1 : -1.95;

    this.camera.position.set(
      this.camPos.x + this.pointerSmooth.x * 0.72 * parallaxScale,
      this.camPos.y + this.pointerSmooth.y * 0.48 * parallaxScale,
      camDistance - travelT * TUNNEL_DEPTH
    );

    this.camera.lookAt(
      this.lookPos.x + desktopShiftX,
      this.lookPos.y + mobileShiftY,
      -travelT * TUNNEL_DEPTH
    );

    // Curved banking along X turns
    const tangentX = getSpineTangentX(travelT);
    const bankAngle = -tangentX * 0.0026;
    this.camera.rotateZ(bankAngle + this.pointerSmooth.x * -0.025 * parallaxScale);

    // Dynamic mood light ahead of camera
    const bandFloat = travelT * 8;
    const nearestBand = Math.min(8, Math.max(0, Math.round(bandFloat)));
    this.targetMoodColor.setHex(this.bandMoodHex[nearestBand]);
    this.moodColor.lerp(this.targetMoodColor, 0.08);
    this.travelLight.color.copy(this.moodColor);
    this.travelLight.position.set(
      this.lookPos.x,
      this.lookPos.y + 1.8,
      -travelT * TUNNEL_DEPTH + 4.5
    );

    // Animate twinkling stars
    const dummy = this._dummy || (this._dummy = new THREE.Object3D());
    for (let i = 0; i < this.starCount; i += 1) {
      const s = this.starData[i];
      const twinkle = 0.65 + 0.5 * Math.sin(elapsed * s.speed * idleScale + s.phase);
      dummy.position.set(s.x, s.y, s.z);
      dummy.scale.setScalar(s.baseScale * twinkle);
      dummy.rotation.set(s.phase, elapsed * 0.25 * idleScale + s.phase, 0);
      dummy.updateMatrix();
      this.starsMesh.setMatrixAt(i, dummy.matrix);
    }
    this.starsMesh.instanceMatrix.needsUpdate = true;

    // Animate rotating polyhedral confetti shards
    for (let i = 0; i < this.confettiCount; i += 1) {
      const c = this.confettiData[i];
      dummy.position.set(
        c.x + Math.sin(elapsed * 0.55 * idleScale + c.phase) * 0.35,
        c.y + Math.cos(elapsed * 0.48 * idleScale + c.phase) * 0.35,
        c.z
      );
      dummy.rotation.set(
        c.rx + elapsed * c.sx * idleScale,
        c.ry + elapsed * c.sy * idleScale,
        c.phase + elapsed * 0.4 * idleScale
      );
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      this.confettiMesh.setMatrixAt(i, dummy.matrix);
    }
    this.confettiMesh.instanceMatrix.needsUpdate = true;

    // Orbiting mini tunnel torus rings
    for (let i = 0; i < this.tunnelRings.length; i += 1) {
      const r = this.tunnelRings[i];
      r.mesh.rotation.z = r.idx * 0.4 + elapsed * 0.16 * (r.idx % 2 === 0 ? 1 : -1) * idleScale;
    }

    // Performance Guardrail: only tick full per-frame updates on bands within ±1.5 band widths
    for (let i = 0; i < this.bands.length; i += 1) {
      const dist = Math.abs(i - bandFloat);
      const band = this.bands[i];
      band.group.visible = dist <= 1.65;
      if (dist <= 1.5) {
        const localT = getBandLocalProgress(i, smoothProgress);
        band.update(localT, elapsed, idleScale);
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}
