// ===== base: sorteio com seed, cores, desenho estilo PIL no canvas, sprites =====
"use strict";
const PI = Math.PI, TAU = 2 * Math.PI;
const hypot = Math.hypot, atan2 = Math.atan2, cos = Math.cos, sin = Math.sin, abs = Math.abs;
const min = Math.min, max = Math.max, floor = Math.floor, round = Math.round;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const pmod = (a, n) => ((a % n) + n) % n;
const rad = d => d * PI / 180, deg = r => r * 180 / PI;

class Rng {  // sfc32: rapido e repetivel pela seed
  constructor(seed) {
    let h = 1779033703 ^ String(seed).length;
    const s = String(seed) + "#bolinha";
    for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    const nx = () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; };
    this.a = nx(); this.b = nx(); this.c = nx(); this.d = nx();
    for (let i = 0; i < 12; i++) this.random();
  }
  random() {
    let { a, b, c, d } = this; a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    let t = (a + b) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); d = (d + 1) | 0; t = (t + d) | 0; c = (c + t) | 0;
    this.a = a; this.b = b; this.c = c; this.d = d; return (t >>> 0) / 4294967296;
  }
  uniform(a, b) { return a + (b - a) * this.random(); }
  randint(a, b) { return a + floor(this.random() * (b - a + 1)); }
  choice(arr) { return arr[floor(this.random() * arr.length)]; }
  choices(opts, w) { let t = 0; for (const v of w) t += v; let x = this.random() * t; for (let i = 0; i < opts.length; i++) { x -= w[i]; if (x < 0) return opts[i]; } return opts[opts.length - 1]; }
}

// cores: [r,g,b] ou [r,g,b,a 0-255]
const css = c => c.length > 3 ? `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${(c[3] / 255).toFixed(3)})` : `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
const cmul = (c, k) => c.map(v => clamp(v * k, 0, 255));
const cadd = (c, k) => c.map(v => clamp(v + k, 0, 255));
const cmix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

const FONT = "Inter, 'Arial Black', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
function mkCanvas(w, h) {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(max(1, w | 0), max(1, h | 0));
  const c = document.createElement("canvas"); c.width = max(1, w | 0); c.height = max(1, h | 0); return c;
}

// desenho com a mesma ideia do ImageDraw do PIL (caixas [x0,y0,x1,y1], pontos [x,y])
class Dr {
  constructor(ctx) { this.c = ctx; }
  _path(fill, outline, width) {
    const c = this.c;
    if (fill) { c.fillStyle = css(fill); c.fill(); }
    if (outline && width !== 0) { c.strokeStyle = css(outline); c.lineWidth = width || 1; c.stroke(); }
  }
  ellipse(b, fill, outline, width = 1) {
    const c = this.c; const w = outline ? width : 0;
    const rx = (b[2] - b[0]) / 2 - w / 2, ry = (b[3] - b[1]) / 2 - w / 2;
    if (rx <= 0 || ry <= 0) { if (fill) { c.beginPath(); c.ellipse((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, max(0.5, (b[2] - b[0]) / 2), max(0.5, (b[3] - b[1]) / 2), 0, 0, TAU); c.fillStyle = css(fill); c.fill(); } return; }
    c.beginPath(); c.ellipse((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, rx, ry, 0, 0, TAU);
    if (fill && outline) {  // fill ocupa a caixa toda
      c.save(); c.beginPath(); c.ellipse((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, (b[2] - b[0]) / 2, (b[3] - b[1]) / 2, 0, 0, TAU); c.fillStyle = css(fill); c.fill(); c.restore();
      c.beginPath(); c.ellipse((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, rx, ry, 0, 0, TAU); this._path(null, outline, width);
    } else this._path(fill, outline, width);
  }
  line(pts, fill, width = 1, cap = "butt") {
    if (pts.length < 2) return;
    const c = this.c; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.lineJoin = "round"; c.lineCap = cap; c.strokeStyle = css(fill); c.lineWidth = width; c.stroke(); c.lineCap = "butt";
  }
  polygon(pts, fill, outline, width = 1) {
    const c = this.c; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath(); c.lineJoin = "miter"; this._path(fill, outline, width);
  }
  arc(b, s, e, fill, width = 1) {
    const c = this.c; const rx = (b[2] - b[0]) / 2 - width / 2, ry = (b[3] - b[1]) / 2 - width / 2;
    if (rx <= 0 || ry <= 0) return;
    c.beginPath(); c.ellipse((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, rx, ry, 0, rad(s), rad(e));
    c.strokeStyle = css(fill); c.lineWidth = width; c.stroke();
  }
  chord(b, s, e, fill, outline, width = 1) {
    const c = this.c; c.beginPath(); c.ellipse((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, abs(b[2] - b[0]) / 2, abs(b[3] - b[1]) / 2, 0, rad(s), rad(e)); c.closePath();
    this._path(fill, outline, width);
  }
  pieslice(b, s, e, fill) {
    const c = this.c, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; c.beginPath(); c.moveTo(cx, cy);
    c.ellipse(cx, cy, (b[2] - b[0]) / 2, (b[3] - b[1]) / 2, 0, rad(s), rad(e)); c.closePath(); this._path(fill);
  }
  rect(b, fill, outline, width = 1) { const c = this.c; c.beginPath(); c.rect(b[0], b[1], b[2] - b[0], b[3] - b[1]); this._path(fill, outline, width); }
  rrect(b, r, fill, outline, width = 1) {
    const c = this.c; let w = outline ? width : 0; const x0 = b[0] + w / 2, y0 = b[1] + w / 2, x1 = b[2] - w / 2, y1 = b[3] - w / 2;
    r = max(0, min(r, (x1 - x0) / 2, (y1 - y0) / 2));
    if (fill && outline) { this.rrect(b, r, fill); }
    c.beginPath(); c.moveTo(x0 + r, y0); c.arcTo(x1, y0, x1, y1, r); c.arcTo(x1, y1, x0, y1, r); c.arcTo(x0, y1, x0, y0, r); c.arcTo(x0, y0, x1, y0, r); c.closePath();
    this._path(fill && outline ? null : fill, outline, width);
  }
  regPoly(cx, cy, r, n, rotDeg, fill, outline) {
    const pts = []; for (let k = 0; k < n; k++) { const a = rad(rotDeg) + k * TAU / n - PI / 2; pts.push([cx + cos(a) * r, cy + sin(a) * r]); }
    this.polygon(pts, fill, outline, 2);
  }
  font(size, w = 900) { return `${w} ${max(1, size).toFixed(1)}px ${FONT}`; }
  textlength(s, size, w = 900) { this.c.font = this.font(size, w); return this.c.measureText(s).width; }
  text(x, y, s, size, fill, anchor = "mm", stroke = 0, strokeFill = [0, 0, 0], w = 900) {
    const c = this.c; c.font = this.font(size, w);
    c.textAlign = anchor[0] === "m" ? "center" : anchor[0] === "r" ? "right" : "left";
    c.textBaseline = anchor[1] === "m" ? "middle" : anchor[1] === "t" ? "top" : "alphabetic";
    if (stroke) { c.lineJoin = "round"; c.lineWidth = stroke * 2; c.strokeStyle = css(strokeFill); c.strokeText(s, x, y); }
    c.fillStyle = css(fill); c.fillText(s, x, y);
  }
}

// brilho borrado (glow): sombra de um desenho fora da tela
function glow(ctx, shapeFn, blur, color) {
  ctx.save(); ctx.shadowColor = css(color); ctx.shadowBlur = blur * 2.2; ctx.shadowOffsetX = 20000;
  ctx.translate(-20000, 0); ctx.fillStyle = "#000"; ctx.strokeStyle = "#000"; shapeFn(ctx); ctx.restore();
}
function circlePath(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, max(0.1, r), 0, TAU); }
function sphere(ctx, cx, cy, r, light, dark, hl = [-0.35, -0.42]) {
  const g = ctx.createRadialGradient(cx + hl[0] * r, cy + hl[1] * r, 0, cx + hl[0] * r, cy + hl[1] * r, 1.55 * r);
  g.addColorStop(0, css(light)); g.addColorStop(1, css(dark));
  circlePath(ctx, cx, cy, r); ctx.fillStyle = g; ctx.fill();
}
function vgradFill(ctx, y0, y1, top, bot) {
  const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, css(top)); g.addColorStop(1, css(bot)); return g;
}
