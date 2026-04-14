// Tunable values — easy to adjust
export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 540;

export const PHYSICS = {
  gravity: 1800,        // px/s²
  playerSpeed: 210,     // px/s
  jumpForce: -640,      // px/s → max height ≈ 114px
  highJumpForce: -960,  // px/s boosted Ainu → max height ≈ 256px
  friction: 0.82,       // ground friction multiplier per frame
  airFriction: 0.98,    // air resistance multiplier per frame
  maxFallSpeed: 900,
};

export const KISS = {
  range: 60,            // px distance to trigger kiss
  key: 'KeyZ',          // both players share this trigger
  duration: 6000,       // ms boost duration
  cooldown: 2000,       // ms cooldown after boost expires
};

export const COLORS = {
  andy: '#8b2040',       // wine red
  andyLight: '#c45a78',
  andyDark: '#5a0d22',
  ainu: '#e07030',       // orange cat
  ainuLight: '#f09050',
  ainuDark: '#26524f',   // accent
  sky: '#b8d4e8',
  ground: '#6b5344',
  platform: '#8b7355',
  platformTop: '#a08060',
  ui: '#26524f',
};
