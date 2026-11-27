// aircraft.js — EMBERLINE 12 tanker, built from Three.js primitives.
// Twin-prop water bomber with floats, scorched right engine, EMBERLINE livery.
// Written fresh for v12. No code copied from any prior variant.
import * as THREE from '../vendor/three.module.min.js';

export function createAircraft() {
  const g = new THREE.Group();

  const red = new THREE.MeshStandardMaterial({ color: 0xc22a1a, roughness: 0.55, metalness: 0.25 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.6, metalness: 0.15 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.7, metalness: 0.3 });
  const scorched = new THREE.MeshStandardMaterial({ color: 0x1a1210, roughness: 0.95, metalness: 0.1 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x2a4a66, roughness: 0.15, metalness: 0.6 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc400, emissive: 0x664400, roughness: 0.5 });

  // Fuselage: a long tapered body (cylinder + nose cone).
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.6, 16, 12), white);
  fus.rotation.x = Math.PI / 2;
  g.add(fus);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4, 12), red);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 10;
  g.add(nose);
  // Belly stripe (red) so the livery reads from below/side.
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 15), red);
  stripe.position.set(0, -1.9, 0);
  g.add(stripe);

  // Cockpit canopy (glass) on top, forward.
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.7, 12, 10), glass);
  canopy.scale.set(1, 0.75, 1.6);
  canopy.position.set(0, 1.6, 5.5);
  g.add(canopy);

  // Main wing: long, slightly swept, red tips.
  const wing = new THREE.Mesh(new THREE.BoxGeometry(30, 0.5, 4.2), white);
  wing.position.set(0, 0.4, 1.5);
  g.add(wing);
  for (const s of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.55, 4.2), red);
    tip.position.set(s * 14.2, 0.4, 1.5);
    g.add(tip);
    // Drooped left flap (damage/flap detail) — left side slightly down.
    if (s === -1) {
      const flap = new THREE.Mesh(new THREE.BoxGeometry(3, 0.3, 1.6), dark);
      flap.position.set(-12, 0.1, 3.4);
      flap.rotation.x = 0.35;
      g.add(flap);
    }
  }

  // Tail: horizontal stabilizer + vertical fin.
  const stab = new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 2.6), white);
  stab.position.set(0, 0.5, -7.5);
  g.add(stab);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.5, 3.2), red);
  fin.position.set(0, 2.2, -7.8);
  g.add(fin);

  // Engine nacelles (twin props) on the wing.
  const props = [];
  for (const s of [-1, 1]) {
    const nac = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.3, 4.5, 10),
      s === 1 ? scorched : dark // right engine scorched (74% damage)
    );
    nac.rotation.x = Math.PI / 2;
    nac.position.set(s * 6.5, 0.2, 2.2);
    g.add(nac);
    // Propeller: hub + 3 blades, spins.
    const prop = new THREE.Group();
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), dark);
    prop.add(hub);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.2, 0.12), dark);
      blade.position.y = 0;
      const holder = new THREE.Group();
      holder.rotation.z = (b / 3) * Math.PI * 2;
      holder.add(blade);
      blade.position.y = 2.6;
      prop.add(holder);
    }
    prop.position.set(s * 6.5, 0.2, 4.8);
    g.add(prop);
    props.push(prop);
    // Gold "EMBERLINE 12" cheatline on the nacelle (small gold band).
    const band = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.12, 8, 20), gold);
    band.position.set(s * 6.5, 0.2, 3.6);
    g.add(band);
  }

  // Floats (water landing) — two pontoons under the fuselage.
  for (const s of [-1, 1]) {
    const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.7, 9, 10), white);
    fl.rotation.x = Math.PI / 2;
    fl.position.set(s * 3.2, -2.6, 1);
    g.add(fl);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.6, 0.3), dark);
    strut.position.set(s * 3.2, -1.6, 1);
    g.add(strut);
  }

  // Navigation lights (small emissive spheres).
  const navL = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff0000, emissiveIntensity: 2 }));
  navL.position.set(-15.2, 0.4, 1.5);
  g.add(navL);
  const navR = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0x22ff22, emissive: 0x00ff00, emissiveIntensity: 2 }));
  navR.position.set(15.2, 0.4, 1.5);
  g.add(navR);

  // Scale the whole aircraft so it reads LARGE in the chase view.
  g.scale.setScalar(1.6);
  return { group: g, props };
}

// Spin the propellers (call every frame with dt).
export function spinProps(aircraft, dt, throttle) {
  const speed = 8 + throttle * 30;
  for (const p of aircraft.props) p.rotation.z += speed * dt;
}
