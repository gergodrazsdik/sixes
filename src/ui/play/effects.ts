// SPDX-License-Identifier: GPL-3.0-or-later
// The completion effects (docs/design.md, "Effects"), drawn on a canvas laid over the board or the
// digit keys, never in the DOM. outline() is the proof of concept's makeFx (handover/poc/template.html)
// in the design's colours; firework() is the version agreed on 2026-12-09 after a motion preview:
// a fading trail, smoke, and three depth layers, the far ones drawn small and scaled up because a
// canvas blur filter is far too slow on phones.
//
// count() lights up the digits of a line that reads 1 to 6 in order, one after another (T-0029).
//
// With reduced motion (or the Animations setting off, T-0023) an outline still glows once, without
// sparks, and there's no firework and no count.

/** The canvas reaches this far past its host on every side, so sparks can leave the board. */
export const FX_PAD = 16;

const TAU = Math.PI * 2;
const rnd = (a: number, b: number): number => a + Math.random() * (b - a);

interface Palette {
  readonly cyan: string;
  readonly amber: string;
  readonly magenta: string;
  readonly text: string;
}

/** The design's colours, from the tokens. */
function palette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string): string => style.getPropertyValue(name).trim();
  return { cyan: token("--cyan"), amber: token("--amber"), magenta: token("--magenta"), text: token("--text") };
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Gravity, px/s². */
  readonly g: number;
  readonly drag: number;
  /** Age in seconds; negative while waiting to start. */
  t: number;
  readonly life: number;
  readonly size: number;
  /** The streak's length, as seconds of velocity. */
  readonly tail: number;
  readonly color: string;
  /** Depth, 0 (near) to 1 (far). */
  readonly z: number;
  /** Leaves smoke for the first part of its life. */
  readonly smokes: boolean;
  smokeAt: number;
}

interface Ring {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  t: number;
  readonly life: number;
  readonly line: number;
  readonly color: string;
  /** Sheds its sparks when it starts; null once shed, or with reduced motion. */
  shed: (() => void) | null;
}

/** One digit of a line that reads 1 to 6, lighting up. */
interface Glow {
  /** The digit's centre, and its baseline. */
  readonly x: number;
  readonly y: number;
  /** Its cell. */
  readonly cell: { x: number; y: number; w: number; h: number };
  readonly text: string;
  readonly font: string;
  t: number;
}

/** Seconds between one digit of an in-order line lighting up and the next, and how long each glows. */
const COUNT_STEP = 0.1;
const COUNT_LIFE = 0.5;

interface Rocket {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
  readonly z: number;
  readonly color: string;
  t: number;
  readonly dur: number;
  readonly reach: number;
  readonly trail: { x: number; y: number; t: number }[];
  smokeAt: number;
  /** Where it is now, once flying. */
  head: { x: number; y: number } | null;
  done: boolean;
}

interface Puff {
  readonly x: number;
  readonly y: number;
  r: number;
  readonly grow: number;
  t: number;
  readonly life: number;
  readonly a: number;
  readonly color: string;
  readonly z: number;
}

/** Drawing resolution of the depth layers: near, middle, far. */
const LAYER_SCALE = [1, 0.5, 0.26] as const;
const layerOf = (z: number): 0 | 1 | 2 => (z < 0.34 ? 0 : z < 0.67 ? 1 : 2);
/** Size by depth. */
const near = (z: number): number => 1 - 0.45 * z;
/** Opacity by depth. */
const bright = (z: number): number => 1 - 0.55 * z;

function context(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no 2D canvas");
  return ctx;
}

export interface Effects {
  /**
   * A finished region: its outline glows once and sheds sparks. `delay` (seconds) plays several in
   * sequence; `grand` is the whole grid's bigger version.
   */
  outline(els: readonly Element[], delay?: number, grand?: boolean): void;
  /**
   * A line that reads 1 to 6: its digits light up one after another, from 1 to 6. `digits` are the
   * digits' elements, in order, each inside its cell; `delay` as for outline().
   */
  count(digits: readonly Element[], delay?: number): void;
  /** A 3 in an empty corner: rockets from the cell towards the centre of the host. */
  firework(from: Element): void;
  /** Stop and clear. */
  destroy(): void;
}

/**
 * Effects on `canvas`, which lies over `host` reaching FX_PAD past it. `still` says whether motion
 * is reduced right now.
 */
export function createEffects(canvas: HTMLCanvasElement, host: Element, still: () => boolean): Effects {
  const ctx = context(canvas);
  let rings: Ring[] = [];
  let sparks: Spark[] = [];
  let rockets: Rocket[] = [];
  let glows: Glow[] = [];
  let puffs: Puff[] = [];
  let raf = 0;
  let last = 0;
  let colors = palette();
  const sprites = new Map<string, HTMLCanvasElement>();
  const layers: (CanvasRenderingContext2D | undefined)[] = [];

  function fit(): DOMRect {
    const r = host.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round((r.width + FX_PAD * 2) * dpr);
    const h = Math.round((r.height + FX_PAD * 2) * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    colors = palette();
    return r;
  }

  /** The bounding box of some elements, in canvas coordinates. */
  function box(els: readonly Element[], r: DOMRect): { x: number; y: number; w: number; h: number } {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const el of els) {
      const q = el.getBoundingClientRect();
      x0 = Math.min(x0, q.left);
      y0 = Math.min(y0, q.top);
      x1 = Math.max(x1, q.right);
      y1 = Math.max(y1, q.bottom);
    }
    return { x: x0 - r.left + FX_PAD, y: y0 - r.top + FX_PAD, w: x1 - x0, h: y1 - y0 };
  }

  /** A soft round puff of one colour, drawn once and stamped. */
  function puffSprite(color: string): HTMLCanvasElement {
    let sprite = sprites.get(color);
    if (!sprite) {
      sprite = document.createElement("canvas");
      sprite.width = sprite.height = 64;
      const g = context(sprite);
      const gradient = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gradient.addColorStop(0, color);
      gradient.addColorStop(0.45, withAlpha(color, 0.45));
      gradient.addColorStop(1, withAlpha(color, 0));
      g.fillStyle = gradient;
      g.fillRect(0, 0, 64, 64);
      sprites.set(color, sprite);
    }
    return sprite;
  }

  /** A cleared canvas for a far layer, at that layer's resolution. */
  function layerContext(layer: 1 | 2, w: number, h: number, dpr: number): CanvasRenderingContext2D {
    const k = LAYER_SCALE[layer] * dpr;
    const cw = Math.max(1, Math.round(w * k));
    const ch = Math.max(1, Math.round(h * k));
    let c = layers[layer];
    if (!c) {
      c = context(document.createElement("canvas"));
      layers[layer] = c;
    }
    if (c.canvas.width !== cw || c.canvas.height !== ch) {
      c.canvas.width = cw;
      c.canvas.height = ch;
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cw, ch);
    c.setTransform(k, 0, 0, k, 0, 0);
    return c;
  }

  function go(): void {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  function puff(x: number, y: number, r: number, life: number, a: number, color: string, z: number): void {
    puffs.push({ x, y, r, grow: 34 * near(z), t: 0, life, a: a * bright(z), color, z });
  }

  /** A rocket's burst, or (z = 0, no smoke) the proof of concept's. */
  function burst(x: number, y: number, reach: number, color: string, z: number): void {
    // Twenty-six sparks: the proof of concept's sixteen, with depth, plus 20%.
    for (let i = 0; i < 26; i++) {
      const a = rnd(0, TAU);
      const speed = reach * rnd(0.1, 0.46);
      sparks.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        g: reach * 0.32,
        drag: 2.3,
        t: 0,
        life: rnd(0.45, 0.95),
        size: rnd(1.4, 2.6) * near(z),
        tail: 0.04,
        color: i % 3 ? color : colors.text,
        z,
        smokes: i % 3 === 0,
        smokeAt: -1,
      });
    }
  }

  function tick(now: number): void {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    for (const s of rockets) {
      s.t += dt;
      if (s.t < 0) continue;
      const k = Math.min(1, s.t / s.dur);
      const e = 1 - (1 - k) * (1 - k);
      const x = s.x0 + (s.x1 - s.x0) * e;
      const y = s.y0 + (s.y1 - s.y0) * e;
      s.head = { x, y };
      s.trail.push({ x, y, t: s.t });
      while (s.trail.length && s.t - (s.trail[0]?.t ?? s.t) > 0.12) s.trail.shift();
      if (s.t - s.smokeAt > 0.028) {
        puff(x, y, 2.6 * near(s.z), rnd(0.3, 0.5), 0.2, s.color, s.z);
        s.smokeAt = s.t;
      }
      if (k >= 1) {
        burst(x, y, s.reach, s.color, s.z);
        s.done = true;
      }
    }
    for (const p of sparks) {
      p.t += dt;
      if (p.t < 0) continue;
      const k = Math.max(0, 1 - p.drag * dt);
      p.vx *= k;
      p.vy = p.vy * k + p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.smokes && p.t < p.life * 0.6 && p.t - p.smokeAt > 0.07) {
        puff(p.x, p.y, 1.6 * near(p.z), rnd(0.22, 0.36), 0.14, p.color, p.z);
        p.smokeAt = p.t;
      }
    }
    for (const q of puffs) {
      q.t += dt;
      q.r += q.grow * dt;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const g of rings) {
      g.t += dt;
      if (g.t < 0) continue;
      if (g.shed) {
        g.shed();
        g.shed = null;
      }
      const a = Math.sin(Math.PI * Math.min(1, g.t / g.life));
      const h = g.line / 2;
      ctx.globalAlpha = a * 0.09;
      ctx.fillStyle = g.color;
      ctx.fillRect(g.x, g.y, g.w, g.h);
      ctx.globalAlpha = a * 0.75;
      ctx.strokeStyle = g.color;
      ctx.lineWidth = g.line;
      ctx.strokeRect(g.x + h, g.y + h, g.w - g.line, g.h - g.line);
    }

    // The digits of an in-order line, drawn over their own: a quick rise and a slower fade.
    for (const d of glows) {
      d.t += dt;
      if (d.t < 0 || d.t >= COUNT_LIFE) continue;
      const k = d.t / COUNT_LIFE;
      const a = k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8;
      ctx.globalAlpha = a * 0.16;
      ctx.fillStyle = colors.amber;
      ctx.fillRect(d.cell.x, d.cell.y, d.cell.w, d.cell.h);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = d.font;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.shadowColor = colors.amber;
      for (const blur of [18, 6]) {
        ctx.shadowBlur = blur;
        ctx.fillText(d.text, d.x, d.y);
      }
      ctx.restore();
    }

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    for (const layer of [2, 1, 0] as const) {
      const used =
        puffs.some((q) => layerOf(q.z) === layer) ||
        rockets.some((s) => layerOf(s.z) === layer) ||
        sparks.some((p) => layerOf(p.z) === layer);
      if (!used) continue;
      // Far first, near on top; the far layers drawn small and scaled up, for softness.
      const c = layer === 0 ? ctx : layerContext(layer, w, h, dpr);
      c.lineCap = "round";
      for (const q of puffs) {
        if (layerOf(q.z) !== layer) continue;
        const a = q.a * (1 - q.t / q.life);
        if (a <= 0) continue;
        c.globalAlpha = a;
        c.drawImage(puffSprite(q.color), q.x - q.r, q.y - q.r, q.r * 2, q.r * 2);
      }
      for (const s of rockets) {
        if (s.t < 0 || !s.head || layerOf(s.z) !== layer) continue;
        // The trail: the last 0.12 s of path, transparent at the tail, widening to the head.
        const width = 2.6 * near(s.z);
        const b = bright(s.z);
        c.strokeStyle = s.color;
        const tr = s.trail;
        for (let i = 1; i < tr.length; i++) {
          const from = tr[i - 1];
          const to = tr[i];
          if (!from || !to) continue;
          const f = i / (tr.length - 1 || 1);
          c.globalAlpha = b * f;
          c.lineWidth = width * (0.45 + 0.55 * f);
          c.beginPath();
          c.moveTo(from.x, from.y);
          c.lineTo(to.x, to.y);
          c.stroke();
        }
      }
      for (const p of sparks) {
        if (p.t < 0 || layerOf(p.z) !== layer) continue;
        c.globalAlpha = Math.max(0, 1 - p.t / p.life) * bright(p.z);
        c.strokeStyle = p.color;
        c.lineWidth = p.size;
        c.beginPath();
        c.moveTo(p.x - p.vx * p.tail, p.y - p.vy * p.tail);
        c.lineTo(p.x, p.y);
        c.stroke();
      }
      if (c !== ctx) {
        ctx.globalAlpha = 1;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(c.canvas, 0, 0, w, h);
      }
    }
    ctx.globalAlpha = 1;

    rings = rings.filter((g) => g.t < g.life);
    sparks = sparks.filter((p) => p.t < p.life);
    rockets = rockets.filter((s) => !s.done);
    glows = glows.filter((d) => d.t < COUNT_LIFE);
    puffs = puffs.filter((q) => q.t < q.life);
    raf =
      rings.length || sparks.length || rockets.length || glows.length || puffs.length ? requestAnimationFrame(tick) : 0;
    if (!raf) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  return {
    outline(els, delay = 0, grand = false) {
      if (!els.length) return;
      const r = fit();
      const o = box(els, r);
      const quiet = still();
      const ring: Ring = {
        ...o,
        t: -delay,
        life: (quiet ? 1.1 : 0.8) * (grand ? 1.35 : 1),
        line: grand ? 5 : 3,
        color: grand ? colors.amber : colors.cyan,
        shed: null,
      };
      if (!quiet)
        ring.shed = () => {
          const per = 2 * (o.w + o.h);
          const n = grand ? 90 : Math.max(12, Math.round(per / 28));
          for (let i = 0; i < n; i++) {
            let d = Math.random() * per;
            let x: number;
            let y: number;
            let nx = 0;
            let ny = 0;
            if (d < o.w) {
              x = o.x + d;
              y = o.y;
              ny = -1;
            } else if ((d -= o.w) < o.h) {
              x = o.x + o.w;
              y = o.y + d;
              nx = 1;
            } else if ((d -= o.h) < o.w) {
              x = o.x + d;
              y = o.y + o.h;
              ny = 1;
            } else {
              x = o.x;
              y = o.y + (d - o.w);
              nx = -1;
            }
            const s = rnd(18, 60) * (grand ? 1.5 : 1);
            // Cyan with amber and --text glints; the whole grid amber, cyan and --text.
            const color = grand
              ? ([colors.amber, colors.cyan, colors.text][i % 3] ?? colors.amber)
              : i % 3
                ? colors.cyan
                : i % 2
                  ? colors.amber
                  : colors.text;
            sparks.push({
              x,
              y,
              vx: nx * s + rnd(-14, 14),
              vy: ny * s + rnd(-14, 14),
              g: 40,
              drag: 1.4,
              t: -rnd(0, 0.25),
              life: rnd(0.45, 0.85) * (grand ? 1.3 : 1),
              size: rnd(1.4, 2.4),
              tail: 0.05,
              color,
              z: 0,
              smokes: false,
              smokeAt: -1,
            });
          }
        };
      rings.push(ring);
      go();
    },

    count(digits, delay = 0) {
      if (still() || !digits.length) return;
      const r = fit();
      digits.forEach((el, i) => {
        const o = box([el], r);
        const style = getComputedStyle(el);
        const font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        const text = el.textContent;
        // The baseline where CSS puts it: the font's ascent and descent centred in the line box.
        ctx.font = font;
        const m = ctx.measureText(text);
        const ascent = m.fontBoundingBoxAscent;
        glows.push({
          x: o.x + o.w / 2,
          y: o.y + (o.h - ascent - m.fontBoundingBoxDescent) / 2 + ascent,
          cell: box([el.parentElement ?? el], r),
          text,
          font,
          t: -delay - i * COUNT_STEP,
        });
      });
      go();
    },

    firework(from) {
      if (still()) return;
      const r = fit();
      const o = box([from], r);
      const ox = o.x + o.w / 2;
      const oy = o.y + o.h / 2;
      const cx = FX_PAD + r.width / 2;
      const cy = FX_PAD + r.height / 2;
      const aim = Math.atan2(cy - oy, cx - ox);
      const far = Math.hypot(cx - ox, cy - oy);
      const shells = [colors.amber, colors.magenta, colors.cyan];
      // Nineteen rockets: eleven near, eight far, in three waves; 10% slower than the proof of concept.
      for (let i = 0; i < 19; i++) {
        const z = i < 11 ? rnd(0, 0.3) : rnd(0.45, 1);
        const a = aim + rnd(-0.2, 0.2) * (1 + z * 0.6);
        const d = far * rnd(0.84, 1.02) * (1 - z * 0.22);
        rockets.push({
          x0: ox,
          y0: oy,
          x1: ox + Math.cos(a) * d,
          y1: oy + Math.sin(a) * d,
          z,
          color: shells[i % 3] ?? colors.cyan,
          t: -(i % 3) * 0.13 - rnd(0, 0.05) - (z > 0.4 ? rnd(0.04, 0.22) : 0),
          dur: (rnd(0.42, 0.58) / 0.9) * (1 + z * 0.3),
          reach: r.width * (1 - z * 0.45),
          trail: [],
          smokeAt: -1,
          head: null,
          done: false,
        });
      }
      go();
    },

    destroy() {
      cancelAnimationFrame(raf);
      raf = 0;
      rings = [];
      sparks = [];
      rockets = [];
      glows = [];
      puffs = [];
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
}

/** A #rrggbb colour at an opacity. */
function withAlpha(hex: string, alpha: number): string {
  const n = Number.parseInt(hex.replace("#", ""), 16);
  return `rgba(${String(n >> 16)}, ${String((n >> 8) & 255)}, ${String(n & 255)}, ${String(alpha)})`;
}

/** Motion is reduced: the system asks for it. The Animations setting joins this with T-0023. */
export const reducedMotion = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
