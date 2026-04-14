import { CANVAS_WIDTH, CANVAS_HEIGHT, COLORS } from './config.js';

// Draw the title screen
export function drawTitleScreen(ctx) {
  const w = CANVAS_WIDTH;
  const h = CANVAS_HEIGHT;

  // Title panel
  ctx.save();
  ctx.fillStyle = 'rgba(10, 10, 30, 0.75)';
  roundRect(ctx, w / 2 - 280, h / 2 - 180, 560, 370, 24);
  ctx.fill();
  ctx.strokeStyle = '#26524f';
  ctx.lineWidth = 3;
  roundRect(ctx, w / 2 - 280, h / 2 - 180, 560, 370, 24);
  ctx.stroke();
  ctx.restore();

  // Title text — subtle scale pulse
  const t = Date.now() / 1000;
  const titlePulse = 1 + 0.018 * Math.sin(t * 1.4);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.translate(w / 2, h / 2 - 120);
  ctx.scale(titlePulse, titlePulse);
  ctx.fillStyle = '#ffeebb';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText('Andy & Ainu', 0, 0);
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'center';

  ctx.fillStyle = '#c8d8d0';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('Lost in the City', w / 2, h / 2 - 88);

  // Separator
  ctx.strokeStyle = '#26524f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 180, h / 2 - 70);
  ctx.lineTo(w / 2 + 180, h / 2 - 70);
  ctx.stroke();

  // Controls
  ctx.fillStyle = '#e0d8c8';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('Controls', w / 2, h / 2 - 46);

  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#c45a78';
  ctx.fillText('Andy (otter)  — WASD to move', w / 2, h / 2 - 22);
  ctx.fillStyle = '#e07030';
  ctx.fillText('Ainu (cat)  — Arrow Keys to move', w / 2, h / 2 + 2);

  ctx.fillStyle = '#ffeebb';
  ctx.fillText('Press  Z  when close together to KISS', w / 2, h / 2 + 30);
  ctx.fillStyle = '#c8d8d0';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('Andy gets strength  ·  Ainu gets a higher jump', w / 2, h / 2 + 52);

  // Start prompt — styled button with pulse
  const btnPulse = 0.7 + 0.3 * Math.sin(t * 2.2);
  ctx.save();
  ctx.globalAlpha = btnPulse;
  ctx.fillStyle = 'rgba(38, 82, 79, 0.75)';
  roundRect(ctx, w / 2 - 135, h / 2 + 92, 270, 38, 10);
  ctx.fill();
  ctx.strokeStyle = '#26524f';
  ctx.lineWidth = 2;
  roundRect(ctx, w / 2 - 135, h / 2 + 92, 270, 38, 10);
  ctx.stroke();
  ctx.fillStyle = '#ffeebb';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press  ENTER  to begin', w / 2, h / 2 + 117);
  ctx.restore();

  ctx.restore();
}

// Draw the HUD during gameplay
export function drawHUD(ctx, andy, ainu, levelNum) {
  const w = CANVAS_WIDTH;

  ctx.save();

  // Level indicator
  ctx.fillStyle = 'rgba(10,10,30,0.5)';
  roundRect(ctx, w / 2 - 60, 10, 120, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#ffeebb';
  ctx.font = '14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Level ${levelNum + 1} / 3`, w / 2, 29);

  // Andy status
  drawPlayerStatus(ctx, andy, 'Andy', 16, 14, true);

  // Ainu status
  drawPlayerStatus(ctx, ainu, 'Ainu', w - 16, 14, false);

  ctx.restore();
}

function drawPlayerStatus(ctx, player, name, x, y, alignLeft) {
  ctx.save();
  ctx.textAlign = alignLeft ? 'left' : 'right';

  const boxW = 150;
  const boxX = alignLeft ? x : x - boxW;

  ctx.fillStyle = 'rgba(10,10,30,0.5)';
  roundRect(ctx, boxX, y, boxW, 38, 8);
  ctx.fill();

  ctx.fillStyle = player.color;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText(name, alignLeft ? x + 8 : x - 8, y + 15);

  // Boost bar
  if (player.boostActive) {
    const pct = player.boostTimer / 6000;
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    roundRect(ctx, boxX + 8, y + 20, boxW - 16, 10, 4);
    ctx.fill();
    ctx.fillStyle = player.name === 'andy' ? '#ff6080' : '#26524f';
    roundRect(ctx, boxX + 8, y + 20, (boxW - 16) * pct, 10, 4);
    ctx.fill();
  } else if (player.onCooldown) {
    const pct = 1 - player.cooldownTimer / 2000;
    ctx.fillStyle = 'rgba(100,100,100,0.3)';
    roundRect(ctx, boxX + 8, y + 20, boxW - 16, 10, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(200,200,200,0.5)';
    roundRect(ctx, boxX + 8, y + 20, (boxW - 16) * pct, 10, 4);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    roundRect(ctx, boxX + 8, y + 20, boxW - 16, 10, 4);
    ctx.fill();
    ctx.fillStyle = '#ffeebb';
    ctx.font = '10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press Z near partner to kiss', boxX + boxW / 2, y + 29);
  }

  ctx.restore();
}

// Draw the ending screen
export function drawEndingScreen(ctx, phase, textAlpha) {
  const w = CANVAS_WIDTH;
  const h = CANVAS_HEIGHT;

  ctx.save();

  // Fade overlay
  if (phase >= 1) {
    ctx.fillStyle = `rgba(255, 220, 180, ${Math.min(phase - 1, 1) * 0.7})`;
    ctx.fillRect(0, 0, w, h);
  }

  if (phase >= 2) {
    // Text panel
    ctx.fillStyle = 'rgba(255, 240, 220, 0.92)';
    roundRect(ctx, w / 2 - 300, h / 2 - 200, 600, 400, 24);
    ctx.fill();
    ctx.strokeStyle = '#26524f';
    ctx.lineWidth = 3;
    roundRect(ctx, w / 2 - 300, h / 2 - 200, 600, 400, 24);
    ctx.stroke();

    ctx.globalAlpha = textAlpha;
    ctx.textAlign = 'center';

    ctx.fillStyle = '#26524f';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText('Back home...', w / 2, h / 2 - 140);

    ctx.fillStyle = '#3a2a1a';
    ctx.font = '18px Georgia, serif';
    ctx.fillText('Ainu stretched, yawned, and blinked.', w / 2, h / 2 - 90);
    ctx.fillText('Warm light. Her cozy room.', w / 2, h / 2 - 60);
    ctx.fillText('Andy was curled up beside her,', w / 2, h / 2 - 30);
    ctx.fillText('fast asleep, as always.', w / 2, h / 2);

    ctx.fillStyle = '#26524f';
    ctx.font = 'italic 17px Georgia, serif';
    ctx.fillText('"It was all a dream,"', w / 2, h / 2 + 48);
    ctx.fillText('she thought, smiling.', w / 2, h / 2 + 70);

    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillStyle = '#7a6050';
    ctx.fillText('...though something about it felt very real.', w / 2, h / 2 + 102);

    // Title card
    ctx.fillStyle = '#8b2040';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('Andy & Ainu — Lost in the City', w / 2, h / 2 + 148);

    // Restart
    const blink = Math.floor(Date.now() / 700) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#26524f';
      ctx.font = '16px Georgia, serif';
      ctx.fillText('Press ENTER to play again', w / 2, h / 2 + 180);
    }
  }

  ctx.restore();
}

// Utility: rounded rectangle path
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// Draw a floating "kiss boost available" hint
export function drawKissHint(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,96,128,0.8)';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Kiss? (Z)', x, y - 8);
  ctx.restore();
}
