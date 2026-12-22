interface FloatingLabel {
  text: string;
  color: string;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  scale: number;
}

interface Shockwave {
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
  width: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpColor(c1: [number, number, number], c2: [number, number, number], t: number): string {
  const r = Math.round(lerp(c1[0], c2[0], t));
  const g = Math.round(lerp(c1[1], c2[1], t));
  const b = Math.round(lerp(c1[2], c2[2], t));
  return `rgb(${r}, ${g}, ${b})`;
}

const GREEN: [number, number, number] = [57, 255, 20]; // #39ff14
const AMBER: [number, number, number] = [255, 176, 0]; // #ffb000
const RED: [number, number, number] = [255, 42, 42]; // #ff2a2a

function heatColor(ratio: number): string {
  const r = clamp(ratio, 0, 1);
  if (r < 0.55) {
    return lerpColor(GREEN, AMBER, r / 0.55);
  }
  return lerpColor(AMBER, RED, (r - 0.55) / 0.45);
}

/**
 * 100% coded Industrial Nuclear CRT reactor core renderer.
 * Lightweight 2D Canvas designed to run smoothly at 60 FPS even on modest laptops.
 */
export class ReactorCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private resizeObserver: ResizeObserver | null = null;
  private rafId: number | null = null;
  private lastTime = 0;

  private width = 320;
  private height = 320;
  private dpr = 1;

  // Game state inputs
  private targetHeat = 20;
  private displayHeat = 20;
  private thresholdHint = 100;
  private multiplier = 1;
  private critical = false;

  // Animation state
  private elapsed = 0;
  private outerAngle = 0;
  private innerAngle = 0;
  private shake = 0;
  private flash = 0;
  private coreFlare = 0;

  // FX pools
  private labels: FloatingLabel[] = [];
  private waves: Shockwave[] = [];
  private particles: Particle[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: true });
    if (!context) {
      throw new Error('Could not initialize 2D context for ReactorCanvas');
    }
    this.ctx = context;
    this.resize();

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(canvas);
    }

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  public updateState(heat: number, thresholdHint: number, multiplier: number, critical: boolean): void {
    this.targetHeat = Math.max(0, heat);
    this.thresholdHint = Math.max(40, thresholdHint);
    this.multiplier = Math.max(1, multiplier);
    this.critical = critical;
  }

  public triggerPulse(label: string, color: string, intensity = 1): void {
    const scale = clamp(intensity, 0.5, 2.2);
    const minDim = Math.min(this.width, this.height);

    this.waves.push({
      radius: minDim * 0.14,
      maxRadius: minDim * (0.42 + scale * 0.1),
      color,
      life: 0,
      maxLife: 0.52,
      width: 2.2 + scale * 1.4,
    });

    // Stagger position vertically & slightly horizontally if another active label is nearby
    const minGapY = Math.max(22, minDim * 0.095);
    const spawnXBase = (Math.random() - 0.5) * minDim * 0.14;
    let spawnY = -minDim * 0.08;
    let spawnX = spawnXBase;

    const recentLabels = this.labels.filter((l) => l.life < l.maxLife * 0.72);
    for (let attempt = 0; attempt < 5; attempt++) {
      const collides = recentLabels.some(
        (l) => Math.abs(l.y - spawnY) < minGapY && Math.abs(l.x - spawnX) < minDim * 0.34
      );
      if (!collides) break;
      spawnY -= minGapY;
      spawnX = (attempt % 2 === 0 ? 1 : -1) * minDim * 0.09;
    }

    // Clamp so staggered labels stay inside the visible chamber
    spawnY = Math.max(-minDim * 0.36, spawnY);

    this.labels.push({
      text: label,
      color,
      x: spawnX,
      y: spawnY,
      vy: -(48 + scale * 22),
      life: 0,
      maxLife: 1.05,
      scale: clamp(0.95 + (scale - 1) * 0.28, 0.85, 1.45),
    });

    this.shake = Math.min(18, this.shake + 3.5 * scale);
    this.coreFlare = Math.min(1.4, this.coreFlare + 0.55 * scale);

    if (this.labels.length > 10) this.labels.shift();
    if (this.waves.length > 8) this.waves.shift();
  }

  public triggerExplosion(): void {
    const minDim = Math.min(this.width, this.height);
    this.shake = 24;
    this.flash = 1.0;
    this.coreFlare = 1.8;

    this.waves.push(
      {
        radius: minDim * 0.06,
        maxRadius: minDim * 0.72,
        color: '#ff2a2a',
        life: 0,
        maxLife: 0.72,
        width: 7,
      },
      {
        radius: minDim * 0.04,
        maxRadius: minDim * 0.56,
        color: '#ffb000',
        life: 0,
        maxLife: 0.54,
        width: 4,
      }
    );

    const colors = ['#ffffff', '#ffb000', '#ff5a1f', '#ff2a2a', '#39ff14'];
    const count = 56;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.22;
      const spd = minDim * (0.28 + Math.random() * 0.95);
      this.particles.push({
        x: 0,
        y: 0,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 1.8 + Math.random() * 3.8,
        color: colors[i % colors.length],
        life: 0,
        maxLife: 0.45 + Math.random() * 0.65,
      });
    }

    if (this.particles.length > 90) {
      this.particles.splice(0, this.particles.length - 90);
    }

    this.labels.push({
      text: 'MELTDOWN',
      color: '#ff2a2a',
      x: 0,
      y: -minDim * 0.06,
      vy: -36,
      life: 0,
      maxLife: 1.4,
      scale: 1.45,
    });
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
  }

  private resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(120, Math.round(rect.width || this.canvas.width || 320));
    const h = Math.max(120, Math.round(rect.height || this.canvas.height || 320));
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    if (w !== this.width || h !== this.height || dpr !== this.dpr) {
      this.width = w;
      this.height = h;
      this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
  }

  private loop = (now: number): void => {
    const dt = clamp((now - this.lastTime) / 1000, 0.001, 0.05);
    this.lastTime = now;

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    this.elapsed += dt;
    this.displayHeat = lerp(this.displayHeat, this.targetHeat, 1 - Math.exp(-8 * dt));

    const ratio = clamp(this.displayHeat / this.thresholdHint, 0, 1.3);
    const spinBoost = 0.25 + ratio * 1.15 + Math.min(1.6, (this.multiplier - 1) * 0.22);

    this.outerAngle += dt * spinBoost * (this.critical ? 1.35 : 0.72);
    this.innerAngle -= dt * spinBoost * 1.18;

    this.shake = Math.max(0, this.shake - dt * 28);
    this.flash = Math.max(0, this.flash - dt * 2.2);
    this.coreFlare = Math.max(0, this.coreFlare - dt * 2.6);

    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.life += dt;
      if (w.life >= w.maxLife) {
        this.waves.splice(i, 1);
      } else {
        const p = 1 - Math.pow(1 - w.life / w.maxLife, 3);
        w.radius = lerp(w.radius, w.maxRadius, p * 0.35 + dt * 4);
      }
    }

    for (let i = this.labels.length - 1; i >= 0; i--) {
      const l = this.labels[i];
      l.life += dt;
      if (l.life >= l.maxLife) {
        this.labels.splice(i, 1);
      } else {
        l.y += l.vy * dt;
        l.vy *= Math.exp(-1.8 * dt);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.exp(-2.1 * dt);
        p.vy *= Math.exp(-2.1 * dt);
        p.vy += 45 * dt;
      }
    }
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const r = Math.min(w, h) * 0.44;
    const ratio = clamp(this.displayHeat / this.thresholdHint, 0, 1.25);
    const color = heatColor(ratio);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, w, h);

    // Subtle CRT dark chamber background
    const bgGrad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r * 1.25);
    bgGrad.addColorStop(0, '#0f1611');
    bgGrad.addColorStop(0.68, '#080c09');
    bgGrad.addColorStop(1, '#040604');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Micro-shake offset
    const ambientShake = ratio > 0.85 ? (ratio - 0.85) * 4.2 : 0;
    const totalShake = this.shake + (this.critical ? 2.6 : ambientShake);
    const sx = totalShake > 0 ? (Math.random() - 0.5) * totalShake : 0;
    const sy = totalShake > 0 ? (Math.random() - 0.5) * totalShake : 0;

    ctx.translate(cx + sx, cy + sy);

    // 1. Faint polar CRT radar grid
    ctx.strokeStyle = 'rgba(57, 255, 20, 0.075)';
    ctx.lineWidth = 1;
    for (const frac of [0.32, 0.58, 0.86]) {
      ctx.beginPath();
      ctx.arc(0, 0, r * frac, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-r * 0.98, 0);
    ctx.lineTo(r * 0.98, 0);
    ctx.moveTo(0, -r * 0.98);
    ctx.lineTo(0, r * 0.98);
    ctx.stroke();

    // 2. Outer rotating containment ring (industrial bolts & arcs)
    ctx.save();
    ctx.rotate(this.outerAngle);
    const outerR = r * 0.84;
    ctx.strokeStyle = 'rgba(200, 220, 205, 0.16)';
    ctx.lineWidth = Math.max(2, r * 0.035);
    for (let i = 0; i < 6; i++) {
      const a0 = (i * Math.PI) / 3 + 0.12;
      const a1 = ((i + 1) * Math.PI) / 3 - 0.12;
      ctx.beginPath();
      ctx.arc(0, 0, outerR, a0, a1);
      ctx.stroke();
    }
    // Rivet notches
    ctx.fillStyle = color;
    for (let i = 0; i < 12; i++) {
      const ang = (i * Math.PI) / 6;
      const bx = Math.cos(ang) * (outerR + r * 0.045);
      const by = Math.sin(ang) * (outerR + r * 0.045);
      ctx.globalAlpha = i % 2 === 0 ? 0.65 : 0.25;
      ctx.fillRect(bx - 1.5, by - 1.5, 3, 3);
    }
    ctx.restore();

    // 3. Inner counter-rotating magnetic coil ring
    ctx.save();
    ctx.rotate(this.innerAngle);
    const innerR = r * 0.61;
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.36 + (this.critical ? 0.28 : 0);
    ctx.lineWidth = 2;
    ctx.setLineDash([r * 0.14, r * 0.09]);
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 4. Pulsing plasma core
    const pulseSpeed = 3.2 + ratio * 7.5 + (this.critical ? 5 : 0);
    const pulse = Math.sin(this.elapsed * pulseSpeed) * 0.08 + 1;
    const coreR = r * (0.28 + ratio * 0.09) * pulse + this.coreFlare * r * 0.06;

    const glow = ctx.createRadialGradient(0, 0, coreR * 0.08, 0, 0, coreR * 2.15);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.22, color);
    glow.addColorStop(0.62, ratio > 0.72 ? 'rgba(255, 42, 42, 0.22)' : 'rgba(57, 255, 20, 0.16)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, coreR * 2.15, 0, Math.PI * 2);
    ctx.fill();

    // Rotating crisp hexagonal core cage
    ctx.save();
    ctx.rotate(-this.innerAngle * 0.65);
    ctx.strokeStyle = this.critical ? '#fff4d6' : color;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const px = Math.cos(a) * coreR * 0.92;
      const py = Math.sin(a) * coreR * 0.92;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // 5. Analog pressure arc gauge + trembling needle
    this.renderGaugeArc(ctx, r * 0.96, ratio, color);

    // 6. Diegetic core readout
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = Math.max(15, Math.round(r * 0.26));
    ctx.font = `700 ${fontSize}px "JetBrains Mono", "Courier New", monospace`;
    ctx.fillStyle = '#070a07';
    ctx.fillText(`${Math.round(this.displayHeat)}°`, 1.5, 1.5);
    ctx.fillStyle = this.critical ? '#ffecec' : '#e8ffe4';
    ctx.fillText(`${Math.round(this.displayHeat)}°`, 0, 0);

    if (this.multiplier > 1) {
      const multSize = Math.max(11, Math.round(r * 0.135));
      ctx.font = `800 ${multSize}px "JetBrains Mono", "Courier New", monospace`;
      ctx.fillStyle = '#ffb000';
      ctx.fillText(`×${this.multiplier}`, 0, fontSize * 0.92);
    }

    // 7. Shockwaves
    for (const wave of this.waves) {
      const alpha = clamp(1 - wave.life / wave.maxLife, 0, 1);
      ctx.save();
      ctx.strokeStyle = wave.color;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = wave.width * (0.4 + alpha * 0.6);
      ctx.beginPath();
      ctx.arc(0, 0, wave.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Explosion particles
    for (const p of this.particles) {
      const alpha = clamp(1 - p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // 9. Floating impact labels
    for (const l of this.labels) {
      const t = l.life / l.maxLife;
      const alpha = t < 0.2 ? t / 0.2 : clamp(1 - (t - 0.2) / 0.8, 0, 1);
      const size = Math.round(Math.max(13, r * 0.17) * l.scale);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${size}px "JetBrains Mono", "Courier New", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#050705';
      ctx.fillText(l.text, l.x + 2, l.y + 2);
      ctx.fillStyle = l.color;
      ctx.fillText(l.text, l.x, l.y);
      ctx.restore();
    }

    ctx.restore();

    // 10. Subtle CRT scanlines + explosion flash overlay
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    for (let y = 0; y < h; y += 4) {
      ctx.fillRect(0, y, w, 1);
    }
    if (this.flash > 0.01) {
      ctx.fillStyle = `rgba(255, 224, 175, ${this.flash * 0.58})`;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  private renderGaugeArc(
    ctx: CanvasRenderingContext2D,
    arcR: number,
    ratio: number,
    color: string
  ): void {
    const startAng = Math.PI * 0.78;
    const endAng = Math.PI * 2.22;
    const span = endAng - startAng;

    // Track
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
    ctx.lineWidth = Math.max(4, arcR * 0.042);
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(0, 0, arcR, startAng, endAng);
    ctx.stroke();

    // Danger redline segment (last 25%)
    ctx.strokeStyle = 'rgba(255, 42, 42, 0.42)';
    ctx.beginPath();
    ctx.arc(0, 0, arcR, startAng + span * 0.75, endAng);
    ctx.stroke();

    // Active filled bar
    const filledEnd = startAng + span * clamp(ratio, 0, 1);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(4, arcR * 0.048);
    ctx.beginPath();
    ctx.arc(0, 0, arcR, startAng, filledEnd);
    ctx.stroke();

    // Tick marks
    const ticks = 16;
    for (let i = 0; i <= ticks; i++) {
      const f = i / ticks;
      const a = startAng + span * f;
      const inner = arcR - (i % 4 === 0 ? 11 : 6);
      const outer = arcR - 2;
      ctx.strokeStyle = f >= 0.75 ? 'rgba(255, 42, 42, 0.75)' : 'rgba(200, 255, 195, 0.35)';
      ctx.lineWidth = i % 4 === 0 ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
      ctx.stroke();
    }

    // Analog needle — trembles violently when > 75%
    const tremor =
      ratio > 0.75
        ? Math.sin(this.elapsed * 58) * (ratio - 0.7) * 0.14 +
          (Math.random() - 0.5) * (ratio - 0.72) * 0.08
        : 0;
    const needleAng = startAng + span * clamp(ratio, 0, 1.04) + tremor;
    const nInner = arcR * 0.69;
    const nOuter = arcR * 1.05;

    ctx.strokeStyle = ratio > 0.75 ? '#ff2a2a' : '#f2ffe9';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(needleAng) * nInner, Math.sin(needleAng) * nInner);
    ctx.lineTo(Math.cos(needleAng) * nOuter, Math.sin(needleAng) * nOuter);
    ctx.stroke();
  }
}
