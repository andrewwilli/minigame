import { CANVAS_WIDTH, CANVAS_HEIGHT } from './config.js';
import { Platform, Crate, Switch, Gate, Portal, HazardZone } from './objects.js';

const W = CANVAS_WIDTH;  // 960
const H = CANVAS_HEIGHT; // 540

function plat(x, y, w, h = 18, style = 'normal') {
  return new Platform(x, y, w, h, style);
}

// Switch flush with a platform surface. NOT solid.
// Place y = platform.y so the switch sits on the surface.
// crateOnly=true: players cannot activate it — only a crate can.
function mkSwitch(x, surfaceY, w = 52, linkedGates = [], crateOnly = false) {
  return new Switch(x, surfaceY, w, 10, linkedGates, crateOnly);
}

// ─────────────────────────────────────────────────────────────────────────────
// LEVEL 1: Tutorial Street
//
// Physics: ground top=480, player.h=42, jumpForce=-640
//   max jump height = 640²/(2×1800) ≈ 114px
//   safe vertical step ≤ 95px
//
// Puzzle: one (or both) players stand on ground switch → gate opens →
//         climb three platforms → portal. Kiss mechanic hinted, not required.
// ─────────────────────────────────────────────────────────────────────────────
export function buildLevel1() {
  const gates = [];
  const switches = [];

  // Gate1: x=448→478, y=348→480 (132px tall — cannot jump over from ground)
  const gate1 = new Gate(448, 348, 30, 132);
  gates.push(gate1);

  // Ground switch at x=318, at the ground surface (y=480)
  const sw1 = mkSwitch(318, 480, 56, [gate1]);
  switches.push(sw1);

  const platforms = [
    plat(0,   480, W,   60, 'grass'), // ground

    // Optional left-side jump tutorial
    plat(100, 390, 90,  18, 'wood'),
    plat(248, 310, 90,  18, 'wood'),

    // Right-side route to portal (each step ≤ 95px)
    plat(500, 390, 110, 18, 'wood'), // 90px above ground
    plat(648, 300, 100, 18, 'wood'), // 90px above prev
    plat(798, 210, 120, 18, 'wood'), // 90px above prev — portal here
  ];

  const crates = [new Crate(155, 440, false)];

  // Portal at platform top: y = 210 − 78 = 132
  const portals = [new Portal(828, 132)];
  const hazards  = [new HazardZone(0, 556, W, 50)];

  return {
    platforms, crates, switches, gates, portals, hazards,
    spawnAndy: { x: 55,  y: 430 },
    spawnAinu: { x: 105, y: 430 },
    levelIndex: 0,
    hints: [
      { x: 155, y: 350, text: 'Jump! (W / ↑)',            trigger: 120 },
      { x: 348, y: 445, text: 'Stand on the button!',     trigger: 310 },
      { x: 700, y: 258, text: 'Kiss for a boost! (Z)',    trigger: 650 },
    ],
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// LEVEL 2: Evening Rooftops
//
// Both kiss boosts are required, in sequence:
//
//  1. Andy (strength): push heavy crate onto the amber pressure plate → gate opens.
//     The plate is crateOnly — players stepping on it do nothing.
//     Gate1 is 170px tall; max unassisted jump is 114px → cannot be cleared.
//
//  2. Ainu (high jump): 180px jump from Step C to the shared landing.
//     Andy cannot make this (114px max). He takes the two-step staircase.
//     Both meet at the shared landing, then climb to the portal together.
//
// Physics check:
//   maxJump (normal) = 640²/(2×1800) ≈ 114px
//   maxJump (boosted Ainu) = 960²/(2×1800) ≈ 256px  ✓ clears 180px
//   All staircase steps are 90px ≤ 114px  ✓
// ─────────────────────────────────────────────────────────────────────────────
export function buildLevel2() {
  const gates = [];
  const switches = [];

  // Gate1: x=560→590, y=310→480 (170px — cannot jump from ground)
  const gate1 = new Gate(560, 310, 30, 170);
  gates.push(gate1);

  // Crate-only pressure plate. Right edge = gate1.x so crate resting
  // against the closed gate still overlaps the plate (crate.x=520 < 560 ✓).
  const sw1 = mkSwitch(472, 480, 88, [gate1], true);
  switches.push(sw1);

  const platforms = [
    plat(0,   480, W,  60, 'stone'),       // ground

    plat(80,  390, 90, 18, 'stone'),       // Step A — warm-up jump

    // Right of gate
    plat(604, 390, 100, 18, 'wood'),       // Step C: 90px above ground

    // Andy's staircase (normal jumps only)
    plat(706, 300,  90, 18, 'stone'),      // Step D: 90px above C

    // Shared landing: Ainu via 180px high-jump from C; Andy via Step D (90px)
    plat(718, 210, 192, 18, 'stone'),

    plat(840, 120, 100, 18, 'stone'),      // portal platform: 90px above shared landing
  ];

  const crates = [new Crate(200, 440, true)];

  const portals = [new Portal(852, 42)];
  const hazards  = [new HazardZone(0, 556, W, 50)];

  return {
    platforms, crates, switches, gates, portals, hazards,
    spawnAndy: { x: 40,  y: 430 },
    spawnAinu: { x: 100, y: 430 },
    levelIndex: 1,
    hints: [
      { x: 160, y: 350, text: 'Kiss to boost! (Z)',                   trigger: 180 },
      { x: 500, y: 445, text: 'Push the heavy crate onto the plate!', trigger: 460 },
      { x: 648, y: 310, text: 'Ainu: jump HIGH with boost!',          trigger: 620 },
    ],
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// LEVEL 3: Dreamy Night
//
// Gate1: dual switch — both players stand on separate buttons simultaneously.
// Gate2: Andy strength — push heavy crate to ground switch.
// Then: shared four-step staircase to the portal.
//
// Gate tops are verified to block jumping from the previous ground section:
//   Both gates are 170px tall (y=310 to y=480); max jump from ground = 114px
//   → players can never reach y=310 from ground. No bypass possible.
// ─────────────────────────────────────────────────────────────────────────────
export function buildLevel3() {
  const gates = [];
  const switches = [];

  // Gate1: dual switch
  const gate1 = new Gate(428, 310, 30, 170);
  gates.push(gate1);

  // Dual switches on shared elevated platform at y=390 (surface)
  // game.js handles the AND logic after both switches update each frame
  const dualSw1 = mkSwitch(246, 390, 50, []);
  const dualSw2 = mkSwitch(330, 390, 50, []);
  switches.push(dualSw1, dualSw2);

  // Gate2: heavy crate switch
  const gate2 = new Gate(636, 310, 30, 170);
  gates.push(gate2);

  // crateOnly: Andy (boosted) must push the heavy crate here — standing on it does nothing
  const sw2 = mkSwitch(556, 480, 54, [gate2], true);
  switches.push(sw2);

  const platforms = [
    plat(0,   480, W,   60, 'stone'),

    // Left approach
    plat(80,  390, 90,  18, 'stone'),           // Step A
    plat(210, 390, 210, 18, 'stone'),           // Dual-switch platform

    // Middle ground section (between gate1 and gate2) — flat
    // Heavy crate at x=467 (just right of gate1 at x=428→458)

    // Right staircase (after gate2, four steps of 90px each)
    plat(676, 390, 100, 18, 'wood'),            // Step D: 90px above ground
    plat(782, 300, 100, 18, 'stone'),           // Step E: 90px above D
    plat(792, 210, 108, 18, 'stone'),           // Step F: 90px above E
    plat(836, 120, 100, 18, 'stone'),           // Step G: 90px above F — portal
  ];

  // Heavy crate: placed right of gate1, on the ground (y=480-40=440)
  // Andy walks through gate1, gets boosted, pushes crate right to sw2 at x=556
  const crates = [
    new Crate(468, 440, true),   // heavy crate in middle section
    new Crate(105, 440, false),  // light helper on left
  ];

  // Portal: y = 120 − 78 = 42
  const portals = [new Portal(848, 42)];
  const hazards  = [new HazardZone(0, 556, W, 50)];

  return {
    platforms, crates, switches, gates, portals, hazards,
    spawnAndy: { x: 40,  y: 430 },
    spawnAinu: { x: 100, y: 430 },
    levelIndex: 2,
    hints: [
      { x: 308, y: 350, text: 'Both stand on the buttons!',  trigger: 236 },
      { x: 556, y: 445, text: 'Kiss Andy first! (Z)',        trigger: 504 },
      { x: 858, y: 76,  text: 'Almost home! ♡',             trigger: 840 },
    ],
    _dualSwitchGate: gate1,
    _dualSw1: dualSw1,
    _dualSw2: dualSw2,
  };
}

export const LEVEL_BUILDERS = [buildLevel1, buildLevel2, buildLevel3];
