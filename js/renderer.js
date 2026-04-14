import { CANVAS_WIDTH, CANVAS_HEIGHT, COLORS } from './config.js';

export function setupCanvas() {
  const canvas = document.getElementById('gameCanvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  // Scale to fit window while preserving aspect ratio
  function resize() {
    const scaleX = window.innerWidth / CANVAS_WIDTH;
    const scaleY = window.innerHeight / CANVAS_HEIGHT;
    const scale = Math.min(scaleX, scaleY);
    canvas.style.width  = Math.floor(CANVAS_WIDTH * scale) + 'px';
    canvas.style.height = Math.floor(CANVAS_HEIGHT * scale) + 'px';
  }
  window.addEventListener('resize', resize);
  resize();

  return canvas.getContext('2d');
}

export function drawBackground(ctx, levelIndex) {
  const w = CANVAS_WIDTH;
  const h = CANVAS_HEIGHT;

  if (levelIndex === 'title') {
    drawTitleBackground(ctx, w, h);
  } else if (levelIndex === 0) {
    drawLevel1Background(ctx, w, h);
  } else if (levelIndex === 1) {
    drawLevel2Background(ctx, w, h);
  } else if (levelIndex === 2) {
    drawLevel3Background(ctx, w, h);
  } else {
    drawEndingBackground(ctx, w, h);
  }
}

function drawTitleBackground(ctx, w, h) {
  // Soft night-city gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#1a1a3e');
  grad.addColorStop(0.6, '#2a2a5e');
  grad.addColorStop(1, '#3a2a4e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Stars
  ctx.fillStyle = 'rgba(255,255,200,0.7)';
  const stars = [[80,40],[200,80],[350,30],[500,60],[700,20],[820,55],[900,35],[150,110],[620,90],[760,70]];
  for (const [sx, sy] of stars) {
    ctx.beginPath();
    ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Moon
  ctx.fillStyle = '#ffeebb';
  ctx.beginPath();
  ctx.arc(820, 80, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a2a5e';
  ctx.beginPath();
  ctx.arc(808, 72, 30, 0, Math.PI * 2);
  ctx.fill();

  // City silhouette
  ctx.fillStyle = '#12122a';
  drawCitySilhouette(ctx, w, h, 0.85);

  // Ground
  ctx.fillStyle = '#2a1a3a';
  ctx.fillRect(0, h * 0.88, w, h * 0.12);
}

function drawCitySilhouette(ctx, w, h, heightFrac) {
  const buildings = [
    {x:0,   bw:80,  bh:120},
    {x:70,  bw:60,  bh:80},
    {x:120, bw:100, bh:160},
    {x:210, bw:50,  bh:60},
    {x:250, bw:80,  bh:140},
    {x:320, bw:60,  bh:90},
    {x:370, bw:110, bh:180},
    {x:470, bw:50,  bh:70},
    {x:510, bw:90,  bh:130},
    {x:590, bw:60,  bh:100},
    {x:640, bw:80,  bh:170},
    {x:710, bw:50,  bh:80},
    {x:750, bw:100, bh:150},
    {x:840, bw:60,  bh:90},
    {x:890, bw:80,  bh:120},
  ];

  const baseY = h * heightFrac;
  for (const b of buildings) {
    ctx.fillRect(b.x, baseY - b.bh, b.bw, b.bh);
    // Windows — deterministic hash so they don't strobe
    ctx.fillStyle = 'rgba(255, 220, 100, 0.15)';
    for (let wy = baseY - b.bh + 12; wy < baseY - 10; wy += 20) {
      for (let wx = b.x + 8; wx < b.x + b.bw - 10; wx += 16) {
        if ((wx * 7 + wy * 13) % 10 > 2) {
          ctx.fillRect(wx, wy, 8, 10);
        }
      }
    }
    ctx.fillStyle = '#12122a';
  }
}

function drawLevel1Background(ctx, w, h) {
  // Warm daytime street scene
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#c8e8f8');
  grad.addColorStop(0.5, '#e8d8c0');
  grad.addColorStop(1, '#c8b090');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Buildings background
  const bldgs = [
    {x:0,   bw:120, bh:200, c:'#d4c0a8'},
    {x:110, bw:80,  bh:150, c:'#c8b898'},
    {x:180, bw:130, bh:220, c:'#e0d0b8'},
    {x:300, bw:90,  bh:170, c:'#d0c0a0'},
    {x:380, bw:140, bh:200, c:'#c8b898'},
    {x:510, bw:100, bh:180, c:'#dac8b0'},
    {x:600, bw:120, bh:210, c:'#d0c0a8'},
    {x:710, bw:80,  bh:160, c:'#c8b890'},
    {x:780, bw:130, bh:200, c:'#e0d0b8'},
    {x:900, bw:80,  bh:170, c:'#d4c0a0'},
  ];

  for (const b of bldgs) {
    const baseY = h * 0.65;
    ctx.fillStyle = b.c;
    ctx.fillRect(b.x, baseY - b.bh, b.bw, b.bh);

    // Windows
    ctx.fillStyle = '#8fb8c8';
    for (let wy = baseY - b.bh + 15; wy < baseY - 15; wy += 30) {
      for (let wx = b.x + 10; wx < b.x + b.bw - 10; wx += 22) {
        ctx.fillRect(wx, wy, 14, 18);
      }
    }

    // Rooftop detail
    ctx.fillStyle = b.c;
    ctx.fillRect(b.x - 4, baseY - b.bh - 8, b.bw + 8, 8);
  }

  // Fluffy clouds
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  drawCloud(ctx, 150, 70, 1);
  drawCloud(ctx, 450, 50, 0.8);
  drawCloud(ctx, 700, 80, 1.1);
  drawCloud(ctx, 880, 55, 0.9);
}

function drawLevel2Background(ctx, w, h) {
  // Evening apartment interior/exterior feel
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#e06030');
  grad.addColorStop(0.4, '#c04020');
  grad.addColorStop(1, '#602010');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // City silhouette darker
  ctx.fillStyle = '#2a1010';
  const bldgs = [
    {x:0, bw:100, bh:180},
    {x:90, bw:70, bh:120},
    {x:150, bw:120, bh:200},
    {x:260, bw:60, bh:80},
    {x:310, bw:90, bh:160},
    {x:390, bw:130, bh:220},
    {x:510, bw:70, bh:100},
    {x:570, bw:100, bh:170},
    {x:660, bw:80, bh:140},
    {x:730, bw:110, bh:190},
    {x:830, bw:70, bh:110},
    {x:890, bw:90, bh:160},
  ];
  const baseY = h * 0.7;
  for (const b of bldgs) {
    ctx.fillRect(b.x, baseY - b.bh, b.bw, b.bh);
    // Lit windows — deterministic hash so they don't strobe
    ctx.fillStyle = 'rgba(255, 200, 80, 0.4)';
    for (let wy = baseY - b.bh + 12; wy < baseY - 10; wy += 22) {
      for (let wx = b.x + 8; wx < b.x + b.bw - 10; wx += 18) {
        if ((wx * 11 + wy * 7) % 10 > 3) ctx.fillRect(wx, wy, 10, 12);
      }
    }
    ctx.fillStyle = '#2a1010';
  }
}

function drawLevel3Background(ctx, w, h) {
  // Dreamy night with portal-like atmosphere
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#0a0a20');
  grad.addColorStop(0.5, '#1a0a30');
  grad.addColorStop(1, '#2a1040');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Many stars — twinkle by modulating alpha and size
  const st = Date.now() / 1000;
  for (let i = 0; i < 60; i++) {
    const sx = (i * 173) % w;
    const sy = (i * 97) % (h * 0.6);
    const twinkle = 0.5 + 0.5 * Math.sin(st * (0.9 + (i % 7) * 0.2) + i * 1.3);
    const sr = (0.8 + (i % 3) * 0.5) * (0.7 + 0.3 * twinkle);
    ctx.fillStyle = 'rgba(255,255,200,1)';
    ctx.globalAlpha = 0.4 + 0.5 * twinkle;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Dreamy city
  ctx.fillStyle = '#0a0820';
  const bldgs = [
    {x:0, bw:110, bh:160},
    {x:100, bw:80, bh:110},
    {x:170, bw:130, bh:190},
    {x:290, bw:60, bh:80},
    {x:340, bw:100, bh:170},
    {x:430, bw:120, bh:200},
    {x:540, bw:70, bh:90},
    {x:600, bw:100, bh:160},
    {x:690, bw:80, bh:130},
    {x:760, bw:120, bh:180},
    {x:870, bw:100, bh:150},
  ];
  const baseY = h * 0.72;
  for (const b of bldgs) {
    ctx.fillRect(b.x, baseY - b.bh, b.bw, b.bh);
    ctx.fillStyle = 'rgba(100, 150, 255, 0.15)';
    for (let wy = baseY - b.bh + 12; wy < baseY - 10; wy += 22) {
      for (let wx = b.x + 8; wx < b.x + b.bw - 10; wx += 18) {
        if ((wx + wy) % 30 < 18) ctx.fillRect(wx, wy, 10, 12);
      }
    }
    ctx.fillStyle = '#0a0820';
  }
}

function drawEndingBackground(ctx, w, h) {
  // Soft bedroom / dawn light
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#ffe8d0');
  grad.addColorStop(0.5, '#ffd0b0');
  grad.addColorStop(1, '#e8b890');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Window with light
  ctx.fillStyle = '#fff8e0';
  ctx.fillRect(w * 0.65, 60, 200, 280);
  ctx.strokeStyle = '#c8a870';
  ctx.lineWidth = 6;
  ctx.strokeRect(w * 0.65, 60, 200, 280);
  // Window cross
  ctx.beginPath();
  ctx.moveTo(w * 0.65 + 100, 60);
  ctx.lineTo(w * 0.65 + 100, 340);
  ctx.moveTo(w * 0.65, 200);
  ctx.lineTo(w * 0.65 + 200, 200);
  ctx.stroke();
}

function drawCloud(ctx, cx, cy, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.arc(-30, 8, 22, 0, Math.PI * 2);
  ctx.arc(30, 8, 22, 0, Math.PI * 2);
  ctx.arc(-15, 10, 20, 0, Math.PI * 2);
  ctx.arc(15, 10, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
