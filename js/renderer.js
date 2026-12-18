// Custom 2D Canvas Renderer for Cosmic Courier

class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 1280;
    this.height = 720;
    this.stars = this.createStarfield(140);
    this.particles = [];
    this.popups = [];
    this.shakeTime = 0;
    this.shakeIntensity = 0;
  }

  createStarfield(count) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        size: Math.random() * 2 + 0.6,
        depth: Math.random() * 0.7 + 0.2,
        twinkle: Math.random() * Math.PI * 2
      });
    }
    return stars;
  }

  triggerShake(intensity = 8, duration = 0.25) {
    this.shakeIntensity = intensity;
    this.shakeTime = duration;
  }

  spawnParticles(x, y, color, count = 16, speed = 150) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = (Math.random() * 0.7 + 0.3) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        size: Math.random() * 3.5 + 1.5,
        color
      });
    }
  }

  spawnThrust(x, y, angle) {
    const backX = x - Math.cos(angle) * 20;
    const backY = y - Math.sin(angle) * 20;
    const spread = (Math.random() - 0.5) * 0.5;
    const spd = 90 + Math.random() * 60;
    this.particles.push({
      x: backX,
      y: backY,
      vx: -Math.cos(angle + spread) * spd,
      vy: -Math.sin(angle + spread) * spd,
      life: 0.22 + Math.random() * 0.14,
      maxLife: 0.36,
      size: Math.random() * 3 + 2,
      color: Math.random() > 0.4 ? '#00f0ff' : '#ffb020'
    });
  }

  spawnPopup(x, y, text, color = '#ffb020') {
    this.popups.push({ x, y, text, color, life: 1.0, maxLife: 1.0 });
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y -= 36 * dt;
      pop.life -= dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }
  }

  drawBackground(time, camOffsetX = 0, camOffsetY = 0) {
    const ctx = this.ctx;
    const grad = ctx.createRadialGradient(
      this.width * 0.5, this.height * 0.4, 60,
      this.width * 0.5, this.height * 0.5, this.width * 0.8
    );
    grad.addColorStop(0, '#161130');
    grad.addColorStop(1, '#070b19');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle nebula clouds
    const neb1 = ctx.createRadialGradient(
      this.width * 0.25, this.height * 0.3, 10,
      this.width * 0.25, this.height * 0.3, 280
    );
    neb1.addColorStop(0, 'rgba(45, 123, 255, 0.1)');
    neb1.addColorStop(1, 'rgba(45, 123, 255, 0)');
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, this.width, this.height);

    // Parallax stars
    for (const s of this.stars) {
      const px = (s.x - camOffsetX * s.depth + this.width) % this.width;
      const py = (s.y - camOffsetY * s.depth + this.height) % this.height;
      const alpha = 0.45 + 0.45 * Math.sin(time * 2 + s.twinkle);
      ctx.fillStyle = `rgba(220, 238, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, py, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPlanets(planets) {
    const ctx = this.ctx;
    for (const pl of planets) {
      ctx.save();
      const grad = ctx.createRadialGradient(
        pl.x - pl.radius * 0.3, pl.y - pl.radius * 0.3, pl.radius * 0.1,
        pl.x, pl.y, pl.radius
      );
      grad.addColorStop(0, pl.color1);
      grad.addColorStop(1, pl.color2);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pl.x, pl.y, pl.radius, 0, Math.PI * 2);
      ctx.fill();

      if (pl.ring) {
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(pl.x, pl.y, pl.radius * 1.55, pl.radius * 0.42, -0.3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawDeliveryZone(zone, time, allCollected) {
    const ctx = this.ctx;
    const pulse = 1 + 0.08 * Math.sin(time * 4);
    ctx.save();
    ctx.translate(zone.x, zone.y);

    // Outer glow ring
    ctx.strokeStyle = allCollected ? '#2ed573' : (zone.ringColor || '#00f0ff');
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
    ctx.rotate(time * 0.6);
    ctx.beginPath();
    ctx.arc(0, 0, zone.radius * pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = allCollected ? 'rgba(46, 213, 115, 0.16)' : 'rgba(0, 240, 255, 0.1)';
    ctx.beginPath();
    ctx.arc(0, 0, zone.radius * 0.78, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    ctx.fillStyle = allCollected ? '#2ed573' : '#00f0ff';
    ctx.font = 'bold 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(zone.label, zone.x, zone.y + zone.radius + 18);
  }

  drawPackages(packages, time) {
    const ctx = this.ctx;
    for (const pkg of packages) {
      if (pkg.collected) continue;
      ctx.save();
      ctx.translate(pkg.x, pkg.y);
      ctx.rotate(time * 1.4);

      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, pkg.radius * 1.6);
      glow.addColorStop(0, 'rgba(255, 176, 32, 0.55)');
      glow.addColorStop(1, 'rgba(255, 176, 32, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, pkg.radius * 1.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffb020';
      ctx.strokeStyle = '#fff3d6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.rect(-11, -11, 22, 22);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  drawObstacles(obstacles, time) {
    const ctx = this.ctx;
    obstacles.forEach((obs, idx) => {
      ctx.save();
      ctx.translate(obs.x, obs.y);
      ctx.rotate(time * (idx % 2 === 0 ? 0.25 : -0.2));
      ctx.fillStyle = '#2b334d';
      ctx.strokeStyle = '#5a6b99';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const sides = 7;
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const r = obs.radius * (i % 2 === 0 ? 1 : 0.84);
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  }

  drawMovingBlockers(blockers) {
    const ctx = this.ctx;
    for (const b of blockers) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 71, 87, 0.25)';
      ctx.strokeStyle = '#ff4757';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  drawShip(ship) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);

    if (ship.invulnTime > 0) {
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.stroke();
      if (Math.floor(ship.invulnTime * 12) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }
    }

    // Ship body
    ctx.fillStyle = '#eef4ff';
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-14, -13);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-14, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cockpit
    ctx.fillStyle = '#2d7bff';
    ctx.beginPath();
    ctx.ellipse(3, 0, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cargo indicator on ship
    if (ship.carrying > 0) {
      ctx.fillStyle = '#ffb020';
      ctx.beginPath();
      ctx.arc(-6, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawParticles() {
    const ctx = this.ctx;
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const pop of this.popups) {
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.fillStyle = pop.color;
      ctx.font = 'bold 16px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;
  }

  renderMenuScene(time) {
    this.drawBackground(time, time * 18, time * 6);
    this.drawParticles();
  }

  renderGame(state) {
    const ctx = this.ctx;
    ctx.save();
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y -= 36 * dt;
      pop.life -= dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
    if (this.shakeTime > 0) {
      const dx = (Math.random() - 0.5) * this.shakeIntensity;
      const dy = (Math.random() - 0.5) * this.shakeIntensity;
      ctx.translate(dx, dy);
    }

    this.drawBackground(state.elapsed, state.ship.x * 0.08, state.ship.y * 0.08);
    this.drawPlanets(state.level.planets);
    this.drawDeliveryZone(state.level.deliveryZone, state.elapsed, state.allCollected);
    this.drawPackages(state.packages, state.elapsed);
    this.drawObstacles(state.level.obstacles, state.elapsed);
    this.drawMovingBlockers(state.movingBlockers);
    this.drawParticles();
    this.drawShip(state.ship);

    if (state.allCollected) {
      const dz = state.level.deliveryZone;
      const dx = dz.x - state.ship.x;
      const dy = dz.y - state.ship.y;
      const dist = Math.hypot(dx, dy);
      if (dist > dz.radius + 45) {
        const ang = Math.atan2(dy, dx);
        const ax = state.ship.x + Math.cos(ang) * 34;
        const ay = state.ship.y + Math.sin(ang) * 34;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        ctx.fillStyle = '#2ed573';
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-4, -5);
        ctx.lineTo(-4, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.restore();
  }
}
