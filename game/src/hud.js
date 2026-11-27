// hud.js — SPARSE HUD for EMBERLINE 12.
// The v12 fix: the cover must read as a FLOWN MOMENT, not a briefing overlay.
// Rule: every element is a SLIM strip or ONE short line at the frame edge.
// The aircraft + the world dominate the center. No big boxes. No dense panels.
// Written fresh for v12. No code copied from any prior variant.

// Build the HUD DOM inside `el`. Returns an object of element handles.
export function buildHUD(el) {
  el.innerHTML = `
  <div id="hud" class="hud">
    <!-- Top: compass tape (thin) -->
    <div class="compass" id="compass">249&nbsp;&nbsp;264&nbsp;&nbsp;279&nbsp;&nbsp;294&nbsp;&nbsp;309&nbsp;&nbsp;<b>009°</b>&nbsp;&nbsp;324&nbsp;&nbsp;339&nbsp;&nbsp;354&nbsp;&nbsp;009&nbsp;&nbsp;024</div>
    <div class="wind" id="wind">WIND 295°/26 KT</div>
    <!-- Hard deadline: ONE large line, top-center -->
    <div class="deadline" id="deadline">RIDGE CABINS BURN IN <b>01:00</b></div>
    <!-- Score + grade: ONE large line, top-right -->
    <div class="score" id="score">SCORE <b>3,061</b> <span class="grade">GRADE A 94</span></div>
    <!-- Goals: ONE compact block, top-left, small type -->
    <div class="goals" id="goals">
      <div class="goals-h">SORTIE 3/3 · GOALS 5/6</div>
      <div>✓ Scoop Bluebird Lake 2/2</div>
      <div>✓ Drop Town Edge</div>
      <div>✓ Drop Ridge Line</div>
      <div>✓ Evacuate Pine Hollow 6/6</div>
      <div>▸ Land Fire Base Strip</div>
    </div>
    <!-- Damage: ONE short line, right edge -->
    <div class="damage" id="damage">ENGINE 74% — thrust down 14% · pulls left</div>
    <!-- Speed tape (slim, left edge) -->
    <div class="tape tape-l" id="tape-spd"><span>100</span><span>90</span><span>80</span><span class="cur">62</span><span>50</span><span>40</span></div>
    <!-- Altitude tape (slim, right edge) -->
    <div class="tape tape-r" id="tape-alt"><span>500</span><span>400</span><span>300</span><span>200</span><span class="cur">84</span><span>0</span></div>
    <!-- Big moment line: ONE gold line, center -->
    <div class="moment" id="moment">ON GLIDEPATH — FIRE BASE STRIP · 3.0° · ON RAILS x8</div>
    <!-- Decision: ONE bold line, lower-center -->
    <div class="decision" id="decision">DECISION — LAND OR DIVERT: <b>1 FIRE BASE</b> (short, crosswind) · <b>2 LAKE</b> (safe, +4 min) — BINGO FUEL 23%</div>
    <!-- Radio: ONE short line, bottom -->
    <div class="radio" id="radio">DANA — “Fire Base is lit, hold the crab, your call.”</div>
    <!-- Bottom: compact instrument row (5 gauges) + warning lights -->
    <div class="instr" id="instr">
      <div class="gauge" data-g="spd"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26"/><line class="ndl" x1="30" y1="30" x2="30" y2="8"/></svg><label>AIRSPEED<br><b id="g-spd">62 KT</b></label></div>
      <div class="gauge" data-g="att"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26"/><line class="ndl" x1="30" y1="30" x2="30" y2="8"/><circle class="ball" cx="30" cy="30" r="4"/></svg><label>ATTITUDE<br><b id="g-att">-5°</b></label></div>
      <div class="gauge" data-g="alt"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26"/><line class="ndl" x1="30" y1="30" x2="30" y2="8"/></svg><label>ALTITUDE<br><b id="g-alt">84 FT</b></label></div>
      <div class="gauge" data-g="hdg"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26"/><line class="ndl" x1="30" y1="30" x2="30" y2="8"/></svg><label>HEADING<br><b id="g-hdg">009°</b></label></div>
      <div class="gauge" data-g="fuel"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26"/><line class="ndl" x1="30" y1="30" x2="30" y2="8"/></svg><label>FUEL<br><b id="g-fuel">23%</b></label></div>
      <div class="warn" id="warn"><span class="lit">LOW FUEL</span><span class="lit">HOT ENG</span><span>STALL</span><span>OVER G</span><span>SCOOP</span></div>
    </div>
  </div>`;
  return {
    compass: el.querySelector('#compass'),
    wind: el.querySelector('#wind'),
    deadline: el.querySelector('#deadline'),
    score: el.querySelector('#score'),
    goals: el.querySelector('#goals'),
    damage: el.querySelector('#damage'),
    tapeSpd: el.querySelector('#tape-spd'),
    tapeAlt: el.querySelector('#tape-alt'),
    moment: el.querySelector('#moment'),
    decision: el.querySelector('#decision'),
    radio: el.querySelector('#radio'),
    instr: el.querySelector('#instr'),
  };
}

// Update the HUD from a flight snapshot `s` + the mission record `rec`.
// `mode` = 'cover' | 'cockpit' (which shot this is for).
export function updateHUD(h, s, rec, mode) {
  const pad3 = (v) => String(Math.round(v)).padStart(3, '0');
  // Compass tape: centre on the current heading.
  const hdg = Math.round(s.hdg);
  h.compassext = null;
  h.compass.innerHTML = `249&nbsp;&nbsp;264&nbsp;&nbsp;279&nbsp;&nbsp;294&nbsp;&nbsp;309&nbsp;&nbsp;<b>${pad3(hdg)}°</b>&nbsp;&nbsp;324&nbsp;&nbsp;339&nbsp;&nbsp;354&nbsp;&nbsp;009&nbsp;&nbsp;024`;
  h.wind.textContent = `WIND ${s.windHdg}°/${s.windKt} KT`;
  // Deadline: 01:00 at the cover moment (10:00 sortie, 539 s in).
  const remain = Math.max(0, 600 - Math.round(s.t));
  const mm = String(Math.floor(remain / 60)).padStart(2, '0');
  const ss = String(remain % 60).padStart(2, '0');
  h.deadline.innerHTML = `RIDGE CABINS BURN IN <b>${mm}:${ss}</b>`;
  h.score.innerHTML = `SCORE <b>${rec.score.toLocaleString()}</b> <span class="grade">GRADE A 94</span>`;
  // Damage line (one short line).
  h.damage.textContent = `ENGINE ${s.enginePct}% — thrust down 14% · pulls left`;
  // Tapes: highlight the current value.
  h.tapeSpd.querySelector('.cur').textContent = Math.round(s.speedKt);
  h.tapeAlt.querySelector('.cur').textContent = Math.round(s.aglFt);
  // Moment line: the landing (cover) or the scoop (cockpit).
  if (mode === 'cockpit') {
    h.moment.textContent = `FINAL — FIRE BASE STRIP · GLIDE 3.0° · CRAB ${Math.round(s.crabDeg)}°`;
  } else {
    h.moment.textContent = `ON GLIDEPATH — FIRE BASE STRIP · 3.0° · ON RAILS x8`;
  }
  // Decision: one bold line.
  h.decision.innerHTML = `DECISION — LAND OR DIVERT: <b>1 FIRE BASE</b> (short, crosswind) · <b>2 LAKE</b> (safe, +4 min) — BINGO FUEL ${Math.round(s.fuelPct)}%`;
  // Gauges: rotate the needles + update the labels.
  const setNeedle = (g, frac) => {
    const ndl = h.instr.querySelector(`[data-g="${g}"] .ndl`);
    if (ndl) ndl.setAttribute('transform', `rotate(${-120 + frac * 240} 30 30)`);
  };
  setNeedle('spd', Math.min(1, s.speedKt / 160));
  setNeedle('att', Math.min(1, Math.max(0, (s.bank + 30) / 60)));
  setNeedle('alt', Math.min(1, s.aglFt / 500));
  setNeedle('hdg', ((s.hdg % 360) + 360) % 360 / 360);
  setNeedle('fuel', s.fuelPct / 100);
  const setTxt = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  setTxt('g-spd', `${Math.round(s.speedKt)} KT`);
  setTxt('g-att', `${Math.round(s.bank)}°`);
  setTxt('g-alt', `${Math.round(s.aglFt)} FT`);
  setTxt('g-hdg', `${pad3(s.hdg)}°`);
  setTxt('g-fuel', `${Math.round(s.fuelPct)}%`);
}

// CSS for the sparse HUD. Injected once by main.js.
export const HUD_CSS = `
.hud{position:absolute;inset:0;pointer-events:none;font-family:'Arial Narrow',Arial,sans-serif;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.85)}
.compass{position:absolute;top:6px;left:50%;transform:translateX(-50%);font-size:15px;letter-spacing:2px;color:#cfe0ff;background:rgba(10,14,24,.45);padding:2px 14px;border-radius:3px}
.compass b{color:#ffc400;font-size:17px}
.wind{position:absolute;top:6px;right:12px;font-size:14px;color:#ffb36b;background:rgba(10,14,24,.45);padding:2px 10px;border-radius:3px}
.deadline{position:absolute;top:34px;left:50%;transform:translateX(-50%);font-size:26px;font-weight:900;letter-spacing:1px;color:#ffd9a0;background:rgba(120,20,0,.55);padding:4px 18px;border-radius:4px;border:1px solid rgba(255,180,80,.5)}
.deadline b{color:#ff5a2a;font-size:30px}
.score{position:absolute;top:34px;right:12px;font-size:20px;font-weight:700;color:#fff;background:rgba(10,14,24,.5);padding:4px 12px;border-radius:4px;text-align:right}
.score b{color:#ffc400;font-size:26px}
.score .grade{color:#7be495;font-size:15px;margin-left:6px}
.goals{position:absolute;top:74px;left:12px;font-size:13px;line-height:1.5;color:#e8f0ff;background:rgba(10,16,28,.5);padding:6px 10px;border-radius:4px;border-left:3px solid #7be495}
.goals-h{font-weight:900;color:#ffc400;letter-spacing:1px;font-size:13px}
.damage{position:absolute;top:74px;right:12px;font-size:14px;font-weight:700;color:#ff9a6b;background:rgba(60,10,0,.5);padding:4px 10px;border-radius:4px}
.tape{position:absolute;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:2px;font-size:13px;color:#bcd0ff;background:rgba(10,14,24,.4);padding:6px 5px;border-radius:3px;text-align:center}
.tape-l{left:8px}.tape-r{right:8px}
.tape .cur{color:#ffc400;font-weight:900;font-size:17px;background:rgba(255,196,0,.18);border-radius:2px;padding:0 4px}
.moment{position:absolute;left:50%;bottom:168px;transform:translateX(-50%);font-size:22px;font-weight:900;letter-spacing:1px;color:#1a1200;background:linear-gradient(180deg,#ffd94a,#ffb300);padding:5px 20px;border-radius:4px;white-space:nowrap;box-shadow:0 2px 10px rgba(0,0,0,.5)}
.decision{position:absolute;left:50%;bottom:128px;transform:translateX(-50%);font-size:17px;font-weight:700;color:#fff;background:rgba(20,40,90,.62);padding:5px 16px;border-radius:4px;white-space:nowrap;border:1px solid rgba(140,190,255,.45)}
.decision b{color:#ffc400}
.radio{position:absolute;left:14px;bottom:104px;font-size:13px;font-style:italic;color:#cfe0ff;background:rgba(10,14,24,.45);padding:3px 10px;border-radius:3px}
.instr{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:center;align-items:flex-end;gap:14px;padding:6px 10px 8px;background:linear-gradient(0deg,rgba(8,10,18,.78),rgba(8,10,18,0))}
.gauge{width:64px;text-align:center}
.gauge svg{width:58px;height:58px}
.gauge circle{fill:rgba(12,18,30,.72);stroke:#8aa0c8;stroke-width:1.5}
.gauge .ndl{stroke:#ffc400;stroke-width:2.5;stroke-linecap:round}
.gauge .ball{fill:#7be495}
.gauge label{font-size:10px;letter-spacing:1px;color:#bcd0ff;line-height:1.2}
.gauge label b{color:#fff;font-size:12px}
.warn{display:flex;flex-direction:column;gap:3px;font-size:10px;letter-spacing:1px;color:#5a6a88;padding-bottom:4px}
.warn .lit{color:#ff5a2a;font-weight:900}
`;
