// shots.js — Camera setups for the 4 shots of EMBERLINE 12.
// The cover rule: the tanker must DOMINATE the frame (≥1/2 of it).
// The camera sits close behind and above the aircraft, looking down the
// glidepath at the strip, so the plane is huge and the world fills the rest.
// Written fresh for v12. No code copied from any prior variant.
import * as THREE from '../vendor/three.module.min.js';

// Place the aircraft group from a flight snapshot.
export function poseAircraft(aircraft, s) {
  const g = aircraft.group;
  g.position.set(s.x, s.alt, s.z);
  const hdgRad = s.hdg * Math.PI / 180;
  g.rotation.order = 'YXZ';
  g.rotation.y = Math.PI - hdgRad;            // nose along heading (0 = -z)
  g.rotation.x = (s.pitch || 0) * Math.PI / 180;
  g.rotation.z = -(s.bank || 0) * Math.PI / 180;
  g.visible = true;
}

// COVER: chase camera, close behind and above, aircraft HUGE in the frame.
// The strip + buoys + town + fire are ahead, the world fills the frame.
export function setupCover(camera, aircraft, s) {
  poseAircraft(aircraft, s);
  const hdgRad = s.hdg * Math.PI / 180;
  const fx = Math.sin(hdgRad), fz = -Math.cos(hdgRad); // forward
  // Camera ~52 m behind, ~16 m above the aircraft, looking ~90 m ahead.
  camera.position.set(s.x - fx * 52, s.alt + 16, s.z - fz * 52);
  camera.lookAt(s.x + fx * 90, s.alt - 4, s.z + fz * 90);
  camera.fov = 55;
  camera.updateProjectionMatrix();
}

// COCKPIT: first-person from the nose, looking down the glidepath.
// The aircraft exterior is hidden (from inside you don't see your own airframe).
export function setupCockpit(camera, aircraft, s) {
  aircraft.group.visible = false;
  const hdgRad = s.hdg * Math.PI / 180;
  const fx = Math.sin(hdgRad), fz = -Math.cos(hdgRad);
  camera.position.set(s.x + fx * 4, s.alt + 2.5, s.z + fz * 4);
  camera.lookAt(s.x + fx * 300, s.alt - 18, s.z + fz * 300);
  camera.fov = 62;
  camera.updateProjectionMatrix();
}

// BOARD / TITLE: a wide, slightly elevated view of the valley (the DOM
// overlay carries the board/title content; the 3D scene is the backdrop).
export function setupWide(camera, aircraft, s) {
  poseAircraft(aircraft, s);
  const hdgRad = s.hdg * Math.PI / 180;
  const fx = Math.sin(hdgRad), fz = -Math.cos(hdgRad);
  camera.position.set(s.x - fx * 120, s.alt + 55, s.z - fz * 120);
  camera.lookAt(s.x + fx * 60, s.alt, s.z + fz * 60);
  camera.fov = 50;
  camera.updateProjectionMatrix();
}
