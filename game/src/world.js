// world.js — Three.js scene for EMBERLINE 12 "Clear Run"
// A golden-hour valley: lake, town, ridge, fire, smoke, fire-base water strip.
// Written fresh for v12. No code copied from any prior variant.
import * as THREE from '../vendor/three.module.min.js';

export function createWorld() {
  const scene = new THREE.Scene();
  // Golden-hour sky: warm horizon, deep blue top. Fog for depth.
  scene.background = new THREE.Color(0x2a1e33);
  scene.fog = new THREE.Fog(0x8a5a3a, 400, 2600);

  // ---- Lights: low warm sun + cool ambient fill ----
  const sun = new THREE.DirectionalLight(0xffb36b, 2.4);
  sun.position.set(-600, 220, -400);
  scene.add(sun);
  const hemi = new THREE.HemisphereLight(0x9a7bb8, 0x3a2418, 0.9);
  scene.add(hemi);
  const fill = new THREE.DirectionalLight(0x6b7bb8, 0.5);
  fill.position.set(500, 300, 600);
  scene.add(fill);

  // ---- Ground: a big valley floor with gentle hills ----
  const groundGeo = new THREE.PlaneGeometry(4000, 4000, 96, 96);
  groundGeo.rotateX(-Math.PI / 2);
  const pos = groundGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    // Valley floor near center, hills rising to the edges (ridge to the north).
    let h = 0;
    const r = Math.sqrt(x * x + z * z);
    h += Math.max(0, (r - 900) / 900) * 120;          // rim hills
    h += Math.max(0, (-z - 900) / 700) * 180;         // north ridge (Ridge Line)
    h += 14 * Math.sin(x * 0.004) * Math.cos(z * 0.003); // rolling undulation
    // Flatten the lake basin and the fire-base strip area.
    const dLake = Math.hypot(x - 150, z - 1500);
    if (dLake < 420) h = THREE.MathUtils.lerp(h, -16, Math.max(0, 1 - dLake / 420));
    const dStrip = Math.hypot(x + 400, z + 500);
    if (dStrip < 300) h = THREE.MathUtils.lerp(h, -4, Math.max(0, 1 - dStrip / 300));
    pos.setY(i, h);
  }
  groundGeo.computeVertexNormals();
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x5a4a28, roughness: 1, metalness: 0 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  scene.add(ground);

  // ---- Bluebird Lake (scoop + divert target) ----
  const lakeGeo = new THREE.CircleGeometry(380, 48);
  lakeGeo.rotateX(-Math.PI / 2);
  const lakeMat = new THREE.MeshStandardMaterial({ color: 0x2a6a8a, roughness: 0.25, metalness: 0.35 });
  const lake = new THREE.Mesh(lakeGeo, lakeMat);
  lake.position.set(150, -14, 1500);
  scene.add(lake);
  // Lake buoys (scoop lane markers).
  const buoyMat = new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0x881100, roughness: 0.5 });
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(4, 12, 10), buoyMat);
    b.position.set(150 + (i - 2.5) * 70, -12, 1500 - 180);
    scene.add(b);
  }

  // ---- Fire Base water strip (landing target) + buoys ----
  const stripGeo = new THREE.PlaneGeometry(90, 700);
  stripGeo.rotateX(-Math.PI / 2);
  const stripMat = new THREE.MeshStandardMaterial({ color: 0x1a4a66, roughness: 0.2, metalness: 0.4 });
  const strip = new THREE.Mesh(stripGeo, stripMat);
  strip.position.set(-400, -2, -500);
  scene.add(strip);
  for (let i = 0; i < 8; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(3.5, 12, 10), buoyMat);
    b.position.set(-400 + (i % 2 === 0 ? -48 : 48), -1, -500 + (i - 3.5) * 90);
    scene.add(b);
  }

  // ---- Town (Town Edge) — boxes with lit windows ----
  const town = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x8a7a62, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x5a3a28, roughness: 0.9 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0xffc46b, emissive: 0xff9a2a, emissiveIntensity: 1.2 });
  for (let i = 0; i < 26; i++) {
    const w = 14 + Math.random() * 18, d = 12 + Math.random() * 14, h = 10 + Math.random() * 22;
    const bx = -260 + (i % 6) * 55 + (Math.random() - 0.5) * 20;
    const bz = -180 + Math.floor(i / 6) * 48 + (Math.random() - 0.5) * 16;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    b.position.set(bx, h / 2, bz);
    town.add(b);
    const r = new THREE.Mesh(new THREE.BoxGeometry(w + 2, 2, d + 2), roofMat);
    r.position.set(bx, h + 1, bz);
    town.add(r);
    // A lit window strip on the front face.
    const win = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.6, 2.5), winMat);
    win.position.set(bx, h * 0.55, bz + d / 2 + 0.1);
    town.add(win);
  }
  scene.add(town);

  // ---- Ridge Line (north) — dark ridge + pines ----
  const ridge = new THREE.Group();
  const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x2a3a24, roughness: 1 });
  for (let i = 0; i < 10; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(120 + Math.random() * 80, 160 + Math.random() * 120, 7), ridgeMat);
    cone.position.set(-900 + i * 200, 60, -1300 + (Math.random() - 0.5) * 200);
    ridge.add(cone);
  }
  // Pines (simple cones) scattered on the ridge and valley.
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x1e3a1e, roughness: 1 });
  for (let i = 0; i < 60; i++) {
    const px = -1400 + Math.random() * 2400;
    const pz = -1600 + Math.random() * 2200;
    if (Math.hypot(px - 150, pz - 1500) < 450) continue; // keep the lake clear
    if (Math.hypot(px + 400, pz + 500) < 320) continue;  // keep the strip clear
    const p = new THREE.Mesh(new THREE.ConeGeometry(6 + Math.random() * 5, 22 + Math.random() * 18, 6), pineMat);
    const gy = groundHeight(px, pz);
    p.position.set(px, gy + 12, pz);
    ridge.add(p);
  }
  scene.add(ridge);

  // ---- Fire: glowing patches + smoke columns (Town Edge + Ridge Line) ----
  const fireMat = new THREE.MeshStandardMaterial({ color: 0xff5a00, emissive: 0xff4400, emissiveIntensity: 2.2 });
  const charMat = new THREE.MeshStandardMaterial({ color: 0x1a0f08, roughness: 1 });
  const fireSpots = [
    { x: -200, z: -180, r: 90 },   // Town Edge fire
    { x: -500, z: -1100, r: 120 }, // Ridge Line fire
  ];
  const fires = [];
  for (const f of fireSpots) {
    const patch = new THREE.Mesh(new THREE.CircleGeometry(f.r, 24), charMat);
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(f.x, groundHeight(f.x, f.z) + 0.5, f.z);
    scene.add(patch);
    for (let i = 0; i < 7; i++) {
      const fl = new THREE.Mesh(new THREE.ConeGeometry(6 + Math.random() * 8, 22 + Math.random() * 26, 6), fireMat);
      fl.position.set(f.x + (Math.random() - 0.5) * f.r * 1.2, groundHeight(f.x, f.z) + 12, f.z + (Math.random() - 0.5) * f.r * 1.2);
      scene.add(fl);
      fires.push(fl);
    }
  }
  // Smoke columns (large soft dark spheres, semi-transparent).
  const smokeMat = new THREE.MeshStandardMaterial({ color: 0x3a2a22, transparent: true, opacity: 0.55, roughness: 1 });
  const smokes = [];
  for (const f of fireSpots) {
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(28 + i * 10, 10, 8), smokeMat);
      s.position.set(f.x + (Math.random() - 0.5) * 40, 90 + i * 55, f.z + (Math.random() - 0.5) * 40);
      scene.add(s);
      smokes.push(s);
    }
  }

  // ---- Gold drop ring (target ring over Town Edge) ----
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffc400, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(38, 46, 40), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(-200, groundHeight(-200, -180) + 26, -180);
  scene.add(ring);

  // ---- Pine Hollow (evac site) — cabins + helipad-ish clearing ----
  const hollow = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(12, 7, 10), wallMat);
    c.position.set(-700 + i * 22, 3.5, 300 + (i % 2) * 18);
    hollow.add(c);
  }
  scene.add(hollow);

  return { scene, fires, smokes, ring, groundHeight };
}

// Ground height function (mirrors the displacement used in createWorld).
export function groundHeight(x, z) {
  const r = Math.sqrt(x * x + z * z);
  let h = 0;
  h += Math.max(0, (r - 900) / 900) * 120;
  h += Math.max(0, (-z - 900) / 700) * 180;
  h += 14 * Math.sin(x * 0.004) * Math.cos(z * 0.003);
  const dLake = Math.hypot(x - 150, z - 1500);
  if (dLake < 420) h = THREE.MathUtils.lerp(h, -16, Math.max(0, 1 - dLake / 420));
  const dStrip = Math.hypot(x + 400, z + 500);
  if (dStrip < 300) h = THREE.MathUtils.lerp(h, -4, Math.max(0, 1 - dStrip / 300));
  return h;
}
