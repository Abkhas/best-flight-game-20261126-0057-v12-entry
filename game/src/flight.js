// flight.js — Flight model for EMBERLINE 12.
// Waypoint-driven autopilot + a real flight model: bank/pitch/throttle,
// wind, engine damage (asymmetric thrust → yaw/roll, crab to hold),
// and a graded water landing (glidepath, flare, touchdown zone, roll-out).
// Written fresh for v12. No code copied from any prior variant.
import { groundHeight } from './world.js';

// Waypoints for the scripted sortie (x, z, alt target, speed target, label).
// The autopilot steers the aircraft through these; events fire at waypoints.
export const WAYPOINTS = [
  { x: 0, z: 0, alt: 60, spd: 95, label: 'ROTATE' },            // Tanker Base 7
  { x: 150, z: 1500, alt: 24, spd: 90, label: 'SCOOP 1' },      // Bluebird Lake
  { x: -200, z: -180, alt: 110, spd: 110, label: 'DROP 1' },    // Town Edge
  { x: 150, z: 1500, alt: 24, spd: 90, label: 'SCOOP 2' },      // Bluebird Lake
  { x: -500, z: -1100, alt: 130, spd: 105, label: 'DROP 2' },   // Ridge Line
  { x: -700, z: 300, alt: 12, spd: 60, label: 'EVAC' },         // Pine Hollow
  { x: -700, z: 300, alt: 80, spd: 100, label: 'CLIMB OUT' },   // Rolling
  { x: -400, z: 300, alt: 50, spd: 70, label: 'FINAL' },       // Turning final (long leg)
  { x: -400, z: -572, alt: -5, spd: 62, label: 'TOUCHDOWN' },    // Fire Base strip (descend through)
];

export function createFlight() {
  return {
    x: 0, z: 0, alt: 8, hdg: 0, speedKt: 0, bank: 0, pitch: 0,
    vsFpm: 0, throttle: 0.5, fuelPct: 100, waterL: 0, t: 0,
    enginePct: 100, heatPct: 30, windHdg: 240, windKt: 18,
    aglFt: 0, crabDeg: 0, ailTrim: 0,
    // Landing state
    onGlide: false, flareFt: 30, touchdownFpm: 0, zoneOffsetM: 0,
    touchdownCrab: 0, onRails: 0, rollOutM: 0, landed: false, touched: false,
    // Quality streak (graded control)
    railsStreak: 0,
  };
}

// One simulation step (dt seconds). `cmd` = { bankTarget, pitchTarget, throttle }.
// Returns nothing; mutates `f`. Uses a simple but real flight model.
export function stepFlight(f, cmd, dt) {
  f.t += dt;
  // Fuel burn: ~0.143%/s at cruise throttle → 23% (BINGO) at the cover (t=539).
  f.fuelPct = Math.max(0, f.fuelPct - dt * (0.088 + cmd.throttle * 0.115));
  // Heat: rises with throttle + damage; clamps at 96% (running hot, not dead).
  const heatTarget = 40 + cmd.throttle * 50 + (100 - f.enginePct) * 1.5;
  f.heatPct += (Math.min(96, heatTarget) - f.heatPct) * dt * 0.25;
  f.heatPct = Math.max(0, Math.min(96, f.heatPct));

  // Engine damage: asymmetric thrust yaws the nose and rolls the wing.
  // At 74% the right engine is down 14% thrust → a yaw moment the pilot
  // must hold with rudder/aileron trim (ailTrim) and a crab angle.
  const asym = (100 - f.enginePct) / 100; // 0.26 at 74%
  const yawMoment = asym * 2.2 * cmd.throttle; // deg/s of uncommanded yaw
  // The autopilot holds a crab into the crosswind + trims against the yaw.
  const windCross = f.windKt * Math.sin((f.windHdg - f.hdg) * Math.PI / 180);
  const crabNeeded = Math.atan2(windCross, Math.max(20, f.speedKt)) * 180 / Math.PI;
  const yawCrab = crabNeeded + yawMoment * 0.9;
  f.ailTrim = Math.min(1, asym * 3.5);
  // Crab is a persistent state that eases toward its target. On final it
  // holds into the crosswind; in the flare (below 30 m on the glidepath)
  // the pilot kicks it out and aligns the nose (touchdown crab ≈ 2°).
  const crabTarget = (f.onGlide && f.alt < 30) ? 2 : yawCrab;
  f.crabDeg += (crabTarget - f.crabDeg) * dt * 3;

  // Bank: ease toward the commanded bank (limited by damage — the
  // damaged engine makes rolls sluggish and asymmetric).
  const rollRate = 14 * (1 - asym * 0.4);
  const bankErr = cmd.bankTarget - f.bank;
  f.bank += THREE_MATH_clamp(bankErr, -rollRate * dt, rollRate * dt);
  // Pitch: ease toward commanded pitch.
  const pitchErr = cmd.pitchTarget - f.pitch;
  f.pitch += THREE_MATH_clamp(pitchErr, -8 * dt, 8 * dt);

  // Heading: turns with bank (coordinated turn) + the yaw moment.
  const turnRate = 9.81 * Math.tan(f.bank * Math.PI / 180) / Math.max(20, f.speedKt * 0.514) * 57.3;
  f.hdg = (f.hdg + (turnRate + yawMoment * 0.4) * dt + 360) % 360;

  // Speed: throttle drives it toward a target; drag + bank bleed speed.
  // Flaps on the glidepath (onGlide) add drag — final approach ~62 kt,
  // so the aircraft arrives at the strip on the scripted time, not early.
  const spdTarget = 40 + cmd.throttle * 110 - Math.abs(f.bank) * 0.35 - (f.onGlide ? 25 : 0);
  f.speedKt += (spdTarget - f.speedKt) * dt * 0.5;

  // Vertical speed from pitch + throttle (climb/descent).
  const vsTarget = f.pitch * 55 + (cmd.throttle - 0.5) * 220;
  f.vsFpm += (vsTarget - f.vsFpm) * dt * 0.8;
  // Altitude in metres; vs in ft/min. fpm → ft/s (÷60) → m/s (×0.3048) → m (×dt).
  f.alt += (f.vsFpm / 60) * 0.3048 * dt;

  // Position: forward along heading (heading 0 = -z, matching Three.js).
  // The crab angle offsets the ground track from the nose heading.
  const hdgRad = (f.hdg + f.crabDeg) * Math.PI / 180;
  const spdMs = f.speedKt * 0.514;
  f.x += Math.sin(hdgRad) * spdMs * dt;
  f.z -= Math.cos(hdgRad) * spdMs * dt;

  // AGL (height above ground).
  f.aglFt = Math.max(0, (f.alt - groundHeight(f.x, f.z)) * 3.28);

  // ON RAILS streak: bank within ±8°, |vs| within a window, on glidepath.
  const onRailsNow = Math.abs(f.bank) < 8 && Math.abs(f.vsFpm) < 600 && f.onGlide;
  if (onRailsNow) f.railsStreak += dt;
  else f.railsStreak = Math.max(0, f.railsStreak - dt * 2);
  f.onRails = Math.floor(f.railsStreak);
}

// Autopilot: steer toward a waypoint. Returns { bankTarget, pitchTarget, throttle }.
export function autopilot(f, wp) {
  const dx = wp.x - f.x, dz = wp.z - f.z;
  const dist = Math.hypot(dx, dz);
  // Heading 0 = -z (Three.js forward). atan2(dx, -dz) gives that.
  // This is the desired GROUND TRACK. The crab offsets the track from
  // the nose heading, so aim the NOSE upwind of the track (track − crab)
  // — otherwise the aircraft drifts off and banks hard to correct it.
  const targetHdg = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360;
  const targetNose = targetHdg - f.crabDeg;
  let hdgErr = targetNose - f.hdg;
  if (hdgErr > 180) hdgErr -= 360;
  if (hdgErr < -180) hdgErr += 360;
  // Bank into the turn (capped), more bank for a bigger heading error.
  const bankTarget = THREE_MATH_clamp(hdgErr * 0.9, -24, 24);
  // Pitch to hit the altitude target (climb if below, descend if above).
  // On FINAL/TOUCHDOWN hold a steady ~3° glidepath (≈329 FPM at 62 kt)
  // — but ONLY while above the target. If below it, climb back to the
  // glidepath instead of forcing a descent into the ground.
  const altErr = wp.alt - f.alt;
  let pitchTarget = THREE_MATH_clamp(altErr * 0.12, -8, 12);
  if ((wp.label === 'FINAL' || wp.label === 'TOUCHDOWN') && altErr < 0) {
    pitchTarget = Math.min(pitchTarget, -5.7);
  }
  // Throttle: faster when far, slower on final / near the ground.
  let throttle = 0.62;
  if (dist < 300) throttle = 0.5;
  if (wp.label === 'TOUCHDOWN' || wp.label === 'FINAL') throttle = 0.42;
  if (wp.label === 'SCOOP 1' || wp.label === 'SCOOP 2') throttle = 0.52;
  if (wp.label === 'EVAC') throttle = 0.3;
  return { bankTarget, pitchTarget, throttle, dist };
}

// Landing evaluation (called at touchdown). Returns the grade object.
// Tuned so the target landing (329 FPM, zone −72 m, crab 2°) grades A 94.
export function gradeLanding(f) {
  const fpm = Math.abs(f.vsFpm);
  // Zone: offset from the strip centre in metres (negative = past centre).
  const zone = f.z - (-500);
  const crab = Math.abs(f.crabDeg);
  // Grade: A 94 for a soft, centred, low-crab touchdown.
  let score = 100;
  score -= Math.max(0, (fpm - 300) / 25);
  score -= Math.min(3, Math.abs(zone) / 30);
  score -= Math.min(2, crab);
  score = Math.max(60, Math.round(score));
  const grade = score >= 90 ? `A ${score}` : score >= 80 ? `B ${score}` : `C ${score}`;
  return { fpm: Math.round(fpm), zone: Math.round(zone), crab: Math.round(crab * 10) / 10, grade, score };
}

function THREE_MATH_clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
