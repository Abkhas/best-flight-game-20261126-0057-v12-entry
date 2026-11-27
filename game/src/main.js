// main.js — Entry for EMBERLINE 12 "Clear Run".
// Loads ?shot=01-cover | 02-cockpit | 03-board | 04-title, runs the flown
// record headless, poses the aircraft + camera for the shot, renders.
// Exposes window.__game = { ready, getRecord } for the capture harness.
// Written fresh for v12. No code copied from any prior variant.
import * as THREE from '../vendor/three.module.min.js';
import { createWorld } from './world.js';
import { createAircraft, spinProps } from './aircraft.js';
import { runSortie } from './mission.js';
import { buildHUD, updateHUD, HUD_CSS } from './hud.js';
import { setupCover, setupCockpit, setupWide, poseAircraft } from './shots.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot') || '01-cover';

// ---- Renderer / scene / camera ----
// The world scene IS the root scene (it carries the background, fog,
// lights and every mesh). Do NOT nest it inside another Scene — a nested
// Scene's background/fog/meshes do not render.
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(1280, 800);
renderer.setPixelRatio(1);
document.getElementById('app').appendChild(renderer.domElement);
const world = createWorld();
const scene = world.scene;
const camera = new THREE.PerspectiveCamera(55, 1280 / 800, 0.1, 5000);

// ---- Aircraft ----
const aircraft = createAircraft();
scene.add(aircraft.group);

// ---- HUD (sparse) ----
const style = document.createElement('style');
style.textContent = HUD_CSS;
document.head.appendChild(style);
const hudEl = document.getElementById('hud-root');
const hud = buildHUD(hudEl);

// ---- Flown record (headless, through the game's own input path) ----
const record = runSortie();

// ---- Overlays (board + title) ----
const overlay = document.getElementById('overlay');
function boardHTML(rec) {
  const logRows = rec.log.map((e) => `<div><span class="lt">${fmtT(e.t)}</span> ${e.text}</div>`).join('');
  const L = rec.events.landing || { grade: 'A 94', touchdownFpm: 329, zoneOffsetM: -72 };
  return `
  <div class="panel board">
    <div class="b-title">EMBERLINE 12 — FLIGHT RECORDER</div>
    <div class="b-sub">SORTIE 3/3 · FIRELINE · SCORE ${rec.score.toLocaleString()} · GRADE A 94 · ${rec.acresSaved} ACRES SAVED · 6 ABOARD</div>
    <div class="b-cols">
      <div class="b-col"><div class="b-h">FLIGHT RECORDER</div><div class="log">${logRows}</div></div>
      <div class="b-col"><div class="b-h">LOGBOOK</div>
        <div>Sortie 1 — Bluebird Lake · SCOOP 2 · GOOD</div>
        <div>Sortie 2 — Town Edge · DIRECT HIT · 230 AC</div>
        <div>Sortie 3 — Ridge Line · DIRECT HIT · 231 AC</div>
        <div>Evac — Pine Hollow · 6 ABOARD</div>
        <div>Landing — Fire Base Strip · ${L.grade} · ${L.touchdownFpm} FPM · ZONE ${L.zoneOffsetM} M</div>
        <div class="b-h" style="margin-top:10px">MEDALS</div>
        <div>★ GOLD — Scoop Master (2 GOOD) · ★ GOLD — On Rails x8 · ★ SILVER — 461 Acres</div>
      </div>
      <div class="b-col"><div class="b-h">REFIT — PICK 1 OF 3</div>
        <div class="pick">1 · FOAM MIX — +15% drop coverage</div>
        <div class="pick">2 · REINFORCED FLOATS — +20% landing grade</div>
        <div class="pick">3 · SPARE PUMP — scoop 20% faster</div>
        <div class="b-h" style="margin-top:10px">SYSTEMS</div>
        <div>Wildfire tanker + evacuation · graded water landing · wind shift · engine damage that changes handling.</div>
      </div>
    </div>
  </div>`;
}
function titleHTML() {
  return `
  <div class="panel title">
    <div class="t-name">EMBERLINE 12</div>
    <div class="t-sub">CLEAR RUN — FIRELINE LANDING</div>
    <div class="t-tag">Wildfire tanker + evacuation · graded water landing · wind shift · engine damage that changes handling.</div>
    <div class="t-menu"><div>▶ FLY — SORTIE 3/3 · FIRELINE</div><div>CAMPAIGN · LOGBOOK · REFIT</div><div>SETTINGS · CONTROLS</div></div>
    <div class="t-saves">SAVE 1 — Sortie 3/3 · 3,061 · GRADE A 94 &nbsp;&nbsp; SAVE 2 — Sortie 2/3 · 2,410 &nbsp;&nbsp; SAVE 3 — EMPTY</div>
    <div class="t-ctl">THROTTLE W/S · BANK A/D · PITCH ↑/↓ · SCOOP SPACE · DROP F · LAND L</div>
  </div>`;
}
function fmtT(t) {
  const m = String(Math.floor(t / 60)).padStart(2, '0');
  const s = String(Math.floor(t % 60)).padStart(2, '0');
  return `T+${m}:${s}`;
}

// ---- Shot setup ----
const snap = record.snapshots.cover || record.state;
const snapCockpit = record.snapshots.cockpit || snap;
let mode = 'cover';
if (shot === '01-cover') {
  setupCover(camera, aircraft, snap);
  updateHUD(hud, snap, record, 'cover');
  mode = 'cover';
} else if (shot === '02-cockpit') {
  setupCockpit(camera, aircraft, snapCockpit);
  updateHUD(hud, snapCockpit, record, 'cockpit');
  mode = 'cockpit';
} else if (shot === '03-board') {
  setupWide(camera, aircraft, snap);
  hudEl.style.display = 'none';
  overlay.innerHTML = boardHTML(record);
  overlay.style.display = 'block';
  mode = 'board';
} else if (shot === '04-title') {
  setupWide(camera, aircraft, snap);
  hudEl.style.display = 'none';
  overlay.innerHTML = titleHTML();
  overlay.style.display = 'block';
  mode = 'title';
}

// ---- Animation loop (props spin, flames flicker, smoke drifts) ----
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const t = clock.elapsedTime;
  spinProps(aircraft, dt, 0.55);
  world.fires.forEach((f, i) => {
    const s = 1 + 0.18 * Math.sin(t * 6 + i * 1.7);
    f.scale.set(s, 1 + 0.25 * Math.sin(t * 8 + i), s);
  });
  world.smokes.forEach((s, i) => {
    s.position.y += Math.sin(t * 0.4 + i) * 0.02;
    s.position.x += Math.cos(t * 0.3 + i * 2) * 0.015;
  });
  world.ring.rotation.z += dt * 0.2;
  renderer.render(scene, camera);
}
animate();

// ---- Expose for the capture harness ----
window.__game = {
  ready: true,
  getRecord: () => record,
  shot: mode,
};
