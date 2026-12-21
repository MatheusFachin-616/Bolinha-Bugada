// ===== MODO CHEFE 3 contra 1: THANOS CHEFE =====
// Personagem exclusivo do modo chefe (nao entra nos seletores normais nem no
// torneio): gigante, roxo, olhos de energia, capacete e manopla dourada com
// as joias. Vida/raio/dano escalados ficam em BB_CHEFE (o motor le na hora de
// montar a luta). Golpes pensados p/ 3 alvos: orbe que explode em area
// girando o alvo, raio em cadeia nos tres, invocacao de chitauris e a ULT
// Estalo Infinito (onda que atinge o time todo). Passiva Tita Louco:
// resistencia a lentidao/congelamento/empurrao (motor) + furia abaixo de 35%.
"use strict";
const BB_CHEFE = {
  id: "thanos_chefe",
  hp: 745,        // vida do chefe (heroi normal tem 200)
  raio: 132,      // gigante: maior que o "grande" do elenco (96)
  dano: 1.34,      // multiplicador de dano do chefe (alem do ajuste do modo 4)
};
// Darkseid virou chefe em 21/12 (saiu do elenco normal; o personagem
// continua em chars.js p/ criador/ranking/salvos antigos nao quebrarem)
const BB_CHEFES = {
  thanos_chefe: BB_CHEFE,
  darkseid_chefe: { id: "darkseid_chefe", hp: 930, raio: 130, dano: 1.22 },
};

(() => {
  const COLOR = [196, 132, 255], ULT_COL = [255, 205, 70];
  const ROXO = [168, 108, 205], ROXO_D = [112, 62, 155], ROXO_DD = [74, 38, 108];
  const OURO = [245, 190, 60], OURO_D = [190, 135, 28];
  const JOIAS = [[255, 60, 60], [255, 150, 40], [255, 225, 70], [60, 225, 120], [80, 175, 255], [195, 110, 255]];
  const ORBE_DANO = 10.5, ORBE_AREA = 6, ORBE_RAIO = 140;
  const CADEIA_DANO = 9, ESPECIAL_CD = 8.0, SOCO = 10, ESTALO_DANO = 19;

  // ---------- visual (padrao do elenco: bolinha com rosto, olhos grandes) ----------
  function thanos_face(furioso) {
    return (d, P, q) => {
      const b = (x0, y0, x1, y1) => [...P(x0, y0), ...P(x1, y1)];
      // capacete dourado: domo + abas laterais
      d.chord(b(-66, -90, 66, 6), 180, 360, OURO);
      d.chord(b(-66, -90, 66, 6), 180, 360, null);
      for (const sx of [-1, 1]) {
        d.polygon([P(sx * 64, -34), P(sx * 44, -40), P(sx * 46, 34), P(sx * 62, 46)], OURO);
        d.polygon([P(sx * 58, -30), P(sx * 48, -34), P(sx * 50, 30), P(sx * 58, 38)], OURO_D);
      }
      // rosto roxo + queixo enorme com sulcos verticais (marca do Thanos)
      d.ellipse(b(-44, -48, 44, 58), ROXO);
      // faixa do capacete sobre a testa (desenhada depois do rosto p/ aparecer)
      d.polygon([P(-45, -50), P(45, -50), P(39, -34), P(-39, -34)], OURO);
      d.polygon([P(-45, -50), P(45, -50), P(42, -42), P(-42, -42)], OURO_D);
      d.polygon([P(-11, -50), P(11, -50), P(0, -32)], OURO_D);
      d.polygon([P(-36, 22), P(36, 22), P(28, 58), P(-28, 58)], ROXO);
      for (const kx of [-21, -10.5, 0, 10.5, 21]) d.line([P(kx, 34), P(kx * 0.85, 56)], ROXO_DD, Lq(q, 3.2));
      d.line([P(-30, 32), P(30, 32)], ROXO_D, Lq(q, 3));
      // sobrancelha pesada + olhos de energia brilhando
      for (const sx of [-1, 1]) {
        d.polygon([P(sx * 38, -26), P(sx * 6, -15), P(sx * 6, -7), P(sx * 36, -13)], ROXO_DD);
        const olho = furioso ? [255, 120, 90] : [150, 235, 255];
        d.ellipse(b(sx * 21 - 9, -14, sx * 21 + 9, 0), olho);
        d.ellipse(b(sx * 21 - 4.5, -11, sx * 21 + 4.5, -2), [255, 255, 255]);
        d.line([P(sx * 38, 12), P(sx * 28, 28)], ROXO_D, Lq(q, 3.5));
      }
      // nariz largo + boca cerrada com dentes
      d.polygon([P(-8, -4), P(8, -4), P(12, 16), P(-12, 16)], ROXO_D);
      d.rrect(b(-20, 18, 20, 31), Lq(q, 5), [52, 20, 66]);
      for (const kx of [-12, -4, 4, 12]) d.line([P(kx, 19), P(kx, 30)], [240, 238, 230], Lq(q, 3));
      d.line([P(-20, 24.5), P(20, 24.5)], [240, 238, 230], Lq(q, 2.5));
      // peitoral da armadura na base
      d.polygon([P(-52, 52), P(52, 52), P(40, 78), P(-40, 78)], [46, 52, 92]);
      d.polygon([P(-52, 52), P(52, 52), P(46, 62), P(-46, 62)], OURO_D);
      // manopla dourada no canto inferior direito, com as 6 joias
      const [gx, gy] = P(40, 40), gr = 21 * q;
      d.ellipse([gx - gr, gy - gr, gx + gr, gy + gr], OURO, OURO_D, Lq(q, 3));
      for (let j = 0; j < 4; j++) {
        const a = -0.5 - j * 0.42, fx = gx + cos(a) * gr * 0.78, fy = gy + sin(a) * gr * 0.78;
        d.ellipse([fx - 5.5 * q, fy - 5.5 * q, fx + 5.5 * q, fy + 5.5 * q], OURO, OURO_D, Lq(q, 2));
        d.ellipse([fx - 3 * q, fy - 3 * q, fx + 3 * q, fy + 3 * q], JOIAS[j]);
      }
      d.ellipse([gx - 6 * q, gy - 2 * q, gx + 6 * q, gy + 10 * q], JOIAS[4], [255, 255, 255], Lq(q, 1.6));
      d.ellipse([gx - 16 * q, gy + 6 * q, gx - 8 * q, gy + 14 * q], JOIAS[5]);
      if (furioso) for (const pts of [[P(-56, -18), P(-46, 2), P(-52, 22)], [P(54, -26), P(44, -6), P(50, 14)], [P(-24, 56), P(-14, 66)]]) {
        d.line(pts, [210, 130, 255], Lq(q, 4)); d.line(pts, [245, 225, 255], Lq(q, 1.6));
      }
    };
  }
  function ombreiras(d, P, q) {  // atras do corpo: ombreiras douradas da armadura
    for (const sx of [-1, 1]) {
      d.polygon([P(sx * 40, -8), P(sx * 82, -34), P(sx * 88, 6), P(sx * 58, 34), P(sx * 42, 22)], OURO, OURO_D, 2);
      d.polygon([P(sx * 52, -16), P(sx * 80, -30), P(sx * 82, -4), P(sx * 56, 8)], OURO_D);
    }
  }
  const BALL = {}, MINION = {};
  const spriteOf = (me, ang) => {
    const k = pmod(round(ang / TAU * 24), 24), r = me.base_r || BB_CHEFE.raio;
    const furioso = !!(me.god || (me.st && me.st.furioso));
    const chave = r + "|" + k + "|" + (furioso ? 1 : 0);
    return spriteCache(BALL, chave, () =>
      make_face_ball([[186, 128, 225], [104, 58, 150]], [255, 215, 110], furioso ? [255, 110, 80] : [170, 110, 255],
        thanos_face(furioso), dirAng(k), r, false, ombreiras));
  };
  const minionSpr = ang => {
    const k = pmod(round(ang / TAU * 24), 24);
    return spriteCache(MINION, k, () => make_face_ball([[96, 92, 110], [52, 50, 66]], [190, 130, 255], [170, 110, 255], (d, P, q) => {
      const b = (x0, y0, x1, y1) => [...P(x0, y0), ...P(x1, y1)];
      d.ellipse(b(-40, -46, 40, 52), [122, 116, 134]);
      d.polygon([P(-40, -30), P(40, -30), P(30, -48), P(-30, -48)], OURO_D);
      for (const sx of [-1, 1]) {
        d.polygon([P(sx * 34, -22), P(sx * 7, -12), P(sx * 7, -5), P(sx * 32, -10)], [30, 28, 40]);
        d.ellipse(b(sx * 20 - 6, -12, sx * 20 + 6, 0), [255, 205, 80]);
      }
      d.rrect(b(-24, 16, 24, 42), Lq(q, 7), [66, 16, 30]);
      for (let i = 0; i < 5; i++) { const x0 = -22 + i * 9; d.polygon([P(x0, 17), P(x0 + 8, 17), P(x0 + 4, 29)], [240, 238, 228]); }
    }, dirAng(k), 38));
  };

  const herois = (E, me) => E.balls.filter(u => !u.dead && u.hp > 0 && E.groupOf(u.team) !== E.groupOf(me.team));
  function raioQuebrado(E, p1, p2) {  // polilinha em zigue-zague p/ o raio em cadeia
    const pts = [p1], n = 5;
    for (let i = 1; i < n; i++) {
      const t = i / n, x = p1[0] + (p2[0] - p1[0]) * t, y = p1[1] + (p2[1] - p1[1]) * t;
      const dx = p2[0] - p1[0], dy = p2[1] - p1[1], L = hypot(dx, dy) || 1, off = E.rng.uniform(-26, 26);
      pts.push([x - dy / L * off, y + dx / L * off]);
    }
    pts.push(p2); return pts;
  }

  const C = {
    NAME: "THANOS CHEFE", SIZE: "grande", COLOR, ULT_COL, BODY: [140, 88, 190],
    BOOM_COLS: [[255, 215, 110], [210, 150, 255], [255, 255, 255]],
    SHARDS: [[186, 128, 225], [104, 58, 150], [245, 190, 60], [255, 255, 255]],
    THEME: [[196, 132, 255], [44, 28, 66], [24, 15, 40], [17, 10, 29]],
    FICHA: ["Orbe da Manopla · 2s", "Raio em Cadeia / Chitauris · 8s", "Passiva: Titã Louco", "ULT: Estalo Infinito"],
    ULT_NAME: "ESTALO INFINITO",
    sprite(E, me, ang) { return spriteOf(me, ang); },
    setup(E, me) {
      me.st = { rot: 0, proxEspecial: 6.0 * E.FPS, vezCadeia: true, ult: null, raios: [], onda: null, furioso: false };
      E.SHOT_KINDS.orbe_chefe = {
        draw: (E, s, ctx, dr) => {
          s.trail.forEach(([tx, ty], j) => { const rr = s.r * (0.35 + j * 0.14); dr.ellipse([tx - rr, ty - rr, tx + rr, ty + rr], [170, 110, 255, 120]); });
          paste_c(ctx, orb(s.r, [196, 132, 255], [255, 205, 70]), s.x, s.y);
        },
        hit: (E, s, u, dd) => {
          if (u.main && dd) E.float_text(u, `-${round(dd)}`, [225, 190, 255]);
          E.rings.push([s.x, s.y, 20, ORBE_RAIO / 9, 13, [196, 132, 255]]);
          E.burst(s.x, s.y, 30, [196, 132, 255], 4, 14, 18); E.burst(s.x, s.y, 12, [255, 215, 110], 3, 10, 14);
          for (const o of E.enemies(s.team)) {
            if (o === u || hypot(o.x - s.x, o.y - s.y) > ORBE_RAIO + o.r * 0.5) continue;
            const d2 = E.damage(o, ORBE_AREA, o.x, o.y, [196, 132, 255], ["path", s.path || [], COLOR]);
            if (o.main && d2) E.float_text(o, `-${round(d2)}`, [225, 190, 255]);
          }
        },
      };
    },
    basic(E, me, ox, oy, mult = 1.0) {
      // gira o alvo a cada orbe: nao foca um heroi so ate apagar
      ox = ox ?? me.x; oy = oy ?? me.y;
      const alvos = herois(E, me); if (!alvos.length) return;
      const tg = alvos[me.st.rot % alvos.length]; me.st.rot += 1;
      const ang = atan2(tg.y - oy, tg.x - ox);
      E.shots.push({
        x: ox + cos(ang) * (me.r + 8), y: oy + sin(ang) * (me.r + 8),
        vx: cos(ang) * 24, vy: sin(ang) * 24, team: me.team,
        col: [196, 132, 255], glow: [255, 205, 70], dmg: ORBE_DANO * mult, r: 17,
        trail: [], trail_n: 7, home: 0.035, kind: "orbe_chefe", tipo: "magia",
      });
      E.ev("spell", ox);
    },
    contact(E, me, foe, nx, ny, mx, my) {
      if (me.hitcd) return; me.hitcd = 18;
      const dd = E.damage(foe, SOCO, mx, my, [225, 190, 255], ["path", E.histOf(me), COLOR]);
      if (dd) E.float_text(foe, `-${round(dd)}`, [225, 190, 255]);
      if (!foe.frozen) { foe.vx += nx * 20; foe.vy += ny * 20; }
      E.rings.push([mx, my, 26, 15, 14, [196, 132, 255]]); E.shake = max(E.shake, 10);
      E.ev("punch", mx); E.add_crater(mx, my, 42);
    },
    damage_in: (E, me, dmg) => dmg * 0.95,  // pele de tita
    damage_out: (E, me, dmg) => me.st.furioso ? dmg * 1.18 : dmg,
    ult_start(E, me) {
      me.st.ult = { t: 0 };
      E.ev("charge", me.x); E.ev("god", me.x);
      E.rings.push([me.x, me.y, me.r + 90, -6, 22, ULT_COL]);
    },
    ult_active: (E, me) => me.st.ult !== null,
    busy: (E, me) => me.st.ult !== null,
    update(E, me) {
      const st = me.st, f = E.f, alvos = herois(E, me);
      // furia do chefe abaixo de 35% de vida
      if (!st.furioso && me.hp > 0 && me.hp < me.maxhp * 0.35) {
        st.furioso = true;
        E.burst(me.x, me.y, 70, [255, 120, 90], 4, 18, 26); E.burst(me.x, me.y, 40, COLOR, 4, 15, 22);
        E.rings.push([me.x, me.y, me.r, 24, 22, [255, 120, 90]]);
        E.shake = max(E.shake, 18); E.flash_a = max(E.flash_a, 0.25); E.ev("roar_s", me.x);
      }
      if (st.furioso && E.rng.random() < 0.6)
        E.parts.push([me.x + E.rng.uniform(-me.r, me.r), me.y + E.rng.uniform(-me.r, me.r) * 0.6, 0, -2.6, 13, [255, 130, 90]]);
      // mira variando: avanca p/ o centro do time, nao persegue um so
      if (alvos.length && !me.frozen && !st.ult) {
        const cx = alvos.reduce((s, u) => s + u.x, 0) / alvos.length;
        const cy = alvos.reduce((s, u) => s + u.y, 0) / alvos.length;
        const dx = cx - me.x, dy = cy - me.y, dist = hypot(dx, dy) || 1;
        if (dist > 430) { me.vx += dx / dist * 0.07; me.vy += dy / dist * 0.07; }
      }
      // especial alternado: raio em cadeia nos tres <-> invocar chitauris
      if (f >= st.proxEspecial && !me.frozen && !st.ult && E.end_f === null) {
        st.proxEspecial += ESPECIAL_CD * E.FPS;
        if (st.vezCadeia && alvos.length) {
          const ordem = alvos.slice().sort((a, b) => hypot(a.x - me.x, a.y - me.y) - hypot(b.x - me.x, b.y - me.y));
          let de = [me.x, me.y];
          ordem.forEach((u, j) => {
            st.raios.push({ pts: raioQuebrado(E, de, [u.x, u.y]), ttl: 13 });
            de = [u.x, u.y];
            if (E.try_dodge(u, "beam")) return;
            const dd = E.damage(u, CADEIA_DANO * [1, 0.85, 0.7][j], u.x, u.y, [150, 235, 255],
              ["line", [me.x, me.y], [u.x, u.y], [150, 235, 255], f]);
            if (dd) E.float_text(u, `-${round(dd)}`, [170, 240, 255]);
            E.burst(u.x, u.y, 22, [150, 235, 255], 3, 12, 15);
          });
          E.shake = max(E.shake, 12); E.ev("zap", me.x);
        } else {
          const vivos = E.bots.filter(u => !u.dead && u.team === me.team && u.kind === "chitauri").length;
          for (let k = 0; k < 2 && vivos + k < 4; k++) {
            const a = E.rng.uniform(0, 6.28);
            const u = new E.Unit("CHITAURI", [96, 92, 110], me.x + cos(a) * (me.r + 66), me.y + sin(a) * (me.r + 66), 38, 24, me.team, false);
            u.x = clamp(u.x, E.AX0 + 39, E.AX1 - 39); u.y = clamp(u.y, E.AY0 + 39, E.AY1 - 39);
            E.launch(u, a, 13); u.kind = "chitauri"; u.expire = f + 14 * E.FPS; u.cool = 24 + k * 18;
            u.ai = { acc: 0.52, vmax: 14, punch: [5, 16], target_nearest: true, glow: COLOR };
            u.spr = minionSpr; E.bots.push(u);
            E.burst(u.x, u.y, 26, COLOR, 3, 12, 16); E.rings.push([u.x, u.y, 40, 12, 14, COLOR]);
          }
          E.ev("summon", me.x);
        }
        st.vezCadeia = !st.vezCadeia;
      }
      // ULT Estalo Infinito: carrega 0,8s e solta a onda no time todo
      if (st.ult) {
        st.ult.t += 1; me.vx *= 0.9; me.vy *= 0.9;
        if (st.ult.t % 4 === 0) E.rings.push([me.x, me.y, me.r + 70, -5, 12, ULT_COL]);
        for (let j = 0; j < 3; j++) {
          const a = E.rng.uniform(0, 6.28);
          E.parts.push([me.x + cos(a) * (me.r + 40), me.y + sin(a) * (me.r + 40), -cos(a) * 5, -sin(a) * 5, 10, E.rng.choice(JOIAS)]);
        }
        if (st.ult.t >= 24 && E.end_f === null) {
          st.ult = null; st.onda = { r: me.r, ttl: 20 };
          E.shake = max(E.shake, 28); E.flash_a = max(E.flash_a, 0.4);
          E.ev("clap", me.x); E.ev("explode", me.x);
          E.burst(me.x, me.y, 90, ULT_COL, 5, 20, 26); E.burst(me.x, me.y, 50, COLOR, 4, 16, 22);
          for (const u of E.enemies(me.team)) {
            const dx = u.x - me.x, dy = u.y - me.y, dist = hypot(dx, dy) || 1;
            if (u.main && E.try_dodge(u, "beam")) continue;
            const dd = E.damage(u, u.main ? ESTALO_DANO : 34, u.x, u.y, ULT_COL,
              ["line", [me.x, me.y], [u.x, u.y], ULT_COL, f]);
            if (u.main && dd) E.float_text(u, `-${round(dd)}`, [255, 225, 140]);
            if (!u.frozen) { u.vx += dx / dist * 24; u.vy += dy / dist * 24; }
            if (u.main) u.slow = max(u.slow, 45);
          }
        } else if (E.end_f !== null) st.ult = null;
      }
      if (st.onda) { st.onda.r += 46; if (--st.onda.ttl <= 0) st.onda = null; }
      filterIn(st.raios, r => --r.ttl > 0);
    },
    draw_under(E, me, ctx, dr) {
      const st = me.st;
      if (st.ult) {  // telegrafo do estalo: anel dourado fechando
        const k = st.ult.t / 24, rr = me.r + 90 - 60 * k;
        dr.ellipse([me.x - rr, me.y - rr, me.x + rr, me.y + rr], null, ULT_COL, 7);
        dr.ellipse([me.x - rr, me.y - rr, me.x + rr, me.y + rr], [255, 205, 70, 26 + 60 * k]);
      }
      if (st.onda) {
        dr.ellipse([me.x - st.onda.r, me.y - st.onda.r, me.x + st.onda.r, me.y + st.onda.r], null, ULT_COL, 16);
        dr.ellipse([me.x - st.onda.r * 0.82, me.y - st.onda.r * 0.82, me.x + st.onda.r * 0.82, me.y + st.onda.r * 0.82], null, COLOR, 9);
      }
    },
    draw_top(E, me, ctx, dr) {
      for (const r of me.st.raios) {
        dr.line(r.pts, [70, 160, 220], 15, "round");
        dr.line(r.pts, [150, 235, 255], 8, "round");
        dr.line(r.pts, [255, 255, 255], 3, "round");
      }
    },
    overlay(E, me, ctx, dr, bx, by) {
      if (!me.st.furioso && !me.st.ult) return;
      const ex = me.r / 3, ey = -me.r * 0.13;
      for (const sx of [-1, 1])
        dr.ellipse([bx + sx * ex - 17, by + ey - 17, bx + sx * ex + 17, by + ey + 17],
          me.st.furioso ? [255, 110, 80, 150] : [150, 235, 255, 150]);
    },
    end(E, me) { me.st.ult = null; me.st.raios = []; me.st.onda = null; },
    celebrate(E, me, ph) {
      if (ph % 16 === 4 && ph <= 110) {
        const r = E.rng, x = r.uniform(140, E.W - 140), y = r.uniform(E.AY0 + 60, E.AY1 - 240);
        E.burst(x, y, 46, r.choice([ULT_COL, COLOR, [255, 255, 255]]), 4, 16, 26);
        E.rings.push([x, y, 12, 15, 18, r.choice(JOIAS)]); E.ev("firework", x);
      }
    },
    draw_win: raysWin(COLOR),
  };
  C.warm = () => { for (let k = 0; k < 24; k++) minionSpr(k * TAU / 24); };
  CHARS[BB_CHEFE.id] = C;
})();

// ===== DARKSEID CHEFE: reaproveita os golpes do Darkseid (chars.js) em
// escala de chefe — Raio Omega em zigue-zague girando o alvo, Parademonios
// e ULT Sancao Omega. Vida/raio/dano em BB_CHEFES.darkseid_chefe.
(() => {
  const base = CHARS.darkseid;
  if (!base) return;
  const C = {
    ...base,
    NAME: "DARKSEID CHEFE",
    FICHA: ["Raio Ômega · 2s", "Parademônios · 8s", "Passiva: Puro Aço", "ULT: Sanção Ômega"],
    basic(E, me, ox, oy, mult = 1.0) {
      // gira o alvo entre os tres herois, igual ao orbe do Thanos
      ox = ox ?? me.x; oy = oy ?? me.y;
      const alvos = E.balls.filter(u => !u.dead && u.hp > 0 && E.groupOf(u.team) !== E.groupOf(me.team));
      if (!alvos.length) return;
      me.st.rot = (me.st.rot || 0) + 1;
      // dois raios por vez, em herois diferentes (chefe contra tres)
      for (let j = 0; j < 2; j++) {
        const tg = alvos[(me.st.rot + j) % alvos.length];
        const ang = atan2(tg.y - oy, tg.x - ox);
        const desvio = E.rng.random() < 0.5 ? -0.55 : 0.55;
        E.shots.push({ x: ox + cos(ang) * (me.r + 6), y: oy + sin(ang) * (me.r + 6),
          vx: cos(ang + desvio) * 21, vy: sin(ang + desvio) * 21,
          team: me.team, col: [255, 90, 70], glow: [170, 30, 25], dmg: 9 * mult, r: 15,
          trail: [], trail_n: 12, home: 0.085, kind: "omega", tipo: "raio" });
      }
      E.ev("zap", ox);
    },
  };
  CHARS.darkseid_chefe = C;
})();
