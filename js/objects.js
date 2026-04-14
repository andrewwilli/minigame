import { COLORS } from './config.js';

// ─── Platform ───────────────────────────────────────────────────────────────
export class Platform {
  constructor(x, y, w, h, style = 'normal') {
    this.x = x; this.y = y; this.w = w; this.h = h;
    this.style = style; // 'normal', 'grass', 'stone', 'wood'
    this.type = 'platform';
  }

  draw(ctx) {
    ctx.save();
    switch (this.style) {
      case 'grass': drawGrassPlatform(ctx, this); break;
      case 'stone': drawStonePlatform(ctx, this); break;
      case 'wood':  drawWoodPlatform(ctx, this);  break;
      default:      drawNormalPlatform(ctx, this); break;
    }
    ctx.restore();
  }
}

function drawNormalPlatform(ctx, p) {
  ctx.fillStyle = '#8b7355';
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = '#a08060';
  ctx.fillRect(p.x, p.y, p.w, 6);
  // Subtle texture
  ctx.fillStyle = 'rgba(0,0,0,0.1)';
  for (let tx = p.x + 8; tx < p.x + p.w - 4; tx += 20) {
    ctx.fillRect(tx, p.y + 8, 2, p.h - 10);
  }
}

function drawGrassPlatform(ctx, p) {
  ctx.fillStyle = '#6b8040';
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = '#8ba060';
  ctx.fillRect(p.x, p.y, p.w, 8);
  // Grass tufts
  ctx.fillStyle = '#6b8040';
  for (let gx = p.x + 6; gx < p.x + p.w - 6; gx += 14) {
    ctx.beginPath();
    ctx.moveTo(gx, p.y);
    ctx.lineTo(gx + 3, p.y - 6);
    ctx.lineTo(gx + 7, p.y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawStonePlatform(ctx, p) {
  ctx.fillStyle = '#707070';
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = '#888888';
  ctx.fillRect(p.x, p.y, p.w, 5);
  // Mortar lines
  ctx.strokeStyle = '#505050';
  ctx.lineWidth = 1;
  let stoneW = 40;
  for (let sx = p.x; sx < p.x + p.w; sx += stoneW) {
    ctx.beginPath();
    ctx.moveTo(sx, p.y);
    ctx.lineTo(sx, p.y + p.h);
    ctx.stroke();
    stoneW = 30 + Math.floor((sx / 17) % 3) * 15;
  }
}

function drawWoodPlatform(ctx, p) {
  ctx.fillStyle = '#8b6040';
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = '#a07850';
  ctx.fillRect(p.x, p.y, p.w, 6);
  // Wood grain
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 1;
  for (let lx = p.x + 5; lx < p.x + p.w - 2; lx += 12) {
    ctx.beginPath();
    ctx.moveTo(lx, p.y);
    ctx.lineTo(lx + 2, p.y + p.h);
    ctx.stroke();
  }
}

// ─── Crate ───────────────────────────────────────────────────────────────────
export class Crate {
  constructor(x, y, heavy = false) {
    this.x = x;
    this.y = y;
    this.w = 40;
    this.h = 40;
    this.heavy = heavy;   // only Andy with boost can push
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.type = 'crate';
  }

  update(dt, platforms) {
    // Gravity
    this.vy += 1800 * dt;
    if (this.vy > 900) this.vy = 900;

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Friction
    this.vx *= 0.75;
    if (Math.abs(this.vx) < 2) this.vx = 0;

    this.onGround = false;
    for (const p of platforms) {
      collideCrateWithPlatform(this, p);
    }
  }

  // Push by player (Andy with boost for heavy, anyone for light)
  tryPush(player, dt) {
    if (this.heavy && !(player.name === 'andy' && player.boostActive)) return;

    // Only push if player is overlapping horizontally
    const px = player.x, pw = player.w;
    const cx = this.x, cw = this.w;
    if (px + pw <= cx + 2 || px >= cx + cw - 2) return;

    // Push direction: player moving into crate
    if (player.vx > 10 && px + pw > cx && px + pw < cx + cw) {
      this.vx = player.vx * 0.8;
      player.x = cx - pw;
    } else if (player.vx < -10 && px < cx + cw && px > cx) {
      this.vx = player.vx * 0.8;
      player.x = cx + cw;
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.fillStyle = this.heavy ? '#5a4030' : '#8b6040';
    ctx.fillRect(this.x, this.y, this.w, this.h);

    // Top highlight
    ctx.fillStyle = this.heavy ? '#6a5040' : '#a07850';
    ctx.fillRect(this.x, this.y, this.w, 6);

    // Cross lines
    ctx.strokeStyle = this.heavy ? '#3a2a20' : '#604020';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y); ctx.lineTo(this.x + this.w, this.y + this.h);
    ctx.moveTo(this.x + this.w, this.y); ctx.lineTo(this.x, this.y + this.h);
    ctx.stroke();

    // Border
    ctx.strokeStyle = this.heavy ? '#2a1a10' : '#4a2a10';
    ctx.lineWidth = 3;
    ctx.strokeRect(this.x, this.y, this.w, this.h);

    // Heavy label
    if (this.heavy) {
      ctx.fillStyle = '#c8a070';
      ctx.font = 'bold 11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('HEAVY', this.x + this.w / 2, this.y + this.h / 2 + 4);
    }

    ctx.restore();
  }
}

function collideCrateWithPlatform(crate, p) {
  if (crate.x + crate.w <= p.x || crate.x >= p.x + p.w) return;
  if (crate.y + crate.h <= p.y || crate.y >= p.y + p.h) return;

  const overlapTop = (crate.y + crate.h) - p.y;
  const overlapBot = (p.y + p.h) - crate.y;
  const overlapLeft = (crate.x + crate.w) - p.x;
  const overlapRight = (p.x + p.w) - crate.x;
  const min = Math.min(overlapTop, overlapBot, overlapLeft, overlapRight);

  if (min === overlapTop && crate.vy >= 0) {
    crate.y = p.y - crate.h;
    crate.vy = 0;
    crate.onGround = true;
  } else if (min === overlapBot && crate.vy < 0) {
    crate.y = p.y + p.h;
    crate.vy = 0;
  } else if (min === overlapLeft) {
    crate.x = p.x - crate.w;
    crate.vx = 0;
  } else if (min === overlapRight) {
    crate.x = p.x + p.w;
    crate.vx = 0;
  }
}

// ─── Switch / Pressure Plate ─────────────────────────────────────────────────
// Switches are NOT solid — they are flat activators drawn on platform surfaces.
// Place them flush with the top of a platform. They activate on overlap.
export class Switch {
  // crateOnly=true: only a crate activates it, players walking on it are ignored.
  // Use this when the puzzle requires weight/strength, not just presence.
  constructor(x, y, w = 44, h = 10, linkedGates = [], crateOnly = false) {
    this.x = x; this.y = y; this.w = w; this.h = h;
    this.active = false;
    this.linkedGates = linkedGates;
    this.crateOnly = crateOnly;
    this.type = 'switch';
  }

  checkActivation(players, crates) {
    const wasActive = this.active;
    this.active = false;

    const overlaps = (rect) => {
      return rect.x + rect.w > this.x &&
             rect.x < this.x + this.w &&
             rect.y + rect.h >= this.y &&
             rect.y < this.y + this.h + 4;
    };

    if (!this.crateOnly) {
      for (const p of players) { if (overlaps(p)) this.active = true; }
    }
    for (const c of crates) { if (overlaps(c)) this.active = true; }

    if (this.active !== wasActive) {
      for (const gate of this.linkedGates) {
        gate.open = this.active;
      }
    }
  }

  draw(ctx) {
    ctx.save();

    if (this.crateOnly) {
      // Heavy pressure plate — amber tone signals "weight required"
      ctx.fillStyle = this.active ? '#26524f' : '#3a2810';
      ctx.fillRect(this.x, this.y, this.w, this.h);
      const btnH = this.active ? 3 : 6;
      ctx.fillStyle = this.active ? '#40a080' : '#c08020';
      ctx.fillRect(this.x + 6, this.y - btnH + this.h / 2, this.w - 12, btnH);
      ctx.fillStyle = this.active ? '#80ffc0' : '#ffaa44';
      ctx.beginPath();
      ctx.arc(this.x + this.w / 2, this.y + this.h / 2, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Normal switch — red/green
      ctx.fillStyle = this.active ? '#26524f' : '#404040';
      ctx.fillRect(this.x, this.y, this.w, this.h);
      const btnH = this.active ? 3 : 6;
      ctx.fillStyle = this.active ? '#40a080' : '#c05040';
      ctx.fillRect(this.x + 6, this.y - btnH + this.h / 2, this.w - 12, btnH);
      ctx.fillStyle = this.active ? '#80ffc0' : '#ff8060';
      ctx.beginPath();
      ctx.arc(this.x + this.w / 2, this.y + this.h / 2, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

// ─── Gate / Door ─────────────────────────────────────────────────────────────
export class Gate {
  constructor(x, y, w, h) {
    this.x = x; this.y = y; this.w = w; this.h = h;
    this.open = false;
    this.openAmt = 0;  // 0=closed, 1=open (animated)
    this.type = 'gate';
  }

  update(dt) {
    const target = this.open ? 1 : 0;
    this.openAmt += (target - this.openAmt) * Math.min(dt * 4, 1);
  }

  // Is this gate solid? (only when mostly closed)
  get solid() { return this.openAmt < 0.5; }

  get collisionRect() {
    if (!this.solid) return null;
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  draw(ctx) {
    ctx.save();
    const openPx = this.openAmt * this.h;

    // Gate bars (drawn top down, sliding up)
    const barCount = Math.ceil(this.h / 20);
    ctx.fillStyle = '#8b6030';
    ctx.strokeStyle = '#5a3010';
    ctx.lineWidth = 2;

    for (let i = 0; i < barCount; i++) {
      const barY = this.y + i * 20 - openPx;
      if (barY + 20 < this.y - this.h || barY > this.y + this.h) continue;
      ctx.fillRect(this.x + 2, barY, this.w - 4, 16);
      ctx.strokeRect(this.x + 2, barY, this.w - 4, 16);
    }

    // Frame
    ctx.strokeStyle = '#3a1808';
    ctx.lineWidth = 3;
    ctx.strokeRect(this.x, this.y, this.w, this.h);

    ctx.restore();
  }
}

// ─── Exit Portal ─────────────────────────────────────────────────────────────
export class Portal {
  constructor(x, y) {
    this.x = x; this.y = y; this.w = 64; this.h = 80;
    this.type = 'portal';
    this.active = true;
    this.pulse = 0;
  }

  update(dt) {
    this.pulse += dt * 2.5;
  }

  containsPlayer(player) {
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    return Math.abs(px - cx) < this.w / 2 && Math.abs(py - cy) < this.h / 2;
  }

  draw(ctx) {
    ctx.save();
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    const rOuter = this.w / 2 + 4 + Math.sin(this.pulse) * 4;
    const rInner = this.w / 2 - 6;

    // Outer glow rings
    for (let i = 3; i >= 0; i--) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rOuter + i * 6, (this.h / 2 + 4) + i * 4 + Math.sin(this.pulse + i) * 3, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(100, 200, 180, ${0.08 - i * 0.015})`;
      ctx.fill();
    }

    // Outer ring
    ctx.beginPath();
    ctx.ellipse(cx, cy, rOuter, this.h / 2 + 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#26524f';
    ctx.fill();

    // Inner swirl (gradient)
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rInner);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.3, '#a0ffd8');
    grad.addColorStop(0.7, '#40c8a0');
    grad.addColorStop(1, '#26524f');
    ctx.beginPath();
    ctx.ellipse(cx, cy, rInner, this.h / 2 - 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Sparkles
    for (let s = 0; s < 6; s++) {
      const angle = this.pulse * 0.8 + s * (Math.PI * 2 / 6);
      const sr = rInner * 0.7;
      const sx = cx + Math.cos(angle) * sr;
      const sy = cy + Math.sin(angle) * (this.h / 2 - 8) * 0.7;
      ctx.beginPath();
      ctx.arc(sx, sy, 3 + Math.sin(this.pulse * 2 + s) * 1.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.fill();
    }

    // Label
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOME', cx, cy + 6);

    ctx.restore();
  }
}

// ─── Hazard Zone (fall reset) ─────────────────────────────────────────────────
export class HazardZone {
  constructor(x, y, w, h) {
    this.x = x; this.y = y; this.w = w; this.h = h;
    this.type = 'hazard';
  }

  containsPlayer(player) {
    return player.x + player.w > this.x &&
           player.x < this.x + this.w &&
           player.y + player.h > this.y &&
           player.y < this.y + this.h;
  }

  draw(ctx) {
    // Invisible — fall zones are off-screen usually
  }
}
