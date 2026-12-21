// ===== arenas tematicas: fundo desenhado no canvas, pre-renderizado uma vez =====
// Cada personagem do elenco tem uma arena "da casa". No automatico, a seed sorteia
// um dos lutadores (o mesmo sorteio que ja escolhia a cor da arena) e a luta acontece
// na arena da casa dele; no modo chefe, a automatica e sempre a do chefe (espaco).
// Personagem criado nao tem casa: se nenhum lutador tiver, vale a classica (cor dele).
// Tudo aqui e so desenho: nao consome o sorteio da luta nem muda equilibrio/modos.
const BB_ARENAS = (() => {
  const TAU2 = Math.PI * 2;
  // ---------- ajudantes de desenho (todos dentro do retangulo R da arena) ----------
  function grad(ctx, R, top, bot) {
    const g = ctx.createLinearGradient(0, R.y0, 0, R.y1);
    g.addColorStop(0, css(top)); g.addColorStop(1, css(bot));
    ctx.fillStyle = g; ctx.fillRect(R.x0, R.y0, R.w, R.h);
  }
  function blob(ctx, x, y, r, col, a) {  // mancha suave (nebulosa, nevoa, brilho)
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, css([...col, Math.round(255 * a)])); g.addColorStop(1, css([...col, 0]));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU2); ctx.fill();
  }
  function pontos(ctx, d, R, rng, n, col, rMin, rMax, aMin, aMax) {
    for (let i = 0; i < n; i++) {
      const x = rng.uniform(R.x0 + 14, R.x1 - 14), y = rng.uniform(R.y0 + 14, R.y1 - 14), r = rng.uniform(rMin, rMax);
      ctx.globalAlpha = rng.uniform(aMin, aMax); d.ellipse([x - r, y - r, x + r, y + r], col);
    }
    ctx.globalAlpha = 1;
  }
  function skyline(ctx, d, R, rng, baseY, hMin, hMax, col, winCol, winA, antenas) {
    let x = R.x0 - 10;
    while (x < R.x1 + 10) {
      const w = rng.uniform(64, 132), h = rng.uniform(hMin, hMax), top = baseY - h;
      d.rect([x, top, x + w, baseY], col);
      if (antenas && rng.random() < 0.4) {  // antena ou caixa d'agua
        if (rng.random() < 0.5) { d.line([[x + w / 2, top], [x + w / 2, top - rng.uniform(26, 54)]], col, 5); d.ellipse([x + w / 2 - 5, top - 58, x + w / 2 + 5, top - 48], [255, 80, 70]); }
        else { d.rect([x + w * 0.3, top - 30, x + w * 0.7, top], col); d.polygon([[x + w * 0.26, top - 30], [x + w / 2, top - 48], [x + w * 0.74, top - 30]], col); }
      }
      const cols = Math.max(2, (w / 26) | 0), rows = Math.max(2, (h / 34) | 0);
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        if (rng.random() > 0.42) continue;
        ctx.globalAlpha = rng.uniform(winA * 0.5, winA);
        d.rect([x + 9 + i * (w - 18) / cols, top + 12 + j * (h - 24) / rows, x + 9 + i * (w - 18) / cols + 9, top + 12 + j * (h - 24) / rows + 13], winCol);
      }
      ctx.globalAlpha = 1; x += w + rng.uniform(2, 14);
    }
  }
  function morcego(d, cx, cy, s, col) {  // silhueta de morcego: asas recortadas + corpo + orelhas
    for (const k of [-1, 1]) {
      const asa = [[0, -0.12], [0.34, -0.46], [0.54, -0.2], [0.78, -0.44], [1.02, -0.2], [0.84, 0.24], [0.58, 0.02], [0.4, 0.38], [0.18, 0.16], [0, 0.32]];
      d.polygon(asa.map(([px, py]) => [cx + k * px * s, cy + py * s]), col);
      d.polygon([[cx + k * 0.05 * s, cy - 0.3 * s], [cx + k * 0.16 * s, cy - 0.58 * s], [cx + k * 0.2 * s, cy - 0.26 * s]], col);
    }
    d.ellipse([cx - 0.17 * s, cy - 0.36 * s, cx + 0.17 * s, cy + 0.4 * s], col);
  }
  function naipe(ctx, d, tipo, cx, cy, s, col) {
    if (tipo === "ouros") d.polygon([[cx, cy - s], [cx + s * 0.72, cy], [cx, cy + s], [cx - s * 0.72, cy]], col);
    else if (tipo === "copas" || tipo === "espadas") {
      const k = tipo === "copas" ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(cx, cy + k * s);
      ctx.bezierCurveTo(cx - s * 1.15, cy + k * s * 0.1, cx - s * 0.62, cy - k * s * 0.95, cx, cy - k * s * 0.32);
      ctx.bezierCurveTo(cx + s * 0.62, cy - k * s * 0.95, cx + s * 1.15, cy + k * s * 0.1, cx, cy + k * s);
      ctx.fillStyle = css(col); ctx.fill();
      d.polygon([[cx - s * 0.34, cy + k * s * 1.18], [cx + s * 0.34, cy + k * s * 1.18], [cx, cy + k * s * 0.55]], col);
    } else {  // paus
      for (const [ox, oy] of [[0, -0.55], [-0.55, 0.28], [0.55, 0.28]]) d.ellipse([cx + ox * s - s * 0.52, cy + oy * s - s * 0.52, cx + ox * s + s * 0.52, cy + oy * s + s * 0.52], col);
      d.polygon([[cx - s * 0.3, cy + s * 1.2], [cx + s * 0.3, cy + s * 1.2], [cx, cy + s * 0.3]], col);
    }
  }
  function carta(ctx, d, x, y, w, ang, tipo, col) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.globalAlpha = 0.16; d.rrect([-w / 2, -w * 0.7, w / 2, w * 0.7], 14, [240, 238, 250]); ctx.globalAlpha = 0.5;
    naipe(ctx, d, tipo, 0, 0, w * 0.3, col); ctx.restore(); ctx.globalAlpha = 1;
  }
  function fichas(ctx, d, x, y, col, n) {  // pilha de fichas de cassino
    for (let i = 0; i < n; i++) {
      const yy = y - i * 13;
      d.ellipse([x - 44, yy - 15, x + 44, yy + 15], cmul(col, 0.55));
      d.ellipse([x - 44, yy - 19, x + 44, yy + 11], col);
      for (let k = 0; k < 6; k++) { const a = k * TAU2 / 6 + 0.4; d.ellipse([x + cos(a) * 36 - 6, yy - 4 + sin(a) * 11 - 4, x + cos(a) * 36 + 6, yy - 4 + sin(a) * 11 + 4], [245, 245, 250]); }
      d.ellipse([x - 24, yy - 13, x + 24, yy + 5], cmul(col, 1.25));
    }
  }
  function folha(d, x, y, s, ang, col) {
    const pts = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10, wdt = sin(t * PI) * s * 0.34; pts.push([x + cos(ang) * t * s - sin(ang) * wdt, y + sin(ang) * t * s + cos(ang) * wdt]); }
    for (let i = 10; i >= 0; i--) { const t = i / 10, wdt = sin(t * PI) * s * 0.34; pts.push([x + cos(ang) * t * s + sin(ang) * wdt, y + sin(ang) * t * s - cos(ang) * wdt]); }
    d.polygon(pts, col);
    d.line([[x, y], [x + cos(ang) * s, y + sin(ang) * s]], cmul(col, 1.7), 3);
  }
  function cristal(ctx, d, x, y, s, ang, col) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    d.polygon([[0, -s], [s * 0.34, -s * 0.2], [s * 0.22, s * 0.6], [-s * 0.22, s * 0.6], [-s * 0.34, -s * 0.2]], col);
    d.polygon([[0, -s], [s * 0.34, -s * 0.2], [0, s * 0.6], [-s * 0.1, -s * 0.2]], cadd(col, 46));
    d.line([[0, -s], [0, s * 0.6]], [235, 250, 255, 150], 3);
    ctx.restore();
  }
  function teia(ctx, d, x, y, r, a0, a1, col) {
    const n = 7;
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; ctx.globalAlpha = 0.34; d.line([[x, y], [x + cos(a) * r, y + sin(a) * r]], col, 3); }
    for (const f of [0.32, 0.55, 0.78, 1]) {
      const pts = [];
      for (let i = 0; i <= n * 3; i++) { const a = a0 + (a1 - a0) * i / (n * 3), rr = r * f * (1 - 0.1 * sin(i * PI / 3) ** 2); pts.push([x + cos(a) * rr, y + sin(a) * rr]); }
      ctx.globalAlpha = 0.3; d.line(pts, col, 3);
    }
    ctx.globalAlpha = 1;
  }
  function rachaduras(ctx, d, R, rng, col, n, alpha) {
    for (let i = 0; i < n; i++) {
      let x = rng.uniform(R.x0 + 40, R.x1 - 40), y = rng.uniform(R.y0 + 40, R.y1 - 40), a = rng.uniform(0, TAU2);
      const pts = [[x, y]];
      for (let s = 0; s < 7; s++) { a += rng.uniform(-0.7, 0.7); x += cos(a) * rng.uniform(26, 62); y += sin(a) * rng.uniform(26, 62); pts.push([x, y]); }
      ctx.globalAlpha = alpha; d.line(pts, col, 3);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- os temas ----------
  const TEMAS = [
    { id: "gotham", nome: "Gotham à noite", casa: ["batman", "venom"],
      pal: { border: [255, 205, 70], grid: [40, 52, 78], floor: [17, 22, 36], bg: [8, 10, 20] },
      desenha(ctx, d, R, rng) {
        grad(ctx, R, [26, 34, 58], [12, 16, 28]);
        skyline(ctx, d, R, rng, R.y0 + 320, 110, 240, [10, 13, 24], [255, 214, 120], 0.85, true);
        // bat-sinal projetado nas nuvens: feixe do canto inferior esquerdo ate o circulo de luz
        const mx = R.x1 - 205, my = R.y0 + 158;
        ctx.globalAlpha = 0.1; d.polygon([[R.x0 + 76, R.y1 - 44], [mx - 104, my + 66], [mx + 104, my + 66]], [255, 230, 150]); ctx.globalAlpha = 1;
        blob(ctx, mx, my, 210, [255, 225, 150], 0.42);
        d.ellipse([mx - 98, my - 98, mx + 98, my + 98], [240, 234, 208]);
        d.ellipse([mx - 46, my - 64, mx - 10, my - 28], [216, 208, 180]); d.ellipse([mx + 26, my + 24, mx + 62, my + 60], [216, 208, 180]);
        morcego(d, mx, my + 8, 88, [16, 18, 30]);
        // chuva fina diagonal
        ctx.globalAlpha = 0.16;
        for (let i = 0; i < 90; i++) { const x = rng.uniform(R.x0, R.x1), y = rng.uniform(R.y0, R.y1); d.line([[x, y], [x - 14, y + 42]], [170, 200, 235], 2); }
        ctx.globalAlpha = 1;
        // pocos e bueiro no centro
        for (let i = 0; i < 7; i++) { const x = rng.uniform(R.x0 + 90, R.x1 - 90), y = rng.uniform(R.y0 + 360, R.y1 - 70); ctx.globalAlpha = 0.14; d.ellipse([x - 80, y - 18, x + 80, y + 18], [140, 180, 230]); }
        ctx.globalAlpha = 0.5; d.ellipse([R.cx - 86, R.cy - 86, R.cx + 86, R.cy + 86], null, [70, 88, 120], 7);
        d.ellipse([R.cx - 58, R.cy - 58, R.cx + 58, R.cy + 58], null, [70, 88, 120], 5); ctx.globalAlpha = 1;
        morcego(d, R.x0 + 96, R.y1 - 84, 46, [8, 10, 18]); morcego(d, R.x1 - 110, R.y1 - 130, 34, [8, 10, 18]);
      } },
    { id: "cidade", nome: "Cidade no crepúsculo", casa: ["aranha", "capitao"],
      pal: { border: [255, 128, 64], grid: [72, 48, 58], floor: [34, 24, 38], bg: [22, 14, 28] },
      desenha(ctx, d, R, rng) {
        grad(ctx, R, [112, 52, 72], [30, 20, 40]);
        const sx = R.cx - 230, sy = R.y0 + 168;
        blob(ctx, sx, sy, 300, [255, 150, 70], 0.4);
        d.ellipse([sx - 105, sy - 105, sx + 105, sy + 105], [255, 176, 92]);
        skyline(ctx, d, R, rng, R.y0 + 330, 120, 258, [26, 16, 34], [255, 220, 150], 0.9, true);
        // faixa de rua com faixas no rodape
        d.rect([R.x0, R.y1 - 92, R.x1, R.y1], [20, 16, 28]);
        ctx.globalAlpha = 0.55;
        for (let x = R.x0 + 30; x < R.x1 - 60; x += 110) d.rect([x, R.y1 - 52, x + 58, R.y1 - 42], [255, 214, 110]);
        ctx.globalAlpha = 1;
        teia(ctx, d, R.x0 + 6, R.y0 + 6, 300, 0.06, PI / 2 - 0.06, [235, 238, 248]);
        teia(ctx, d, R.x1 - 6, R.y1 - 6, 260, PI + 0.06, PI * 1.5 - 0.06, [235, 238, 248]);
        ctx.globalAlpha = 0.4; d.ellipse([R.cx - 120, R.cy - 120, R.cx + 120, R.cy + 120], null, [255, 170, 110], 6); ctx.globalAlpha = 1;
      } },
    { id: "cassino", nome: "Cassino roxo", casa: ["gambit"],
      pal: { border: [255, 190, 70], grid: [92, 48, 128], floor: [38, 18, 58], bg: [20, 9, 34] },
      desenha(ctx, d, R, rng) {
        grad(ctx, R, [58, 26, 88], [30, 14, 50]);
        blob(ctx, R.cx, R.cy, R.w * 0.62, [150, 80, 220], 0.22);
        // cortina de palco no topo
        for (let x = R.x0 - 40; x < R.x1 + 40; x += 92) {
          d.ellipse([x, R.y0 - 108, x + 104, R.y0 + 62], [96, 22, 66]);
          d.ellipse([x + 14, R.y0 - 108, x + 62, R.y0 + 44], [128, 32, 88]);
        }
        d.rect([R.x0, R.y0, R.x1, R.y0 + 16], [255, 190, 70]);
        // roleta apagada no centro
        ctx.globalAlpha = 0.2;
        d.ellipse([R.cx - 250, R.cy - 250, R.cx + 250, R.cy + 250], [24, 12, 40], [255, 210, 110], 10);
        for (let i = 0; i < 18; i++) {
          const a0 = i * TAU2 / 18;
          ctx.beginPath(); ctx.moveTo(R.cx, R.cy);
          ctx.ellipse(R.cx, R.cy, 238, 238, 0, a0, a0 + TAU2 / 18); ctx.closePath();
          ctx.fillStyle = css(i === 0 ? [40, 190, 110] : i % 2 ? [200, 50, 70] : [30, 26, 44]); ctx.fill();
        }
        d.ellipse([R.cx - 96, R.cy - 96, R.cx + 96, R.cy + 96], [52, 30, 84], [255, 210, 110], 6);
        d.ellipse([R.cx - 26, R.cy - 26, R.cx + 26, R.cy + 26], [255, 210, 110]);
        ctx.globalAlpha = 1;
        carta(ctx, d, R.x0 + 128, R.y0 + 240, 150, -0.32, "espadas", [30, 26, 44]);
        carta(ctx, d, R.x1 - 128, R.y0 + 252, 150, 0.3, "copas", [205, 45, 70]);
        carta(ctx, d, R.x0 + 118, R.y1 - 210, 140, 0.26, "ouros", [205, 45, 70]);
        carta(ctx, d, R.x1 - 118, R.y1 - 222, 140, -0.28, "paus", [30, 26, 44]);
        fichas(ctx, d, R.x0 + 92, R.y1 - 66, [200, 50, 70], 5);
        fichas(ctx, d, R.x1 - 92, R.y1 - 66, [70, 130, 230], 4);
        fichas(ctx, d, R.x0 + 92, R.y0 + 470, [60, 200, 120], 3);
        pontos(ctx, d, R, rng, 46, [255, 220, 140], 2, 4, 0.25, 0.8);
      },
      grade(ctx, d, R, pal) {  // losangos de feltro em vez de grade reta
        ctx.globalAlpha = 0.5;
        for (let x = R.x0 - R.h; x < R.x1 + R.h; x += 120) {
          d.line([[x, R.y0], [x + R.h / 2, R.y1]], pal.grid, 2);
          d.line([[x + R.h / 2, R.y0], [x, R.y1]], pal.grid, 2);
        }
        ctx.globalAlpha = 1;
      },
      borda(ctx, d, R) {  // lampadas de letreiro na moldura
        const pts = [];
        for (let x = R.x0 - 8; x <= R.x1 + 8; x += 62) { pts.push([x, R.y0 - 8]); pts.push([x, R.y1 + 8]); }
        for (let y = R.y0 + 54; y < R.y1 - 20; y += 62) { pts.push([R.x0 - 8, y]); pts.push([R.x1 + 8, y]); }
        pts.forEach(([x, y], i) => {
          blob(ctx, x, y, 26, [255, 205, 90], 0.5);
          d.ellipse([x - 9, y - 9, x + 9, y + 9], i % 2 ? [255, 225, 140] : [255, 170, 90], [120, 70, 10], 2);
        });
      } },
    { id: "espaco", nome: "Espaço profundo", casa: ["lanterna", "superman", "thanos_chefe"],
      pal: { border: [110, 220, 255], grid: [32, 48, 86], floor: [10, 14, 32], bg: [5, 6, 16] },
      desenha(ctx, d, R, rng) {
        grad(ctx, R, [16, 20, 48], [6, 8, 22]);
        blob(ctx, R.x0 + 190, R.y0 + 330, 340, [130, 70, 220], 0.3);
        blob(ctx, R.x1 - 160, R.cy + 180, 380, [40, 160, 200], 0.24);
        blob(ctx, R.cx - 60, R.y1 - 240, 320, [220, 90, 160], 0.16);
        pontos(ctx, d, R, rng, 190, [240, 246, 255], 1, 3.4, 0.35, 1);
        pontos(ctx, d, R, rng, 26, [170, 220, 255], 2.6, 4.6, 0.7, 1);
        // constelacao
        const est = [];
        for (let i = 0; i < 7; i++) est.push([R.x0 + 90 + i * (R.w - 300) / 6 + rng.uniform(-34, 34), R.y0 + 430 + sin(i * 1.15) * 90 + rng.uniform(-26, 26)]);
        ctx.globalAlpha = 0.4; d.line(est, [150, 205, 255], 2); ctx.globalAlpha = 1;
        for (const [x, y] of est) { blob(ctx, x, y, 26, [170, 220, 255], 0.55); d.ellipse([x - 6, y - 6, x + 6, y + 6], [245, 250, 255]); }
        // planeta com anel no canto superior direito
        const px = R.x1 - 242, py = R.y0 + 196;
        blob(ctx, px, py, 230, [110, 190, 255], 0.3);
        ctx.save(); ctx.translate(px, py); ctx.rotate(-0.32);
        ctx.globalAlpha = 0.75; d.ellipse([-215, -44, 215, 44], null, [190, 160, 255], 15);
        ctx.globalAlpha = 0.45; d.ellipse([-248, -54, 248, 54], null, [140, 200, 255], 8); ctx.restore(); ctx.globalAlpha = 1;
        const g = ctx.createRadialGradient(px - 44, py - 52, 10, px, py, 150);
        g.addColorStop(0, css([150, 215, 255])); g.addColorStop(0.55, css([70, 130, 220])); g.addColorStop(1, css([26, 44, 110]));
        ctx.beginPath(); ctx.arc(px, py, 118, 0, TAU2); ctx.fillStyle = g; ctx.fill();
        ctx.save(); ctx.beginPath(); ctx.arc(px, py, 118, 0, TAU2); ctx.clip();
        for (const [dy, col, a] of [[-52, [210, 240, 255], 0.35], [-6, [90, 200, 180], 0.3], [44, [240, 250, 255], 0.28], [82, [70, 120, 230], 0.35]]) {
          ctx.globalAlpha = a; d.ellipse([px - 150, py + dy - 17, px + 150, py + dy + 17], col);
        }
        ctx.globalAlpha = 0.4; d.ellipse([px + 30, py - 130, px + 190, py + 130], [4, 6, 20]); ctx.restore(); ctx.globalAlpha = 1;
        ctx.save(); ctx.translate(px, py); ctx.rotate(-0.32);
        ctx.beginPath(); ctx.ellipse(0, 0, 215, 44, 0, 0.12, PI - 0.12);
        ctx.strokeStyle = css([215, 190, 255]); ctx.lineWidth = 15; ctx.globalAlpha = 0.9; ctx.stroke(); ctx.restore(); ctx.globalAlpha = 1;
        // lua menor e orbitas apagadas no centro
        d.ellipse([R.x0 + 84, R.y1 - 210, R.x0 + 172, R.y1 - 122], [196, 204, 220]);
        d.ellipse([R.x0 + 104, R.y1 - 188, R.x0 + 132, R.y1 - 160], [164, 174, 196]);
        ctx.globalAlpha = 0.34;
        d.ellipse([R.cx - 280, R.cy - 150, R.cx + 280, R.cy + 150], null, [120, 200, 255], 3);
        d.ellipse([R.cx - 190, R.cy - 260, R.cx + 190, R.cy + 260], null, [190, 150, 255], 3);
        ctx.globalAlpha = 1;
      } },
    { id: "pantano", nome: "Pântano e floresta", casa: ["kong", "godzilla", "hulk", "wolverine"],
      pal: { border: [120, 220, 110], grid: [32, 62, 40], floor: [16, 34, 24], bg: [8, 18, 12] },
      desenha(ctx, d, R, rng) {
        grad(ctx, R, [26, 54, 36], [12, 28, 20]);
        blob(ctx, R.cx, R.y0 + 170, 360, [190, 240, 170], 0.2);
        // arvores do topo: troncos + copas
        for (let x = R.x0 - 30; x < R.x1 + 30; x += rng.uniform(86, 130)) {
          const h = rng.uniform(190, 300), w = rng.uniform(20, 34);
          d.polygon([[x - w / 2, R.y0], [x + w / 2, R.y0], [x + w * 0.32, R.y0 + h], [x - w * 0.32, R.y0 + h]], [24, 34, 24]);
          for (let i = 0; i < 5; i++) {
            const cx = x + rng.uniform(-58, 58), cy = R.y0 + rng.uniform(-6, 96), r = rng.uniform(46, 86);
            ctx.globalAlpha = rng.uniform(0.75, 1); d.ellipse([cx - r, cy - r * 0.72, cx + r, cy + r * 0.72], rng.choice([[20, 62, 34], [26, 78, 40], [16, 48, 30]]));
          }
          ctx.globalAlpha = 1;
          // cipo pendurado
          const vx = x + rng.uniform(-40, 40), vl = rng.uniform(120, 240), pts = [];
          for (let i = 0; i <= 8; i++) pts.push([vx + sin(i * 1.1) * 13, R.y0 + 60 + vl * i / 8]);
          d.line(pts, [34, 84, 44], 5);
          folha(d, pts[8][0], pts[8][1], 44, PI / 2 + rng.uniform(-0.6, 0.6), [44, 116, 58]);
        }
        // folhas grandes nos cantos de baixo
        for (const [x, y, base] of [[R.x0 + 16, R.y1 - 10, -PI / 2], [R.x1 - 16, R.y1 - 10, -PI / 2], [R.x0 + 10, R.cy + 220, 0], [R.x1 - 10, R.cy - 220, PI]])
          for (let i = 0; i < 5; i++) folha(d, x, y, rng.uniform(110, 180), base + (i - 2) * 0.42, rng.choice([[22, 72, 38], [30, 92, 46], [18, 58, 32]]));
        // vitoria-regia e ondulacoes
        for (let i = 0; i < 8; i++) {
          const x = rng.uniform(R.x0 + 80, R.x1 - 80), y = rng.uniform(R.y0 + 380, R.y1 - 80), r = rng.uniform(34, 64), a = rng.uniform(0, TAU2);
          ctx.globalAlpha = 0.5; d.ellipse([x - r, y - r * 0.62, x + r, y + r * 0.62], [36, 110, 56]);
          d.polygon([[x, y], [x + cos(a - 0.3) * r, y + sin(a - 0.3) * r * 0.62], [x + cos(a + 0.3) * r, y + sin(a + 0.3) * r * 0.62]], [16, 34, 24]);
          ctx.globalAlpha = 1;
        }
        for (let i = 0; i < 12; i++) {
          const x = rng.uniform(R.x0 + 70, R.x1 - 70), y = rng.uniform(R.y0 + 360, R.y1 - 60);
          ctx.globalAlpha = 0.22;
          for (const r of [26, 48, 72]) d.ellipse([x - r, y - r * 0.4, x + r, y + r * 0.4], null, [150, 220, 190], 3);
        }
        ctx.globalAlpha = 1;
        // nevoa em faixas + vagalumes
        for (const fy of [0.34, 0.58, 0.82]) {
          const y = R.y0 + R.h * fy;
          const g = ctx.createLinearGradient(0, y - 56, 0, y + 56);
          g.addColorStop(0, "rgba(200,235,205,0)"); g.addColorStop(0.5, "rgba(200,235,205,0.13)"); g.addColorStop(1, "rgba(200,235,205,0)");
          ctx.fillStyle = g; ctx.fillRect(R.x0, y - 56, R.w, 112);
        }
        for (let i = 0; i < 42; i++) {
          const x = rng.uniform(R.x0 + 30, R.x1 - 30), y = rng.uniform(R.y0 + 120, R.y1 - 40);
          blob(ctx, x, y, 17, [230, 255, 150], 0.5); d.ellipse([x - 3.4, y - 3.4, x + 3.4, y + 3.4], [245, 255, 190]);
        }
      },
      grade() {} },  // pantano nao tem grade reta: so ondulacao e nevoa
    { id: "laboratorio", nome: "Laboratório tech", casa: ["ferro"],
      pal: { border: [80, 220, 255], grid: [36, 74, 96], floor: [14, 28, 40], bg: [7, 14, 22] },
      desenha(ctx, d, R, rng) {
        grad(ctx, R, [22, 42, 60], [10, 22, 34]);
        blob(ctx, R.cx, R.cy, 380, [80, 200, 255], 0.16);
        // paineis com telas no topo
        for (let i = 0; i < 3; i++) {
          const x = R.x0 + 44 + i * (R.w - 88) / 3, w = (R.w - 88) / 3 - 26;
          d.rrect([x, R.y0 + 34, x + w, R.y0 + 196], 14, [12, 26, 40], [80, 200, 240], 4);
          const pts = [];
          for (let j = 0; j <= 12; j++) pts.push([x + 22 + j * (w - 44) / 12, R.y0 + 140 - abs(sin(j * 1.3 + i * 2)) * 74]);
          ctx.globalAlpha = 0.85; d.line(pts, i === 1 ? [255, 190, 80] : [110, 235, 255], 5); ctx.globalAlpha = 1;
          for (let j = 0; j < 4; j++) d.rect([x + 22 + j * 34, R.y0 + 162, x + 44 + j * 34, R.y0 + 176], [70, 160, 200]);
        }
        // trilhas de circuito apagadas
        ctx.globalAlpha = 0.4;
        for (let i = 0; i < 16; i++) {
          let x = rng.uniform(R.x0 + 40, R.x1 - 40), y = rng.uniform(R.y0 + 260, R.y1 - 60);
          const pts = [[x, y]];
          for (let s = 0; s < 4; s++) { if (rng.random() < 0.5) x += rng.uniform(-190, 190); else y += rng.uniform(-150, 150); pts.push([x, y]); }
          d.line(pts, [90, 210, 245], 4);
          d.ellipse([x - 8, y - 8, x + 8, y + 8], [90, 210, 245]);
        }
        ctx.globalAlpha = 1;
        // reator arc apagado no centro
        ctx.globalAlpha = 0.42;
        for (const [r, wdt] of [[196, 10], [152, 7], [104, 6]]) d.ellipse([R.cx - r, R.cy - r, R.cx + r, R.cy + r], null, [140, 230, 255], wdt);
        for (let i = 0; i < 10; i++) { const a = i * TAU2 / 10; d.line([[R.cx + cos(a) * 156, R.cy + sin(a) * 156], [R.cx + cos(a) * 192, R.cy + sin(a) * 192]], [140, 230, 255], 9); }
        d.polygon([[R.cx, R.cy - 72], [R.cx + 64, R.cy + 46], [R.cx - 64, R.cy + 46]], null, [190, 245, 255], 8);
        ctx.globalAlpha = 1;
        blob(ctx, R.cx, R.cy, 130, [160, 235, 255], 0.3);
        // faixa de perigo no rodape
        ctx.save(); ctx.beginPath(); ctx.rect(R.x0, R.y1 - 44, R.w, 44); ctx.clip();
        for (let x = R.x0 - 60; x < R.x1 + 60; x += 76) {
          ctx.globalAlpha = 0.5; d.polygon([[x, R.y1], [x + 38, R.y1 - 44], [x + 76, R.y1 - 44], [x + 38, R.y1]], [255, 196, 40]);
        }
        ctx.restore(); ctx.globalAlpha = 1;
        pontos(ctx, d, R, rng, 30, [150, 225, 255], 1.6, 3, 0.2, 0.6);
      },
      grade(ctx, d, R, pal) {  // placas grandes do piso
        ctx.globalAlpha = 0.65;
        for (let gx = R.x0; gx <= R.x1; gx += 180) d.line([[gx, R.y0], [gx, R.y1]], pal.grid, 3);
        for (let gy = R.y0; gy <= R.y1; gy += 180) d.line([[R.x0, gy], [R.x1, gy]], pal.grid, 3);
        ctx.globalAlpha = 1;
      } },
    { id: "castelo", nome: "Castelo sombrio", casa: ["destino", "vampira"],
      pal: { border: [230, 190, 90], grid: [56, 62, 48], floor: [28, 32, 28], bg: [14, 16, 14] },
      desenha(ctx, d, R, rng) {
        grad(ctx, R, [40, 46, 40], [20, 24, 20]);
        // piso de pedra em xadrez apagado
        const s = 120;
        for (let ix = 0; ix * s < R.w + s; ix++) for (let iy = 0; iy * s < R.h + s; iy++) {
          if ((ix + iy) % 2) continue;
          ctx.globalAlpha = 0.16; d.rect([R.x0 + ix * s, R.y0 + iy * s, R.x0 + ix * s + s, R.y0 + iy * s + s], [190, 200, 180]);
        }
        ctx.globalAlpha = 1;
        // tapete verde descendo pelo centro
        ctx.globalAlpha = 0.34; d.rect([R.cx - 150, R.y0 + 300, R.cx + 150, R.y1], [26, 96, 58]);
        d.rect([R.cx - 150, R.y0 + 300, R.cx - 128, R.y1], [230, 190, 90]); d.rect([R.cx + 128, R.y0 + 300, R.cx + 150, R.y1], [230, 190, 90]);
        ctx.globalAlpha = 1;
        // muralha com torres no topo
        d.rect([R.x0, R.y0 + 150, R.x1, R.y0 + 300], [30, 34, 30]);
        for (let x = R.x0; x < R.x1; x += 84) d.rect([x + 8, R.y0 + 108, x + 62, R.y0 + 160], [30, 34, 30]);
        for (const fx of [0.14, 0.86]) {
          const tx = R.x0 + R.w * fx;
          d.rect([tx - 78, R.y0 + 60, tx + 78, R.y0 + 310], [36, 42, 36]);
          for (let x = tx - 78; x < tx + 60; x += 52) d.rect([x + 6, R.y0 + 16, x + 42, R.y0 + 70], [36, 42, 36]);
          d.polygon([[tx - 92, R.y0 + 70], [tx, R.y0 - 60], [tx + 92, R.y0 + 70]], [22, 70, 46]);
          // janela em arco acesa
          ctx.beginPath(); ctx.moveTo(tx - 26, R.y0 + 250); ctx.lineTo(tx - 26, R.y0 + 170);
          ctx.ellipse(tx, R.y0 + 170, 26, 34, 0, PI, 0); ctx.lineTo(tx + 26, R.y0 + 250); ctx.closePath();
          ctx.fillStyle = css([255, 196, 90]); ctx.fill();
          d.line([[tx, R.y0 + 138], [tx, R.y0 + 250]], [36, 42, 36], 6);
        }
        // estandartes verdes com borda dourada
        for (const fx of [0.36, 0.64]) {
          const bx = R.x0 + R.w * fx;
          d.line([[bx - 58, R.y0 + 168], [bx + 58, R.y0 + 168]], [120, 92, 44], 9);
          d.polygon([[bx - 50, R.y0 + 168], [bx + 50, R.y0 + 168], [bx + 50, R.y0 + 372], [bx, R.y0 + 322], [bx - 50, R.y0 + 372]], [26, 104, 62], [230, 190, 90], 5);
          d.ellipse([bx - 27, R.y0 + 218, bx + 27, R.y0 + 272], null, [240, 214, 130], 6);
        }
        // tochas nas laterais
        for (const [tx, ty] of [[R.x0 + 54, R.cy - 260], [R.x1 - 54, R.cy - 260], [R.x0 + 54, R.cy + 300], [R.x1 - 54, R.cy + 300]]) {
          blob(ctx, tx, ty - 34, 120, [255, 160, 60], 0.4);
          d.polygon([[tx - 17, ty + 66], [tx + 17, ty + 66], [tx + 9, ty], [tx - 9, ty]], [92, 64, 36]);
          d.polygon([[tx, ty - 84], [tx + 26, ty - 16], [tx + 12, ty + 8], [tx - 12, ty + 8], [tx - 26, ty - 16]], [255, 150, 44]);
          d.polygon([[tx, ty - 52], [tx + 14, ty - 12], [tx - 14, ty - 12]], [255, 224, 130]);
        }
        rachaduras(ctx, d, R, rng, [12, 14, 12], 7, 0.4);
        pontos(ctx, d, R, rng, 24, [255, 220, 150], 1.4, 2.6, 0.15, 0.45);
      },
      grade(ctx, d, R, pal) {
        ctx.globalAlpha = 0.55;
        for (let gx = R.x0; gx <= R.x1; gx += 120) d.line([[gx, R.y0], [gx, R.y1]], pal.grid, 2);
        for (let gy = R.y0; gy <= R.y1; gy += 120) d.line([[R.x0, gy], [R.x1, gy]], pal.grid, 2);
        ctx.globalAlpha = 1;
      } },
    { id: "gelo", nome: "Reino de gelo", casa: ["thor", "loki"],
      pal: { border: [170, 230, 255], grid: [56, 90, 118], floor: [22, 40, 58], bg: [10, 20, 34] },
      desenha(ctx, d, R, rng) {
        grad(ctx, R, [34, 62, 92], [16, 32, 52]);
        // aurora no topo
        for (const [dy, col, a] of [[70, [90, 255, 180], 0.3], [140, [140, 120, 255], 0.24], [212, [90, 220, 255], 0.2]]) {
          ctx.beginPath(); ctx.moveTo(R.x0 - 40, R.y0 + dy + 90);
          for (let i = 0; i <= 8; i++) ctx.lineTo(R.x0 - 40 + (R.w + 80) * i / 8, R.y0 + dy + sin(i * 1.25 + dy) * 52);
          for (let i = 8; i >= 0; i--) ctx.lineTo(R.x0 - 40 + (R.w + 80) * i / 8, R.y0 + dy + 118 + sin(i * 1.25 + dy) * 52);
          ctx.closePath(); ctx.globalAlpha = a; ctx.fillStyle = css(col); ctx.fill(); ctx.globalAlpha = 1;
        }
        pontos(ctx, d, R, rng, 90, [240, 250, 255], 1.2, 3, 0.3, 0.9);
        // montanhas nevadas
        const base = R.y0 + 360;
        for (let i = 0; i < 6; i++) {
          const mx = R.x0 - 60 + i * (R.w + 120) / 5 + rng.uniform(-30, 30), mw = rng.uniform(240, 360), mh = rng.uniform(170, 280);
          d.polygon([[mx - mw / 2, base], [mx, base - mh], [mx + mw / 2, base]], [30, 54, 78]);
          d.polygon([[mx - mw * 0.17, base - mh * 0.66], [mx, base - mh], [mx + mw * 0.17, base - mh * 0.66], [mx + mw * 0.07, base - mh * 0.56], [mx, base - mh * 0.64], [mx - mw * 0.07, base - mh * 0.56]], [226, 242, 252]);
        }
        // floco de neve apagado no centro
        ctx.globalAlpha = 0.3;
        for (let i = 0; i < 6; i++) {
          const a = i * TAU2 / 6, ex = R.cx + cos(a) * 210, ey = R.cy + sin(a) * 210;
          d.line([[R.cx, R.cy], [ex, ey]], [210, 240, 255], 9);
          for (const f of [0.55, 0.8]) for (const s of [-1, 1]) {
            const bx = R.cx + cos(a) * 210 * f, by = R.cy + sin(a) * 210 * f;
            d.line([[bx, by], [bx + cos(a + s * 0.72) * 62, by + sin(a + s * 0.72) * 62]], [210, 240, 255], 7);
          }
        }
        ctx.globalAlpha = 1;
        rachaduras(ctx, d, R, rng, [170, 220, 250], 9, 0.3);
        // cristais nos cantos
        for (const [x, y, flip] of [[R.x0 + 84, R.y1 - 60, 1], [R.x1 - 84, R.y1 - 60, 1], [R.x0 + 70, R.cy + 330, 1], [R.x1 - 70, R.cy - 330, 1]]) {
          cristal(ctx, d, x, y, rng.uniform(120, 170), rng.uniform(-0.24, 0.24), [110, 190, 235]);
          cristal(ctx, d, x + 58 * flip, y + 26, rng.uniform(70, 104), rng.uniform(0.2, 0.55), [140, 215, 250]);
          cristal(ctx, d, x - 54 * flip, y + 34, rng.uniform(56, 88), rng.uniform(-0.55, -0.2), [90, 170, 225]);
        }
        // ponte arco-iris apagada no rodape
        const cols = [[255, 90, 80], [255, 170, 70], [255, 225, 100], [110, 230, 140], [90, 190, 255], [180, 130, 255]];
        cols.forEach((col, i) => { ctx.globalAlpha = 0.3; d.rect([R.x0, R.y1 - 54 + i * 9, R.x1, R.y1 - 45 + i * 9], col); });
        ctx.globalAlpha = 1;
      },
      grade(ctx, d, R, pal) {
        ctx.globalAlpha = 0.4;
        for (let gx = R.x0; gx <= R.x1; gx += 150) d.line([[gx, R.y0], [gx, R.y1]], pal.grid, 2);
        for (let gy = R.y0; gy <= R.y1; gy += 150) d.line([[R.x0, gy], [R.x1, gy]], pal.grid, 2);
        ctx.globalAlpha = 1;
      } },
    { id: "vulcao", nome: "Vulcão de Apokolips", casa: ["darkseid", "caveira"],
      pal: { border: [255, 110, 40], grid: [84, 42, 30], floor: [36, 18, 16], bg: [20, 9, 8] },
      desenha(ctx, d, R, rng) {
        grad(ctx, R, [64, 28, 22], [30, 14, 12]);
        blob(ctx, R.cx, R.y0 + 240, 420, [255, 110, 40], 0.3);
        // vulcao no topo com fumaca
        const vx = R.cx, vy = R.y0 + 330;
        for (let i = 0; i < 9; i++) {
          const x = vx + rng.uniform(-90, 90), y = R.y0 + 40 + i * 22, r = rng.uniform(46, 92);
          ctx.globalAlpha = rng.uniform(0.3, 0.55); d.ellipse([x - r, y - r * 0.6, x + r, y + r * 0.6], [58, 44, 44]);
        }
        ctx.globalAlpha = 1;
        d.polygon([[vx - 330, vy], [vx - 96, R.y0 + 118], [vx + 96, R.y0 + 118], [vx + 330, vy]], [52, 32, 28]);
        d.polygon([[vx - 330, vy], [vx - 96, R.y0 + 118], [vx - 30, R.y0 + 118], [vx - 120, vy]], [68, 42, 36]);
        d.ellipse([vx - 104, R.y0 + 92, vx + 104, R.y0 + 146], [255, 122, 36]);
        d.ellipse([vx - 66, R.y0 + 102, vx + 66, R.y0 + 138], [255, 196, 80]);
        for (const off of [-150, -52, 64, 168]) {  // rios de lava descendo
          const pts = [];
          for (let i = 0; i <= 6; i++) pts.push([vx + off * (0.35 + i * 0.16) + sin(i * 1.6 + off) * 22, R.y0 + 130 + i * 38]);
          d.line(pts, [255, 110, 36], 13); d.line(pts, [255, 200, 90], 5);
        }
        // placas de pedra com fendas de lava no piso
        for (let i = 0; i < 13; i++) {
          let x = rng.uniform(R.x0 + 40, R.x1 - 40), y = rng.uniform(R.y0 + 400, R.y1 - 90), a = rng.uniform(0, TAU2);
          const pts = [[x, y]];
          for (let s = 0; s < 6; s++) { a += rng.uniform(-0.65, 0.65); x += cos(a) * rng.uniform(34, 78); y += sin(a) * rng.uniform(34, 78); pts.push([x, y]); }
          ctx.globalAlpha = 0.75; d.line(pts, [255, 96, 30], 7); d.line(pts, [255, 196, 84], 3); ctx.globalAlpha = 1;
        }
        // pedras nos cantos
        for (const [x, y] of [[R.x0 + 78, R.y1 - 120], [R.x1 - 78, R.y1 - 120], [R.x0 + 66, R.cy + 300], [R.x1 - 66, R.cy - 300]])
          for (let i = 0; i < 4; i++) {
            const px = x + rng.uniform(-52, 52), py = y + rng.uniform(-30, 44), r = rng.uniform(30, 66);
            d.polygon([[px - r, py + r * 0.5], [px - r * 0.4, py - r * 0.6], [px + r * 0.5, py - r * 0.42], [px + r, py + r * 0.5]], rng.choice([[58, 38, 34], [70, 46, 38], [46, 30, 28]]));
          }
        // lago de lava no rodape com bolhas
        const g = ctx.createLinearGradient(0, R.y1 - 104, 0, R.y1);
        g.addColorStop(0, css([255, 150, 44])); g.addColorStop(1, css([214, 64, 20]));
        ctx.globalAlpha = 0.82; ctx.fillStyle = g; ctx.fillRect(R.x0, R.y1 - 96, R.w, 96); ctx.globalAlpha = 1;
        for (let i = 0; i < 16; i++) {
          const x = rng.uniform(R.x0 + 36, R.x1 - 36), y = rng.uniform(R.y1 - 78, R.y1 - 18), r = rng.uniform(8, 24);
          d.ellipse([x - r, y - r * 0.55, x + r, y + r * 0.55], null, [255, 220, 130], 4);
        }
        // brasas subindo
        for (let i = 0; i < 54; i++) {
          const x = rng.uniform(R.x0 + 24, R.x1 - 24), y = rng.uniform(R.y0 + 90, R.y1 - 110);
          blob(ctx, x, y, 15, [255, 150, 60], 0.45); d.ellipse([x - 3, y - 3, x + 3, y + 3], [255, 214, 130]);
        }
      },
      grade(ctx, d, R, pal) {
        ctx.globalAlpha = 0.45;
        for (let gx = R.x0; gx <= R.x1; gx += 150) d.line([[gx, R.y0], [gx, R.y1]], pal.grid, 2);
        for (let gy = R.y0; gy <= R.y1; gy += 150) d.line([[R.x0, gy], [R.x1, gy]], pal.grid, 2);
        ctx.globalAlpha = 1;
      } },
  ];
  const porId = {};
  for (const t of TEMAS) porId[t.id] = t;
  const casaDe = k => { const t = TEMAS.find(t => t.casa.includes(k)); return t ? t.id : null; };

  return {
    lista: TEMAS.map(t => ({ id: t.id, nome: t.nome, casa: t.casa.slice() })),
    tema: id => porId[id] || null,
    casaDe,
    // escolha: "auto" | "classica" | id do tema. Devolve id do tema ou null (classica).
    resolver(escolha, names, mode, sorteado) {
      if (escolha && escolha !== "auto") return porId[escolha] ? escolha : null;
      if (mode === "chefe") return "espaco";  // arena do chefe
      const doSorteado = casaDe(names[sorteado]);
      if (doSorteado) return doSorteado;
      for (const k of names) { const c = casaDe(k); if (c) return c; }
      return null;  // so personagens criados: classica na cor deles
    },
    // pinta o interior da arena (chao + detalhes + grade) ja recortado pelo chamador
    pintar(ctx, d, R, id, seed) {
      const t = porId[id]; if (!t) return;
      const rng = new Rng("arena-" + id + "-" + seed);
      t.desenha(ctx, d, R, rng);
      if (t.grade) t.grade(ctx, d, R, t.pal);
      else {
        ctx.globalAlpha = 0.8;
        for (let gx = R.x0; gx <= R.x1; gx += 60) d.line([[gx, R.y0], [gx, R.y1]], t.pal.grid, 2);
        for (let gy = R.y0; gy <= R.y1; gy += 60) d.line([[R.x0, gy], [R.x1, gy]], t.pal.grid, 2);
        ctx.globalAlpha = 1;
      }
      // vinheta leve nas bordas pra destacar o meio da arena
      const g = ctx.createRadialGradient(R.cx, R.cy, Math.min(R.w, R.h) * 0.42, R.cx, R.cy, Math.max(R.w, R.h) * 0.72);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.34)");
      ctx.fillStyle = g; ctx.fillRect(R.x0, R.y0, R.w, R.h);
    },
    borda(ctx, d, R, id) { const t = porId[id]; if (t && t.borda) t.borda(ctx, d, R, t.pal); },
    fundo(ctx, id) {  // ceu fora da arena, atras do HUD e das fichas
      const t = porId[id]; if (!t) return;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, css(cmul(t.pal.bg, 1.7))); g.addColorStop(0.5, css(t.pal.bg)); g.addColorStop(1, css(cmul(t.pal.bg, 0.72)));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    },
  };
})();
if (typeof window !== "undefined") window.BB_ARENAS = BB_ARENAS;
