import { CANVAS_WIDTH, CANVAS_HEIGHT, KISS, COLORS } from './config.js';
import { input } from './input.js';
import { Player } from './player.js';
import { drawBackground } from './renderer.js';
import { drawTitleScreen, drawHUD, drawEndingScreen, drawKissHint, roundRect } from './ui.js';
import { LEVEL_BUILDERS } from './levels.js';

// ─── Game states ──────────────────────────────────────────────────────────────
const S = {
  TITLE: 'title',
  PLAYING: 'playing',
  ENDING: 'ending',
};

export class Game {
  constructor(ctx) {
    this.ctx = ctx;
    this.state = S.TITLE;
    this.levelIndex = 0;
    this.level = null;

    this.andy = null;
    this.ainu = null;

    // Transition: simple overlay fade independent of state
    this.fadeAlpha = 0;         // 0=transparent, 1=opaque
    this._fadeDir = 0;          // +1=fade to black, -1=fade to clear
    this._fadeCallback = null;  // called when fade reaches 1 (peak)

    // Ending
    this.endingPhase = 0;
    this.endingTimer = 0;
    this.textAlpha = 0;

    // Dual-switch latch: keeps gate open for 2 s after both players step off
    this._dualGateLatch = 0;

    // Landing / jump particles
    this.particles = [];

    // Hints
    this.activeHint = null;
    this.hintTimer = 0;
    this.shownHints = new Set();
  }

  start() {
    this.state = S.TITLE;
  }

  // Fade to black, call cb at peak, then fade back in
  _fadeTransition(cb) {
    this._fadeDir = 1;
    this.fadeAlpha = 0;
    this._fadeCallback = cb;
  }

  _loadLevel(index) {
    this.levelIndex = index;
    this.level = LEVEL_BUILDERS[index]();

    const { spawnAndy, spawnAinu } = this.level;

    this.andy = new Player({
      x: spawnAndy.x, y: spawnAndy.y,
      name: 'andy',
      color: COLORS.andy,
      lightColor: COLORS.andyLight,
      darkColor: COLORS.andyDark,
      controls: { left: 'KeyA', right: 'KeyD', jump: 'KeyW' },
    });

    this.ainu = new Player({
      x: spawnAinu.x, y: spawnAinu.y,
      name: 'ainu',
      color: COLORS.ainu,
      lightColor: COLORS.ainuLight,
      darkColor: COLORS.ainuDark,
      controls: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp' },
    });

    this.shownHints = new Set();
    this.activeHint = null;
    this.hintTimer = 0;
    this._dualGateLatch = 0;
    this.particles = [];
  }

  // Returns { walkSurfaces, walls }
  // walkSurfaces: one-way (land on top, pass through from below)
  // walls: full-solid (block all sides) — closed gates
  _getSolids() {
    const { platforms, gates } = this.level;
    const walls = [];
    for (const g of gates) {
      const r = g.collisionRect;
      if (r) walls.push(r);
    }
    return { walkSurfaces: platforms, walls };
  }

  // ─── Update ──────────────────────────────────────────────────────────────────
  update(dt) {
    // Fade animation (independent of state)
    if (this._fadeDir !== 0) {
      const speed = 2.8;
      this.fadeAlpha += this._fadeDir * speed * dt;

      if (this._fadeDir === 1 && this.fadeAlpha >= 1) {
        this.fadeAlpha = 1;
        this._fadeDir = -1;
        if (this._fadeCallback) {
          this._fadeCallback();
          this._fadeCallback = null;
        }
      } else if (this._fadeDir === -1 && this.fadeAlpha <= 0) {
        this.fadeAlpha = 0;
        this._fadeDir = 0;
      }
    }

    if (this.state === S.TITLE) {
      if (input.wasPressed('Enter') && this._fadeDir === 0) {
        this._loadLevel(0);
        this._fadeTransition(() => { this.state = S.PLAYING; });
      }
      return;
    }

    if (this.state === S.PLAYING) {
      this._updatePlaying(dt);
      return;
    }

    if (this.state === S.ENDING) {
      this._updateEnding(dt);
      return;
    }
  }

  _updatePlaying(dt) {
    const { platforms, crates, switches, gates, portals, hazards } = this.level;

    // Update gate animations
    for (const g of gates) g.update(dt);

    // Build collision lists (one-way platforms vs full-solid gates)
    const { walkSurfaces, walls } = this._getSolids();

    // Update players
    this.andy.update(dt, walkSurfaces, walls);
    this.ainu.update(dt, walkSurfaces, walls);

    // Canvas bounds
    this.andy.clampToBounds(0, CANVAS_WIDTH);
    this.ainu.clampToBounds(0, CANVAS_WIDTH);

    // Landing dust particles
    if (this.andy.justLanded) this._spawnLandParticles(this.andy);
    if (this.ainu.justLanded) this._spawnLandParticles(this.ainu);

    // Crate physics (vs platforms + closed gates)
    const crateCollidables = [...platforms];
    for (const g of gates) { const r = g.collisionRect; if (r) crateCollidables.push(r); }

    for (const c of crates) {
      c.update(dt, crateCollidables);
      // Push before collision resolution so player.vx hasn't been zeroed yet
      c.tryPush(this.andy, dt);
      c.tryPush(this.ainu, dt);
      // Crates are full-solid for players (block all sides including from below)
      this.andy._collidePlatform(c, true);
      this.ainu._collidePlatform(c, true);
    }

    // Switches
    for (const sw of switches) {
      sw.checkActivation([this.andy, this.ainu], crates);
    }

    // Dual-switch gate (Level 3) — evaluated after all switches update.
    // Latch keeps gate open 2 s after both players step off so they can walk through.
    if (this.level._dualSwitchGate) {
      const bothActive = this.level._dualSw1.active && this.level._dualSw2.active;
      if (bothActive) {
        this._dualGateLatch = 2000;
      } else if (this._dualGateLatch > 0) {
        this._dualGateLatch -= dt * 1000;
      }
      this.level._dualSwitchGate.open = bothActive || this._dualGateLatch > 0;
    }

    // Kiss
    this._checkKiss();

    // Portal
    for (const portal of portals) {
      portal.update(dt);
      if (portal.containsPlayer(this.andy) && portal.containsPlayer(this.ainu)) {
        this._onPortalReached();
        return;
      }
    }

    // Hazards + falling off screen
    for (const hz of hazards) {
      if (hz.containsPlayer(this.andy) || hz.containsPlayer(this.ainu)) {
        this._resetLevel();
        return;
      }
    }
    if (this.andy.y > CANVAS_HEIGHT + 80 || this.ainu.y > CANVAS_HEIGHT + 80) {
      this._resetLevel();
      return;
    }

    // Hints
    this._updateHints(dt);

    // Particles
    this._updateParticles(dt);
  }

  _checkKiss() {
    if (!input.wasPressed(KISS.key)) return;

    const dist = Math.hypot(
      (this.andy.x + this.andy.w / 2) - (this.ainu.x + this.ainu.w / 2),
      (this.andy.y + this.andy.h / 2) - (this.ainu.y + this.ainu.h / 2)
    );

    if (dist <= KISS.range) {
      if (!this.andy.onCooldown) this.andy.activateBoost();
      if (!this.ainu.onCooldown) this.ainu.activateBoost();
    }
  }

  _onPortalReached() {
    if (this._fadeDir !== 0) return; // already transitioning
    if (this.levelIndex < 2) {
      const nextIdx = this.levelIndex + 1;
      this._fadeTransition(() => {
        this._loadLevel(nextIdx);
        this.state = S.PLAYING;
      });
    } else {
      this._fadeTransition(() => {
        this.state = S.ENDING;
        this.endingPhase = 0;
        this.endingTimer = 0;
        this.textAlpha = 0;
      });
    }
  }

  _resetLevel() {
    const { spawnAndy, spawnAinu } = this.level;
    this.andy.x = spawnAndy.x; this.andy.y = spawnAndy.y;
    this.andy.vx = 0; this.andy.vy = 0;
    this.ainu.x = spawnAinu.x; this.ainu.y = spawnAinu.y;
    this.ainu.vx = 0; this.ainu.vy = 0;

    // Rebuild crates to original positions
    const freshLevel = LEVEL_BUILDERS[this.levelIndex]();
    this.level.crates.length = 0;
    for (const c of freshLevel.crates) this.level.crates.push(c);
  }

  _updateHints(dt) {
    if (!this.level.hints) return;
    if (!this.activeHint) {
      for (const hint of this.level.hints) {
        if (this.shownHints.has(hint.text)) continue;
        const near = Math.abs(this.andy.x - hint.trigger) < 80
                  || Math.abs(this.ainu.x - hint.trigger) < 80;
        if (near) {
          this.activeHint = hint;
          this.hintTimer = 3500;
          break;
        }
      }
    } else {
      this.hintTimer -= dt * 1000;
      if (this.hintTimer <= 0) {
        this.shownHints.add(this.activeHint.text);
        this.activeHint = null;
      }
    }
  }

  _updateEnding(dt) {
    this.endingTimer += dt * 1000;
    if (this.endingPhase === 0 && this.endingTimer > 800)  this.endingPhase = 1;
    if (this.endingPhase === 1 && this.endingTimer > 2200) this.endingPhase = 2;
    if (this.endingPhase === 2) {
      this.textAlpha = Math.min(1, this.textAlpha + dt * 0.7);
    }
    if (input.wasPressed('Enter') && this.textAlpha > 0.8 && this._fadeDir === 0) {
      this._fadeTransition(() => {
        this._loadLevel(0);
        this.state = S.PLAYING;
      });
    }
  }

  // ─── Draw ────────────────────────────────────────────────────────────────────
  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (this.state === S.TITLE) {
      drawBackground(ctx, 'title');
      drawTitleScreen(ctx);

    } else if (this.state === S.PLAYING && this.level) {
      drawBackground(ctx, this.levelIndex);
      this._drawLevel();
      this._drawParticles();
      this.ainu.draw(ctx);
      this.andy.draw(ctx);
      this._drawFloatingHint();
      this._drawKissProximityHint();
      drawHUD(ctx, this.andy, this.ainu, this.levelIndex);

    } else if (this.state === S.ENDING) {
      drawBackground(ctx, 'ending');
      this._drawEndingScene();
      drawEndingScreen(ctx, this.endingPhase, this.textAlpha);
    }

    // Fade overlay — drawn on top of everything
    if (this.fadeAlpha > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(8, 4, 16, ${this.fadeAlpha})`;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.restore();
    }
  }

  _spawnLandParticles(player) {
    const cx = player.x + player.w / 2;
    const cy = player.y + player.h;
    const col = player.name === 'andy' ? '#c45a78' : '#e07030';
    for (let i = 0; i < 5; i++) {
      const angle = Math.PI + (Math.random() - 0.5) * Math.PI * 0.75;
      const speed = 40 + Math.random() * 80;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * player.w * 0.6,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        life: 1.0,
        decay: 2.2 + Math.random() * 1.2,
        r: 2 + Math.random() * 2.5,
        color: col,
      });
    }
  }

  _updateParticles(dt) {
    for (const p of this.particles) {
      p.vy += 500 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= p.decay * dt;
    }
    this.particles = this.particles.filter(p => p.life > 0);
  }

  _drawParticles() {
    const ctx = this.ctx;
    ctx.save();
    for (const p of this.particles) {
      ctx.globalAlpha = p.life * 0.75;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * Math.max(p.life, 0.1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawLevel() {
    const { platforms, crates, switches, gates, portals } = this.level;
    for (const p of platforms) p.draw(this.ctx);
    for (const c of crates) c.draw(this.ctx);
    for (const sw of switches) sw.draw(this.ctx);
    for (const g of gates) g.draw(this.ctx);
    for (const portal of portals) portal.draw(this.ctx);
  }

  _drawFloatingHint() {
    if (!this.activeHint) return;
    const ctx = this.ctx;
    const alpha = Math.min(1, this.hintTimer / 500);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(10, 10, 30, 0.8)';
    const tw = ctx.measureText(this.activeHint.text).width + 28;
    roundRect(ctx, this.activeHint.x - tw / 2, this.activeHint.y - 28, tw, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#ffeebb';
    ctx.font = '14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.activeHint.text, this.activeHint.x, this.activeHint.y - 8);
    ctx.restore();
  }

  _drawKissProximityHint() {
    if (!this.andy || !this.ainu) return;
    if (this.andy.boostActive || this.ainu.boostActive) return;
    if (this.andy.onCooldown && this.ainu.onCooldown) return;

    const dist = Math.hypot(
      (this.andy.x + this.andy.w / 2) - (this.ainu.x + this.ainu.w / 2),
      (this.andy.y + this.andy.h / 2) - (this.ainu.y + this.ainu.h / 2)
    );

    if (dist < KISS.range * 1.3 && dist > 10) {
      const mx = (this.andy.x + this.andy.w / 2 + this.ainu.x + this.ainu.w / 2) / 2;
      const my = Math.min(this.andy.y, this.ainu.y) - 22;
      drawKissHint(this.ctx, mx, my);
    }
  }

  _drawEndingScene() {
    const ctx = this.ctx;
    const w = CANVAS_WIDTH;
    const h = CANVAS_HEIGHT;

    // Floor
    ctx.fillStyle = '#d4b890';
    ctx.fillRect(0, h * 0.75, w, h * 0.25);

    // Bed frame
    ctx.fillStyle = '#c8a870';
    roundRect(ctx, w * 0.08, h * 0.52, w * 0.52, h * 0.38, 14);
    ctx.fill();
    ctx.strokeStyle = '#a07840';
    ctx.lineWidth = 3;
    roundRect(ctx, w * 0.08, h * 0.52, w * 0.52, h * 0.38, 14);
    ctx.stroke();

    // Pillow
    ctx.fillStyle = '#f0e8d8';
    roundRect(ctx, w * 0.10, h * 0.54, 190, 85, 12);
    ctx.fill();
    ctx.strokeStyle = '#d0c0a8';
    ctx.lineWidth = 2;
    roundRect(ctx, w * 0.10, h * 0.54, 190, 85, 12);
    ctx.stroke();

    // Blanket
    ctx.fillStyle = '#26524f';
    roundRect(ctx, w * 0.08, h * 0.67, w * 0.52, h * 0.16, 10);
    ctx.fill();
    ctx.strokeStyle = '#1a3a38';
    ctx.lineWidth = 2;
    roundRect(ctx, w * 0.08, h * 0.67, w * 0.52, h * 0.16, 10);
    ctx.stroke();

    // Ainu sleeping
    ctx.save();
    ctx.translate(w * 0.22, h * 0.615);
    ctx.fillStyle = COLORS.ainu;
    ctx.beginPath();
    ctx.ellipse(0, 0, 38, 20, 0.25, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.fillStyle = COLORS.ainu;
    ctx.beginPath();
    ctx.ellipse(38, -12, 18, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ears
    ctx.beginPath();
    ctx.moveTo(28, -24); ctx.lineTo(22, -36); ctx.lineTo(36, -26); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(40, -24); ctx.lineTo(46, -36); ctx.lineTo(52, -24); ctx.closePath(); ctx.fill();
    // Eyes closed
    ctx.strokeStyle = '#3a1a0a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(33, -15, 5, 0.1, Math.PI - 0.1); ctx.stroke();
    ctx.beginPath(); ctx.arc(44, -15, 5, 0.1, Math.PI - 0.1); ctx.stroke();
    // Smile
    ctx.beginPath();
    ctx.arc(38, -10, 5, 0.1, Math.PI - 0.1);
    ctx.stroke();
    ctx.restore();

    // Andy sleeping
    ctx.save();
    ctx.translate(w * 0.38, h * 0.635);
    ctx.fillStyle = COLORS.andy;
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 17, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.andy;
    ctx.beginPath();
    ctx.ellipse(-28, -10, 15, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ears
    ctx.beginPath(); ctx.arc(-36, -20, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-22, -20, 7, 0, Math.PI * 2); ctx.fill();
    // Eyes closed
    ctx.strokeStyle = '#3a1a0a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(-32, -12, 4, 0.1, Math.PI - 0.1); ctx.stroke();
    ctx.beginPath(); ctx.arc(-23, -12, 4, 0.1, Math.PI - 0.1); ctx.stroke();
    ctx.restore();

    // Floating Z's — each drifts upward from the pillow area and fades
    const t = Date.now() / 1000;
    ctx.fillStyle = 'rgba(100, 180, 160, 1)';
    ctx.textAlign = 'center';
    const cycle = 3.2;
    const zDefs = [
      { phaseOff: 0,   size: 14, bx: w * 0.28 },
      { phaseOff: 1.1, size: 18, bx: w * 0.31 },
      { phaseOff: 2.2, size: 23, bx: w * 0.35 },
    ];
    const baseY = h * 0.50;
    for (const z of zDefs) {
      const phase = ((t + z.phaseOff) % cycle) / cycle; // 0→1 over cycle
      const alpha = Math.sin(phase * Math.PI) * 0.72;
      const yOff  = phase * 68;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = `bold ${z.size}px Georgia, serif`;
      ctx.fillText('z', z.bx, baseY - yOff);
      ctx.restore();
    }
  }
}
