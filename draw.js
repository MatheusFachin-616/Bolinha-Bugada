// ===== desenho de um quadro (porta da parte "desenho" do engine.py) =====
const FSM = 40, FMED = 56, FHP = 36, FXS = 28;
function rrPath(ctx, x0, y0, x1, y1, r) {
  ctx.moveTo(x0 + r, y0); ctx.arcTo(x1, y0, x1, y1, r); ctx.arcTo(x1, y1, x0, y1, r); ctx.arcTo(x0, y1, x0, y0, r); ctx.arcTo(x0, y0, x1, y0, r); ctx.closePath();
}
function paste_c(ctx, spr, x, y, sc = 1) {
  const s = spr.lw * sc; ctx.drawImage(spr, x - s / 2, y - s / 2, s, s);
}
function ball_spr(E, b, ang) { return E.hook(b, "sprite", ang); }

// ---------- fundo da arena ----------
function draw_fichas(E, d, dimmed = false) {
  const { AX0, AX1 } = { AX0: 60, AX1: W - 60 }; const AY1 = H - 260, BW = 16;
  const _cw = ((AX1 - AX0 - 24) / 2) | 0, _cy0 = AY1 + BW + 12, _cy1 = H - 14;
  const ctx = d.c; ctx.save(); if (dimmed) ctx.globalAlpha = 0.3;
  E.CH.forEach((ch, i_) => {
    const x0_ = AX0 + i_ * (_cw + 24), x1_ = x0_ + _cw, maxw = _cw - 40, col_ = ch.COLOR, lns_ = ch.FICHA;
    d.rrect([x0_, _cy0, x1_, _cy1], 18, E.TH.TH_BG.map((c, k) => c * 0.55 + [8, 9, 14][k] * 0.45), cmul(col_, 0.6), 3);
    d.rrect([x0_ + 3, _cy0 + 3, x0_ + 11, _cy1 - 3], 4, col_);
    let fz = 38; while (fz > 24 && d.textlength(ch.NAME, fz) > maxw) fz -= 1;
    d.text(x0_ + 26, _cy0 + 12, ch.NAME, fz, col_, "lt");
    const sp_ = lns_.length <= 3 ? 46 : 38, y0_ = lns_.length <= 3 ? 68 : 58;
    lns_.forEach((ln_, j_) => {
      const c_ = ln_.startsWith("ULT") ? [255, 215, 110] : ln_.startsWith("Passiva") ? [255, 140, 120] : [225, 228, 236];
      ln_ = ln_.replace("Passiva: ", ""); let fz_ = 33;
      while (fz_ > 22 && d.textlength(ln_, fz_, 600) > maxw) fz_ -= 1;
      d.text(x0_ + 26, _cy0 + y0_ + j_ * sp_, ln_, fz_, c_, "lt", 0, null, 600);
    });
  });
  ctx.restore();
}
function arenaRect(x0, y0, x1, y1) { return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }; }
function make_bg(E, scale) {
  const cv = mkCanvas(W * scale, H * scale), ctx = cv.getContext("2d"); ctx.scale(scale, scale); const d = new Dr(ctx);
  const { TH_BORDER, TH_GRID, TH_FLOOR, TH_BG } = E.TH; const { x0: AX0, y0: AY0, x1: AX1, y1: AY1 } = E.arena, BW = 16;
  if (E.arenaTema) BB_ARENAS.fundo(ctx, E.arenaTema);
  else { ctx.fillStyle = css(TH_BG); ctx.fillRect(0, 0, W, H); }
  d.rrect([AX0, AY0, AX1, AY1], 20, TH_FLOOR);
  if (E.arenaTema) {  // tema pre-renderizado aqui: custo zero por quadro
    ctx.save(); ctx.beginPath(); rrPath(ctx, AX0, AY0, AX1, AY1, 20); ctx.clip();
    BB_ARENAS.pintar(ctx, d, arenaRect(AX0, AY0, AX1, AY1), E.arenaTema, E.SEED);
    ctx.restore();
  } else {
    for (let gx = AX0; gx <= AX1; gx += 60) d.line([[gx, AY0], [gx, AY1]], TH_GRID, 2);
    for (let gy = AY0; gy <= AY1; gy += 60) d.line([[AX0, gy], [AX1, gy]], TH_GRID, 2);
  }
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  glow(ctx, x => { x.beginPath(); rrPath(x, AX0 - 10, AY0 - 10, AX1 + 10, AY1 + 10, 28); x.lineWidth = 20; x.stroke(); }, 18, [...cmul(TH_BORDER, 0.9), 255]);
  ctx.restore();
  d.rrect([AX0 - BW + 2, AY0 - BW + 2, AX1 + BW - 2, AY1 + BW - 2], 20 + BW, null, cmul(TH_BORDER, 0.55), BW);
  d.rrect([AX0 - BW + 5, AY0 - BW + 5, AX1 + BW - 5, AY1 + BW - 5], 17 + BW, null, TH_BORDER, BW - 6);
  d.rrect([AX0 - 1, AY0 - 1, AX1 + 1, AY1 + 1], 21, null, cadd(TH_BORDER, 70), 3);
  if (E.arenaTema) BB_ARENAS.borda(ctx, d, arenaRect(AX0, AY0, AX1, AY1), E.arenaTema);
  if (E.balls.length > 2) d.text(W / 2, 58, E.mode === "2v2" ? "BOLINHA BUGADA · 2 x 2" : E.mode === "chefe" ? "BOLINHA BUGADA · 3 CONTRA 1 · CHEFE" : "BOLINHA BUGADA · TODOS CONTRA TODOS", 40, [255, 255, 255], "mm");
  else { d.text(W / 2, 120, "BOLINHA BUGADA", FMED, [255, 255, 255], "mm"); draw_fichas(E, d); }
  draw_hud_static(E, d);
  return cv;
}
function make_broken_bg(E, scale) {
  const cv = mkCanvas(W * scale, H * scale), ctx = cv.getContext("2d"); ctx.scale(scale, scale); const d = new Dr(ctx);
  const { TH_BORDER, TH_GRID, TH_FLOOR, TH_BG } = E.TH; const { OAX0, OAY0, OAX1, OAY1, NAX0, NAY0, NAX1, NAY1, BW } = E.dims;
  const rr_ = new Rng(E.SEED + 999), hole = E.hole;
  if (E.arenaTema) BB_ARENAS.fundo(ctx, E.arenaTema);
  else { ctx.fillStyle = css(TH_BG); ctx.fillRect(0, 0, W, H); }
  d.rect([NAX0, NAY0, NAX1, NAY1], TH_FLOOR);
  if (E.arenaTema) {  // o tema se espalha pela tela toda quando a parede quebra
    ctx.save(); ctx.beginPath(); ctx.rect(NAX0, NAY0, NAX1 - NAX0, NAY1 - NAY0); ctx.clip();
    BB_ARENAS.pintar(ctx, d, arenaRect(NAX0, NAY0, NAX1, NAY1), E.arenaTema, E.SEED);
    ctx.restore();
  } else {
    for (let gx = OAX0 % 60; gx < W; gx += 60) d.line([[gx, NAY0], [gx, NAY1]], TH_GRID, 2);
    for (let gy = OAY0 - 60 * (((OAY0 - NAY0) / 60) | 0); gy <= NAY1; gy += 60) d.line([[NAX0, gy], [NAX1, gy]], TH_GRID, 2);
  }
  if (E.balls.length > 2) d.text(W / 2, 58, "BOLINHA BUGADA", 40, TH_FLOOR.map(c => c * 0.35 + 255 * 0.65), "mm");
  else { d.text(W / 2, 120, "BOLINHA BUGADA", FMED, TH_FLOOR.map(c => c * 0.35 + 255 * 0.65), "mm"); draw_fichas(E, d, true); }
  const dim = TH_BORDER.map((c, k) => c * 0.45 + TH_FLOOR[k] * 0.55), dark = cmul(TH_BORDER, 0.35);
  const per = [[[OAX0, OAY0], [OAX1, OAY0]], [[OAX1, OAY0], [OAX1, OAY1]], [[OAX1, OAY1], [OAX0, OAY1]], [[OAX0, OAY1], [OAX0, OAY0]]];
  for (const [[xa, ya], [xb, yb]] of per) {
    const L = hypot(xb - xa, yb - ya), n = (L / 34) | 0;
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + rr_.uniform(0.45, 0.95)) / n;
      const px = xa + (xb - xa) * t0, py = ya + (yb - ya) * t0, qx = xa + (xb - xa) * t1, qy = ya + (yb - ya) * t1;
      if (hypot(px - hole[0], py - hole[1]) < 190 || rr_.random() < 0.4) continue;
      const j = rr_.uniform(-3, 3);
      d.line([[px + j, py + j], [qx - j, qy + j]], dark, 12); d.line([[px + j, py + j], [qx - j, qy + j]], dim, 7);
    }
  }
  for (let i = 0; i < 70; i++) {
    const [[xa, ya], [xb, yb]] = rr_.choice(per); const t = rr_.random(); const x_ = xa + (xb - xa) * t + rr_.uniform(-40, 40), y_ = ya + (yb - ya) * t + rr_.uniform(-40, 40);
    const r_ = rr_.uniform(2, 6); d.polygon([[x_ - r_, y_], [x_, y_ - r_ * 0.8], [x_ + r_, y_ + r_ * 0.3], [x_ + r_ * 0.2, y_ + r_]], dim);
  }
  draw_hud_static(E, d);
  return cv;
}
function bandPath(ctx, E) {
  const { x0: AX0, y0: AY0, x1: AX1, y1: AY1 } = E.arena, BW = 16;
  ctx.beginPath(); rrPath(ctx, AX0 - BW + 2, AY0 - BW + 2, AX1 + BW - 2, AY1 + BW - 2, 20 + BW); rrPath(ctx, AX0 + 2, AY0 + 2, AX1 - 2, AY1 - 2, 18);
}

// ---------- HUD estilo jogo de luta ----------
function para(x0, x1, y0, y1, sl, right) {
  return right ? [[x0 - sl, y0], [x1 - sl, y0], [x1, y1], [x0, y1]] : [[x0 + sl, y0], [x1 + sl, y0], [x1, y1], [x0, y1]];
}

// ---------- HUD do modo 4: grade 2x2 compacta no topo ----------
function hud4_box(idx) {
  const col = idx % 2, row = (idx / 2) | 0;
  return { x: 36 + col * 516, y: 84 + row * 108, w: 492, h: 98 };
}
function draw_hud_static4(E, dr) {
  E.balls.forEach((b, idx) => {
    const { x, y, w, h } = hud4_box(idx), tc = E.team_col(b);
    const teamCol = E.mode === "2v2" ? (E.teams[idx] === 0 ? [90, 170, 255] : [255, 90, 90]) : tc;
    dr.rrect([x, y, x + w, y + h], 16, [10, 11, 18], teamCol, 4);
    dr.ellipse([x + 8, y + 9, x + 88, y + 89], tc.map(v => v / 4), tc, 4);
    let fz = 34; while (fz > 20 && dr.textlength(b.name, fz) > w - 210) fz -= 1;
    dr.text(x + 100, y + 28, b.name, fz, tc, "lm", 3);
    if (E.mode === "2v2") dr.text(x + w - 14, y + 28, "TIME " + (E.teams[idx] + 1), 24, teamCol, "rm", 3);
  });
}
function draw_hud4(E, ctx, dr) {
  const f = E.f;
  E.balls.forEach((b, idx) => {
    const { x, y, w } = hud4_box(idx), tc = E.team_col(b);
    const spr = ball_spr(E, b, idx % 2 ? PI : 0);
    ctx.save(); if (b.dead) ctx.globalAlpha = 0.35;
    paste_c(ctx, spr, x + 48, y + 49, 0.52 * R / b.r * (b.r < 60 ? 1.15 : 1));
    ctx.restore();
    const bx = x + 100, bw = w - 116;
    // vida
    dr.rrect([bx, y + 48, bx + bw, y + 72], 8, [48, 18, 24]);
    const frac = clamp(max(b.shown, 0) / b.maxhp, 0, 1);
    if (frac > 0) dr.rrect([bx, y + 48, bx + bw * frac, y + 72], 8, frac < 0.3 && ((f / 6) | 0) % 2 ? [255, 70, 50] : [255, 205, 40]);
    dr.text(bx + bw / 2, y + 61, b.dead ? "CAIU" : `${max(0, Math.ceil(b.hp))}`, 30, [255, 255, 255], "mm", 4);
    // ult
    dr.rrect([bx, y + 78, bx + bw * 0.78, y + 92], 6, [30, 26, 50]);
    const ua = E.ult_active(b), ufrac = ua ? 1 : b.ult / 100;
    if (ufrac > 0) dr.rrect([bx, y + 78, bx + bw * 0.78 * ufrac, y + 92], 6, ua ? [255, 140, 40] : b.ult >= 100 && ((f / 3) | 0) % 2 ? [255, 255, 255] : [90, 200, 255]);
    dr.text(bx + bw * 0.78 + 10, y + 86, b.dead ? "" : ua ? "ATIVA!" : b.ult >= 100 ? "MAX" : `${b.ult | 0}%`, 24, [255, 200, 60], "lm", 3);
    if (b.dead) { dr.line([[x + 14, y + 14], [x + 82, y + 84]], [255, 70, 50], 8); dr.line([[x + 82, y + 14], [x + 14, y + 84]], [255, 70, 50], 8); }
  });
}
// ---------- HUD do modo chefe: barra grande do chefe + vida/ULT dos 3 ----------
function chefe_boxes() {
  return { boss: { x: 36, y: 78, w: 1008, h: 104 },
           herois: [0, 1, 2].map(i => ({ x: 36 + i * 338, y: 192, w: 330, h: 104 })) };
}
function draw_hud_static_chefe(E, dr) {
  const { boss, herois } = chefe_boxes(), b = E.balls[3], tc = E.team_col(b);
  dr.rrect([boss.x, boss.y, boss.x + boss.w, boss.y + boss.h], 16, [16, 10, 26], tc, 5);
  dr.ellipse([boss.x + 8, boss.y + 8, boss.x + 96, boss.y + 96], tc.map(v => v / 4), tc, 4);
  dr.text(boss.x + 112, boss.y + 27, b.name, 36, tc, "lm", 3);
  dr.text(boss.x + boss.w - 16, boss.y + 27, "CHEFE", 26, [255, 205, 70], "rm", 3);
  herois.forEach((box, i) => {
    const h = E.balls[i], hc = E.team_col(h);
    dr.rrect([box.x, box.y, box.x + box.w, box.y + box.h], 16, [10, 11, 18], hc, 4);
    dr.ellipse([box.x + 8, box.y + 9, box.x + 88, box.y + 89], hc.map(v => v / 4), hc, 4);
    let fz = 30; while (fz > 19 && dr.textlength(h.name, fz) > box.w - 120) fz -= 1;
    dr.text(box.x + 100, box.y + 26, h.name, fz, hc, "lm", 3);
  });
}
function hud_barra(E, dr, b, bx, by, bw, bh, grande) {
  const f = E.f;
  dr.rrect([bx, by, bx + bw, by + bh], 8, [48, 18, 24]);
  const trail = clamp(b.trail / b.maxhp, 0, 1);
  if (trail > 0) dr.rrect([bx, by, bx + bw * trail, by + bh], 8, [230, 40, 40]);
  const frac = clamp(max(b.shown, 0) / b.maxhp, 0, 1);
  if (frac > 0) dr.rrect([bx, by, bx + bw * frac, by + bh], 8,
    frac < 0.3 && ((f / 6) | 0) % 2 ? [255, 70, 50] : grande ? [196, 132, 255] : [255, 205, 40]);
  dr.text(bx + bw / 2, by + bh / 2 + 1, b.dead ? "CAIU" : `${max(0, Math.ceil(b.hp))}`, grande ? 34 : 28, [255, 255, 255], "mm", 4);
}
function hud_ult(E, dr, b, bx, by, bw) {
  const f = E.f, ua = E.ult_active(b), ufrac = ua ? 1 : b.ult / 100;
  dr.rrect([bx, by, bx + bw * 0.78, by + 14], 6, [30, 26, 50]);
  if (ufrac > 0) dr.rrect([bx, by, bx + bw * 0.78 * ufrac, by + 14], 6,
    ua ? [255, 140, 40] : b.ult >= 100 && ((f / 3) | 0) % 2 ? [255, 255, 255] : [90, 200, 255]);
  dr.text(bx + bw * 0.78 + 10, by + 8, b.dead ? "" : ua ? "ATIVA!" : b.ult >= 100 ? "MAX" : `${b.ult | 0}%`, 23, [255, 200, 60], "lm", 3);
}
function draw_hud_chefe(E, ctx, dr) {
  const { boss, herois } = chefe_boxes(), b = E.balls[3];
  ctx.save(); if (b.dead) ctx.globalAlpha = 0.35;
  paste_c(ctx, ball_spr(E, b, PI), boss.x + 52, boss.y + 52, 0.52 * R / b.r);
  ctx.restore();
  hud_barra(E, dr, b, boss.x + 112, boss.y + 46, boss.w - 128, 32, true);
  hud_ult(E, dr, b, boss.x + 112, boss.y + 84, boss.w - 128);
  if (b.dead) { dr.line([[boss.x + 16, boss.y + 16], [boss.x + 88, boss.y + 88]], [255, 70, 50], 8); dr.line([[boss.x + 88, boss.y + 16], [boss.x + 16, boss.y + 88]], [255, 70, 50], 8); }
  herois.forEach((box, i) => {
    const h = E.balls[i];
    ctx.save(); if (h.dead) ctx.globalAlpha = 0.35;
    paste_c(ctx, ball_spr(E, h, 0), box.x + 48, box.y + 49, 0.52 * R / h.r * (h.r < 60 ? 1.15 : 1));
    ctx.restore();
    hud_barra(E, dr, h, box.x + 100, box.y + 44, box.w - 116, 24, false);
    hud_ult(E, dr, h, box.x + 100, box.y + 76, box.w - 116);
    if (h.dead) { dr.line([[box.x + 14, box.y + 14], [box.x + 82, box.y + 84]], [255, 70, 50], 8); dr.line([[box.x + 82, box.y + 14], [box.x + 14, box.y + 84]], [255, 70, 50], 8); }
  });
}
// partes fixas do HUD (desenhadas uma vez no fundo)
function draw_hud_static(E, dr) {
  if (E.mode === "chefe") return draw_hud_static_chefe(E, dr);
  if (E.balls.length > 2) return draw_hud_static4(E, dr);
  const HX0 = 150, HX1 = 488, HY0 = 236, HY1 = 282, SL = 16;
  E.balls.forEach((b, idx) => {
    const right = idx === 1, tc = E.team_col(b);
    const [X0, X1] = right ? [W - HX1, W - HX0] : [HX0, HX1]; const wdt = X1 - X0;
    dr.polygon(para(X0 - 8, X1 + 8, HY0 - 8, HY1 + 8, SL, right), [8, 9, 14]);
    dr.polygon(para(X0, X1, HY0, HY1, SL, right), [48, 18, 24]);
    let fz = FHP; while (fz > 22 && dr.textlength(b.name, fz) > wdt + 40) fz -= 1;
    dr.text(X0 + (right ? wdt : 0) + (right ? -6 : 6), HY0 - 30, b.name, fz, tc, right ? "rm" : "lm", 4);
    const UY0 = HY1 + 16, UY1 = HY1 + 36; const [UX0, UX1] = right ? [X1 - wdt * 0.78, X1] : [X0, X0 + wdt * 0.78];
    dr.polygon(para(UX0 - 5, UX1 + 5, UY0 - 5, UY1 + 5, 8, right), [8, 9, 14]);
    dr.polygon(para(UX0, UX1, UY0, UY1, 8, right), [30, 26, 50]);
    const px = right ? W - 78 : 78, py = (HY0 + HY1) / 2 + 6;
    dr.ellipse([px - 62, py - 62, px + 62, py + 62], [8, 9, 14]);
    dr.ellipse([px - 56, py - 56, px + 56, py + 56], tc.map(v => v / 4), tc, 5);
  });
  const cx = W / 2, cy = (HY0 + HY1) / 2 + 6;
  dr.polygon([[cx, cy - 48], [cx + 44, cy], [cx, cy + 48], [cx - 44, cy]], [8, 9, 14]);
  dr.polygon([[cx, cy - 40], [cx + 36, cy], [cx, cy + 40], [cx - 36, cy]], [40, 30, 10], [255, 205, 60], 4);
  dr.text(cx, cy + 2, "VS", FSM, [255, 225, 120], "mm", 3);
}
function draw_hud(E, ctx, dr) {
  if (E.mode === "chefe") return draw_hud_chefe(E, ctx, dr);
  if (E.balls.length > 2) return draw_hud4(E, ctx, dr);
  const HX0 = 150, HX1 = 488, HY0 = 236, HY1 = 282, SL = 16, f = E.f;
  E.balls.forEach((b, idx) => {
    const right = idx === 1, tc = E.team_col(b);
    const [X0, X1] = right ? [W - HX1, W - HX0] : [HX0, HX1];
    const wdt = X1 - X0;
    const seg = (frac, col, y0 = HY0, y1 = HY1) => {
      frac = clamp(frac, 0, 1); if (frac <= 0) return;
      const [xa, xb] = right ? [X1 - wdt * frac, X1] : [X0, X0 + wdt * frac];
      const off = y => SL * (HY1 - y) / (HY1 - HY0) * (right ? -1 : 1);
      dr.polygon([[xa + off(y0), y0], [xb + off(y0), y0], [xb + off(y1), y1], [xa + off(y1), y1]], col);
    };
    seg(b.trail / b.maxhp, [230, 40, 40]);
    const frac = max(b.shown, 0) / b.maxhp, low = frac < 0.3;
    const main_c = low && ((f / 6) | 0) % 2 ? [255, 70, 50] : [255, 205, 40];
    seg(frac, main_c); const mid = (HY0 + HY1) / 2; seg(frac, cadd(main_c, 45), HY0, mid - 6);
    dr.polygon(para(X0, X1, HY0, HY1, SL, right), null, [255, 255, 255], 3);
    dr.text((X0 + X1) / 2 + SL / 2 * (right ? -1 : 1), (HY0 + HY1) / 2 + 1, `${max(0, Math.ceil(b.hp))}`, FSM, [255, 255, 255], "mm", 4);
    const UY0 = HY1 + 16, UY1 = HY1 + 36; const [UX0, UX1] = right ? [X1 - wdt * 0.78, X1] : [X0, X0 + wdt * 0.78];
    const ua = E.ult_active(b); const ufrac = ua ? 1.0 : b.ult / 100, uw = (UX1 - UX0) * ufrac;
    if (uw > 0) {
      const full = b.ult >= 100 || ua; const uc = full && ((f / 3) | 0) % 2 ? [255, 255, 255] : ua ? [255, 140, 40] : [90, 200, 255];
      const [xa, xb] = right ? [UX1 - uw, UX1] : [UX0, UX0 + uw]; dr.polygon(para(xa, xb, UY0, UY1, 8, right), uc);
    }
    for (const k of [1, 2, 3]) { const xk = UX0 + (UX1 - UX0) * k / 4; dr.line(right ? [[xk - 4, UY0], [xk + 4, UY1]] : [[xk + 4, UY0], [xk - 4, UY1]], [8, 9, 14], 4); }
    dr.polygon(para(UX0, UX1, UY0, UY1, 8, right), null, [200, 220, 255], 2);
    const lab = ua ? "ATIVA!" : b.ult >= 100 ? "MAX" : `${b.ult | 0}%`;
    dr.text(right ? UX0 - 14 : UX1 + 14, (UY0 + UY1) / 2, lab, FXS, [255, 200, 60], right ? "rm" : "lm", 3);
    const px = right ? W - 78 : 78, py = (HY0 + HY1) / 2 + 6;
    const spr = ball_spr(E, b, right ? PI : 0); const sc_ = 0.62 * R / b.r * (b.r < 60 ? 1.15 : 1);
    paste_c(ctx, spr, px, py, sc_);
  });
}

// ---------- power-ups ----------
function draw_icon(E, dr, kind, x, y, s) {
  const [label, col] = PU[kind]; const r = 38 * s, k = r / 38, f = E.f;
  if (r < 1) return;
  dr.ellipse([x - r - 8, y - r - 8, x + r + 8, y + r + 8], null, col, 4);
  dr.ellipse([x - r, y - r, x + r, y + r], cmul(col, 0.35), col, 5);
  if (kind === "cura") { dr.rect([x - 7 * k, y - 22 * k, x + 7 * k, y + 22 * k], col); dr.rect([x - 22 * k, y - 7 * k, x + 22 * k, y + 7 * k], col); }
  else if (kind === "parede") {
    for (let row = 0; row < 3; row++) { const yy = y - 18 * k + row * 13 * k, off = row % 2 === 0 ? 0 : 9 * k; for (const cx of [-18, 0, 18]) { const xx = x + cx * k - off + 4.5 * k; if (abs(xx - x) <= 26 * k) dr.rect([xx - 8 * k, yy, xx + 8 * k, yy + 10 * k], col); } }
  } else if (kind === "missil") { dr.polygon([[x + 24 * k, y], [x - 10 * k, y - 11 * k], [x - 10 * k, y + 11 * k]], col); dr.rect([x - 22 * k, y - 7 * k, x - 8 * k, y + 7 * k], [255, 255, 255]); }
  else if (kind === "congelar") { for (let a = 0; a < 3; a++) { const an = a * PI / 3; dr.line([[x - cos(an) * 24 * k, y - sin(an) * 24 * k], [x + cos(an) * 24 * k, y + sin(an) * 24 * k]], col, 6 * k + 1); } }
  else if (kind === "teleporte") { [24, 15, 6].forEach((rr, j) => dr.arc([x - rr * k, y - rr * k, x + rr * k, y + rr * k], 40 * j + f * 8, 40 * j + f * 8 + 260, col, 5 * k + 1)); }
  else if (kind === "escudo") {
    dr.polygon([[x, y - 24 * k], [x + 20 * k, y - 15 * k], [x + 17 * k, y + 8 * k], [x, y + 24 * k], [x - 17 * k, y + 8 * k], [x - 20 * k, y - 15 * k]], col);
    dr.polygon([[x, y - 15 * k], [x + 11 * k, y - 9 * k], [x + 9 * k, y + 5 * k], [x, y + 14 * k]], [225, 245, 255]);
  } else if (kind === "furia") {
    dr.polygon([[x, y - 26 * k], [x + 12 * k, y - 6 * k], [x + 18 * k, y - 14 * k], [x + 19 * k, y + 8 * k], [x, y + 24 * k], [x - 19 * k, y + 8 * k], [x - 16 * k, y - 10 * k], [x - 8 * k, y - 2 * k]], col);
    dr.polygon([[x, y - 6 * k], [x + 9 * k, y + 8 * k], [x, y + 18 * k], [x - 9 * k, y + 8 * k]], [255, 210, 90]);
  } else if (kind === "bomba") {
    dr.ellipse([x - 17 * k, y - 12 * k, x + 17 * k, y + 22 * k], [30, 30, 36]); dr.ellipse([x - 9 * k, y - 5 * k, x - 2 * k, y + 2 * k], [120, 120, 130]);
    dr.rect([x - 5 * k, y - 18 * k, x + 5 * k, y - 10 * k], [90, 90, 100]); dr.line([[x, y - 18 * k], [x + 8 * k, y - 26 * k]], [200, 170, 120], 3 * k + 1);
    dr.ellipse([x + 5 * k, y - 31 * k, x + 13 * k, y - 23 * k], col);
  } else if (kind === "clone") { dr.ellipse([x - 4 * k, y - 18 * k, x + 22 * k, y + 8 * k], null, col, 4 * k + 1); dr.ellipse([x - 22 * k, y - 8 * k, x + 4 * k, y + 18 * k], col); }
  else if (kind === "ima") {  // ferradura vermelha de pontas brancas
    dr.arc([x - 19 * k, y - 24 * k, x + 19 * k, y + 14 * k], 180, 360, [235, 60, 60], 13 * k + 1);
    dr.rect([x - 25.5 * k, y - 6 * k, x - 12.5 * k, y + 20 * k], [235, 60, 60]); dr.rect([x + 12.5 * k, y - 6 * k, x + 25.5 * k, y + 20 * k], [235, 60, 60]);
    dr.rect([x - 25.5 * k, y + 9 * k, x - 12.5 * k, y + 20 * k], [245, 245, 250]); dr.rect([x + 12.5 * k, y + 9 * k, x + 25.5 * k, y + 20 * k], [245, 245, 250]);
  } else if (kind === "espelho") {  // espelho oval prateado com brilho e cabinho
    dr.ellipse([x - 16 * k, y - 26 * k, x + 16 * k, y + 14 * k], [190, 208, 228], [245, 250, 255], 4 * k + 1);
    dr.ellipse([x - 10 * k, y - 20 * k, x + 10 * k, y + 8 * k], [225, 238, 250]);
    dr.line([[x - 6 * k, y + 2 * k], [x + 5 * k, y - 16 * k]], [255, 255, 255], 5 * k + 1);
    dr.rect([x - 4 * k, y + 13 * k, x + 4 * k, y + 25 * k], [150, 165, 185]);
  } else if (kind === "relogio") {  // bomba com relogio na frente
    dr.ellipse([x - 20 * k, y - 14 * k, x + 20 * k, y + 26 * k], [30, 30, 36]);
    dr.ellipse([x - 13 * k, y - 8 * k, x + 13 * k, y + 18 * k], [245, 240, 225]);
    dr.line([[x, y + 5 * k], [x, y - 5 * k]], [30, 30, 36], 3.5 * k + 1); dr.line([[x, y + 5 * k], [x + 8 * k, y + 9 * k]], [30, 30, 36], 3.5 * k + 1);
    dr.rect([x - 5 * k, y - 20 * k, x + 5 * k, y - 13 * k], [90, 90, 100]);
    dr.line([[x, y - 20 * k], [x + 9 * k, y - 27 * k]], [200, 170, 120], 3 * k + 1);
    dr.ellipse([x + 6 * k, y - 32 * k, x + 14 * k, y - 24 * k], col);
  } else if (kind === "cogumelo") {  // chapeu vermelho de bolinhas brancas
    dr.arc([x - 25 * k, y - 22 * k, x + 25 * k, y + 18 * k], 180, 360, [230, 50, 45]);
    dr.rect([x - 25 * k, y - 3 * k, x + 25 * k, y + 3 * k], [230, 50, 45]);
    for (const [dx, dy, rr] of [[-13, -13, 5], [2, -19, 6], [14, -10, 4.5]]) dr.ellipse([x + (dx - rr) * k, y + (dy - rr) * k, x + (dx + rr) * k, y + (dy + rr) * k], [255, 250, 240]);
    dr.polygon([[x - 9 * k, y + 3 * k], [x + 9 * k, y + 3 * k], [x + 12 * k, y + 23 * k], [x - 12 * k, y + 23 * k]], [250, 235, 210]);
  }
  const rar = (RARITY[kind] || ["comum"])[0];
  if (rar !== "comum") {
    const rc = RAR_COL[rar], rr = r + 15; dr.ellipse([x - rr, y - rr, x + rr, y + rr], null, rc, 3);
    if (rar === "raro" || rar === "epico") {
      const q = (rar === "epico" ? 7 : 5) * (1 + 0.25 * sin(f * 0.3));
      for (let j = 0; j < 4; j++) {
        const an = j * PI / 2 + 0.6 + f * 0.02, px = x + cos(an) * rr, py = y + sin(an) * rr;
        dr.polygon([[px, py - q * 1.6], [px + q * 0.5, py], [px, py + q * 1.6], [px - q * 0.5, py]], [255, 255, 255]);
        dr.polygon([[px - q * 1.6, py], [px, py + q * 0.5], [px + q * 1.6, py], [px, py - q * 0.5]], [255, 255, 255]);
      }
    }
  }
  dr.text(x, y + r + 26, label, FXS, col, "mm", 4, [10, 11, 18]);
}

// ---------- marcas na parede (por tipo de ataque) ----------
function draw_mark(E, dr, mk) {
  const ctx = dr.c; const tipo = mk[7], age_ = mk[8] - mk[4];
  ctx.globalAlpha = min(1, mk[4] / (0.9 * FPS)) * MARK_ALPHA;
  const [nx_, ny_] = mk[5], tx_ = -ny_, ty_ = nx_, col = mk[2], rr = mk[3], BW = 16;
  const cx_ = mk[0] - nx_ * (BW / 2 - 1), cy_ = mk[1] - ny_ * (BW / 2 - 1);
  const P_ = (a, b) => [cx_ + tx_ * a + nx_ * b, cy_ + ty_ * a + ny_ * b];
  const soot = [22, 16, 16];
  if (tipo === "tiro") {
    const x_ = mk[0], y_ = mk[1];
    for (const [a_, l_] of mk[6]) { const ca = cos(a_), sa = sin(a_); dr.line([[x_, y_], [x_ + (-nx_ * ca + tx_ * sa) * rr * l_ * 1.3, y_ + (-ny_ * ca + ty_ * sa) * rr * l_ * 1.3]], soot, 3); }
    const ax = nx_ === 0 ? rr * 1.4 : rr, ay = ny_ === 0 ? rr * 1.4 : rr;
    if (age_ < 8) dr.ellipse([x_ - ax - 3, y_ - ay - 3, x_ + ax + 3, y_ + ay + 3], col);
    dr.ellipse([x_ - ax, y_ - ay, x_ + ax, y_ + ay], soot);
  } else if (tipo === "explosao") {
    for (const [a_, l_] of mk[6]) dr.line([P_(0, 0), P_(sin(a_) * 34 * l_, cos(a_) * 9)], soot, 4);
    const ea = 15, eb = 8; const oval = []; for (let k = 0; k < 20; k++) oval.push(P_(cos(k * PI / 10) * ea, sin(k * PI / 10) * eb));
    if (age_ < 14) { const o2 = []; for (let k = 0; k < 20; k++) o2.push(P_(cos(k * PI / 10) * (ea + 4), sin(k * PI / 10) * (eb + 3))); dr.polygon(o2, [255, 150, 50]); }
    dr.polygon(oval, soot);
  } else if (tipo === "onda") {
    const L_ = rr * 3.6; dr.polygon([P_(-L_, -6), P_(L_, -6), P_(L_ * 0.8, 6), P_(-L_ * 0.8, 6)], [14, 12, 12]);
    mk[6].forEach(([a_, l_], j) => { const bb = -4 + j * 2.5; dr.line([P_(-L_ * 0.7 * l_ / 1.3, bb), P_(L_ * 0.7 * l_ / 1.3, bb)], [48, 44, 42], 2); });
  } else if (tipo === "corte") {
    for (const j of [-1, 0, 1]) {
      const a0 = P_(j * 15 - 9, -8), a1 = P_(j * 15 + 9, 8); dr.line([a0, a1], [12, 8, 10], 6);
      dr.line([[a0[0] + tx_ * 3, a0[1] + ty_ * 3], [a1[0] + tx_ * 3, a1[1] + ty_ * 3]], age_ < 10 ? [255, 255, 255] : [170, 165, 170], 2);
    }
  } else if (tipo === "magia") {
    const g_ = 10 + min(age_, 6);
    dr.ellipse([cx_ - g_, cy_ - g_, cx_ + g_, cy_ + g_], col); dr.ellipse([cx_ - g_ * 0.55, cy_ - g_ * 0.55, cx_ + g_ * 0.55, cy_ + g_ * 0.55], [235, 255, 240]);
    for (const sg of [-1, 1]) { const ra = P_(sg * (g_ + 12), 0); dr.polygon([[ra[0] + tx_ * 6, ra[1] + ty_ * 6], [ra[0] + nx_ * 6, ra[1] + ny_ * 6], [ra[0] - tx_ * 6, ra[1] - ty_ * 6], [ra[0] - nx_ * 6, ra[1] - ny_ * 6]], col); }
  } else if (tipo === "teia") {
    const wc = [240, 240, 248]; for (const [a_, b_] of [[-26, -7], [-13, 8], [0, -8], [13, 8], [26, -7], [-26, 7], [26, 7]]) dr.line([P_(0, 0), P_(a_, b_)], wc, 2);
    dr.line([P_(-18, -4), P_(-9, 5), P_(0, -5), P_(9, 5), P_(18, -4)], wc, 2); dr.ellipse([cx_ - 4, cy_ - 4, cx_ + 4, cy_ + 4], wc);
  } else if (tipo === "raio") {
    const t_ = min(1, age_ / (1.2 * FPS)), hot = cmix([255, 245, 200], [60, 30, 20], t_); const rnd_ = new Rng(((mk[0] * 7 + mk[1] * 13) | 0));
    const star = []; for (let k = 0; k < 14; k++) { const an = k * TAU / 14, rad_ = (k % 2 === 0 ? 16 : 8) * rnd_.uniform(0.8, 1.3); star.push(P_(cos(an) * rad_ * 1.7, sin(an) * rad_)); }
    dr.polygon(star, [24, 18, 18]);
    dr.line([P_(-18, rnd_.uniform(-3, 3)), P_(-6, rnd_.uniform(-4, 4)), P_(6, rnd_.uniform(-4, 4)), P_(18, rnd_.uniform(-3, 3))], hot, 3);
    if (t_ < 0.5) dr.ellipse([cx_ - 4, cy_ - 4, cx_ + 4, cy_ + 4], [255, 200, 120]);
  }
  ctx.globalAlpha = 1;
}

// ---------- marcas no chao (pre-desenhadas 1x) ----------
function polyPath(ctx, pts, ox = 0, oy = 0) { ctx.beginPath(); ctx.moveTo(pts[0][0] - ox, pts[0][1] - oy); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] - ox, pts[i][1] - oy); ctx.closePath(); }
function scorchCanvas(sc) {
  if (sc.cv) return sc.cv;
  const xs = sc.ash.map(p => p[0]), ys = sc.ash.map(p => p[1]); const x0 = min(...xs) - 30, y0 = min(...ys) - 30, x1 = max(...xs) + 30, y1 = max(...ys) + 30;
  const cv = mkCanvas(x1 - x0, y1 - y0), ctx = cv.getContext("2d");
  glow(ctx, x => { polyPath(x, sc.ash, x0, y0); x.fill(); }, 5, [88, 78, 72, 150]);
  const k = [[sc.s1, 190], [sc.s2, 240], [sc.s3, 255]];
  for (const [pts, a] of k) glow(ctx, x => { polyPath(x, pts, x0, y0); x.fill(); }, 2.5, [6, 4, 5, a]);
  for (const [x, y, r] of sc.dots) glow(ctx, c => { circlePath(c, x - x0, y - y0, r); c.fill(); }, 2, [6, 4, 5, 110]);
  sc.cv = cv; sc.ox = x0; sc.oy = y0; return cv;
}
function draw_scorches(E, ctx, dr) {
  for (const sc of E.scorches) {
    const age = E.f - sc.born, a = min(1, (SCORCH_LIFE - age) / (1.5 * FPS)); const cv = scorchCanvas(sc);
    ctx.globalAlpha = clamp(a, 0, 1); ctx.drawImage(cv, sc.ox, sc.oy); ctx.globalAlpha = 1;
    const hk = max(0, 1 - age / (1.3 * FPS));
    if (hk > 0) {
      const t_ = min(1, (1 - hk) * 2.2), hc = cmix([190, 245, 255], [255, 110, 30], t_);
      ctx.save(); ctx.globalAlpha = min(1, hk * 1.3);
      dr.line([sc.p0, sc.p1], [...hc, 70], 26, "round"); dr.line([sc.p0, sc.p1], hc, 10);
      for (const [x, y, r] of sc.hot) dr.ellipse([x - r, y - r, x + r, y + r], hc);
      ctx.restore();
    }
  }
}
function craterCanvas(cr) {
  if (cr.cv) return cr.cv;
  const r = cr.r, n = (r * 4.4) | 0, c = n / 2; const cv = mkCanvas(n, n), ctx = cv.getContext("2d"); const d = new Dr(ctx);
  const radial = (rad, col, a) => { const g = ctx.createRadialGradient(c, c, 0, c, c, rad); g.addColorStop(0, css([...col, a])); g.addColorStop(0.75, css([...col, a * 0.8])); g.addColorStop(1, css([...col, 0])); ctx.fillStyle = g; circlePath(ctx, c, c, rad); ctx.fill(); };
  const B = cr.blob.map(([x, y]) => [c + x, c + y]);
  if (cr.kind === "fire") {
    radial(r * 2.1, [70, 60, 56], 130);
    glow(ctx, x => { polyPath(x, B); x.lineWidth = 10; x.stroke(); }, 6, [255, 120, 30]);
    d.polygon(B, [40, 30, 30], [255, 190, 90], 3);
    for (const [k, colr] of [[0.8, [24, 16, 16]], [0.6, [12, 8, 8]], [0.4, [4, 3, 4]]]) d.polygon(B.map(([px, py]) => [c + (px - c) * k, c + (py - c) * k + r * 0.1 * (1 - k) * 3]), colr);
    for (const [x, y, rr, g] of cr.sparks) d.ellipse([c + x - rr, c + y - rr, c + x + rr, c + y + rr], [255, g, 80]);
  } else {
    radial(r * 2.05, [95, 82, 66], 120);
    for (const pts of cr.lines) d.line(pts.map(([x, y]) => [c + x, c + y]), [22, 18, 14], max(2, r / 14));
    d.polygon(B, [62, 52, 42], [150, 132, 108], max(2, r / 17));
    for (const [k, colr] of [[0.8, [44, 36, 30]], [0.6, [30, 24, 20]], [0.4, [18, 14, 12]]]) d.polygon(B.map(([px, py]) => [c + (px - c) * k, c + (py - c) * k + r * 0.1 * (1 - k) * 3]), colr);
    for (const [x, y, s_, col] of cr.rocks) { const px = c + x, py = c + y; d.polygon([[px - s_, py], [px, py - s_ * 0.8], [px + s_, py + s_ * 0.2], [px + s_ * 0.1, py + s_]], col); }
  }
  cr.cv = cv; return cv;
}
function draw_craters(E, ctx) {
  for (const cr of E.craters) {
    const age = E.f - cr.born, a = min(1, (cr.life - age) / (1.5 * FPS)); const cv = craterCanvas(cr); const n = cv.width;
    ctx.globalAlpha = clamp(a, 0, 1); ctx.drawImage(cv, cr.x - n / 2, cr.y - n / 2); ctx.globalAlpha = 1;
    const hk = max(0, 1 - age / (1.2 * FPS));
    if (hk > 0 && cr.kind === "fire") { const g = ctx.createRadialGradient(cr.x, cr.y, 0, cr.x, cr.y, cr.r * 0.6); g.addColorStop(0, css([255, 140, 40, 255 * hk * 0.6])); g.addColorStop(1, css([255, 140, 40, 0])); ctx.fillStyle = g; circlePath(ctx, cr.x, cr.y, cr.r * 0.6); ctx.fill(); }
  }
}

// ---------- machucados (battle damage generico) ----------
function gen_injuries(seed) {
  const rg = new Rng(seed), out = []; let pool = ["band", "band", "cross", "bruise", "scratch", "stitch", "wrap", "soot", "soot"];
  for (let i = 0; i < 5; i++) {
    const kind = rg.choice(pool); if (kind === "wrap") pool = pool.filter(k => k !== "wrap");
    const an = rg.uniform(0, TAU), rad_ = rg.uniform(40, 56); out.push([kind, cos(an) * rad_, sin(an) * rad_, rg.uniform(-60, 60), rg.uniform(0, 360)]);
  }
  return out;
}
const INJ_PER_LEVEL = { 1: 1, 2: 3, 3: 5 };
function make_damage(r, items, ang) {
  const n = (r + G) * 2, c = n / 2, q = r / R; const [cv, ctx] = sprCanvas(n); const d = new Dr(ctx);
  const ox = Math.round(cos(ang) * 8 * q), oy = Math.round(sin(ang) * 8 * q);
  ctx.save(); circlePath(ctx, c, c, r - 4); ctx.clip();
  const P = (x, y) => [c + x * q + ox, c + y * q + oy];
  const bandage = (cx, cy, w, h, ang_) => {
    const [x, y] = P(cx, cy), ww = w * q / 2, hh = h * q / 2; ctx.save(); ctx.translate(x, y); ctx.rotate(-rad(ang_));
    d.rrect([-ww, -hh, ww, hh], hh * 0.9, [245, 222, 185], [150, 120, 85], 2); d.rect([-ww * 0.32, -hh * 0.8, ww * 0.32, hh * 0.8], [255, 245, 225]);
    for (const k of [-1, 0, 1]) for (const j of [-1, 1]) d.ellipse([k * ww * 0.15 - 1.5, j * hh * 0.35 - 1.5, k * ww * 0.15 + 1.5, j * hh * 0.35 + 1.5], [200, 175, 140]);
    ctx.restore();
  };
  for (const [kind, cx, cy, an_, a0] of items) {
    if (kind === "band") bandage(cx, cy, 58, 22, an_);
    else if (kind === "cross") { bandage(cx, cy, 52, 19, 45 + an_ * 0.3); bandage(cx, cy, 52, 19, -45 + an_ * 0.3); }
    else if (kind === "bruise") { const [x, y] = P(cx, cy); glow(ctx, k => { circlePath(k, x, y, 19 * q); k.fill(); }, 3, [80, 20, 100, 215]); }
    else if (kind === "scratch") { const a = rad(an_); for (const k of [-1, 0, 1]) { const [x, y] = P(cx + k * 9 * sin(a), cy - k * 9 * cos(a)); const dx = cos(a) * 34 * q / 2, dy = sin(a) * 34 * q / 2; d.line([[x - dx, y - dy], [x + dx, y + dy]], [150, 0, 15], 4); } }
    else if (kind === "stitch") {
      const [x, y] = P(cx, cy), a = rad(an_), ux = cos(a), uy = sin(a), L = 38 * q; d.line([[x - ux * L / 2, y - uy * L / 2], [x + ux * L / 2, y + uy * L / 2]], [110, 20, 25], 3);
      for (const t of [-0.35, -0.1, 0.15, 0.4]) { const px = x + ux * L * t, py = y + uy * L * t; d.line([[px - uy * 7, py + ux * 7], [px + uy * 7, py - ux * 7]], [30, 30, 35], 2); }
    } else if (kind === "soot") {
      const [x, y] = P(cx, cy), rr = 20 * q; glow(ctx, k => { k.beginPath(); k.ellipse(x, y, rr, rr * 0.8, 0, 0, TAU); k.fill(); }, 4, [15, 12, 10, 200]);
      for (let j = 0; j < 4; j++) { const a_ = j * 1.6 + an_ * 0.05; d.line([[x, y], [x + cos(a_) * rr * 1.2, y + sin(a_) * rr * 1.2]], [20, 15, 12, 220], 2); }
    } else if (kind === "wrap") {
      const rr = r - 6; d.arc([c - rr - 8 * q, c - rr - 8 * q, c + rr + 8 * q, c + rr + 8 * q], a0, a0 + 130, [245, 240, 230], 16 * q);
      d.arc([c - rr - 1.5 * q, c - rr - 1.5 * q, c + rr + 1.5 * q, c + rr + 1.5 * q], a0 + 5, a0 + 125, [220, 210, 195], 3 * q);
    }
  }
  ctx.restore(); return cv;
}
function damage_spr(E, b, level, ang) {
  if (!b._inj) b._inj = gen_injuries(E.SEED * 31 + b.team * 977 + 5);
  const k8 = pmod(round(ang / TAU * 8), 8);  // 8 direcoes bastam (o ferimento so desliza 8 px com o olhar)
  b._dmg = b._dmg || {}; const key = `${b.r}|${level}|${k8}`;
  if (!b._dmg[key]) b._dmg[key] = make_damage(b.r, b._inj.slice(0, INJ_PER_LEVEL[level]), k8 * TAU / 8);
  return b._dmg[key];
}

// ---------- sprites pequenos do motor ----------
const ORBS = {};
function orb(r, col, glw) {
  const key = r + "|" + col + "|" + glw;
  if (!ORBS[key]) {
    const m = r * 3, n = (r + m) * 2, c = n / 2; const [cv, ctx] = sprCanvas(n);
    glow(ctx, x => { circlePath(x, c, c, r * 1.6); x.fill(); }, max(2, r / 3) * 1.2, [...glw, 200]);
    const d = new Dr(ctx); d.ellipse([c - r, c - r, c + r, c + r], col); d.ellipse([c - r * 0.5, c - r * 0.5, c + r * 0.5, c + r * 0.5], [255, 255, 255]);
    ORBS[key] = cv;
  }
  return ORBS[key];
}
let FURY = {};
function fury_spr(r, v) {
  const key = r + "|" + v;
  if (!FURY[key]) {
    const n = (r + 60) * 2, c = n / 2; const [cv, ctx] = sprCanvas(n); const rr = new Rng(v * 31 + r);
    ctx.save(); ctx.shadowColor = "rgba(255,80,40,0.9)"; ctx.shadowBlur = 12; const d = new Dr(ctx);
    for (let j = 0; j < 18; j++) {
      const an = j * TAU / 18 + rr.uniform(-0.1, 0.1), L = r + rr.uniform(22, 52);
      d.polygon([[c + cos(an - 0.18) * (r - 5), c + sin(an - 0.18) * (r - 5)], [c + cos(an) * L, c + sin(an) * L], [c + cos(an + 0.18) * (r - 5), c + sin(an + 0.18) * (r - 5)]], [255, 80, 40, 170]);
    }
    d.ellipse([c - r - 14, c - r - 14, c + r + 14, c + r + 14], [255, 120, 50, 90]); ctx.restore();
    FURY[key] = cv;
  }
  return FURY[key];
}
function draw_shield(dr, x, y, r) {
  const R_ = r + 22;
  dr.ellipse([x - R_, y - R_, x + R_, y + R_], [90, 200, 255, 50], [150, 230, 255, 230], 5);
  for (let j = 0; j < 6; j++) { const an = j * PI / 3; dr.line([[x + cos(an) * R_ * 0.55, y + sin(an) * R_ * 0.55], [x + cos(an) * R_, y + sin(an) * R_]], [150, 230, 255, 80], 2); }
  dr.arc([x - (R_ - 12), y - (R_ - 12), x + (R_ - 12), y + (R_ - 12)], 200, 250, [255, 255, 255, 200], 5);
}
function draw_frozen(dr, x, y) {
  const r = R + 6; dr.ellipse([x - r, y - r, x + r, y + r], [170, 225, 255, 110], [220, 245, 255, 230], 6);
  for (let k = 0; k < 6; k++) {
    const an = k * PI / 3 + 0.3, cx_ = x + cos(an) * (R + 4), cy_ = y + sin(an) * (R + 4);
    dr.polygon([[cx_ + cos(an) * 24, cy_ + sin(an) * 24], [cx_ - sin(an) * 9, cy_ + cos(an) * 9], [cx_ + sin(an) * 9, cy_ - cos(an) * 9]], [220, 245, 255, 240]);
  }
}
function draw_missile(ctx, m) {
  ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.a); const d = new Dr(ctx); const col = m.col;
  // sprite 96x48 centrado: x de -48 a 48
  const X = v => v - 48;
  d.polygon([[X(30), -7], [X(14), -20], [X(24), -20], [X(44), -7]], col); d.polygon([[X(30), 7], [X(14), 20], [X(24), 20], [X(44), 7]], col);
  ctx.beginPath(); rrPath(ctx, X(18), -9, X(70), 9, 4); ctx.fillStyle = vgradFill(ctx, -24, 24, [255, 255, 255], [150, 156, 168]); ctx.fill();
  ctx.beginPath(); ctx.moveTo(X(60), -9); ctx.lineTo(X(70), -9); ctx.ellipse(X(70), 0, 18, 9, 0, -PI / 2, PI / 2); ctx.lineTo(X(60), 9); ctx.closePath();
  ctx.fillStyle = vgradFill(ctx, -24, 24, cadd(col, 60), cmul(col, 0.5)); ctx.fill();
  d.rect([X(40), -9, X(45), 9], col); d.ellipse([X(52), -4, X(59), 3], [60, 180, 255]); d.rect([X(14), -6, X(19), 6], [70, 74, 84]);
  ctx.restore();
}
function draw_bolt(ctx, x, y, a) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); const d = new Dr(ctx); d.rrect([-32, -11, 32, 11], 11, [120, 225, 255], [255, 255, 255], 3); d.rrect([-20, -5, 24, 5], 5, [235, 252, 255]); ctx.restore();
}

// ---------- eventos raros: forma da arena, portal e banner ----------
function formaPath(ctx, fm) {
  ctx.beginPath();
  if (fm.tipo === "circulo") ctx.ellipse(fm.cx, fm.cy, fm.rx, fm.ry, 0, 0, TAU);
  else { fm.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); }
}
function make_forma_bg(E, scale) {  // interior tematico da forma, desenhado uma vez e reusado
  const cv = mkCanvas(W * scale, H * scale), ctx = cv.getContext("2d"); ctx.scale(scale, scale); const d = new Dr(ctx);
  ctx.fillStyle = css(E.TH.TH_FLOOR); ctx.fillRect(0, 0, W, H);
  BB_ARENAS.pintar(ctx, d, arenaRect(E.arena.x0, E.arena.y0, E.arena.x1, E.arena.y1), E.arenaTema, E.SEED);
  return cv;
}
function draw_forma(E, ctx, dr, view) {
  const fm = E.forma; if (!fm) return;
  const { TH_BORDER, TH_GRID, TH_FLOOR } = E.TH, f = E.f;
  // fora da forma escurece; dentro continua o tema (ou o chao com grade na classica)
  ctx.save();
  ctx.beginPath(); ctx.rect(-W, -H, 3 * W, 3 * H); formaPath(ctx, fm);
  ctx.fillStyle = "rgba(4,4,10,0.72)"; ctx.fill("evenodd");
  formaPath(ctx, fm); ctx.clip();
  if (E.arenaTema && view) {
    if (!view.bgForma) view.bgForma = make_forma_bg(E, view.bgScale);
    ctx.drawImage(view.bgForma, 0, 0, W, H);
  } else {
    ctx.fillStyle = css(TH_FLOOR); ctx.fillRect(0, 0, W, H);
    for (let gx = E.arena.x0; gx <= E.arena.x1; gx += 60) dr.line([[gx, E.arena.y0], [gx, E.arena.y1]], TH_GRID, 2);
    for (let gy = E.arena.y0; gy <= E.arena.y1; gy += 60) dr.line([[E.arena.x0, gy], [E.arena.x1, gy]], TH_GRID, 2);
  }
  ctx.restore();
  // parede no formato novo, com brilho de joia pulsando
  const pulso = 0.5 + 0.5 * sin(f * 0.12);
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  glow(ctx, x => { formaPath(x, fm); x.lineWidth = 22; x.stroke(); }, 18, [...cmul(TH_BORDER, 0.9), 255]);
  ctx.restore();
  formaPath(ctx, fm); ctx.lineWidth = 30; ctx.strokeStyle = css(cmul(TH_BORDER, 0.55)); ctx.stroke();
  formaPath(ctx, fm); ctx.lineWidth = 20; ctx.strokeStyle = css(TH_BORDER); ctx.stroke();
  formaPath(ctx, fm); ctx.lineWidth = 4; ctx.strokeStyle = css(cadd(TH_BORDER, 70 + 60 * pulso)); ctx.stroke();
  // joias cravadas na parede
  const JOIAS = [[255, 60, 60], [255, 150, 40], [255, 225, 70], [60, 225, 120], [80, 175, 255], [195, 110, 255]];
  for (let j = 0; j < 6; j++) {
    const a = j * TAU / 6 + f * 0.004;
    let jx, jy;
    if (fm.tipo === "circulo") { jx = fm.cx + cos(a) * fm.rx; jy = fm.cy + sin(a) * fm.ry; }
    else { const [px, py] = fm.pts[j % fm.pts.length]; jx = px; jy = py; }
    const rr = 13 + 3 * sin(f * 0.15 + j);
    dr.polygon([[jx, jy - rr], [jx + rr * 0.75, jy], [jx, jy + rr], [jx - rr * 0.75, jy]], JOIAS[j], [255, 255, 255], 3);
  }
}
function draw_portais(E, ctx, dr) {
  const f = E.f;
  for (const p_ of E.portais || []) {
    const idade = f - p_.born, resta = p_.until - f;
    const k = clamp(min(idade / 8, resta / 8), 0, 1);
    const rx = 95 * k, ry = 150 * k;
    ctx.save(); ctx.translate(p_.x, p_.y);
    ctx.globalAlpha = 0.35 * k; dr.ellipse([-rx, -ry, rx, ry], p_.col); ctx.globalAlpha = 1;
    for (let j = 0; j < 3; j++) {
      const rr = 1 - j * 0.24, rot = f * (0.14 + j * 0.05) * (j % 2 ? -1 : 1);
      ctx.save(); ctx.rotate(rot * 0.25);
      dr.arc([-rx * rr, -ry * rr, rx * rr, ry * rr], deg(rot) % 360, deg(rot) % 360 + 250,
        j === 1 ? [255, 255, 255] : p_.col, 9 - j * 2);
      ctx.restore();
    }
    for (let j = 0; j < 8; j++) {
      const a = f * 0.22 + j * TAU / 8;
      dr.ellipse([cos(a) * rx - 6, sin(a) * ry - 6, cos(a) * rx + 6, sin(a) * ry + 6], [255, 255, 255]);
    }
    ctx.restore();
  }
}
function draw_banner_evento(E, ctx, dr) {
  const b = E.eventoBanner; if (!b) return;
  const bp = E.f - b.f0, DUR = 2.2 * FPS;
  if (bp >= DUR) return;
  const fade = clamp(min(bp / 4, (DUR - bp) / 10), 0, 1);
  const cy = (E.arena.y0 + E.arena.y1) / 2 - 200, hh = 74 * fade;
  ctx.globalAlpha = 0.78; dr.rect([-W, cy - hh, 2 * W, cy + hh], [14, 10, 24]);
  dr.line([[-W, cy - hh], [2 * W, cy - hh]], b.col, 5); dr.line([[-W, cy + hh], [2 * W, cy + hh]], b.col, 5);
  ctx.globalAlpha = 1;
  if (hh > 40) {
    const s_ = bp < 7 ? 1 + 1.4 * (1 - bp / 7) ** 2 : 1 + 0.05 * Math.exp(-(bp - 7) / 6) * cos((bp - 7) * 0.9);
    let fz = 72 * s_; while (dr.textlength(b.txt, fz) > 980) fz -= 4;
    dr.text(W / 2, cy - 26, b.txt, fz, b.col, "mm", 7);
    dr.text(W / 2, cy + 38, b.sub, 38, [255, 255, 255], "mm", 5);
  }
}

// ---------- quadro completo ----------
function drawFrame(E, ctx, view) {
  // view: {scale, bg, bgBroken, zoom, zc, trace} (trace = desenho da trajetoria na camera lenta)
  const f = E.f, dr = new Dr(ctx), dims = E.dims; const { TH_BG } = E.TH;
  const AX0 = E.AX0, AY0 = E.AY0, AX1 = E.AX1, AY1 = E.AY1;
  ctx.setTransform(view.scale, 0, 0, view.scale, 0, 0);
  ctx.fillStyle = css(TH_BG); ctx.fillRect(0, 0, W, H);
  // zoom (camera lenta / final) e tremida
  let z = view.zoom || 1;
  if (z > 1.001) {
    const [cx, cy] = view.zc; const w_ = W / z, h_ = H / z; const x0 = clamp(cx - w_ / 2, 0, W - w_), y0 = clamp(cy - h_ / 2, 0, H - h_);
    ctx.scale(z, z); ctx.translate(-x0, -y0);
  }
  if (E.shake > 0.8) ctx.translate((E.drng.uniform(-E.shake, E.shake)) | 0, (E.drng.uniform(-E.shake, E.shake)) | 0);
  if (E.BROKEN) {
    if (!view.bgBroken) view.bgBroken = make_broken_bg(E, view.bgScale);
    const bt_ = (f - E.break_f) / 10;
    ctx.drawImage(view.bg, 0, 0, W, H); ctx.globalAlpha = clamp(bt_, 0, 1); ctx.drawImage(view.bgBroken, 0, 0, W, H); ctx.globalAlpha = 1;
  } else ctx.drawImage(view.bg, 0, 0, W, H);
  draw_forma(E, ctx, dr, view);
  draw_hud(E, ctx, dr);
  draw_scorches(E, ctx, dr); draw_craters(E, ctx);
  if (E.marks.length || E.cracks.length) {
    ctx.save(); bandPath(ctx, E); ctx.clip("evenodd");
    for (const mk of E.marks) draw_mark(E, dr, mk);
    const lite = cadd(E.TH.TH_BORDER, 90), dark = [8, 6, 10];
    for (const c_ of E.cracks) {
      ctx.globalAlpha = min(1, c_.life / (1.5 * FPS));
      const [px_, py_] = c_.pt, [nx_, ny_] = c_.nrm, dn = 9 * c_.k;
      dr.ellipse([px_ - dn * 1.3, py_ - dn * 1.3, px_ + dn * 1.3, py_ + dn * 1.3], dark);
      dr.arc([px_ - dn * 1.3 - nx_ * 2, py_ - dn * 1.3 - ny_ * 2, px_ + dn * 1.3 - nx_ * 2, py_ + dn * 1.3 - ny_ * 2], 0, 360, lite, 2);
      for (const ln of c_.lines) dr.line(ln, dark, 3);
      for (const ln of c_.lines) dr.line(ln.map(([x_, y_]) => [x_ - nx_, y_ - ny_]), lite, 1);
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  for (const p of E.pups) { const age = f - p.born; draw_icon(E, dr, p.kind, p.x, p.y, min(1, age / 8) * (1 + 0.08 * sin(age * 0.25))); }
  for (const w of E.walls) {
    if ((w.until - f) / FPS < 1.2 && ((f / 3) | 0) % 2) continue;
    for (const [wd, cc] of [[22 * 2 + 12, [10, 11, 18]], [22 * 2, cmul(w.col, 0.5)], [22 * 2 - 12, w.col], [10, cadd(w.col, 100)]]) dr.line([w.p1, w.p2], cc, wd, "round");
  }
  for (const sm of E.smoke) { const k_ = sm[3] / sm[4]; const col = [18, 20, 30].map((b_, i) => b_ + ([40, 130, 70][i] - b_) * k_ * 0.8); dr.ellipse([sm[0] - sm[2], sm[1] - sm[2], sm[0] + sm[2], sm[1] + sm[2]], col); }
  for (const s of E.shots) {
    const K = E.SHOT_KINDS[s.kind];
    if (K && K.draw) K.draw(E, s, ctx, dr);
    else if (s.kind === "spell") {
      paste_c(ctx, orb(s.r, s.col, s.glow), s.x, s.y);
      for (let j = 0; j < 3; j++) { const an = f * 0.35 + j * 2.094, ox_ = s.x + cos(an) * 22, oy_ = s.y + sin(an) * 22; dr.ellipse([ox_ - 4, oy_ - 4, ox_ + 4, oy_ + 4], [200, 255, 210]); }
    } else {
      s.trail.forEach(([tx, ty], j) => { const rr = s.r * (0.3 + j * 0.12); dr.ellipse([tx - rr, ty - rr, tx + rr, ty + rr], s.glow); });
      paste_c(ctx, orb(s.r, s.col, s.glow), s.x, s.y);
    }
  }
  for (const m of E.missiles) {
    m.trail.forEach(([tx, ty], j) => { const rr = 14 - j * 0.6 + (m.trail.length - j) * 0.9, g = 70 + j * 9; dr.ellipse([tx - rr, ty - rr, tx + rr, ty + rr], [g, g, g + 6]); });
    const ca = cos(m.a), sa = sin(m.a), fl = 22 + (f % 3) * 7, bx_ = m.x - ca * 30, by_ = m.y - sa * 30;
    dr.polygon([[bx_ + sa * 9, by_ - ca * 9], [bx_ - ca * fl, by_ - sa * fl], [bx_ - sa * 9, by_ + ca * 9]], [255, 140, 40]);
    dr.polygon([[bx_ + sa * 5, by_ - ca * 5], [bx_ - ca * fl * 0.6, by_ - sa * fl * 0.6], [bx_ - sa * 5, by_ + ca * 5]], [255, 240, 150]);
    draw_missile(ctx, m);
  }
  for (const b_ of E.balls) E.hook(b_, "draw_under", ctx, dr);
  draw_portais(E, ctx, dr);
  for (const u of E.bots) {
    const tg = E.foe_of(u), ang = atan2(tg.y - u.y, tg.x - u.x);
    paste_c(ctx, u.spr(ang), u.x, u.y);
    if (u.flash > 3) dr.ellipse([u.x - u.r, u.y - u.r, u.x + u.r, u.y + u.r], [255, 255, 255, 210]);
    const lab = (u.ai || {}).label;
    if (lab) {
      if (u.dash) { const sp_ = hypot(u.vx, u.vy) || 1, ux = u.vx / sp_, uy = u.vy / sp_; for (const off of [-0.6, 0, 0.6]) { const px_ = u.x - ux * u.r + (-uy) * off * u.r, py_ = u.y - uy * u.r + ux * off * u.r; dr.line([[px_, py_], [px_ - ux * 80, py_ - uy * 80]], [255, 210, 80], 6); } }
      dr.text(u.x, u.y + u.r + 18, lab, FXS, [255, 255, 255], "mm", 4, [10, 11, 18]);
    }
    const hw = lab ? u.r : min(u.r, 28);
    dr.rrect([u.x - hw, u.y - u.r - 18, u.x + hw, u.y - u.r - 10], 4, [40, 42, 58]);
    if (u.hp > 0) dr.rrect([u.x - hw, u.y - u.r - 18, u.x - hw + 2 * hw * max(u.hp, 0) / u.maxhp, u.y - u.r - 10], 4, [90, 230, 120]);
  }
  const celebrating = E.end_f !== null && f - E.end_f >= E.SWELL;
  for (const c of E.clones) {
    const b = c.owner, o = E.foe_of(b), ang = atan2(o.y - c.y, o.x - c.x);
    if (c.until - f < 1.2 * FPS && ((f / 3) | 0) % 2) continue;
    ctx.globalAlpha = 0.45; paste_c(ctx, ball_spr(E, b, ang), c.x, c.y); ctx.globalAlpha = 1;
    const rr = b.r + 10; dr.ellipse([c.x - rr, c.y - rr, c.x + rr, c.y + rr], [200, 140, 255, 70]); dr.ellipse([c.x - rr, c.y - rr, c.x + rr, c.y + rr], null, [200, 140, 255], 3);
  }
  const { BOMB_LAND, BOMB_FUSE, BOMB_R } = dims;
  for (const bm of E.bombs) {
    const t = f - bm.start; let x = bm.x, y = bm.y; const h = t <= BOMB_LAND ? bm.h || 0 : 0; let blink = 0;
    if (t > BOMB_LAND) {
      const left = (BOMB_LAND + BOMB_FUSE - t) / FPS; blink = ((f / (left < 0.7 ? 2 : 5)) | 0) % 2;
      dr.ellipse([x - BOMB_R, y - BOMB_R, x + BOMB_R, y + BOMB_R], null, blink ? [255, 80, 60] : [150, 50, 40], 4);
      dr.text(x, y - 70, String(max(1, Math.ceil(left))), FSM, [255, 90, 60], "mm", 4);
    }
    dr.ellipse([x - 22, y + 14, x + 22, y + 26], [8, 6, 8]); y -= h;
    dr.ellipse([x - 26, y - 18, x + 26, y + 34], [30, 30, 36], blink ? [255, 70, 60] : [10, 10, 12], 4);
    dr.ellipse([x - 14, y - 8, x - 4, y + 2], [120, 120, 130]); dr.rect([x - 8, y - 28, x + 8, y - 16], [90, 90, 100]);
    dr.line([[x, y - 28], [x + 12, y - 42]], [200, 170, 120], 4);
    const sr = 6 + 3 * (((f / 2) | 0) % 2); dr.ellipse([x + 12 - sr, y - 45 - sr, x + 12 + sr, y - 45 + sr], [255, 230, 120]);
  }
  for (const tb of E.tickbombs || []) {
    const h = tb.holder; if (!h || h.dead) continue;
    const left = max(0, (tb.until - f) / FPS), blink = ((f / (left < 1 ? 2 : 5)) | 0) % 2;
    dr.ellipse([h.x - 175, h.y - 175, h.x + 175, h.y + 175], null, blink ? [255, 120, 60, 90] : [255, 120, 60, 40], 3);
    const bx2 = h.x, by2 = h.y - h.r - 52 + sin(f * 0.3) * 3;
    dr.ellipse([bx2 - 24, by2 - 20, bx2 + 24, by2 + 28], [30, 30, 36], blink ? [255, 70, 60] : [10, 10, 12], 4);
    dr.ellipse([bx2 - 15, by2 - 13, bx2 + 15, by2 + 17], [245, 240, 225]);
    dr.text(bx2, by2 + 3, String(max(1, Math.ceil(left))), FSM, [200, 40, 30], "mm", 3);
    dr.rect([bx2 - 7, by2 - 30, bx2 + 7, by2 - 19], [90, 90, 100]);
    dr.line([[bx2, by2 - 30], [bx2 + 12, by2 - 43]], [200, 170, 120], 4);
    const sr2 = 6 + 3 * (((f / 2) | 0) % 2); dr.ellipse([bx2 + 12 - sr2, by2 - 46 - sr2, bx2 + 12 + sr2, by2 - 46 + sr2], [255, 230, 120]);
  }
  const order_ = E.balls.slice().sort((a, b) => ((!!E.hook(a, "on_top")) - (!!E.hook(b, "on_top"))) || (b.r - a.r));
  for (const b of order_) {
    if (b.dead || (celebrating && b === E.winner)) continue;
    const o = E.foe_of(b), ang = atan2(o.y - b.y, o.x - b.x);
    if (E.end_f === null && E.hook(b, "oculto")) { E.hook(b, "aura", ctx, dr, b.x, b.y); E.hook(b, "overlay", ctx, dr, b.x, b.y); continue; }
    const spr = ball_spr(E, b, ang); let bx = b.x, by = b.y, sc = 1;
    const air_ = (E.hook(b, "air") || 0) + (b.lift || 0);
    if (air_ > 1) { sc = 1 + air_ / 220; dr.ellipse([bx - b.r * 0.9, by - b.r * 0.35 + b.r * 0.6, bx + b.r * 0.9, by + b.r * 0.35 + b.r * 0.6], [5, 6, 8]); by -= air_; }
    if (E.end_f === null) E.hook(b, "aura", ctx, dr, bx, by);
    if (b.fury && E.end_f === null) paste_c(ctx, fury_spr(b.r, ((f / 3) | 0) % 3), bx, by);
    if (E.end_f !== null && b === E.loser) {
      const ph = f - E.end_f, amp = 3 + ph * 0.7; bx += E.drng.uniform(-amp, amp); by += E.drng.uniform(-amp, amp);
      const s2 = 1 + 0.45 * (ph / E.SWELL) ** 2; paste_c(ctx, spr, bx, by, s2);
      if (((f / 2) | 0) % 2) dr.ellipse([bx - b.r * s2, by - b.r * s2, bx + b.r * s2, by + b.r * s2], [255, 255, 255, 210]);
      continue;
    }
    const gsc = b.giant && !b.god ? b.r / b.base_r : 1;  // cogumelo: desenho cresce junto
    paste_c(ctx, spr, bx, by, sc * gsc);
    const lvl = E.dmg_level(b); if (lvl) paste_c(ctx, damage_spr(E, b, lvl, ang), bx, by, sc * gsc);
    if (b.magnet && E.end_f === null) {
      const rr = b.r + 26 + 8 * sin(f * 0.25);
      dr.arc([bx - rr, by - rr, bx + rr, by + rr], f * 6, f * 6 + 120, [255, 110, 110, 200], 6);
      dr.arc([bx - rr, by - rr, bx + rr, by + rr], f * 6 + 180, f * 6 + 300, [245, 245, 250, 200], 6);
    }
    if (b.mirror && E.end_f === null) {
      const rr = b.r + 18;
      dr.ellipse([bx - rr, by - rr, bx + rr, by + rr], [215, 228, 245, 45], [235, 245, 255, 220], 4);
      dr.arc([bx - rr + 8, by - rr + 8, bx + rr - 8, by + rr - 8], 200 + f * 3, 255 + f * 3, [255, 255, 255, 230], 6);
    }
    if (E.end_f === null) E.hook(b, "overlay", ctx, dr, bx, by);
    if (b.slow > 0 && E.end_f === null) for (let k = 0; k < 5; k++) { const a3 = k * 1.3 + b.r * 0.1; dr.line([[bx + cos(a3) * b.r * 1.05, by + sin(a3) * b.r * 1.05], [bx - cos(a3 + 0.5) * b.r * 0.9, by - sin(a3 + 0.5) * b.r * 0.9]], [235, 235, 245], 3); }
    if (b.flash > 3) dr.ellipse([bx - b.r, by - b.r, bx + b.r, by + b.r], [255, 255, 255, 210]);
    if (b.shield) {
      if (!(b.shield_until - f < 1.5 * FPS && ((f / 3) | 0) % 2)) draw_shield(dr, bx, by, b.r);
      for (let j = 0; j < 3; j++) { const px = bx - 26 + j * 26, py = by + b.r + 34; dr.ellipse([px - 8, py - 8, px + 8, py + 8], j < b.shield ? [150, 230, 255] : [50, 60, 80], [10, 11, 18], 2); }
    }
    if (b.boost) dr.ellipse([bx - b.r - 8, by - b.r - 8, bx + b.r + 8, by + b.r + 8], null, [255, 210, 80], 6);
    if (b.dash && E.end_f === null) {
      const sp_ = hypot(b.vx, b.vy) || 1, ux = b.vx / sp_, uy = b.vy / sp_;
      for (const off of [-0.6, 0, 0.6]) { const px_ = bx - ux * b.r + (-uy) * off * b.r, py_ = by - uy * b.r + ux * off * b.r; dr.line([[px_, py_], [px_ - ux * 90, py_ - uy * 90]], E.team_col(b), 6); }
    }
    if (b.frozen) { if (b.frozen_spr) paste_c(ctx, typeof b.frozen_spr === "function" ? b.frozen_spr() : b.frozen_spr, bx, by); else draw_frozen(dr, bx, by); }
    if (E.end_f === null) {
      const hw_ = b.r > 60 ? 70 : 56;
      dr.rrect([bx - hw_, by - b.r - 34, bx + hw_, by - b.r - 18], 6, [40, 42, 58]);
      if (b.shown > 0) dr.rrect([bx - hw_, by - b.r - 34, bx - hw_ + 2 * hw_ * max(b.shown, 0) / b.maxhp, by - b.r - 18], 6, [90, 230, 120]);
    }
  }
  for (const sh of E.shards) {
    const x_ = sh[0], y_ = sh[1], a_ = sh[4], sz = sh[6] * min(1, sh[8] / 12);
    dr.polygon([[x_ + cos(a_) * sz, y_ + sin(a_) * sz], [x_ + cos(a_ + 2.3) * sz * 0.7, y_ + sin(a_ + 2.3) * sz * 0.7], [x_ + cos(a_ + 3.9) * sz * 0.9, y_ + sin(a_ + 3.9) * sz * 0.9]], sh[7], [20, 20, 26], 1);
  }
  for (const p of E.parts) { const rr = max(2, p[4] / 3); ctx.fillStyle = css(p[5]); if (rr < 3.5) ctx.fillRect(p[0] - rr, p[1] - rr, rr * 2, rr * 2); else { circlePath(ctx, p[0], p[1], rr); ctx.fill(); } }
  for (const b_ of E.balls) E.hook(b_, "draw_top", ctx, dr);
  for (const sl of E.slashes) {
    const [x_, y_, a_, L, n, life, ml, big] = sl; const k_ = life / ml, grow = min(1, (ml - life + 1) / 3);
    const ux = cos(a_), uy = sin(a_), px_ = -uy, py_ = ux, gap = big ? 22 : 17;
    for (let j = 0; j < n; j++) {
      const o_ = (j - (n - 1) / 2) * gap, cx_ = x_ + px_ * o_, cy_ = y_ + py_ * o_, hl = L / 2 * grow;
      const p1 = [cx_ - ux * hl, cy_ - uy * hl], p2 = [cx_ + ux * hl, cy_ + uy * hl], wd = ((big ? 14 : 10) * k_ | 0) + 2;
      dr.line([p1, p2], [200, 30, 40], wd + 6); dr.line([p1, p2], [255, 255, 255], max(2, wd));
    }
  }
  const placed_ = [];
  for (const tx of E.texts) {
    if (!/^[-+]\d/.test(tx[2])) continue; // so numeros de dano/cura na arena
    const tw_ = dr.textlength(tx[2], FSM); let y_ = tx[1]; const x_ = clamp(tx[0], tw_ / 2 + 14, W - tw_ / 2 - 14);
    for (let i = 0; i < 8; i++) { if (placed_.some(([px_, py_, pw_]) => abs(x_ - px_) < (tw_ + pw_) / 2 + 6 && abs(y_ - py_) < 46)) y_ -= 46; else break; }
    placed_.push([x_, y_, tw_]); dr.text(x_, y_, tx[2], FSM, tx[3], "mm", 5, [10, 11, 18]);
  }
  for (const r_ of E.rings) if (r_[2] > 1) dr.ellipse([r_[0] - r_[2], r_[1] - r_[2], r_[0] + r_[2], r_[1] + r_[2]], null, r_[5], max(2, (r_[4] / 2.5) | 0));
  if (E.end_f !== null && f - E.end_f >= E.CELEB - 14) {
    const ph2 = f - E.end_f - E.CELEB, winner = E.winner, wc = E.team_col(winner); const k = min(1, (ph2 + 14) / 14);
    ctx.fillStyle = `rgba(0,0,0,${0.62 * k})`; ctx.fillRect(-W, -H, 3 * W, 3 * H);
    const cx = W / 2, cy = (AY0 + AY1) / 2 - 60, e = 1 - (1 - min(1, max(0, ph2 + 14) / 18)) ** 3;
    const wx = E.win_start[0] + (cx - E.win_start[0]) * e, wy = E.win_start[1] + (cy - E.win_start[1]) * e;
    if (ph2 >= 0) E.hook(winner, "draw_win", ctx, dr, wx, wy, ph2);
    const sc = 1 + 1.15 * e + (ph2 > 0 ? 0.05 * sin(ph2 * 0.22) : 0);
    const timeVenceu = E.mode === "chefe" && E.winnerGroup === 0;
    if (timeVenceu) {
      // o time inteiro comemora junto (quem caiu tambem aparece)
      E.balls.slice(0, 3).forEach((h, i) => {
        const hx = cx + (i - 1) * 300, hy = wy + 30 + (i === 1 ? -46 : 0) + 10 * sin(ph2 * 0.14 + i * 2.1);
        paste_c(ctx, ball_spr(E, h, -PI / 2 + 0.5 * sin(ph2 * 0.08 + i)), hx, hy, 1.55 * R / h.r);
      });
    } else paste_c(ctx, ball_spr(E, winner, -PI / 2 + 0.6 * sin(ph2 * 0.08)), wx, wy, sc);
    if (ph2 >= 16) {
      const t_ = min(1, (ph2 - 16) / 8), cyc = wy - winner.r * sc - 72 - 260 * (1 - t_) ** 2;
      const pts = [[-62, 34], [-62, -18], [-32, 8], [0, -40], [32, 8], [62, -18], [62, 34]];
      dr.polygon(pts.map(([px, py]) => [wx + px * 0.9, cyc + py * 0.9]), [255, 205, 60], [150, 100, 10], 5);
      for (const px of [-62, 0, 62]) { const py = px ? -18 : -40; dr.ellipse([wx + px * 0.9 - 9, cyc + py * 0.9 - 9, wx + px * 0.9 + 9, cyc + py * 0.9 + 9], [255, 245, 200]); }
    }
    if (ph2 >= 4) {
      const t_ = min(1, (ph2 - 4) / 8), e2 = 1 - (1 - t_) ** 3, by_ = cy - 330 - 260 * (1 - e2);
      const rotulo = E.mode === "chefe" ? (E.winnerGroup === 0 ? "O TIME VENCEU!" : "O CHEFE VENCEU!") : "VENCEDOR";
      const larg = max(230, dr.textlength(rotulo, FMED) / 2 + 44);
      dr.rrect([cx - larg, by_ - 52, cx + larg, by_ + 52], 52, wc, [255, 255, 255], 6); dr.text(cx, by_ + 2, rotulo, FMED, [255, 255, 255], "mm");
    }
    if (ph2 >= 8) {
      const t_ = ph2 - 8; const s_ = t_ < 6 ? 1 + 2.2 * (1 - t_ / 6) ** 2 : 1 + 0.08 * Math.exp(-(t_ - 6) / 6) * cos((t_ - 6) * 0.9);
      const nomeWin = E.mode === "chefe" && E.winnerGroup === 0
        ? E.balls.slice(0, 3).map(h => h.name).join(" + ") : winner.name;
      let base = 140; while (dr.textlength(nomeWin, base) > 960) base -= 4;
      dr.text(cx, cy + 250, nomeWin, base * s_, wc, "mm", 10);
    }
  }
  if (E.end_f !== null && f - E.end_f >= E.CELEB) E.hook(E.winner, "draw_win_fx", ctx, dr, f - E.end_f - E.CELEB);
  if (E.cine !== null) {
    const cp = f - E.cine.start, b = E.cine.who, wc = b.ch.ULT_COL || E.team_col(b);
    const fade = clamp(min(cp / 4, (E.CINE - cp) / 6), 0, 1); const cy = (AY0 + AY1) / 2, hh = (62 * fade) | 0;
    ctx.globalAlpha = 0.7; dr.rect([-W, cy - hh, 2 * W, cy + hh], wc.map(v => v / 5)); dr.line([[-W, cy - hh], [2 * W, cy - hh]], wc, 5); dr.line([[-W, cy + hh], [2 * W, cy + hh]], wc, 5); ctx.globalAlpha = 1;
    if (hh > 30) {
      const t_ = min(1, cp / 8), e_ = 1 - (1 - t_) ** 3, tx = W / 2 + (1 - e_) * 600; const nm = b.ch.ULT_NAME; let fz = 64;
      while (dr.textlength(nm, fz) > 760) fz -= 4;
      dr.text(tx, cy - 30, "ULTIMATE!", FSM, [255, 255, 255], "mm", 5); dr.text(tx, cy + 18, nm, fz, wc, "mm", 6);
    }
  }
  if (E.impact !== null && f >= E.impact.start) impactFx(E, ctx, dr, view);
  draw_banner_evento(E, ctx, dr);
  if (E.BROKEN && f - E.break_f < (1.8 * FPS | 0)) {
    const bp = f - E.break_f, fade = clamp(min(bp / 3, ((1.8 * FPS | 0) - bp) / 8), 0, 1), cy = (dims.OAY0 + dims.OAY1) / 2 - 200, hh = (56 * fade) | 0;
    ctx.globalAlpha = 0.75; dr.rect([-W, cy - hh, 2 * W, cy + hh], [20, 16, 10]); dr.line([[-W, cy - hh], [2 * W, cy - hh]], [255, 205, 60], 5); dr.line([[-W, cy + hh], [2 * W, cy + hh]], [255, 205, 60], 5); ctx.globalAlpha = 1;
    if (hh > 30) { const s_ = bp < 6 ? 1 + 1.6 * (1 - bp / 6) ** 2 : 1 + 0.06 * Math.exp(-(bp - 6) / 6) * cos((bp - 6) * 0.9); dr.text(W / 2, cy, "A ARENA QUEBROU!", 70 * s_, [255, 225, 90], "mm", 7); }
  }
  if (E.flash_a > 0.02) { ctx.fillStyle = `rgba(255,255,255,${E.flash_a})`; ctx.fillRect(-W, -H, 3 * W, 3 * H); }
  if (view.trace) drawTrace(ctx, dr, view.trace.pts, view.trace.col, view.trace.a);
  else if (E.KILL !== null && E.end_f !== null && f - E.end_f >= 0 && f - E.end_f < 28) {
    const a_ = 1 - (f - E.end_f) / 28; const K = E.KILL; let pts_, col_;
    if (K[0] === "line") { pts_ = [K[1], K[2]]; col_ = K[3]; } else { pts_ = K[1].filter(p => p[0] >= E.end_f - 75).map(p => [p[1], p[2]]); col_ = K[2]; }
    if (pts_.length >= 2) drawTrace(ctx, dr, pts_, col_, a_);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
function drawTrace(ctx, dr, pts, col, a) {
  dr.line(pts, [...col, 80 * a], 26, "round"); dr.line(pts, [...col, 170 * a], 11, "round"); dr.line(pts, [255, 255, 255, 235 * a], 4, "round");
  const [sx, sy] = pts[0]; dr.ellipse([sx - 10, sy - 10, sx + 10, sy + 10], null, [...col, 220 * a], 3);
}
let IMPACT_CV = null;
function impactFx(E, ctx, dr, view) {
  // quadro de impacto anime: imagem em preto e branco (invertida, depois vermelha) + linhas de velocidade
  // feito numa copia pequena (1/3) e ampliada de volta: ler pixels da tela inteira trava o celular
  const ip = E.f - E.impact.start, cv = ctx.canvas; const w = max(1, (cv.width / 3) | 0), h = max(1, (cv.height / 3) | 0);
  if (!IMPACT_CV || IMPACT_CV.width !== w || IMPACT_CV.height !== h) IMPACT_CV = mkCanvas(w, h);
  const sx = IMPACT_CV.getContext("2d", { willReadFrequently: true }); sx.drawImage(cv, 0, 0, w, h);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const img = sx.getImageData(0, 0, w, h), px = img.data; const N = w * h;
  const hist = new Uint32Array(256); for (let i = 0; i < N; i += 7) { const j = i * 4; hist[(px[j] * 77 + px[j + 1] * 151 + px[j + 2] * 28) >> 8]++; }
  let tot = 0; for (const v of hist) tot += v; let lo = 0, hi = 255, acc = 0;
  for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc > tot * 0.02) { lo = i; break; } }
  acc = 0; for (let i = 255; i >= 0; i--) { acc += hist[i]; if (acc > tot * 0.02) { hi = i; break; } }
  const th = lo + (hi - lo) * 70 / 255;
  const [bright, darkc] = ip < 6 ? [[8, 6, 10], [255, 250, 240]] : [[255, 60, 60], [15, 0, 4]];
  for (let i = 0; i < N; i++) { const j = i * 4; const l = (px[j] * 77 + px[j + 1] * 151 + px[j + 2] * 28) >> 8; const c = l > th ? bright : darkc; px[j] = c[0]; px[j + 1] = c[1]; px[j + 2] = c[2]; }
  sx.putImageData(img, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(IMPACT_CV, 0, 0, cv.width, cv.height); ctx.restore();
  const lc = ip < 6 ? [8, 6, 10] : [255, 230, 220], lr = new Rng(ip), ix = E.impact.x, iy = E.impact.y;
  for (let k = 0; k < 56; k++) {
    const an = k * TAU / 56 + lr.uniform(-0.04, 0.04), inner = lr.uniform(150, 320), wd = lr.uniform(0.01, 0.03);
    dr.polygon([[ix + cos(an - wd) * 1600, iy + sin(an - wd) * 1600], [ix + cos(an) * inner, iy + sin(an) * inner], [ix + cos(an + wd) * 1600, iy + sin(an + wd) * 1600]], lc);
  }
}

// ---------- abertura: nomes + VS ----------
const INTRO = (1.5 * FPS) | 0;
function drawIntro(E, ctx, view, t) {
  const dr = new Dr(ctx); ctx.setTransform(view.scale, 0, 0, view.scale, 0, 0);
  let jx = 0, jy = 0; if (t >= 17 && t < 23) [jx, jy] = [[-14, 8], [12, -10], [-8, 6], [6, -4], [-3, 2], [2, -1]][t - 17];
  ctx.fillStyle = css(E.TH.TH_BG); ctx.fillRect(0, 0, W, H); ctx.translate(jx, jy);
  ctx.drawImage(view.bg, 0, 0, W, H); draw_hud(E, ctx, dr);
  for (const b of E.balls) { const o = E.foe_of(b); paste_c(ctx, ball_spr(E, b, atan2(o.y - b.y, o.x - b.x)), b.x, b.y); }
  if (E.mode === "chefe") {
    const out_kc = max(0, (t - (INTRO - 9)) / 9);
    ctx.fillStyle = `rgba(0,0,0,${0.55 * (1 - out_kc)})`; ctx.fillRect(-50, -50, W + 100, H + 100);
    const cyc = (E.arena.y0 + E.arena.y1) / 2, kc = min(1, t / 10), ec = 1 - (1 - kc) ** 3;
    dr.text(W / 2, cyc - 620, "3 CONTRA 1 · CHEFE", 72, [255, 225, 120], "mm", 8);
    E.balls.slice(0, 3).forEach((h, i) => {
      const cx = W / 2 + (i - 1) * 340, cyy = cyc - 360 - (1 - ec) * 500, tc = E.team_col(h);
      dr.rrect([cx - 155, cyy - 165, cx + 155, cyy + 165], 28, tc.map(v => v / 4), tc, 6);
      paste_c(ctx, ball_spr(E, h, 0), cx, cyy - 35, 1.05 * R / h.r);
      let fz = 40; while (fz > 22 && dr.textlength(h.name, fz) > 290) fz -= 2;
      dr.text(cx, cyy + 112, h.name, fz, tc, "mm", 6);
    });
    const boss = E.balls[3], bc = E.team_col(boss), byy = cyc + 330 + (1 - ec) * 600;
    dr.rrect([W / 2 - 300, byy - 215, W / 2 + 300, byy + 215], 32, bc.map(v => v / 4), [255, 205, 70], 7);
    paste_c(ctx, ball_spr(E, boss, PI), W / 2, byy - 42, 0.92 * R / boss.r * 1.9);
    let fb = 64; while (fb > 30 && dr.textlength(boss.name, fb) > 560) fb -= 2;
    dr.text(W / 2, byy + 138, boss.name, fb, bc, "mm", 7);
    dr.text(W / 2, byy + 188, "CHEFE · " + boss.maxhp + " DE VIDA", 30, [255, 205, 70], "mm", 4);
    if (t >= 11 && out_kc < 1) {
      const k2 = min(1, (t - 11) / 6), s_ = (1 + 2.2 * (1 - k2) ** 2) / 1.15;
      dr.polygon([[W / 2, cyc - 40 - 105 * s_], [W / 2 + 96 * s_, cyc - 40], [W / 2, cyc - 40 + 105 * s_], [W / 2 - 96 * s_, cyc - 40]], [40, 30, 10], [255, 205, 60], 8);
      dr.text(W / 2, cyc - 36, "VS", 112 * s_, [255, 225, 120], "mm", 8);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return;
  }
  if (E.balls.length > 2) {
    const out_k4 = max(0, (t - (INTRO - 9)) / 9);
    ctx.fillStyle = `rgba(0,0,0,${0.55 * (1 - out_k4)})`; ctx.fillRect(-50, -50, W + 100, H + 100);
    const cy4 = (E.arena.y0 + E.arena.y1) / 2, k4 = min(1, t / 10), e4 = 1 - (1 - k4) ** 3;
    dr.text(W / 2, cy4 - 430, E.mode === "2v2" ? "2 x 2" : "TODOS CONTRA TODOS", 76, [255, 225, 120], "mm", 8);
    E.balls.forEach((b, idx) => {
      const col = idx % 2, row = (idx / 2) | 0;
      const cx = W / 2 + (col ? 255 : -255) + (col ? 1 : -1) * (1 - e4) * 700, cyy = cy4 - 200 + row * 400;
      const tc = E.team_col(b);
      const teamCol = E.mode === "2v2" ? (E.teams[idx] === 0 ? [90, 170, 255] : [255, 90, 90]) : tc;
      dr.rrect([cx - 235, cyy - 165, cx + 235, cyy + 165], 28, tc.map(v => v / 4), teamCol, 6);
      paste_c(ctx, ball_spr(E, b, col ? PI : 0), cx, cyy - 35, 1.15 * R / b.r);
      let fz = 52; while (fz > 26 && dr.textlength(b.name, fz) > 430) fz -= 2;
      dr.text(cx, cyy + 115, b.name, fz, tc, "mm", 6);
      if (E.mode === "2v2") dr.text(cx, cyy - 138, "TIME " + (E.teams[idx] + 1), 30, teamCol, "mm", 4);
    });
    if (t >= 11 && out_k4 < 1) {
      const k2 = min(1, (t - 11) / 6), s_ = (1 + 2.2 * (1 - k2) ** 2) / 1.15;
      dr.polygon([[W / 2, cy4 - 110 * s_], [W / 2 + 100 * s_, cy4], [W / 2, cy4 + 110 * s_], [W / 2 - 100 * s_, cy4]], [40, 30, 10], [255, 205, 60], 8);
      dr.text(W / 2, cy4 + 4, "VS", 120 * s_, [255, 225, 120], "mm", 8);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return;
  }
  const out_k = max(0, (t - (INTRO - 9)) / 9);
  ctx.fillStyle = `rgba(0,0,0,${0.55 * (1 - out_k)})`; ctx.fillRect(-50, -50, W + 100, H + 100);
  const cy = (E.AY0 + E.AY1) / 2 - 60, k = min(1, t / 10), e = 1 - (1 - k) ** 3, off = (1 - e) * 1200 + out_k ** 2 * 1400;
  E.balls.forEach((b, side) => {
    const col = E.team_col(b), y0 = side === 0 ? cy - 260 : cy + 120, sx = side === 0 ? -off : off;
    const poly = [[sx, y0], [W + sx, y0 - 60], [W + sx, y0 + 120], [sx, y0 + 180]];
    ctx.globalAlpha = 0.85; dr.polygon(poly, col.map(v => v / 3)); ctx.globalAlpha = 1;
    dr.line([poly[0], poly[1]], col, 6); dr.line([poly[3], poly[2]], col, 6);
    const sp = ball_spr(E, b, side === 0 ? 0 : PI), sc_ = 1.25 * R / b.r; paste_c(ctx, sp, (side === 0 ? 250 : W - 250) + sx, y0 + 60, sc_);
    let fz = 110; while (dr.textlength(b.name, fz) > 560) fz -= 4;
    dr.text((side === 0 ? W - 60 : 60) + sx, y0 + 60, b.name, fz, col, side === 0 ? "rm" : "lm", 8);
  });
  if (t >= 11 && out_k < 1) {
    const k2 = min(1, (t - 11) / 6), s_ = (1 + 2.2 * (1 - k2) ** 2) / 1.15;
    dr.polygon([[W / 2, cy - 130 * s_], [W / 2 + 120 * s_, cy], [W / 2, cy + 130 * s_], [W / 2 - 120 * s_, cy]], [40, 30, 10], [255, 205, 60], 8);
    dr.text(W / 2, cy + 4, "VS", 150 * s_, [255, 225, 120], "mm", 8);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
