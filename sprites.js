// ===== visuais aprovados das bolinhas (mesmo desenho do sprites.py, so cores e formas) =====
const R = 70, G = 34;
let SPR_SC = 1;  // resolucao extra dos sprites (ajustada pela tela)
const Lq = (q, w) => w * q;

// ---------- rostos ----------
function hulk_face(d, P, q, world = false) {
  const skin_d = world ? [30, 80, 30] : [40, 95, 35];
  const b = (x0, y0, x1, y1) => [...P(x0, y0), ...P(x1, y1)];
  d.chord(b(-62, -92, 62, -6), 180, 360, [22, 24, 26]);
  d.polygon([P(-60, -40), P(-46, -28), P(-30, -44), P(-14, -30), P(0, -46), P(14, -30), P(30, -44), P(46, -28), P(60, -40), P(60, -56), P(-60, -56)], [22, 24, 26]);
  d.polygon([P(-40, -22), P(-6, -12), P(-6, -6), P(-40, -14)], skin_d); d.polygon([P(40, -22), P(6, -12), P(6, -6), P(40, -14)], skin_d);
  const eye = world ? [170, 255, 120] : [255, 255, 255];
  for (const sx of [-1, 1]) {
    d.polygon([P(sx * 34, -14), P(sx * 8, -6), P(sx * 8, 0), P(sx * 32, -4)], [15, 30, 15]);
    const a = P(sx * 20 - 4.5, -9), c = P(sx * 20 + 4.5, -1); d.ellipse([min(a[0], c[0]), a[1], max(a[0], c[0]), c[1]], eye);
  }
  d.rrect(b(-26, 12, 26, 40), Lq(q, 8), [30, 14, 14]);
  d.rect(b(-22, 14, 22, 21), [240, 238, 225]); d.rect(b(-18, 33, 18, 38), [240, 238, 225]);
  d.line([P(-44, 8), P(-30, 16)], skin_d, Lq(q, 3)); d.line([P(44, 8), P(30, 16)], skin_d, Lq(q, 3));
  if (world) for (const pts of [[P(-58, 10), P(-46, 22), P(-50, 40), P(-38, 52)], [P(58, 0), P(48, 18), P(54, 34)], [P(-10, 48), P(0, 58), P(12, 50)], [P(30, -30), P(44, -20)]]) {
    d.line(pts, [40, 255, 60], Lq(q, 4)); d.line(pts, [220, 255, 200], Lq(q, 1.5));
  }
}
function wolv_face(d, P, q, berserk = false) {
  const b = (x0, y0, x1, y1) => [...P(x0, y0), ...P(x1, y1)];
  d.chord(b(-46, -40, 46, 64), 0, 180, [236, 190, 150]);
  d.rect(b(-46, 10, 46, 14), [236, 190, 150]);
  for (const sx of [-1, 1]) d.polygon([P(sx * 46, 6), P(sx * 30, 10), P(sx * 26, 36), P(sx * 38, 44), P(sx * 48, 26)], [60, 50, 46]);
  d.chord(b(-60, -76, 60, 40), 180, 360, [250, 205, 40]); d.rect(b(-60, -18, 60, 10), [250, 205, 40]);
  for (const sx of [-1, 1]) {
    d.polygon([P(sx * 4, -2), P(sx * 22, -14), P(sx * 44, -60), P(sx * 58, -70), P(sx * 50, -30), P(sx * 40, 4), P(sx * 14, 8)], [20, 22, 30]);
    d.polygon([P(sx * 8, -2), P(sx * 30, -12), P(sx * 34, -4), P(sx * 12, 4)], berserk ? [255, 70, 60] : [250, 252, 255]);
  }
  d.line([P(-12, 30), P(0, 26), P(12, 30)], [120, 60, 50], Lq(q, 3.5));
}
const RED_ = [215, 30, 40], WL_ = [90, 10, 15], BLK_ = [20, 20, 26], WH_ = [250, 250, 255];
function sp_webs(d, P, q, col = WL_, cx = 0, cy = -6) {
  for (let k = 0; k < 12; k++) { const a = k * PI / 6; d.line([P(cx, cy), P(cx + cos(a) * 90, cy + sin(a) * 90)], col, Lq(q, 1.6)); }
  for (const rr of [16, 30, 46, 64]) { const pts = []; for (let k = 0; k < 13; k++) pts.push(P(cx + cos(k * PI / 6) * rr, cy + sin(k * PI / 6) * rr)); d.line(pts, col, Lq(q, 1.6)); }
}
function sp_lens(d, P, q, sx) {
  const pts = [P(sx * 4, -20), P(sx * 18, -34), P(sx * 40, -32), P(sx * 48, -12), P(sx * 38, 10), P(sx * 12, 8)];
  d.polygon(pts, BLK_);
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  d.polygon(pts.map(([x, y]) => [cx + (x - cx) * 0.78, cy + (y - cy) * 0.72]), WH_);
}
function spider_face(d, P, q) {
  d.rect([...P(-80, 30), ...P(80, 90)], [30, 70, 170]); d.ellipse([...P(-62, -70), ...P(62, 56)], RED_);
  sp_webs(d, P, q);
  for (const sx of [-1, 1]) sp_lens(d, P, q, sx);
}
function venom_face(d, P, q, god = false) {
  d.arc([...P(-50, -56), ...P(50, 40)], 200, 260, [90, 100, 140], Lq(q, 4));
  for (const sx of [-1, 1]) d.polygon([P(sx * 6, -6), P(sx * 20, -28), P(sx * 40, -46), P(sx * 56, -50), P(sx * 50, -30), P(sx * 40, -10), P(sx * 24, 2)], WH_, [160, 160, 175], 1);
  const y0 = 10, y1 = 46, w = 46, n = 9;
  d.chord([...P(-w, y0 - 30), ...P(w, y1)], 0, 180, [110, 15, 40]);
  for (let i = 0; i < n; i++) { const x0 = -w * 0.92 + i * (2 * w * 0.92) / n, x1 = x0 + (2 * w * 0.92) / n; d.polygon([P(x0, y0 - 2), P(x1, y0 - 2), P((x0 + x1) / 2, y0 + 12)], WH_); }
  for (let i = 0; i < n - 2; i++) { const x0 = -w * 0.75 + i * (2 * w * 0.75) / (n - 2), x1 = x0 + (2 * w * 0.75) / (n - 2); d.polygon([P(x0, y1 - 6), P(x1, y1 - 6), P((x0 + x1) / 2, y1 - 16)], WH_); }
  const y = 30; d.polygon([P(-6, y), P(8, y), P(14, y + 20), P(6, y + 34), P(-2, y + 30), P(0, y + 16)], [200, 40, 90]);
  if (god) for (const [x, l] of [[-30, 16], [-8, 22], [16, 14], [34, 18]]) {
    d.line([P(x, 40), P(x + 1, 40 + l)], [200, 235, 215], Lq(q, 3)); d.ellipse([...P(x - 3, 38 + l), ...P(x + 4, 44 + l)], [200, 235, 215]);
  }
}

function sprCanvas(n) {
  const cv = mkCanvas(n * SPR_SC, n * SPR_SC); const ctx = cv.getContext("2d"); ctx.scale(SPR_SC, SPR_SC);
  cv.lw = n; return [cv, ctx];
}
// ---------- bolinha com rosto ----------
function make_face_ball(body, border, glowc, face_fn, ang, r = R, spikes = false, behind_fn = null) {
  const n = (r + G) * 2, c = n / 2; const [cv, ctx] = sprCanvas(n); const d = new Dr(ctx);
  if (spikes) {
    const rs = new Rng(5);
    for (let j = 0; j < 22; j++) {
      const an = j * TAU / 22 + rs.uniform(-0.08, 0.08), L2 = r + rs.uniform(16, 30);
      d.polygon([[c + cos(an - 0.13) * (r - 4), c + sin(an - 0.13) * (r - 4)], [c + cos(an) * L2, c + sin(an) * L2], [c + cos(an + 0.13) * (r - 4), c + sin(an + 0.13) * (r - 4)]], [18, 18, 24], [200, 200, 225], 1);
    }
  }
  glow(ctx, x => { circlePath(x, c, c, r + 8); x.fill(); }, 6, [...glowc, 110]);
  glow(ctx, x => { x.beginPath(); x.ellipse(c + 4, c + 8, r, r + 2, 0, 0, TAU); x.fill(); }, 6, [0, 0, 0, 170]);
  if (behind_fn) { const q0 = r / 60, P0 = (x, y) => [c + x * q0 + cos(ang) * 8 * (r / R), c + y * q0 + sin(ang) * 8 * (r / R)]; behind_fn(d, P0, q0, ang); }
  sphere(ctx, c, c, r, body[0], body[1]);
  const q = r / 60, ox = cos(ang) * 8 * (r / R), oy = sin(ang) * 8 * (r / R);
  const P = (x, y) => [c + x * q + ox, c + y * q + oy];
  ctx.save(); circlePath(ctx, c, c, r); ctx.clip(); face_fn(d, P, q); ctx.restore();
  d.ellipse([c - r, c - r, c + r, c + r], null, border, 6 * max(1, r / R * 0.9));
  return cv;
}
// ---------- Homem de Ferro / Doutor Destino ----------
const STY_IM = { body: [[225, 50, 58], [175, 25, 36]], plate: [[255, 225, 120], [200, 140, 30]], eye: [150, 240, 255], border: [255, 255, 255], glow: [255, 70, 60] };
const STY_DOOM = { body: [[55, 150, 80], [32, 100, 52]], mask: [[225, 230, 236], [110, 116, 126]], eye: [110, 255, 150], border: [255, 255, 255], glow: [60, 230, 110] };
const STY_GOD = { god: true, crown: "ring", body: [[252, 250, 242], [200, 194, 178]], mask: [[215, 220, 228], [120, 126, 136]], eye: [140, 255, 170], border: [255, 210, 80], glow: [255, 200, 70] };
const STY_IGOR = { body: [[120, 120, 128], [72, 72, 80]], plate: [[245, 205, 70], [175, 130, 20]], eye: [255, 240, 170], border: [255, 255, 255], glow: [245, 205, 70] };
const STY_CENT = { body: [[210, 214, 222], [140, 146, 158]], plate: [[230, 70, 70], [150, 25, 30]], eye: [150, 240, 255], border: [255, 255, 255], glow: [200, 210, 230] };
const STY_HULK = { body: [[215, 45, 55], [140, 20, 30]], plate: [[255, 215, 100], [190, 130, 30]], eye: [150, 240, 255], border: [255, 210, 80], glow: [255, 120, 60] };
function make_ball(is_im, ang, r = R, sty = null) {
  sty = sty || (is_im ? STY_IM : STY_DOOM); const q = r / R;
  const n = (r + G) * 2, c = n / 2; const [cv, ctx] = sprCanvas(n); const d = new Dr(ctx);
  glow(ctx, x => { circlePath(x, c, c, r + 8); x.fill(); }, 6, [...sty.glow, 110]);
  glow(ctx, x => { x.beginPath(); x.ellipse(c + 4, c + 8, r, r + 2, 0, 0, TAU); x.fill(); }, 6, [0, 0, 0, 170]);
  if (sty.god) {
    glow(ctx, x => { circlePath(x, c, c, r + 15); x.lineWidth = 8; x.stroke(); }, 4, [255, 210, 90, 200]);
    d.ellipse([c - r - 15, c - r - 15, c + r + 15, c + r + 15], null, [255, 215, 100], 3);
  }
  sphere(ctx, c, c, r, sty.body[0], sty.body[1]);
  d.ellipse([c - r, c - r, c + r, c + r], null, sty.border, 6 * max(1, q * 0.9));
  const ox = cos(ang) * 8, oy = sin(ang) * 8;
  const P = (x, y) => [c + x * q + ox, c + y * q + oy];
  if (is_im) {
    ctx.save(); ctx.beginPath();
    { const [x0, y0] = P(-40, -44), [x1, y1] = P(40, 30); const rr = 24; ctx.moveTo(x0 + rr, y0); ctx.arcTo(x1, y0, x1, y1, rr); ctx.arcTo(x1, y1, x0, y1, rr); ctx.arcTo(x0, y1, x0, y0, rr); ctx.arcTo(x0, y0, x1, y0, rr); ctx.closePath(); }
    { const pts = [P(-40, 6), P(40, 6), P(25, 44), P(-25, 44)]; ctx.moveTo(...pts[0]); for (const p of pts.slice(1)) ctx.lineTo(...p); ctx.closePath(); }
    ctx.fillStyle = vgradFill(ctx, 0, n, sty.plate[0], sty.plate[1]); ctx.fill(); ctx.restore();
    const eyes = x => { x.beginPath(); for (const sx of [-1, 1]) { const pts = [[30, -18], [6, -12], [6, -5], [28, -8]].map(([a, b]) => P(sx * a, b)); x.moveTo(...pts[0]); for (const p of pts.slice(1)) x.lineTo(...p); x.closePath(); } x.fill(); };
    glow(ctx, eyes, 3, sty.eye); ctx.fillStyle = css(sty.eye); eyes(ctx);
    const rc = [c, c + (r - 15)];
    glow(ctx, x => { circlePath(x, rc[0], rc[1], 14); x.fill(); }, 3, [120, 230, 255]);
    d.ellipse([rc[0] - 8, rc[1] - 8, rc[0] + 8, rc[1] + 8], [230, 252, 255]);
  } else {
    if (sty.god) {
      d.ellipse([c - (r - 9), c - (r - 9), c + (r - 9), c + (r - 9)], null, [225, 175, 60], 4);
      d.rrect([...P(-45, -49), ...P(45, 53)], 24 * q, [105, 96, 80]);
    }
    { // mascara com degrade
      ctx.save(); const [x0, y0] = P(-38, -42), [x1, y1] = P(38, 46); const rr = 20; ctx.beginPath(); ctx.moveTo(x0 + rr, y0); ctx.arcTo(x1, y0, x1, y1, rr); ctx.arcTo(x1, y1, x0, y1, rr); ctx.arcTo(x0, y1, x0, y0, rr); ctx.arcTo(x0, y0, x1, y0, rr); ctx.closePath();
      ctx.fillStyle = vgradFill(ctx, 0, n, sty.mask[0], sty.mask[1]); ctx.fill(); ctx.restore();
    }
    for (const sx of [-1, 1]) d.polygon([P(sx * 33, -20), P(sx * 7, -12), P(sx * 7, -4), P(sx * 33, -8)], [18, 20, 26]);
    const ex = cos(ang) * 3, ey = sin(ang) * 2;
    const dots = x => { x.beginPath(); for (const sx of [-1, 1]) { const [a, b] = P(sx * 20 + ex, -14 + ey); x.moveTo(a + 6 * q, b); x.arc(a, b, 6 * q, 0, TAU); } x.fill(); };
    glow(ctx, dots, 3, sty.eye); ctx.fillStyle = css(sty.eye); dots(ctx);
    for (const kx of [-13, -4.5, 4.5, 13]) d.rrect([...P(kx - 2.2, 15), ...P(kx + 2.2, 36)], 2, [70, 75, 86]);
    if (sty.god) {
      const gx = c, gy = c + (r - 16);
      d.ellipse([gx - 13, gy - 13, gx + 13, gy + 13], [255, 205, 70]);
      glow(ctx, x => { circlePath(x, gx, gy, 10); x.fill(); }, 2, [110, 255, 150]);
      d.ellipse([gx - 7, gy - 7, gx + 7, gy + 7], [150, 255, 180]);
    }
  }
  return cv;
}
function make_bot(ang, r = 30) {
  const n = (r + 20) * 2, c = n / 2; const [cv, ctx] = sprCanvas(n); const d = new Dr(ctx);
  glow(ctx, x => { circlePath(x, c, c, r + 4); x.fill(); }, 6, [60, 230, 110, 110]);
  sphere(ctx, c, c, r, [175, 180, 190], [120, 126, 136]);
  d.ellipse([c - r, c - r, c + r, c + r], null, [40, 120, 60], 5);
  d.rrect([c - (r - 7), c - 7, c + (r - 7), c + 5], 6, [22, 24, 30]);
  const ex = c + cos(ang) * (r - 15);
  glow(ctx, x => { x.beginPath(); x.ellipse(ex, c - 1, 7, 5, 0, 0, TAU); x.fill(); }, 2, [255, 60, 60]);
  d.ellipse([ex - 4, c - 4, ex + 4, c + 2], [255, 200, 200]);
  return cv;
}

function make_hydra(ang, r = 34) {
  // Soldado Hydra: uniforme verde, capacete com emblema, 6 tentaculos atras,
  // dois olhos e pistola apontando p/ o alvo (sprite cacheado em 24 direcoes).
  const n = (r + 26) * 2, c = n / 2; const [cv, ctx] = sprCanvas(n); const d = new Dr(ctx);
  glow(ctx, x => { circlePath(x, c, c, r + 6); x.fill(); }, 6, [120, 255, 140, 110]);
  // 6 tentaculos saindo de tras (metade inferior/laterais), pontas enroladas
  for (let j = 0; j < 6; j++) {
    const a0 = PI * (0.08 + j * 0.168), sx = cos(a0), sy = sin(a0);
    const p0 = [c + sx * (r - 8), c + sy * (r - 8)];
    const p1 = [c + sx * (r + 13), c + sy * (r + 13) + 4];
    const p2 = [p1[0] + (sx > 0 ? 9 : -9), p1[1] - 9];
    d.line([p0, p1, p2], [18, 70, 38], 11, "round");
    d.line([p0, p1, p2], [35, 130, 65], 6, "round");
  }
  sphere(ctx, c, c, r, [52, 140, 72], [22, 84, 42]);
  d.ellipse([c - r, c - r, c + r, c + r], null, [10, 45, 24], 6);
  const ox = cos(ang) * 5, oy = sin(ang) * 4, q = r / 34;
  const P = (x, y) => [c + x * q + ox, c + y * q + oy];
  ctx.save(); circlePath(ctx, c, c, r); ctx.clip();
  // faixa do rosto (pele) na metade inferior
  d.rect([...P(-40, 2), ...P(40, 40)], [232, 190, 150]);
  // capacete verde-escuro cobrindo o topo + aba
  d.chord([...P(-40, -38), ...P(40, 14)], 180, 360, [24, 92, 48]);
  d.rect([...P(-40, -14), ...P(40, -4)], [16, 66, 34]);
  // emblema Hydra na testa: caveirinha palida + 6 risquinhos de tentaculo
  const [ex, ey] = P(0, -24);
  d.ellipse([ex - 8 * q, ey - 8 * q, ex + 8 * q, ey + 7 * q], [238, 242, 225]);
  d.rect([ex - 5 * q, ey + 3 * q, ex + 5 * q, ey + 8 * q], [238, 242, 225]);
  for (const sx of [-1, 1]) d.ellipse([ex + sx * 3.6 * q - 1.8 * q, ey - 2.5 * q, ex + sx * 3.6 * q + 1.8 * q, ey + 1.5 * q], [20, 60, 32]);
  for (let j = 0; j < 6; j++) { const tx = ex + (j - 2.5) * 4.4 * q; d.line([[tx, ey + 8 * q], [tx + (j - 2.5) * 1.6 * q, ey + 13 * q]], [238, 242, 225], 2.4 * q, "round"); }
  // oculos/visor preto com DOIS olhos verde-claros (nada de olho unico)
  d.rrect([...P(-24, -2), ...P(24, 12)], 6 * q, [16, 20, 24]);
  for (const sx of [-1, 1]) {
    const [gx, gy] = P(sx * 11, 5);
    glow(ctx, x => { x.beginPath(); x.ellipse(gx, gy, 4.6 * q, 3.6 * q, 0, 0, TAU); x.fill(); }, 2, [140, 255, 160]);
    d.ellipse([gx - 3 * q, gy - 2.4 * q, gx + 3 * q, gy + 2.4 * q], [210, 255, 220]);
  }
  // boca reta + tira do queixo
  d.line([P(-8, 24), P(8, 24)], [120, 70, 50], 3 * q);
  d.line([P(-26, 14), P(-14, 32)], [16, 66, 34], 4 * q);
  d.line([P(26, 14), P(14, 32)], [16, 66, 34], 4 * q);
  ctx.restore();
  // alcas cruzadas no peito + patch vermelho pequeno
  d.line([P(-24, 26), P(20, 40)], [16, 66, 34], 5 * q);
  d.line([P(24, 26), P(-20, 40)], [16, 66, 34], 5 * q);
  d.rect([...P(16, 18), ...P(25, 26)], [200, 45, 45]);
  // pistola de energia apontando na direcao do alvo
  const gx0 = c + cos(ang) * (r - 6), gy0 = c + sin(ang) * (r - 6);
  const gx1 = c + cos(ang) * (r + 16), gy1 = c + sin(ang) * (r + 16);
  d.line([[gx0, gy0], [gx1, gy1]], [24, 30, 34], 9, "round");
  d.line([[gx0, gy0], [gx1, gy1]], [52, 90, 60], 4, "round");
  glow(ctx, x => { circlePath(x, gx1, gy1, 5); x.fill(); }, 2, [140, 255, 160]);
  d.ellipse([gx1 - 3.4, gy1 - 3.4, gx1 + 3.4, gy1 + 3.4], [215, 255, 225]);
  return cv;
}

// ---------- rostos dos personagens da Ultronica (Thor, Loki, Capitao, Caveira, Superman, Darkseid) ----------
// col = cor principal (corpo), sec = cor secundaria (detalhe); sem sec, vale a cor aprovada.
const SKIN_ = [242, 195, 160], SKIN_D_ = [214, 160, 120];
function thor_face(o = {}) {
  const hair = o.sec || [245, 200, 70], hair_d = o.sec ? cmul(o.sec, 0.78) : [214, 160, 40];
  const eye = o.god ? [255, 230, 90] : [70, 160, 255];
  return (d, P, q) => {
    const b = (x0, y0, x1, y1) => [...P(x0, y0), ...P(x1, y1)];
    // cabelo dos lados + topo
    d.chord(b(-64, -78, 64, 30), 180, 360, hair);
    for (const sx of [-1, 1]) d.polygon([P(sx * 64, -30), P(sx * 44, -34), P(sx * 46, 34), P(sx * 62, 44)], hair);
    d.polygon([P(-46, -52), P(46, -52), P(40, -34), P(-40, -34)], hair_d);
    // rosto
    d.ellipse(b(-42, -46, 42, 44), SKIN_);
    // barba
    d.chord(b(-42, -6, 42, 62), 0, 180, hair);
    d.polygon([P(-42, 8), P(42, 8), P(34, 34), P(-34, 34)], hair);
    d.ellipse(b(-20, 8, 20, 34), SKIN_);
    // sobrancelhas bravas + olhos
    for (const sx of [-1, 1]) {
      d.polygon([P(sx * 34, -26), P(sx * 6, -16), P(sx * 6, -10), P(sx * 34, -18)], hair_d);
      d.ellipse(b(sx * 20 - 5, -12, sx * 20 + 5, -2), eye);
      d.ellipse(b(sx * 20 - 2, -10, sx * 20 + 2, -4), o.god ? [255, 250, 200] : [20, 40, 80]);
    }
    d.line([P(0, -4), P(-3, 8), P(3, 10)], SKIN_D_, Lq(q, 3));
    d.line([P(-11, 24), P(11, 24)], [140, 80, 60], Lq(q, 4));
    if (o.god) for (const pts of [[P(-56, -40), P(-44, -22), P(-52, -4)], [P(56, -34), P(44, -16), P(52, 2)], [P(-30, 44), P(-18, 56), P(-26, 66)]]) {
      d.line(pts, [255, 210, 60], Lq(q, 4)); d.line(pts, [255, 250, 210], Lq(q, 1.5));
    }
  };
}
function loki_horns(o = {}) {
  const horn = o.sec || [245, 190, 50], horn_d = o.sec ? cmul(o.sec, 0.75) : [200, 145, 25];
  return (d, P, q) => {
    for (const sx of [-1, 1]) {
      d.polygon([P(sx * 26, -46), P(sx * 52, -108), P(sx * 60, -112), P(sx * 46, -40)], horn, horn_d, 1);
      d.polygon([P(sx * 34, -52), P(sx * 52, -100), P(sx * 46, -46)], horn_d);
    }
  };
}
function loki_face(o = {}) {
  const hood = o.col || [30, 130, 70], hood_d = cmul(hood, 0.7);
  const gold = o.sec || [245, 190, 50];
  return (d, P, q) => {
    const b = (x0, y0, x1, y1) => [...P(x0, y0), ...P(x1, y1)];
    d.chord(b(-64, -80, 64, 36), 180, 360, hood);
    for (const sx of [-1, 1]) d.polygon([P(sx * 64, -24), P(sx * 44, -28), P(sx * 46, 40), P(sx * 60, 48)], hood);
    d.ellipse(b(-43, -44, 43, 48), SKIN_);
    // faixa dourada da testa (entre os chifres)
    d.polygon([P(-43, -44), P(43, -44), P(38, -28), P(-38, -28)], gold);
    d.polygon([P(-10, -44), P(10, -44), P(0, -24)], cmul(gold, 0.85));
    for (const sx of [-1, 1]) {
      d.polygon([P(sx * 34, -20), P(sx * 6, -11), P(sx * 6, -5), P(sx * 34, -12)], [30, 30, 36]);
      d.ellipse(b(sx * 20 - 5, -8, sx * 20 + 5, 2), [60, 230, 110]);
      d.ellipse(b(sx * 20 - 2, -6, sx * 20 + 2, 0), [10, 60, 30]);
    }
    d.line([P(0, 2), P(-3, 14), P(3, 16)], SKIN_D_, Lq(q, 3));
    // sorrisinho de lado (trapaceiro)
    d.arc(b(-16, 12, 22, 40), 15, 150, [140, 70, 55], Lq(q, 4));
    d.line([P(-44, 30), P(-34, 40)], hood_d, Lq(q, 3)); d.line([P(44, 30), P(34, 40)], hood_d, Lq(q, 3));
  };
}
function capitao_wings(o = {}) {
  const wing = o.sec || [250, 250, 255], wing_d = o.sec ? cmul(o.sec, 0.8) : [200, 205, 220];
  return (d, P, q) => {
    for (const sx of [-1, 1]) {
      d.polygon([P(sx * 48, -34), P(sx * 78, -52), P(sx * 82, -40), P(sx * 58, -26), P(sx * 80, -28), P(sx * 76, -16), P(sx * 50, -18)], wing, wing_d, 1);
    }
  };
}
function capitao_face(o = {}) {
  const mask = o.col || [40, 90, 200], mask_d = cmul(mask, 0.72);
  const det = o.sec || [250, 250, 255];
  return (d, P, q) => {
    const b = (x0, y0, x1, y1) => [...P(x0, y0), ...P(x1, y1)];
    d.ellipse(b(-46, -52, 46, 52), SKIN_);
    // mascara azul cobrindo o topo
    d.chord(b(-64, -84, 64, 8), 180, 360, mask);
    d.rect(b(-64, -16, 64, -6), mask);
    for (const sx of [-1, 1]) d.polygon([P(sx * 64, -16), P(sx * 44, -10), P(sx * 46, 26), P(sx * 60, 30)], mask);
    // A na testa
    d.polygon([P(-13, -30), P(0, -56), P(13, -30), P(6, -30), P(0, -44), P(-6, -30)], det);
    d.rect(b(-7, -38, 7, -34), det);
    // olhos na mascara
    for (const sx of [-1, 1]) {
      d.polygon([P(sx * 8, -14), P(sx * 32, -18), P(sx * 34, -4), P(sx * 10, -2)], [250, 252, 255]);
      d.ellipse(b(sx * 21 - 4, -14, sx * 21 + 4, -5), [40, 90, 200]);
    }
    d.line([P(0, 0), P(-3, 14), P(3, 16)], SKIN_D_, Lq(q, 3));
    d.line([P(-12, 30), P(12, 30)], [140, 80, 60], Lq(q, 4));
    d.line([P(-30, 44), P(30, 44)], SKIN_D_, Lq(q, 3));
    // faixa do queixo da mascara
    d.arc(b(-46, 6, 46, 66), 20, 160, mask_d, Lq(q, 5));
  };
}
function caveira_face(o = {}) {
  const det = o.sec || [250, 250, 255];
  const dark = o.col ? cmul(o.col, 0.32) : [70, 8, 12];
  return (d, P, q) => {
    const b = (x0, y0, x1, y1) => [...P(x0, y0), ...P(x1, y1)];
    // orbitas fundas com olhos brilhando
    for (const sx of [-1, 1]) {
      d.ellipse(b(sx * 22 - 15, -30, sx * 22 + 15, 2), dark);
      d.ellipse(b(sx * 22 - 6, -20, sx * 22 + 6, -8), det);
      d.ellipse(b(sx * 22 - 2.5, -17, sx * 22 + 2.5, -11), o.sec ? cmul(o.sec, 0.55) : [200, 30, 40]);
      // macas do rosto
      d.line([P(sx * 40, 2), P(sx * 30, 18)], dark, Lq(q, 4));
      d.line([P(sx * 48, -38), P(sx * 38, -24)], dark, Lq(q, 3));
    }
    // nariz triangular
    d.polygon([P(0, -6), P(-8, 14), P(8, 14)], dark);
    // dentes: fileira de retangulos com riscos
    d.rrect(b(-30, 24, 30, 50), Lq(q, 8), det);
    for (let i = -2; i <= 2; i++) d.line([P(i * 11, 26), P(i * 11, 48)], dark, Lq(q, 3));
    d.line([P(-30, 37), P(30, 37)], dark, Lq(q, 3));
    // rachadura na testa
    d.line([P(-26, -52), P(-18, -40), P(-24, -30)], dark, Lq(q, 3));
    if (o.god) for (const pts of [[P(-54, -20), P(-44, -4), P(-52, 12)], [P(54, -26), P(44, -10), P(52, 6)]]) {
      d.line(pts, [120, 210, 255], Lq(q, 4)); d.line(pts, [230, 250, 255], Lq(q, 1.5));
    }
  };
}
function superman_face(o = {}) {
  const skin = o.col || SKIN_, skin_d = cmul(skin, 0.85);
  const hair = o.god ? [255, 205, 70] : (o.sec || [22, 24, 32]);
  const eye = o.god ? [255, 240, 160] : [60, 140, 255];
  return (d, P, q) => {
    const b = (x0, y0, x1, y1) => [...P(x0, y0), ...P(x1, y1)];
    d.ellipse(b(-46, -50, 46, 54), skin);
    // queixo quadrado
    d.polygon([P(-34, 26), P(34, 26), P(28, 50), P(-28, 50)], skin);
    d.line([P(-28, 50), P(28, 50)], skin_d, Lq(q, 3));
    // cabelo preto com cachinho na testa
    d.chord(b(-64, -86, 64, -2), 180, 360, hair);
    d.polygon([P(-46, -40), P(-30, -30), P(-12, -38), P(0, -30), P(14, -38), P(32, -30), P(46, -40), P(46, -56), P(-46, -56)], hair);
    d.arc(b(-8, -44, 10, -26), 300, 160, hair, Lq(q, 5));
    for (const sx of [-1, 1]) {
      d.polygon([P(sx * 34, -22), P(sx * 6, -15), P(sx * 6, -9), P(sx * 34, -14)], hair);
      d.ellipse(b(sx * 20 - 5, -10, sx * 20 + 5, 0), eye);
      d.ellipse(b(sx * 20 - 2, -8, sx * 20 + 2, -2), o.god ? [255, 255, 230] : [15, 40, 90]);
    }
    d.line([P(0, 2), P(-3, 16), P(4, 18)], skin_d, Lq(q, 3));
    d.arc(b(-16, 14, 18, 42), 20, 145, [150, 85, 65], Lq(q, 4));
  };
}
function darkseid_face(o = {}) {
  const stone = o.col || [128, 132, 140], stone_d = cmul(stone, 0.68), stone_dd = cmul(stone, 0.5);
  const hood = o.sec || [32, 42, 86];
  const eye = o.sec || [255, 50, 45];
  return (d, P, q) => {
    const b = (x0, y0, x1, y1) => [...P(x0, y0), ...P(x1, y1)];
    // capuz azul-escuro dos lados
    for (const sx of [-1, 1]) d.polygon([P(sx * 66, -60), P(sx * 42, -52), P(sx * 44, 56), P(sx * 64, 62)], hood);
    d.chord(b(-66, -88, 66, -18), 180, 360, hood);
    // rosto de pedra
    d.rrect(b(-44, -54, 44, 56), Lq(q, 10), stone);
    // rugas da testa
    for (let i = 0; i < 3; i++) d.line([P(-20, -44 + i * 7), P(20, -44 + i * 7)], stone_dd, Lq(q, 3));
    // sobrancelha pesada + olhos vermelhos
    for (const sx of [-1, 1]) {
      d.polygon([P(sx * 38, -24), P(sx * 6, -14), P(sx * 6, -6), P(sx * 38, -12)], stone_dd);
      d.ellipse(b(sx * 21 - 6, -10, sx * 21 + 6, 0), eye);
      d.line([P(sx * 36, 16), P(sx * 26, 34)], stone_d, Lq(q, 4));
    }
    // nariz largo de pedra
    d.polygon([P(-7, -4), P(7, -4), P(11, 18), P(-11, 18)], stone_d);
    d.line([P(-16, 36), P(16, 36)], stone_dd, Lq(q, 5));
    d.line([P(-24, 48), P(24, 48)], stone_d, Lq(q, 3));
    // rachaduras
    d.line([P(-40, -30), P(-32, -16), P(-38, -2)], stone_dd, Lq(q, 2.5));
    d.line([P(40, 4), P(33, 18), P(39, 30)], stone_dd, Lq(q, 2.5));
  };
}
