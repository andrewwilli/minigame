import { setupCanvas } from './renderer.js';
import { Game } from './game.js';
import { input } from './input.js';

const ctx = setupCanvas();
const game = new Game(ctx);
game.start();

let lastTime = null;

function loop(timestamp) {
  if (lastTime === null) lastTime = timestamp;
  const dt = Math.min((timestamp - lastTime) / 1000, 0.05); // cap at 50ms
  lastTime = timestamp;

  game.update(dt);
  game.draw();

  input.flush();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
