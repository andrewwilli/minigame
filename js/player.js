import { PHYSICS, KISS, COLORS } from './config.js';
import { input } from './input.js';

export class Player {
  constructor({ x, y, name, color, lightColor, darkColor, controls }) {
    this.x = x;
    this.y = y;
    this.w = 36;
    this.h = 42;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.name = name;  // 'andy' or 'ainu'
    this.color = color;
    this.lightColor = lightColor;
    this.darkColor = darkColor;
    this.controls = controls;  // { left, right, jump }
    this.facingRight = true;

    // Boost state
    this.boosted = false;
    this.boostTimer = 0;
    this.cooldownTimer = 0;

    // Visual state
    this.squashY = 1;     // 1 = normal
    this.stretchY = 1;
    this.legPhase = 0;    // for walk animation

    // Kiss state
    this.justKissed = false;
    this.kissTimer = 0;

    // Push state (for crates)
    this.pushing = false;

    // Idle / landing animation state
    this.idleTime = 0;
    this.wasOnGround = false;
    this.justLanded = false;
    this.justJumped = false;
  }

  get boostActive() { return this.boosted && this.boostTimer > 0; }
  get onCooldown() { return this.cooldownTimer > 0; }

  activateBoost() {
    this.boosted = true;
    this.boostTimer = KISS.duration;
    this.cooldownTimer = 0;
    this.justKissed = true;
    this.kissTimer = 600; // heart animation ms
  }

  update(dt, platforms, walls = []) {
    this.justJumped = false;
    this.justLanded = false;

    // Timers
    if (this.boostTimer > 0) {
      this.boostTimer -= dt * 1000;
      if (this.boostTimer <= 0) {
        this.boosted = false;
        this.boostTimer = 0;
        this.cooldownTimer = KISS.cooldown;
      }
    }
    if (this.cooldownTimer > 0) {
      this.cooldownTimer -= dt * 1000;
      if (this.cooldownTimer < 0) this.cooldownTimer = 0;
    }
    if (this.kissTimer > 0) {
      this.kissTimer -= dt * 1000;
      if (this.kissTimer <= 0) { this.justKissed = false; this.kissTimer = 0; }
    }

    // Input
    const movingLeft = input.isHeld(this.controls.left);
    const movingRight = input.isHeld(this.controls.right);
    const jumpPressed = input.wasPressed(this.controls.jump);

    if (movingLeft) {
      this.vx = -PHYSICS.playerSpeed;
      this.facingRight = false;
    } else if (movingRight) {
      this.vx = PHYSICS.playerSpeed;
      this.facingRight = true;
    } else {
      this.vx *= this.onGround ? PHYSICS.friction : PHYSICS.airFriction;
      if (Math.abs(this.vx) < 2) this.vx = 0;
    }

    const jumpForce = (this.name === 'ainu' && this.boostActive)
      ? PHYSICS.highJumpForce
      : PHYSICS.jumpForce;

    if (jumpPressed && this.onGround) {
      this.vy = jumpForce;
      this.squashY = 0.6;
      this.justJumped = true;
    }

    // Gravity
    this.vy += PHYSICS.gravity * dt;
    if (this.vy > PHYSICS.maxFallSpeed) this.vy = PHYSICS.maxFallSpeed;

    // Move + collide
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    this.onGround = false;
    this.pushing = false;
    this._collide(platforms, walls);

    // Walk animation
    if (this.onGround && Math.abs(this.vx) > 10) {
      this.legPhase += dt * 8;
    } else if (this.onGround) {
      this.legPhase = 0;
    }

    // Squash/stretch
    if (!this.onGround && this.vy < -100) {
      // Going up — stretch
      this.squashY += (0.75 - this.squashY) * 0.2;
    } else if (!this.onGround && this.vy > 200) {
      // Falling — stretch down
      this.squashY += (1.2 - this.squashY) * 0.15;
    } else {
      this.squashY += (1 - this.squashY) * 0.25;
    }

    // Landing squash — snap on heavy touchdown
    if (!this.wasOnGround && this.onGround && this.vy > -10) {
      this.squashY = 0.72;
    }

    // Idle bob timer
    if (this.onGround && Math.abs(this.vx) < 5) {
      this.idleTime += dt;
    } else {
      this.idleTime = 0;
    }

    // One-frame event flags
    this.justLanded = !this.wasOnGround && this.onGround;
    this.wasOnGround = this.onGround;
  }

  _collide(platforms, walls = []) {
    // Platforms: one-way (land on top, pass through from below)
    for (const p of platforms) {
      this._collidePlatform(p, false);
    }
    // Walls (closed gates, crates): full solid — block from all directions
    for (const w of walls) {
      this._collidePlatform(w, true);
    }
  }

  // fullSolid=false: only land on top + block sides (platforms, one-way)
  // fullSolid=true:  also block from below (gates, solid walls)
  _collidePlatform(p, fullSolid = true) {
    const { x: px, y: py, w: pw, h: ph } = p;

    // AABB overlap
    if (this.x + this.w <= px || this.x >= px + pw) return;
    if (this.y + this.h <= py || this.y >= py + ph) return;

    const overlapLeft  = (this.x + this.w) - px;
    const overlapRight = (px + pw) - this.x;
    const overlapTop   = (this.y + this.h) - py;
    const overlapBot   = (py + ph) - this.y;

    const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBot);

    if (minOverlap === overlapTop && this.vy >= 0) {
      this.y = py - this.h;
      this.vy = 0;
      this.onGround = true;
    } else if (minOverlap === overlapBot && this.vy < 0 && fullSolid) {
      // Ceiling bounce — only for full-solid objects (gates)
      this.y = py + ph;
      this.vy = 0;
    } else if (minOverlap === overlapLeft) {
      this.x = px - this.w;
      this.vx = 0;
      this.pushing = true;
    } else if (minOverlap === overlapRight) {
      this.x = px + pw;
      this.vx = 0;
      this.pushing = true;
    }
  }

  draw(ctx) {
    ctx.save();

    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    const sx = this.facingRight ? 1 : -1;
    const sy = this.squashY;

    // Subtle idle bob when standing still
    const stableShape = Math.abs(this.squashY - 1) < 0.08;
    const idleBob = (this.onGround && Math.abs(this.vx) < 5 && stableShape)
      ? Math.sin(this.idleTime * 2.1) * 1.5
      : 0;
    ctx.translate(cx, cy + idleBob);
    ctx.scale(sx, sy);

    if (this.name === 'andy') {
      this._drawAndy(ctx);
    } else {
      this._drawAinu(ctx);
    }

    ctx.restore();

    // Boost aura
    if (this.boostActive) {
      this._drawAura(ctx, cx, cy);
    }

    // Kiss heart
    if (this.justKissed) {
      this._drawKissEffect(ctx, cx, this.y);
    }
  }

  _drawAndy(ctx) {
    // Body (wine red otter, round and chunky)
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.ellipse(0, 4, 16, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Belly (lighter)
    ctx.fillStyle = this.lightColor;
    ctx.beginPath();
    ctx.ellipse(0, 8, 9, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.ellipse(0, -14, 13, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ears (round otter)
    ctx.beginPath();
    ctx.arc(-10, -23, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(10, -23, 5, 0, Math.PI * 2);
    ctx.fill();

    // Face
    // Eyes
    ctx.fillStyle = '#1a0a10';
    ctx.beginPath();
    ctx.ellipse(-5, -15, 3, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(5, -15, 3, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye shine
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.ellipse(-4, -16, 1.2, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(6, -16, 1.2, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Nose
    ctx.fillStyle = '#d08060';
    ctx.beginPath();
    ctx.ellipse(0, -10, 4, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Whisker dots
    ctx.fillStyle = '#1a0a10';
    ctx.beginPath();
    ctx.arc(-4, -9, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(4, -9, 1, 0, Math.PI * 2);
    ctx.fill();

    // Tail (chunky otter tail — gentle wag)
    const tailWag = Math.sin(Date.now() / 600) * 0.18;
    ctx.fillStyle = this.darkColor;
    ctx.beginPath();
    ctx.ellipse(-18, 8, 8, 5, Math.PI * 0.2 + tailWag, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    const legOff = Math.sin(this.legPhase) * 5;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.ellipse(-7, 20 + legOff, 5, 7, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(7, 20 - legOff, 5, 7, -0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawAinu(ctx) {
    // Body (orange cat, slightly slender)
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.ellipse(0, 4, 14, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    // Belly stripe (lighter)
    ctx.fillStyle = this.lightColor;
    ctx.beginPath();
    ctx.ellipse(0, 7, 7, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.ellipse(0, -14, 12, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cat ears (pointy)
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.moveTo(-12, -22);
    ctx.lineTo(-6, -32);
    ctx.lineTo(0, -22);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(6, -32);
    ctx.lineTo(12, -22);
    ctx.closePath();
    ctx.fill();

    // Inner ear
    ctx.fillStyle = '#ffb8b8';
    ctx.beginPath();
    ctx.moveTo(-10, -23);
    ctx.lineTo(-6, -29);
    ctx.lineTo(-2, -23);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(2, -23);
    ctx.lineTo(6, -29);
    ctx.lineTo(10, -23);
    ctx.closePath();
    ctx.fill();

    // Eyes (slightly larger, dreamy)
    ctx.fillStyle = '#1a0a10';
    ctx.beginPath();
    ctx.ellipse(-4.5, -15, 3.2, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(4.5, -15, 3.2, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye shine
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.ellipse(-3.5, -16, 1.3, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(5.5, -16, 1.3, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Nose (small, cat)
    ctx.fillStyle = '#ff9090';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(-2.5, -8);
    ctx.lineTo(2.5, -8);
    ctx.closePath();
    ctx.fill();

    // Whiskers
    ctx.strokeStyle = 'rgba(100,60,20,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-3, -9); ctx.lineTo(-14, -8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-3, -7); ctx.lineTo(-13, -7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(3, -9); ctx.lineTo(14, -8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(3, -7); ctx.lineTo(13, -7);
    ctx.stroke();

    // Tail (curvy cat tail — gentle sway)
    const tailSway = Math.sin(Date.now() / 500) * 5;
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, 14);
    ctx.quadraticCurveTo(-28 + tailSway, tailSway * 0.4, -20 + tailSway * 0.6, -10);
    ctx.stroke();

    // Tail tip
    ctx.fillStyle = this.lightColor;
    ctx.beginPath();
    ctx.arc(-20 + tailSway * 0.6, -10, 5, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    const legOff = Math.sin(this.legPhase) * 4;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.ellipse(-6, 20 + legOff, 4, 6, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(6, 20 - legOff, 4, 6, -0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawAura(ctx, cx, cy) {
    const t = Date.now() / 160;
    const pulse = 1 + 0.07 * Math.sin(t);
    const isAndy = this.name === 'andy';
    const fill  = isAndy ? 'rgba(200, 70, 95, 0.22)'  : 'rgba(38, 130, 110, 0.22)';
    const rim   = isAndy ? 'rgba(220, 110, 135, 0.6)' : 'rgba(55, 160, 135, 0.6)';
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, (this.w / 2 + 18) * pulse, (this.h / 2 + 18) * pulse, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy, (this.w / 2 + 10) * pulse, (this.h / 2 + 10) * pulse, 0, 0, Math.PI * 2);
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  _drawKissEffect(ctx, cx, topY) {
    const progress = 1 - this.kissTimer / 600;
    const rise  = progress * 36;
    const alpha = this.kissTimer / 600;
    const hx = cx + (this.facingRight ? 14 : -14);
    const hy = topY - 18 - rise;
    const s  = 11 + progress * 5;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Heart body
    ctx.fillStyle = '#ff4f6e';
    ctx.beginPath();
    ctx.moveTo(hx, hy + s * 0.32);
    ctx.bezierCurveTo(hx, hy - s * 0.12, hx - s * 0.85, hy - s * 0.12, hx - s * 0.85, hy + s * 0.32);
    ctx.bezierCurveTo(hx - s * 0.85, hy + s * 0.72, hx, hy + s * 1.12, hx, hy + s * 1.44);
    ctx.bezierCurveTo(hx, hy + s * 1.12, hx + s * 0.85, hy + s * 0.72, hx + s * 0.85, hy + s * 0.32);
    ctx.bezierCurveTo(hx + s * 0.85, hy - s * 0.12, hx, hy - s * 0.12, hx, hy + s * 0.32);
    ctx.fill();

    // Shine
    ctx.globalAlpha = alpha * 0.55;
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.ellipse(hx - s * 0.28, hy + s * 0.08, s * 0.18, s * 0.12, -0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Used for canvas bounds clamping
  clampToBounds(minX, maxX) {
    if (this.x < minX) { this.x = minX; this.vx = 0; }
    if (this.x + this.w > maxX) { this.x = maxX - this.w; this.vx = 0; }
  }
}
