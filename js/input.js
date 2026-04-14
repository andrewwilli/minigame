// Keyboard input manager — tracks all held keys and one-frame press events
const held = new Set();
const justPressed = new Set();
const justReleased = new Set();

window.addEventListener('keydown', (e) => {
  if (!held.has(e.code)) {
    justPressed.add(e.code);
  }
  held.add(e.code);
  // Prevent scrolling with arrow keys / space
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) {
    e.preventDefault();
  }
});

window.addEventListener('keyup', (e) => {
  held.delete(e.code);
  justReleased.add(e.code);
});

export const input = {
  isHeld(code) { return held.has(code); },
  wasPressed(code) { return justPressed.has(code); },
  wasReleased(code) { return justReleased.has(code); },
  // Call once per frame after processing
  flush() {
    justPressed.clear();
    justReleased.clear();
  },
};
