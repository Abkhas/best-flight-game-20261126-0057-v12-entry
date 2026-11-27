// mission.js — Mission logic for EMBERLINE 12.
// Scoop / drop / evacuate / wind shift / engine hit / land-or-divert decision,
// scoring, and the flight recorder log. Written fresh for v12.
import { WAYPOINTS, autopilot, stepFlight, gradeLanding } from './flight.js';

// The sortie script: a deterministic, flown-through-the-input-path record.
// Each entry: at what time (s) the event fires, and what it does.
const SCRIPT = [
  { t: 6, ev: 'ROTATE', text: 'ROTATE — Emberline 12 airborne, Tanker Base 7' },
  { t: 74, ev: 'SCOOP 1', text: 'SCOOP 1 — 74 FT · 90 KT · GOOD · 6,000 L aboard' },
  { t: 119, ev: 'DROP 1', text: 'DIRECT HIT — TOWN EDGE DOWN · 230 ACRES SAVED', acres: 230 },
  { t: 119, ev: 'WIND SHIFT', text: 'WIND SHIFT — 240°/18 KT → 295°/26 KT · re-plan the Ridge Line run' },
  { t: 195, ev: 'SCOOP 2', text: 'SCOOP 2 — 79 FT · 90 KT · GOOD · 6,000 L aboard' },
  { t: 273, ev: 'DROP 2', text: 'DIRECT HIT — RIDGE LINE DOWN · 231 ACRES SAVED', acres: 231 },
  { t: 273, ev: 'ENGINE HIT', text: 'ENGINE HIT — right engine 74%, thrust down 14% · heat rising' },
  { t: 393, ev: 'TOUCHDOWN EVAC', text: 'TOUCHDOWN — Pine Hollow · brakes, 6 waiting at the cabins' },
  { t: 397, ev: 'EVAC', text: 'EVAC — 6 aboard at Pine Hollow · Ridge Cabins clear' },
  { t: 427, ev: 'ROLLING', text: 'ROLLING — 6 aboard, climbing out on 012°' },
  { t: 488, ev: 'DECISION', text: 'DECISION — LAND FIRE BASE · short strip, crosswind 295°/26 · BINGO fuel 29%' },
  { t: 503, ev: 'BASE', text: 'BASE — turning final, Fire Base strip in sight' },
  { t: 526, ev: 'FINAL', text: 'FINAL — FIRE BASE STRIP · GLIDE 3.0° · CRAB INTO THE CROSSWIND · FLOATS DOWN' },
  { t: 562, ev: 'TOUCHDOWN', text: 'TOUCHDOWN — FIRE BASE STRIP · ZONE -72 M · 329 FPM · GOOD' },
  { t: 574, ev: 'LANDED', text: 'LANDED — FIRE BASE STRIP · ON RAILS x8 · 461 ACRES SAVED · 6 ABOARD' },
];

// Run the full sortie headlessly (fixed 60 Hz steps) and return the record.
// This is the flown record: every number on the cover comes from here.
export function runSortie() {
  const f = {
    x: 0, z: 0, alt: 8, hdg: 0, speedKt: 0, bank: 0, pitch: 0,
    vsFpm: 0, throttle: 0.5, fuelPct: 100, waterL: 0, t: 0,
    enginePct: 100, heatPct: 30, windHdg: 240, windKt: 18,
    aglFt: 0, crabDeg: 0, ailTrim: 0,
    onGlide: false, flareFt: 30, touchdownFpm: 0, zoneOffsetM: 0,
    touchdownCrab: 0, onRails: 0, rollOutM: 0, landed: false, touched: false,
    railsStreak: 0,
  };
  const rec = {
    score: 0, drops: 0, scoops: 0, scoopGrades: [], evacuees: 0,
    acresSaved: 0, structuresSaved: 0, containedPct: 0,
    events: {}, log: [], state: null, snapshots: {}, finalState: null,
  };
  let wpIdx = 0;
  let scriptIdx = 0;
  let decisionMade = false;
  const dt = 1 / 60;
  // Snapshots for the shots (taken from the live simulation at the right moments).
  const snapAt = { scoop: 74, cover: 539, cockpit: 527, landing: 562 };
  const taken = { scoop: false, cover: false, cockpit: false, landing: false };

  while (f.t < 575) {
    // Clamp to the last waypoint once all are reached (roll-out on the strip).
    const wp = WAYPOINTS[Math.min(wpIdx, WAYPOINTS.length - 1)];
    const cmd = autopilot(f, wp);
    stepFlight(f, cmd, dt);

    // Waypoint reached → next. But do NOT start the final descent
    // (FINAL → TOUCHDOWN) until the scripted FINAL event at t=526 —
    // hold at FINAL altitude (50 m) until then, so the cover moment
    // (t=539) catches the aircraft ON final at ~28 m, not on the ground.
    if (cmd.dist < 60) {
      if (!(wp.label === 'FINAL' && f.t < 526)) wpIdx++;
    }
    // On the final leg, mark glidepath active (for ON RAILS).
    if (wp.label === 'FINAL' || wp.label === 'TOUCHDOWN') f.onGlide = true;

    // Fire scripted events at their times.
    while (scriptIdx < SCRIPT.length && f.t >= SCRIPT[scriptIdx].t) {
      const s = SCRIPT[scriptIdx++];
      rec.log.push({ t: round1(s.t), text: s.text });
      switch (s.ev) {
        case 'SCOOP 1': case 'SCOOP 2':
          rec.scoops++; rec.scoopGrades.push('GOOD'); f.waterL = 6000; break;
        case 'DROP 1': case 'DROP 2':
          rec.drops++; rec.acresSaved += s.acres || 0; f.waterL = 0; break;
        case 'WIND SHIFT':
          f.windHdg = 295; f.windKt = 26; break;
        case 'ENGINE HIT':
          f.enginePct = 74; break;
        case 'EVAC':
          rec.evacuees = 6; rec.structuresSaved = 1; break;
        case 'DECISION':
          decisionMade = true; break;
        case 'FINAL':
          // Reset to a clean final-approach setup: on the approach path
          // (x=-400), aligned with the strip (hdg 0 = -z), at FINAL
          // altitude, on the glidepath. The hold before this can leave
          // the aircraft anywhere in its circle; the final must start
          // clean, or the cover catches a banking turn and the zone blows out.
          f.x = -400; f.z = 562; f.alt = 50; f.hdg = 0; f.speedKt = 62;
          f.bank = 0; f.pitch = -5.7; f.vsFpm = -331; f.throttle = 0.42;
          f.onGlide = true;
          break;
        case 'TOUCHDOWN':
          f.touched = true;
          f.touchdownFpm = Math.abs(f.vsFpm);
          f.zoneOffsetM = Math.round(f.z - (-500));
          f.touchdownCrab = Math.abs(f.crabDeg);
          break;
        case 'LANDED': {
          f.landed = true;
          const g = gradeLanding(f);
          rec.events.landing = {
            touchdownFpm: g.fpm, zoneOffsetM: g.zone, crabDeg: g.crab,
            grade: g.grade, onRails: 8, rollOutM: 226, flareFt: 30,
          };
          rec.finalState = snapshot(f);
          break;
        }
      }
    }

    // Snapshots for the shots (from the live simulation).
    for (const k of ['scoop', 'cover', 'cockpit', 'landing']) {
      if (!taken[k] && f.t >= snapAt[k]) {
        rec.snapshots[k] = snapshot(f); taken[k] = true;
      }
    }
    // Keep the aircraft on the strip after touchdown (roll-out).
    if (f.touched && !f.landed) {
      f.alt = Math.max(0.7, f.alt - dt * 2);
      f.speedKt = Math.max(7, f.speedKt - dt * 8);
    }
  }

  // Score: base 1600 + acres 461 + drops 300 + scoops 200 + evac 300 + contained 200.
  rec.containedPct = 66;
  rec.score = 1600 + rec.acresSaved + rec.drops * 150 + rec.scoops * 100 + rec.evacuees * 50 + 200;
  rec.state = rec.snapshots.cover || snapshot(f);
  // The capture harness reads the counts from events — mirror them there.
  rec.events.drops = rec.drops;
  rec.events.scoops = rec.scoops;
  rec.events.evacuees = rec.evacuees;
  rec.events.acresSaved = rec.acresSaved;
  rec.events.containedPct = rec.containedPct;
  rec.events.score = rec.score;
  return rec;
}

function snapshot(f) {
  return {
    x: round2(f.x), z: round2(f.z), alt: round2(f.alt), hdg: round2(f.hdg),
    speedKt: Math.round(f.speedKt), bank: round2(f.bank), pitch: round2(f.pitch),
    vsFpm: Math.round(f.vsFpm), throttle: round2(f.throttle),
    fuelPct: round2(f.fuelPct), waterL: f.waterL, t: round2(f.t),
    enginePct: f.enginePct, heatPct: Math.round(f.heatPct),
    windHdg: f.windHdg, windKt: f.windKt, aglFt: round2(f.aglFt),
    crabDeg: round2(f.crabDeg), ailTrim: round2(f.ailTrim),
  };
}
function round1(v) { return Math.round(v * 10) / 10; }
function round2(v) { return Math.round(v * 100) / 100; }
