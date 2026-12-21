// ===== arenas tematicas: fundo discreto desenhado no canvas, pre-renderizado =====
// Versao simples (pedido da usuaria em 2026-12-21: as anteriores distraiam):
// cada tema e so um gradiente escuro + uma ou duas silhuetas apagadas nas
// bordas. Sem brilho forte, sem detalhe fino, sem animacao: fundo e cenario,
// a luta e a protagonista. Bolinhas, projeteis, numeros e HUD sempre vencem.
// Cada personagem tem uma arena "da casa"; no automatico a seed sorteia um
// dos lutadores (chefe: espaco). Criado nao tem casa: vale a classica.
// Tudo aqui e so desenho: nao consome sorteio nem muda equilibrio/modos.
const BB_ARENAS = (() => {
  const TAU2 = Math.PI * 2;
  function grad(ctx, R, top, bot) {
    const g = ctx.createLinearGradient(0, R.y0, 0, R.y1);
    g.addColorStop(0, css(top)); g.addColorStop(1, css(bot));
    ctx.fillStyle = g; ctx.fillRect(R.x0, R.y0, R.w, R.h);
  }
  function blob(ctx, x, y, r, col, a) {  // mancha bem suave
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, css([...col, Math.round(255 * a)])); g.addColorStop(1, css([...col, 0]));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU2); ctx.fill();
  }
  function pontos(ctx, d, R, rng, n, col, rMax, aMax) {
    for (let i = 0; i < n; i++) {
      const x = rng.uniform(R.x0 + 16, R.x1 - 16), y = rng.uniform(R.y0 + 16, R.y1 - 16), r = rng.uniform(1, rMax);
      ctx.globalAlpha = rng.uniform(aMax * 0.4, aMax); d.ellipse([x - r, y - r, x + r, y + r], col);
    }
    ctx.globalAlpha = 1;
  }
  function skyline(d, R, rng, baseY, hMin, hMax, col) {  // predios: so silhueta, sem janela
    let x = R.x0 - 10;
    while (x < R.x1 + 10) {
      const w = rng.uniform(80, 150), h = rng.uniform(hMin, hMax);
      d.rect([x, baseY - h, x + w, baseY], col);
      x += w + rng.uniform(4, 18);
    }
  }
  function morcego(d, cx, cy, s, col) {
    for (const k of [-1, 1]) {
      const asa = [[0, -0.12], [0.4, -0.42], [0.72, -0.18], [1, -0.34], [0.82, 0.22], [0.5, 0.02], [0.24, 0.3], [0, 0.28]];
      d.polygon(asa.map(([px, py]) => [cx + k * px * s, cy + py * s]), col);
    }
    d.ellipse([cx - 0.15 * s, cy - 0.3 * s, cx + 0.15 * s, cy + 0.34 * s], col);
  }
  function naipe(ctx, d, tipo, cx, cy, s, col) {
    if (tipo === "ouros") d.polygon([[cx, cy - s], [cx + s * 0.72, cy], [cx, cy + s], [cx - s * 0.72, cy]], col);
    else {  // copas
      ctx.beginPath();
      ctx.moveTo(cx, cy + s);
      ctx.bezierCurveTo(cx - s * 1.15, cy + s * 0.1, cx - s * 0.62, cy - s * 0.95, cx, cy - s * 0.32);
      ctx.bezierCurveTo(cx + s * 0.62, cy - s * 0.95, cx + s * 1.15, cy + s * 0.1, cx, cy + s);
      ctx.fillStyle = css(col); ctx.fill();
    }
  }

  // paletas apagadas: borda e grade sem saturacao, chao escuro em todos
  const TEMAS = [
    { id: "gotham", nome: "Gotham à noite", casa: ["batman", "venom"],
      pal: { border: [120, 108, 74], grid: [34, 42, 60], floor: [16, 20, 32], bg: [8, 10, 18] },
      desenha(ctx, d, R, rng) {
        grad(ctx, R, [22, 28, 44], [13, 17, 27]);
        skyline(d, R, rng, R.y0 + 250, 80, 190, [14, 18, 30]);
        const mx = R.x1 - 180, my = R.y0 + 140;  // lua palida com morcego, bem apagada
        ctx.globalAlpha = 0.16; d.ellipse([mx - 78, my - 78, mx + 78, my + 78], [225, 220, 196]); ctx.globalAlpha = 1;
        ctx.globalAlpha = 0.4; morcego(d, mx, my + 6, 62, [16, 19, 30]); ctx.globalAlpha = 1;
      } },
    { id: "cidade", nome: "Cidade no crepúsculo", casa: ["aranha", "capitao"],
      pal: { border: [128, 92, 70], grid: [52, 40, 48], floor: [28, 22, 32], bg: [18, 13, 24] },
      desenha(ctx, d, R, rng) {
        grad(ctx, R, [56, 36, 50], [26, 19, 34]);
        const sx = R.cx - 210, sy = R.y0 + 150;
        ctx.globalAlpha = 0.2; d.ellipse([sx - 82, sy - 82, sx + 82, sy + 82], [232, 158, 104]); ctx.globalAlpha = 1;
        skyline(d, R, rng, R.y0 + 262, 90, 200, [24, 17, 30]);
      } },
    { id: "cassino", nome: "Cassino roxo", casa: ["gambit"],
      pal: { border: [126, 104, 66], grid: [62, 40, 84], floor: [32, 20, 46], bg: [17, 10, 28] },
      desenha(ctx, d, R) {
        grad(ctx, R, [42, 24, 60], [27, 16, 42]);
        ctx.globalAlpha = 0.1;  // dois naipes apagados nos cantos, so isso
        naipe(ctx, d, "ouros", R.x0 + 110, R.y0 + 190, 56, [210, 170, 110]);
        naipe(ctx, d, "copas", R.x1 - 110, R.y1 - 190, 56, [190, 110, 120]);
        ctx.globalAlpha = 1;
      },
      grade(ctx, d, R, pal) {  // losangos de feltro bem apagados
        ctx.globalAlpha = 0.22;
        for (let x = R.x0 - R.h; x < R.x1 + R.h; x += 150) {
          d.line([[x, R.y0], [x + R.h / 2, R.y1]], pal.grid, 2);
          d.line([[x + R.h / 2, R.y0], [x, R.y1]], pal.grid, 2);
        }
        ctx.globalAlpha = 1;
      } },
    { id: "espaco", nome: "Espaço profundo", casa: ["lanterna", "superman", "thanos_chefe", "darkseid_chefe"],
      pal: { border: [84, 116, 134], grid: [30, 42, 68], floor: [11, 15, 30], bg: [6, 8, 17] },
      desenha(ctx, d, R, rng) {
        grad(ctx, R, [15, 19, 40], [8, 10, 24]);
        blob(ctx, R.x0 + 200, R.y0 + 340, 320, [110, 80, 180], 0.07);
        pontos(ctx, d, R, rng, 80, [225, 235, 250], 2.2, 0.5);
        const px = R.x1 - 210, py = R.y0 + 180;  // planeta apagado no canto
        ctx.globalAlpha = 0.28; d.ellipse([px - 88, py - 88, px + 88, py + 88], [84, 122, 178]); ctx.globalAlpha = 1;
        ctx.save(); ctx.translate(px, py); ctx.rotate(-0.3); ctx.globalAlpha = 0.22;
        d.ellipse([-150, -30, 150, 30], null, [168, 156, 210], 9); ctx.restore(); ctx.globalAlpha = 1;
      } },
    { id: "pantano", nome: "Pântano e floresta", casa: ["kong", "godzilla", "hulk", "wolverine"],
      pal: { border: [86, 118, 82], grid: [30, 54, 38], floor: [15, 30, 22], bg: [8, 17, 12] },
      desenha(ctx, d, R, rng) {
        grad(ctx, R, [22, 44, 32], [13, 27, 20]);
        for (let x = R.x0 + 30; x < R.x1; x += rng.uniform(150, 220)) {  // poucas arvores no topo
          const h = rng.uniform(150, 230);
          d.rect([x - 9, R.y0, x + 9, R.y0 + h], [17, 30, 20]);
          ctx.globalAlpha = 0.85; d.ellipse([x - 72, R.y0 - 46, x + 72, R.y0 + 74], [18, 44, 28]); ctx.globalAlpha = 1;
        }
        for (let i = 0; i < 3; i++) {  // vitorias-regia apagadas
          const x = rng.uniform(R.x0 + 110, R.x1 - 110), y = rng.uniform(R.y0 + 420, R.y1 - 110), r = rng.uniform(36, 54);
          ctx.globalAlpha = 0.22; d.ellipse([x - r, y - r * 0.6, x + r, y + r * 0.6], [52, 116, 70]); ctx.globalAlpha = 1;
        }
      },
      grade() {} },  // pantano sem grade: so o chao escuro
    { id: "laboratorio", nome: "Laboratório tech", casa: ["ferro"],
      pal: { border: [78, 118, 132], grid: [34, 62, 80], floor: [14, 27, 38], bg: [8, 15, 23] },
      desenha(ctx, d, R) {
        grad(ctx, R, [20, 36, 50], [12, 23, 34]);
        ctx.globalAlpha = 0.22;  // tres telas apagadas no topo
        for (let i = 0; i < 3; i++) {
          const x = R.x0 + 52 + i * (R.w - 104) / 3, w = (R.w - 104) / 3 - 30;
          d.rrect([x, R.y0 + 40, x + w, R.y0 + 150], 12, [14, 30, 44], [96, 160, 190], 3);
        }
        d.ellipse([R.cx - 170, R.cy - 170, R.cx + 170, R.cy + 170], null, [120, 190, 220], 6);  // anel do reator, apagado
        ctx.globalAlpha = 1;
      },
      grade(ctx, d, R, pal) {
        ctx.globalAlpha = 0.3;
        for (let gx = R.x0; gx <= R.x1; gx += 180) d.line([[gx, R.y0], [gx, R.y1]], pal.grid, 2);
        for (let gy = R.y0; gy <= R.y1; gy += 180) d.line([[R.x0, gy], [R.x1, gy]], pal.grid, 2);
        ctx.globalAlpha = 1;
      } },
    { id: "castelo", nome: "Castelo sombrio", casa: ["destino", "vampira"],
      pal: { border: [124, 108, 76], grid: [48, 54, 44], floor: [26, 30, 26], bg: [14, 16, 14] },
      desenha(ctx, d, R) {
        grad(ctx, R, [34, 39, 34], [21, 25, 21]);
        d.rect([R.x0, R.y0 + 170, R.x1, R.y0 + 270], [27, 31, 27]);  // muralha simples
        for (const fx of [0.15, 0.85]) {  // duas torres em silhueta
          const tx = R.x0 + R.w * fx;
          d.rect([tx - 62, R.y0 + 70, tx + 62, R.y0 + 280], [31, 36, 31]);
          d.polygon([[tx - 74, R.y0 + 78], [tx, R.y0 - 24], [tx + 74, R.y0 + 78]], [22, 48, 34]);
        }
        ctx.globalAlpha = 0.3;  // dois estandartes apagados
        for (const fx of [0.38, 0.62]) {
          const bx = R.x0 + R.w * fx;
          d.polygon([[bx - 42, R.y0 + 190], [bx + 42, R.y0 + 190], [bx + 42, R.y0 + 350], [bx, R.y0 + 308], [bx - 42, R.y0 + 350]], [34, 96, 62]);
        }
        ctx.globalAlpha = 1;
      },
      grade(ctx, d, R, pal) {
        ctx.globalAlpha = 0.26;
        for (let gx = R.x0; gx <= R.x1; gx += 150) d.line([[gx, R.y0], [gx, R.y1]], pal.grid, 2);
        for (let gy = R.y0; gy <= R.y1; gy += 150) d.line([[R.x0, gy], [R.x1, gy]], pal.grid, 2);
        ctx.globalAlpha = 1;
      } },
    { id: "gelo", nome: "Reino de gelo", casa: ["thor", "loki"],
      pal: { border: [110, 140, 156], grid: [50, 76, 98], floor: [21, 37, 52], bg: [11, 20, 32] },
      desenha(ctx, d, R, rng) {
        grad(ctx, R, [30, 52, 76], [17, 31, 48]);
        ctx.beginPath(); ctx.moveTo(R.x0 - 40, R.y0 + 150);  // uma faixa de aurora, bem apagada
        for (let i = 0; i <= 8; i++) ctx.lineTo(R.x0 - 40 + (R.w + 80) * i / 8, R.y0 + 110 + sin(i * 1.25) * 36);
        for (let i = 8; i >= 0; i--) ctx.lineTo(R.x0 - 40 + (R.w + 80) * i / 8, R.y0 + 196 + sin(i * 1.25) * 36);
        ctx.closePath(); ctx.globalAlpha = 0.1; ctx.fillStyle = css([110, 220, 180]); ctx.fill(); ctx.globalAlpha = 1;
        pontos(ctx, d, R, rng, 44, [232, 244, 252], 2, 0.45);
        const base = R.y0 + 330;  // montanhas em silhueta
        for (let i = 0; i < 4; i++) {
          const mx = R.x0 + i * R.w / 3 + rng.uniform(-24, 24), mw = rng.uniform(280, 380), mh = rng.uniform(150, 230);
          d.polygon([[mx - mw / 2, base], [mx, base - mh], [mx + mw / 2, base]], [27, 47, 68]);
        }
      },
      grade(ctx, d, R, pal) {
        ctx.globalAlpha = 0.24;
        for (let gx = R.x0; gx <= R.x1; gx += 180) d.line([[gx, R.y0], [gx, R.y1]], pal.grid, 2);
        for (let gy = R.y0; gy <= R.y1; gy += 180) d.line([[R.x0, gy], [R.x1, gy]], pal.grid, 2);
        ctx.globalAlpha = 1;
      } },
    { id: "vulcao", nome: "Vulcão de Apokolips", casa: ["darkseid", "caveira"],
      pal: { border: [132, 88, 62], grid: [68, 42, 34], floor: [32, 19, 17], bg: [18, 10, 9] },
      desenha(ctx, d, R, rng) {
        grad(ctx, R, [50, 28, 24], [28, 16, 14]);
        const vx = R.cx, vy = R.y0 + 300;  // vulcao em silhueta, cratera apagada
        d.polygon([[vx - 300, vy], [vx - 84, R.y0 + 112], [vx + 84, R.y0 + 112], [vx + 300, vy]], [42, 28, 25]);
        ctx.globalAlpha = 0.5; d.ellipse([vx - 88, R.y0 + 92, vx + 88, R.y0 + 134], [196, 102, 52]); ctx.globalAlpha = 1;
        for (let i = 0; i < 3; i++) {  // tres fendas apagadas no piso
          let x = rng.uniform(R.x0 + 90, R.x1 - 90), y = rng.uniform(R.y0 + 430, R.y1 - 130), a = rng.uniform(0, TAU2);
          const pts = [[x, y]];
          for (let s = 0; s < 5; s++) { a += rng.uniform(-0.6, 0.6); x += cos(a) * rng.uniform(34, 66); y += sin(a) * rng.uniform(34, 66); pts.push([x, y]); }
          ctx.globalAlpha = 0.32; d.line(pts, [210, 110, 58], 5); ctx.globalAlpha = 1;
        }
        pontos(ctx, d, R, rng, 18, [226, 156, 96], 2.4, 0.4);  // poucas brasas
      },
      grade(ctx, d, R, pal) {
        ctx.globalAlpha = 0.24;
        for (let gx = R.x0; gx <= R.x1; gx += 180) d.line([[gx, R.y0], [gx, R.y1]], pal.grid, 2);
        for (let gy = R.y0; gy <= R.y1; gy += 180) d.line([[R.x0, gy], [R.x1, gy]], pal.grid, 2);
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
    // pinta o interior da arena (chao + silhuetas + grade apagada)
    pintar(ctx, d, R, id, seed) {
      const t = porId[id]; if (!t) return;
      const rng = new Rng("arena-" + id + "-" + seed);
      t.desenha(ctx, d, R, rng);
      if (t.grade) t.grade(ctx, d, R, t.pal);
      else {
        ctx.globalAlpha = 0.34;
        for (let gx = R.x0; gx <= R.x1; gx += 90) d.line([[gx, R.y0], [gx, R.y1]], t.pal.grid, 2);
        for (let gy = R.y0; gy <= R.y1; gy += 90) d.line([[R.x0, gy], [R.x1, gy]], t.pal.grid, 2);
        ctx.globalAlpha = 1;
      }
      const g = ctx.createRadialGradient(R.cx, R.cy, Math.min(R.w, R.h) * 0.46, R.cx, R.cy, Math.max(R.w, R.h) * 0.74);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.18)");
      ctx.fillStyle = g; ctx.fillRect(R.x0, R.y0, R.w, R.h);
    },
    borda() {},  // sem enfeite na moldura: a borda e so a parede
    fundo(ctx, id) {  // ceu fora da arena, atras do HUD e das fichas
      const t = porId[id]; if (!t) return;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, css(cmul(t.pal.bg, 1.5))); g.addColorStop(0.5, css(t.pal.bg)); g.addColorStop(1, css(cmul(t.pal.bg, 0.75)));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    },
  };
})();
if (typeof window !== "undefined") window.BB_ARENAS = BB_ARENAS;
