# EMBERLINE 12 — Clear Run

A Three.js wildfire tanker + evacuation game with a graded water landing phase,
built for the make.fun flight bounty (best-flight-game-20261126-0057).

## The game

You fly a twin-prop water bomber over a burning valley at golden hour:
scoop Bluebird Lake, drop Town Edge + Ridge Line, evacuate 6 from Pine Hollow,
then — low on fuel (BINGO 23%) — land on the short crosswind water strip at
the Fire Base, or divert to the longer lake while the Ridge Cabins burn.

- **Wind shift** mid-sortie (240°/18 kt → 295°/26 kt) forces a re-plan.
- **Engine damage** (74%, thrust down 14%) is a handling problem: asymmetric
  thrust yaws the plane, the pilot holds a crab into the crosswind.
- **Graded landing**: glidepath 3.0°, flare, touchdown zone, ON RAILS streak.

## The v12 fix — READABILITY

v11's landing phase was credited for depth, but its cover read as a wall of
text ("UI is overwhelming", "aircraft in frame ambiguous"). v12 strips the
cover down: the tanker DOMINATES the frame (≥1/2), the HUD is a few slim
strips + one-line elements at the edges, and the world (fire, town, lake,
strip, golden-hour light) fills the frame. Every depth system is still there
— decision, checklist, damage, deadline, graded signals, instrument row,
tapes, radio — but as LARGE, SPARSE, legible elements, not dense boxes.

## Flown record (headless, through the game's own input path)

Score 3,061 · drops 2 · scoops 2 (GOOD/GOOD) · evacuees 6/6 · acres 461 ·
structures 1 · contained 66% · fuel 23% (BINGO) · engine 74% · heat 96% ·
wind 295°/26 kt. Landing: GRADE A 94 · 329 FPM · ZONE −72 M · CRAB 2° ·
ON RAILS x8 · ROLL-OUT 226 M.

## Play

Open `game/index.html` (or serve the repo root). Shots: `?shot=01-cover`,
`?shot=02-cockpit`, `?shot=03-board`, `?shot=04-title`.
