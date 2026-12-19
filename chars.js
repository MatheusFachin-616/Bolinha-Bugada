// ===== personagens (porta de chars/*.py) =====
const CHARS = {};
const comum = {
  furia_incontrolavel(E, me, regen = 0.8, berserk_hp = 0.4) {
    if (me.hp <= 0) return; const rnd = E.rng;
    me.hp = min(me.maxhp, me.hp + regen / E.FPS);
    if (E.f % 20 === 0 && me.hp < me.maxhp) E.parts.push([me.x + rnd.uniform(-me.r * 0.6, me.r * 0.6), me.y + rnd.uniform(-me.r * 0.3, me.r * 0.5), 0, -2.2, 14, [120, 255, 140]]);
    if (me.hp < berserk_hp * me.maxhp) {
      if (!me.st.berserk) { me.st.berserk = true; E.texts.push([me.x, me.y - me.r - 60, "FÚRIA INCONTROLÁVEL!", [255, 90, 70], 44]); E.burst(me.x, me.y, 30, [255, 70, 50], 3, 12, 20); E.ev("roar_s", me.x); }
      if (rnd.random() < 0.45) E.parts.push([me.x + rnd.uniform(-me.r, me.r), me.y + rnd.uniform(-me.r, me.r) * 0.6, rnd.uniform(-1, 1), -3, 12, [255, rnd.randint(40, 110), 40]]);
    }
  },
  furia_mult: (me, extra = 0.5) => 1 + extra * (1 - max(0, me.hp) / me.maxhp),
  airborne: (E, u, h = 40) => (E.hook(u, "air") || 0) > h,
};
const spriteCache = (store, key, make) => store[key] || (store[key] = make());
const dirAng = k => k * TAU / 24;
function raysWin(COLOR) {  // raios de luz girando atras do vencedor
  return (E, me, ctx, dr, wx, wy, ph2) => {
    const rk = min(1, ph2 / 10), rc = COLOR.map(v => v * 0.22 * rk);
    for (let j = 0; j < 16; j++) { const a0 = j * TAU / 16 + ph2 * 0.015, a1 = a0 + PI / 16; dr.polygon([[wx, wy], [wx + cos(a0) * 1500, wy + sin(a0) * 1500], [wx + cos(a1) * 1500, wy + sin(a1) * 1500]], rc); }
  };
}
function godAuraDraw(ctx, x, y, R_, col) {
  const g = ctx.createRadialGradient(x, y, R_ * 0.6, x, y, R_ + 50); g.addColorStop(0, css([...col, 150])); g.addColorStop(0.55, css([...col, 110])); g.addColorStop(1, css([...col, 0]));
  ctx.fillStyle = g; circlePath(ctx, x, y, R_ + 50); ctx.fill();
}

// ---------------- HOMEM DE FERRO ----------------
(() => {
  const ARC = [120, 230, 255], COLOR = [230, 60, 60];
  const NANO_HITS = 3, NANO_TIME = 3.0, BOLT_DMG = 6, BEAM_DMG = 20, BEAM_CD = 6.0, BEAM_CHARGE = 18;
  const ALLY = {
    igor: ["IGOR", 46, STY_IGOR, 40, { acc: 0.55, vmax: 13, punch: [7, 18] }],
    cent: ["CENTURIÃO", 40, STY_CENT, 30, { acc: 0.45, vmax: 12, orbit: 380 }],
    hulk: ["HULKBUSTER", 82, STY_HULK, 60, { acc: 0.4, vmax: 10, punch: [11, 26], dash: true }],
  };
  const BALL = {}, ALLYS = {};
  const ally_spr = kind => ang => spriteCache(ALLYS, kind + pmod(round(ang / TAU * 8), 8), () => make_ball(true, pmod(round(ang / TAU * 8), 8) * TAU / 8, ALLY[kind][1], ALLY[kind][2]));
  const bolt = (E, team, ox, oy, ang, dmg, r = 12) => E.shots.push({ x: ox + cos(ang) * R, y: oy + sin(ang) * R, vx: cos(ang) * 28, vy: sin(ang) * 28, team, col: [255, 240, 180], glow: ARC, dmg, r, trail: [], home: 0, kind: "bolt", tipo: "tiro" });
  const C = {
    NAME: "HOMEM DE FERRO", SIZE: "medio", COLOR, BODY: [200, 30, 40], BOOM_COLS: [[255, 220, 120], [255, 255, 255], [240, 190, 60]],
    SHARDS: [[225, 50, 58], [175, 25, 36], [255, 225, 120], [255, 255, 255]], THEME: [[235, 70, 60], [52, 26, 30], [26, 15, 19], [20, 14, 18]],
    FICHA: ["Repulsores · 2s", "Feixe forte · 6s", "Passiva: Nanotecnologia", "ULT: Protocolo Legião"], ULT_NAME: "PROTOCOLO LEGIÃO",
    sprite: (E, me, ang) => { const k = E.qa(ang); return spriteCache(BALL, k, () => make_ball(true, dirAng(k), me.base_r)); },
    setup(E, me) { me.st = { beam: null, next_beam: 5.0 * E.FPS, nano_lvl: 0, nano_fx: [] }; E.SHOT_KINDS.bolt = { draw: (E, s, ctx) => draw_bolt(ctx, s.x, s.y, atan2(s.vy, s.vx)) }; },
    basic(E, me, ox, oy, mult = 1.0) {
      ox = ox ?? me.x; oy = oy ?? me.y; const tg = E.nearest(me.team, ox, oy); if (!tg) return; const ang = atan2(tg.y - oy, tg.x - ox);
      for (const k of [-1, 1]) bolt(E, me.team, ox, oy, ang + k * 0.07, BOLT_DMG * mult); E.ev("repulsor", ox);
    },
    ult_start(E, me) {
      ["igor", "cent", "hulk"].forEach((kind, j) => {
        const [nm, rr, sty, hp, ai] = ALLY[kind]; const a = j * 2.1 + E.rng.uniform(0, 1);
        const u = new E.Unit(nm, sty.body[0], me.x + cos(a) * (me.r + rr + 20), me.y + sin(a) * (me.r + rr + 20), rr, hp, me.team, false);
        u.x = clamp(u.x, E.AX0 + rr, E.AX1 - rr); u.y = clamp(u.y, E.AY0 + rr, E.AY1 - rr);
        u.kind = kind; u.expire = E.f + E.ULT_DUR; u.cool = 20 + j * 8; E.launch(u, a, 12);
        u.ai = Object.assign({}, ai, { label: nm, glow: sty.glow }); u.spr = ally_spr(kind);
        if (kind === "cent") u.ai.shoot = (E, u) => {
          const tg = E.nearest(u.team, u.x, u.y); if (!tg) return 36; const ang = atan2(tg.y - u.y, tg.x - u.x);
          E.shots.push({ x: u.x + cos(ang) * u.r, y: u.y + sin(ang) * u.r, vx: cos(ang) * 28, vy: sin(ang) * 28, team: u.team, col: [255, 240, 180], glow: ARC, dmg: 3, r: 10, trail: [], home: 0, kind: "bolt", tipo: "tiro" });
          E.ev("repulsor", u.x); return 36;
        };
        E.bots.push(u); E.burst(u.x, u.y, 30, sty.glow, 4, 14, 22); E.rings.push([u.x, u.y, rr, 14, 18, [255, 255, 255]]);
      });
      E.ev("armor", me.x);
    },
    ult_active: (E, me) => E.bots.some(u => u.team === me.team && !u.dead && u.ai && u.ai.label),
    interrupt(E, me) { if (me.st.beam !== null) { me.st.beam = null; me.st.next_beam = E.f + BEAM_CD * E.FPS; } },
    tick(E, me) { filterIn(me.st.nano_fx, p_ => (p_[1] *= 0.9) >= me.r * 0.7); },
    draw_top(E, me, ctx, dr) {
      for (const [a_, d_, c_] of me.st.nano_fx) {
        const x_ = me.x + cos(a_) * d_, y_ = me.y + sin(a_) * d_;
        dr.rect([x_ - 6, y_ - 6, x_ + 6, y_ + 6], c_, [20, 10, 10], 2); dr.line([[x_, y_], [x_ + cos(a_) * 22, y_ + sin(a_) * 22]], c_, 3);
      }
      if (me.st.nano_fx.length) for (let k = 0; k < 10; k++) { const an = k * PI / 5 + E.f * 0.05; dr.regPoly(me.x + cos(an) * (me.r + 14), me.y + sin(an) * (me.r + 14), 11, 6, deg(an), [255, 205, 80], [140, 60, 30]); }
    },
    update(E, me) {
      // passiva Nanotecnologia
      const lvl = ((me.maxhp - me.hp) / (me.maxhp * 0.25)) | 0;
      if (lvl > me.st.nano_lvl && me.hp > 0) {
        me.st.nano_lvl = lvl; me.shield = max(me.shield, NANO_HITS); me.shield_until = max(me.shield_until, E.f + ((NANO_TIME * E.FPS) | 0));
        for (let i = 0; i < 36; i++) me.st.nano_fx.push([E.rng.uniform(0, 6.28), E.rng.uniform(140, 260), E.rng.choice([[255, 225, 120], [230, 60, 60], [255, 255, 255]])]);
        E.float_text(me, "NANOTECNOLOGIA!", [255, 215, 100]); E.rings.push([me.x, me.y, me.r + 40, -3, 14, [255, 215, 100]]); E.ev("nano", me.x);
      }
      const st = me.st, foe = E.foe_of(me), f = E.f;
      if (st.beam === null && f >= st.next_beam && !me.frozen) { st.beam = { start: f, hit: false }; E.ev("charge", me.x); }
      const bm = st.beam; if (bm === null) return;
      const age = f - bm.start;
      if (age >= BEAM_CHARGE && bm.a === undefined) { bm.a = atan2(foe.y - me.y, foe.x - me.x); E.ev("beam", me.x); E.float_text(me, "RAIO!", ARC); }
      if (age >= BEAM_CHARGE) {
        const [ex, ey] = E.ray_end(me.x, me.y, bm.a, me.team); bm.end = [ex, ey]; bm.from = [me.x, me.y];
        if (!bm.hit) {
          bm.hit = true; E.scorches.push(E.make_scorch([me.x, me.y], [ex, ey]));
          if (!(E.AX0 + 30 < ex && ex < E.AX1 - 30 && E.AY0 + 30 < ey && ey < E.AY1 - 30)) E.wall_mark(ex, ey, ARC, 16, "raio");
          for (const u of E.enemies(me.team)) {
            if (E.seg_dist(u.x, u.y, [me.x, me.y], [ex, ey]) < u.r + 20) {
              if (u.main && E.try_dodge(u, "beam")) continue;
              const dd = E.damage(u, u.main ? BEAM_DMG : 99, u.x, u.y, ARC, ["line", [me.x, me.y], [ex, ey], ARC, f]);
              if (u.main && dd) E.float_text(u, `-${round(dd)}`, ARC);
            }
          }
        }
        if (E.rng.random() < 0.8) E.burst(ex, ey, 3, ARC, 3, 9, 10);
      }
      if (age >= 30 || me.frozen) { st.beam = null; st.next_beam = f + BEAM_CD * E.FPS; }
    },
    end(E, me) { me.st.beam = null; },
    draw_under(E, me, ctx, dr) {
      const bm = me.st.beam; if (!bm || me.dead) return; const age = E.f - bm.start, foe = E.foe_of(me);
      if (age < BEAM_CHARGE) {
        const rr = 10 + age * 1.6; dr.ellipse([me.x - rr, me.y + me.r - 16 - rr, me.x + rr, me.y + me.r - 16 + rr], null, ARC, 5);
        const aa = atan2(foe.y - me.y, foe.x - me.x); if (((E.f / 2) | 0) % 2) dr.line([[me.x, me.y], [me.x + cos(aa) * 2000, me.y + sin(aa) * 2000]], [60, 110, 140], 3);
      } else if (bm.end) {
        const wdt = (46 * (1 - (age - BEAM_CHARGE) / 14)) | 0;
        dr.line([[me.x, me.y], bm.end], [40, 120, 170], max(1, wdt + 24)); dr.line([[me.x, me.y], bm.end], ARC, max(1, wdt + 8)); dr.line([[me.x, me.y], bm.end], [255, 255, 255], max(4, wdt / 2));
      }
    },
    celebrate(E, me, ph) {
      if (ph % 14 || ph > 100) return; const r = E.rng;
      const fx_ = r.uniform(150, E.W - 150), fy_ = r.uniform(E.AY0 - 120, E.AY0 + 380), cols = [[255, 70, 60], [255, 210, 80], ARC];
      for (let i = 0; i < 60; i++) { const a_ = r.uniform(0, 6.28), v = r.uniform(4, 15); E.parts.push([fx_, fy_, cos(a_) * v, sin(a_) * v, r.randint(22, 34), r.choice(cols)]); }
      E.rings.push([fx_, fy_, 10, 16, 20, r.choice(cols)]); E.ev("firework", fx_);
    },
    draw_win: raysWin(COLOR),
  };
  C.warm = () => { for (const kd in ALLY) for (let k = 0; k < 8; k++) ally_spr(kd)(k * TAU / 8); };
  CHARS.ferro = C;
})();

// ---------------- DOUTOR DESTINO ----------------
(() => {
  const MAGIC = [90, 255, 130], STEEL = [150, 160, 170], GOD_R = 90;
  const SPELL_DMG = 3, SPELL_DMG_G = 4, LIFESTEAL = 0.2, GOD_RESIST = 0.6, GOD_HEAL = 25;
  const BOT_HP = 10, BOT_HP_G = 16, BOT_KAMI = 6, BOT_SHOT = 1, SUMMON_CD = 7.0, MAX_BOTS = 4, MAX_BOTS_G = 6;
  const BALL = {}, GOD = {}, BOT = {};
  const NAME = "DOUTOR DESTINO";
  const bot_spr = ang => { const k = pmod(round(ang / TAU * 24), 24); return spriteCache(BOT, k, () => make_bot(dirAng(k))); };
  function spawn_bot(E, me, a, dist, hp, cool) {
    const u = new E.Unit("DESTINOBÔ", STEEL, me.x + cos(a) * dist, me.y + sin(a) * dist, 30, hp, me.team, false);
    u.x = clamp(u.x, E.AX0 + 31, E.AX1 - 31); u.y = clamp(u.y, E.AY0 + 31, E.AY1 - 31);
    E.launch(u, a, 9); u.cool = cool; u.kind = "doombot";
    u.ai = { target_nearest: true, acc: 0.35, vmax: 10, kamikaze: BOT_KAMI, glow: MAGIC, shoot: (E, u) => {
      const tg = E.foe_of(u); const ang = atan2(tg.y - u.y, tg.x - u.x);
      E.shots.push({ x: u.x + cos(ang) * u.r, y: u.y + sin(ang) * u.r, vx: cos(ang) * 16, vy: sin(ang) * 16, team: u.team, col: [255, 80, 80], glow: [120, 30, 30], dmg: BOT_SHOT, r: 7, trail: [], home: 0, kind: "bot", tipo: "tiro" });
      E.ev("botshot", u.x); return (2.5 * E.FPS) | 0;
    } };
    u.spr = bot_spr; E.bots.push(u); E.burst(u.x, u.y, 18, MAGIC, 3, 9, 18);
  }
  const C = {
    NAME, SIZE: "medio", COLOR: [70, 200, 100], ULT_COL: [255, 210, 80], BODY: [40, 120, 60], BOOM_COLS: [[255, 220, 120], [255, 255, 255], [150, 160, 170]],
    SHARDS: [[55, 150, 80], [32, 100, 52], [225, 230, 236], [255, 255, 255]], THEME: [[70, 210, 110], [24, 50, 34], [13, 24, 17], [12, 18, 15]],
    FICHA: ["Orbes mágicos · 2s", "Destinobôs · 7s", "Passiva: Mestre das Artes Místicas", "ULT: Deus Imperador"], ULT_NAME: "DEUS IMPERADOR", GOD_R,
    sprite(E, me, ang) {
      const k = E.qa(ang);
      if (me.god) return spriteCache(GOD, k, () => make_ball(false, dirAng(k), GOD_R, STY_GOD));
      return spriteCache(BALL, k, () => make_ball(false, dirAng(k), me.base_r));
    },
    setup(E, me) {
      me.st = { next_summon: 4.0 * E.FPS, steal: [] };
      E.SHOT_KINDS.spell = { hit: (E, s, u, dd) => {
        const m = E.balls[s.team]; if (!dd || !m.ch || m.ch.NAME !== NAME || m.dead) return;
        const h_ = E.heal(m, dd * LIFESTEAL); if (h_ > 0) { m.st.steal.push([u.x, u.y, 0, h_]); E.ev("steal", u.x); }
      } };
    },
    tick(E, me) {
      for (const st_ of me.st.steal.slice()) { st_[2] += 1; if (st_[2] >= 12) { me.st.steal.splice(me.st.steal.indexOf(st_), 1); E.burst(me.x, me.y, 5, [120, 255, 150], 2, 6, 10); if (st_[3] >= 1) E.texts.push([me.x, me.y - me.r - 30, `+${round(st_[3])}`, [120, 255, 150], 24]); } }
    },
    draw_top(E, me, ctx, dr) {
      for (const [x0, y0, t_] of me.st.steal) {
        const k_ = t_ / 12, x_ = x0 + (me.x - x0) * k_, y_ = y0 + (me.y - y0) * k_ - sin(k_ * PI) * 60;
        for (let j = 0; j < 4; j++) { const k2 = max(0, k_ - j * 0.06), x2 = x0 + (me.x - x0) * k2, y2 = y0 + (me.y - y0) * k2 - sin(k2 * PI) * 60; dr.ellipse([x2 - 7 + j, y2 - 7 + j, x2 + 7 - j, y2 + 7 - j], [40, 150, 70]); }
        dr.ellipse([x_ - 12, y_ - 12, x_ + 12, y_ + 12], [60, 220, 110]); dr.ellipse([x_ - 6, y_ - 6, x_ + 6, y_ + 6], [220, 255, 230]);
      }
    },
    basic(E, me, ox, oy, mult = 1.0) {
      const g = me.god > 0 && ox === undefined; ox = ox ?? me.x; oy = oy ?? me.y;
      const foe = E.foe_of(me), ang = atan2(foe.y - oy, foe.x - ox), rr_ = mult === 1.0 ? me.r : R;
      for (const k of (g ? [-2, -1, 0, 1, 2] : [-1, 0, 1])) {
        const a2 = ang + k * (g ? 0.24 : 0.3), sp = g ? 17 : 14;
        E.shots.push({ x: ox + cos(a2) * rr_, y: oy + sin(a2) * rr_, vx: cos(a2) * sp, vy: sin(a2) * sp, team: me.team, col: g ? [255, 220, 110] : MAGIC, glow: g ? [150, 110, 20] : [30, 120, 60],
          dmg: (g ? SPELL_DMG_G : SPELL_DMG) * mult, r: g ? 15 : 13, trail: [], home: 0.035, kind: "spell", tipo: "magia" });
      }
      E.ev("spell", ox);
    },
    damage_in: (E, me, dmg) => me.god ? dmg * GOD_RESIST : dmg,
    ult_start(E, me) {
      me.god = E.ULT_DUR; me.r = GOD_R; const hh = E.heal(me, GOD_HEAL); E.float_text(me, `+${hh | 0}`, [255, 210, 80]);
      E.burst(me.x, me.y, 60, [255, 210, 80], 4, 18, 26); E.rings.push([me.x, me.y, GOD_R, 22, 26, [255, 220, 120]]);
      for (let k = 0; k < 3; k++) spawn_bot(E, me, k * 2.1, GOD_R + 40, BOT_HP_G, ((0.8 * E.FPS) | 0) + k * 8);
      E.ev("doom_god", me.x);
    },
    ult_end(E, me) { E.float_text(me, "FIM DO PODER", [255, 210, 80]); E.burst(me.x, me.y, 30, [255, 210, 80], 3, 10, 18); },
    update(E, me) {
      const f = E.f;
      if (me.god) {
        if (!me.frozen && f === E.next_shot - E.FPS) C.basic(E, me);
        if (E.rng.random() < 0.6) E.parts.push([me.x + E.rng.uniform(-GOD_R, GOD_R), me.y + E.rng.uniform(-GOD_R, GOD_R), 0, -2, 16, [255, 210, 80]]);
      }
      if (f >= me.st.next_summon) {
        me.st.next_summon += SUMMON_CD * E.FPS;
        const nb = E.bots.filter(u => !u.dead && u.team === me.team && u.kind === "doombot").length;
        if (!me.frozen && nb < (me.god ? MAX_BOTS_G : MAX_BOTS)) {
          for (let k = 0; k < 2; k++) spawn_bot(E, me, E.rng.uniform(0, 6.28), me.r + 40, BOT_HP, ((1.2 * E.FPS) | 0) + k * 10);
          E.float_text(me, "DESTINOBÔS!", MAGIC); E.ev("summon", me.x);
        }
      }
    },
    aura(E, me, ctx, dr, bx, by) { if (me.god) godAuraDraw(ctx, bx, by, GOD_R, [255, 200, 60]); },
    overlay(E, me, ctx, dr, bx, by) {
      if (me.god) for (let k = 0; k < 8; k++) { const an = E.f * 0.06 + k * PI / 4, rx = bx + cos(an) * (GOD_R + 26), ry = by + sin(an) * (GOD_R + 26); dr.polygon([[rx, ry - 11], [rx + 7, ry], [rx, ry + 11], [rx - 7, ry]], [255, 215, 90]); }
    },
    celebrate(E, me, ph) {
      if (ph > 130) return; const r = E.rng;
      for (let i = 0; i < 3; i++) E.embers.push([r.uniform(0, E.W), E.H + 10, r.uniform(-1, 1), -r.uniform(4, 9), r.uniform(0, 6.28), r.randint(60, 110)]);
      if (ph % 3 === 0) E.smoke.push([r.uniform(0, E.W), E.AY1 + 120, r.uniform(14, 26), 40, 40]);
      if (ph % 20 === 6) { E.bolts_.push([r.uniform(0, 6.28), 8]); E.ev("zap"); }
    },
    draw_win(E, me, ctx, dr, wx, wy, ph2) {
      const rk = min(1, ph2 / 10), g1 = [40, 150, 70].map(v => v * rk), g2 = [110, 255, 150].map(v => v * rk);
      for (const [rad_, wdt] of [[300, 6], [250, 3], [360, 3]]) dr.ellipse([wx - rad_, wy - rad_, wx + rad_, wy + rad_], null, g1, wdt);
      for (let j = 0; j < 6; j++) { const a0 = ph2 * 0.02 + j * PI / 3, a1 = a0 + 2 * PI / 3; dr.line([[wx + cos(a0) * 300, wy + sin(a0) * 300], [wx + cos(a1) * 300, wy + sin(a1) * 300]], g1, 4); }
      for (let j = 0; j < 12; j++) { const an = -ph2 * 0.03 + j * PI / 6, rx = wx + cos(an) * 330, ry = wy + sin(an) * 330; dr.polygon([[rx, ry - 12], [rx + 8, ry], [rx, ry + 12], [rx - 8, ry]], g2); }
      for (const [a_] of E.bolts_) {
        const pts = [[wx, wy]]; let dist_ = 0; const rnd = new Rng((a_ * 1000) | 0);
        while (dist_ < 900) { dist_ += rnd.uniform(50, 90); const off = rnd.uniform(-40, 40); pts.push([wx + cos(a_) * dist_ - sin(a_) * off, wy + sin(a_) * dist_ + cos(a_) * off]); }
        dr.line(pts, [60, 200, 100], 12); dr.line(pts, [210, 255, 220], 4);
      }
    },
    draw_win_fx(E, me, ctx, dr) {
      for (const sm of E.smoke) { const k_ = sm[3] / sm[4]; dr.ellipse([sm[0] - sm[2], sm[1] - sm[2], sm[0] + sm[2], sm[1] + sm[2]], [8, 10, 12].map((b_, i) => b_ + ([40, 130, 70][i] - b_) * k_ * 0.3)); }
      for (const e_ of E.embers) { const rr = 3 + (e_[5] % 3); dr.ellipse([e_[0] - rr, e_[1] - rr, e_[0] + rr, e_[1] + rr], e_[5] % 4 ? [120, 255, 160] : [220, 255, 230]); }
    },
  };
  C.warm = () => { for (let k = 0; k < 24; k++) bot_spr(k * TAU / 24); };
  CHARS.destino = C;
})();

// ---------------- HULK ----------------
(() => {
  const COLOR = [110, 220, 80], ULT_COL = [60, 255, 80], GOD_R = 116;
  const CLAP_DMG = 2, CLAP_DMG_G = 3.5, STOMP_DMG = 7, STOMP_DMG_G = 10, STOMP_CD = 6.0, PUNCH = 5, PUNCH_G = 8, SLAM_DMG = 5, SLAM_N = 4, GOD_RESIST = 0.85;
  const REGEN = 0.8, FURY_MAX = 0.5, BERSERK_HP = 0.4;
  const BALL = {}, GOD = {};
  let qid = 1;
  const release = (E, me, foe) => { foe.held = false; foe.lift = 0; me.st.smash = null; };
  const C = {
    NAME: "HULK", SIZE: "grande", COLOR, ULT_COL, BODY: [90, 200, 70], BOOM_COLS: [[255, 220, 120], [255, 255, 255], [150, 160, 170]],
    SHARDS: [[110, 200, 80], [55, 135, 45], [40, 40, 44], [255, 255, 255]], THEME: [[90, 220, 80], [24, 50, 28], [13, 24, 14], [12, 18, 13]],
    FICHA: ["Tapão Sísmico · 2s", "Pisão Sísmico · 6s", "Passiva: Fúria Incontrolável", "ULT: Quebra-Mundos"], ULT_NAME: "QUEBRA-MUNDOS", GOD_R,
    sprite(E, me, ang) {
      const k = E.qa(ang);
      if (me.god) return spriteCache(GOD, k, () => make_face_ball([[120, 215, 70], [40, 120, 30]], [60, 255, 80], [40, 255, 60], (d, P, q) => hulk_face(d, P, q, true), dirAng(k), GOD_R));
      return spriteCache(BALL, k, () => make_face_ball([[110, 200, 80], [55, 135, 45]], [255, 255, 255], [120, 255, 90], hulk_face, dirAng(k), me.base_r));
    },
    setup(E, me) { me.st = { claps: [], quakes: [], smash: null, smashed: true, next_stomp: 4.0 * E.FPS }; },
    damage_out: (E, me, dmg) => dmg * comum.furia_mult(me, FURY_MAX),
    damage_in: (E, me, dmg) => me.god ? dmg * GOD_RESIST : dmg,
    busy: (E, me) => me.st.smash !== null,
    basic(E, me, ox, oy, mult = 1.0) {
      if (ox === undefined && me.st.smash !== null) return;
      const g = me.god > 0 && ox === undefined; ox = ox ?? me.x; oy = oy ?? me.y; const foe = E.foe_of(me);
      const ang = atan2(foe.y - oy, foe.x - ox), rr_ = mult === 1.0 ? me.r : me.base_r;
      const [ex_, ey_] = E.ray_end(ox, oy, ang, me.team);
      me.st.claps.push({ x: ox, y: oy, ang, r: rr_ + 20, r0: rr_ + 20, rmax: hypot(ex_ - ox, ey_ - oy) - 10, dmg: (g ? CLAP_DMG_G : CLAP_DMG) * mult, kb: g ? 20 : 14, god: g, hit: false, t: 0 });
      const px = ox + cos(ang) * (rr_ + 24), py = oy + sin(ang) * (rr_ + 24);
      E.burst(px, py, 12, [255, 255, 255], 4, 12, 10); E.rings.push([px, py, 10, 10, 8, [255, 255, 255]]);
      if (mult === 1.0) E.texts.push([px, py - 60, "TAPÃO!", g ? [60, 255, 80] : [150, 255, 110], 24]);
      E.ev("clap", ox);
    },
    contact(E, me, foe, nx, ny, mx, my) {
      if (me.god && !me.st.smashed && !foe.nomove && !foe.frozen) {
        me.st.smashed = true; me.st.smash = { t: 0, n: 0, base: atan2(foe.y - me.y, foe.x - me.x), side: 1, h: 0 }; foe.held = true;
        E.hook(foe, "interrupt"); E.texts.push([me.x, me.y - me.r - 70, "AGARROU!", ULT_COL, 34]); E.shake = max(E.shake, 12); E.ev("grab", mx);
      } else if (me.hitcd === 0) {
        const dm = me.god ? PUNCH_G : PUNCH; me.hitcd = 15;
        const dd = E.damage(foe, dm, mx, my, [140, 255, 100], ["path", E.histOf(me), COLOR]);
        if (dd) E.float_text(foe, `-${round(dd)}`, [160, 255, 120]);
        E.rings.push([mx, my, 20, 12, 14, [180, 255, 140]]); E.shake = max(E.shake, me.god ? 9 : 6); E.ev("punch", mx);
        if (me.god) E.add_crater(mx, my, 42);
      }
    },
    on_wall(E, me, imp) {
      if (me.god && E.f - (me.st.wallcd ?? -99) > 10) { me.st.wallcd = E.f; const [px_, py_] = imp[1], [nx_, ny_] = imp[2]; E.add_crater(px_ + nx_ * 50, py_ + ny_ * 50, 44); E.ev("rockhit", px_); }
    },
    ult_start(E, me) {
      me.god = E.ULT_DUR; me.r = GOD_R; me.st.smashed = false;
      E.burst(me.x, me.y, 60, [60, 255, 80], 4, 18, 26); E.burst(me.x, me.y, 30, [140, 110, 80], 3, 12, 30);
      E.rings.push([me.x, me.y, GOD_R, 22, 26, [60, 255, 80]]); E.rings.push([me.x, me.y, GOD_R, 14, 22, [200, 255, 190]]); E.ev("god", me.x);
    },
    ult_end(E, me) { E.float_text(me, "VOLTOU AO NORMAL", [120, 255, 120]); E.burst(me.x, me.y, 30, [60, 255, 80], 3, 10, 18); },
    update(E, me) {
      const st = me.st, foe = E.foe_of(me), FPS = E.FPS, f = E.f, r = E.rng;
      comum.furia_incontrolavel(E, me, REGEN, BERSERK_HP);
      if (me.god) {
        if (!me.frozen && st.smash === null && f === E.next_shot - FPS) C.basic(E, me);
        if (r.random() < 0.6) E.parts.push([me.x + r.uniform(-GOD_R, GOD_R), me.y + r.uniform(-GOD_R, GOD_R), 0, -2, 16, r.choice([[60, 255, 80], [200, 255, 180]])]);
      }
      if (f >= st.next_stomp) {
        st.next_stomp += STOMP_CD * FPS;
        if (!me.frozen) {
          const g_ = me.god > 0;
          st.quakes.push({ x: me.x, y: me.y, r: me.r, rmax: g_ ? 340 : 240, dmg: g_ ? STOMP_DMG_G : STOMP_DMG, hit: new Set(), t: 0, god: g_, id: qid++ });
          E.float_text(me, "PISÃO SÍSMICO!", [150, 255, 110]); E.shake = max(E.shake, g_ ? 16 : 11); E.ev("stomp", me.x);
          E.add_crater(me.x, me.y, g_ ? 84 : 64);
          for (let i = 0; i < 26; i++) { const a_ = r.uniform(0, 6.28), v = r.uniform(3, 11); E.parts.push([me.x + cos(a_) * me.r, me.y + sin(a_) * me.r, cos(a_) * v, sin(a_) * v, r.randint(14, 26), r.choice([[120, 96, 74], [90, 72, 56], [165, 136, 104]])]); }
        }
      }
      for (const qk of st.quakes.slice()) {
        qk.t += 1; qk.r += (qk.rmax - qk.r) * 0.22 + 2;
        for (const u of E.enemies(me.team)) {
          if (qk.hit.has(u) || comum.airborne(E, u)) continue;
          const dd = hypot(u.x - qk.x, u.y - qk.y);
          if (dd < qk.r + u.r * 0.6 && dd < qk.rmax + u.r * 0.5) {
            qk.hit.add(u); const dd_ = E.damage(u, qk.dmg, u.x, u.y, [150, 255, 110], ["line", [qk.x, qk.y], [u.x, u.y], [150, 255, 110], f]);
            if (u.main && dd_) E.float_text(u, `-${round(dd_)}`, [150, 255, 110]);
            if (!u.frozen && !u.nomove && !u.held) { const nx = (u.x - qk.x) / (dd || 1), ny = (u.y - qk.y) / (dd || 1); u.vx += nx * 16; u.vy += ny * 16; }
          }
        }
        if (qk.t >= 16) st.quakes.splice(st.quakes.indexOf(qk), 1);
      }
      for (const cl of st.claps.slice()) {
        cl.t += 1; cl.r += cl.god ? 24 : 21;
        const fx_ = cl.x + cos(cl.ang) * cl.r, fy_ = cl.y + sin(cl.ang) * cl.r;
        if (E.blocked(fx_, fy_, 30, me.team)) { st.claps.splice(st.claps.indexOf(cl), 1); continue; }
        if (!cl.hit) for (const u of E.enemies(me.team)) {
          if (comum.airborne(E, u)) continue;
          const dd = hypot(u.x - cl.x, u.y - cl.y), da = abs(pmod(atan2(u.y - cl.y, u.x - cl.x) - cl.ang + PI, TAU) - PI);
          if (abs(dd - cl.r) < u.r + 14 && da < rad(36) + atan2(u.r, max(dd, 1))) {
            cl.hit = true; if (E.try_dodge(u, "wave")) break;
            const dd_ = E.damage(u, cl.dmg, u.x, u.y, [190, 255, 160], ["line", [cl.x, cl.y], [u.x, u.y], [150, 255, 110], f]);
            if (u.main && dd_) E.float_text(u, `-${round(dd_)}`, [190, 255, 160]);
            if (!u.frozen && !u.nomove && !u.held) { u.vx += cos(cl.ang) * cl.kb; u.vy += sin(cl.ang) * cl.kb; }
            for (let i = 0; i < 3; i++) E.parts.push([u.x - cos(cl.ang) * u.r, u.y + r.uniform(-u.r, u.r) * 0.6, cos(cl.ang) * 8, sin(cl.ang) * 8, 8, [255, 255, 255]]);
            break;
          }
        }
        if (cl.r > cl.rmax || cl.t > 50) { if (cl.r > cl.rmax && !E.BROKEN) E.wall_mark(fx_, fy_, [150, 255, 110], 14, "onda"); st.claps.splice(st.claps.indexOf(cl), 1); }
      }
      const sm = st.smash;
      if (sm !== null) {
        const SM_T = 12; sm.t += 1;
        if (foe.dead) release(E, me, foe);
        else {
          const p_ = (sm.t % SM_T) / SM_T, s0 = -sm.side, s1 = sm.side, a_ = sm.base + (s0 * (1 - p_) + s1 * p_) * 1.25, rr = me.r + foe.r - 12;
          foe.x = clamp(me.x + cos(a_) * rr, E.AX0 + foe.r, E.AX1 - foe.r); foe.y = clamp(me.y + sin(a_) * rr, E.AY0 + foe.r, E.AY1 - foe.r); foe.vx = foe.vy = 0;
          foe.lift = sin(PI * p_) * 70;
          if (!me.frozen) { me.vx *= 0.88; me.vy *= 0.88; }
          if (sm.t % SM_T === 0) {
            sm.n += 1; sm.side = -sm.side; foe.lift = 0;
            const dd = E.damage(foe, SLAM_DMG, foe.x, foe.y, [60, 255, 80], ["path", E.histOf(me), [60, 255, 80]]);
            if (dd) E.float_text(foe, `-${round(dd)}`, [160, 255, 140]);
            E.add_crater(foe.x, foe.y, 40); E.rings.push([foe.x, foe.y, foe.r, 14, 14, [230, 255, 220]]); E.burst(foe.x, foe.y, 22, [140, 115, 90], 3, 11, 20);
            E.shake = max(E.shake, 16); E.ev("slam_hit", foe.x);
            if (sm.n >= SLAM_N || foe.hp <= 0) { const a2 = atan2(foe.y - me.y, foe.x - me.x); E.launch(foe, a2, 22); release(E, me, foe); E.texts.push([me.x, me.y - me.r - 70, "SOLTOU!", ULT_COL, 30]); }
          }
        }
      }
    },
    end(E, me) { me.st.smash = null; me.st.claps.length = 0; me.st.quakes.length = 0; },
    aura(E, me, ctx, dr, bx, by) { if (me.god) godAuraDraw(ctx, bx, by, GOD_R, [40, 255, 60]); },
    overlay(E, me, ctx, dr, bx, by) {
      if (me.god) for (let k = 0; k < 10; k++) { const an = E.f * 0.09 + k * PI / 5, rr_ = GOD_R + 22 + 6 * sin(E.f * 0.3 + k), rx = bx + cos(an) * rr_, ry = by + sin(an) * rr_; dr.line([[rx, ry], [rx + cos(an + 1.4) * 14, ry + sin(an + 1.4) * 14]], [80, 255, 90], 5); }
    },
    draw_under(E, me, ctx, dr) {
      for (const cl of me.st.claps) {
        const k_ = min(1, cl.t / 30), dg = deg(cl.ang), c1 = cl.god ? [40, 255, 60] : [170, 255, 140], cx_ = cl.x, cy_ = cl.y;
        for (const [rr, wd, sh] of [[cl.r, 22, 0.45], [cl.r, 9, 1.0], [cl.r - 34, 6, 0.6], [cl.r - 62, 4, 0.35]]) {
          if (rr <= cl.r0) continue; const w_ = max(2, (wd * (1 - k_ * 0.5)) | 0);
          dr.arc([cx_ - rr - w_ / 2, cy_ - rr - w_ / 2, cx_ + rr + w_ / 2, cy_ + rr + w_ / 2], dg - 36, dg + 36, c1.map(v => v * sh * (1 - k_ * 0.5)), w_);
        }
        const rr = cl.r; dr.arc([cx_ - rr, cy_ - rr, cx_ + rr, cy_ + rr], dg - 24, dg + 24, cl.god ? [200, 255, 200] : [235, 255, 230], 3);
        for (let j = 0; j < 7; j++) { const aa = cl.ang + rad(-30 + j * 10), r0 = rr - 80, r1 = rr - 20; if (r0 > cl.r0 + 40) dr.line([[cx_ + cos(aa) * r0, cy_ + sin(aa) * r0], [cx_ + cos(aa) * r1, cy_ + sin(aa) * r1]], [200, 210, 200], 2); }
      }
      for (const qk of me.st.quakes) {
        const k_ = qk.t / 16, rr = qk.r, c1 = qk.god ? [40, 255, 60] : [150, 255, 110];
        dr.ellipse([qk.x - rr, qk.y - rr, qk.x + rr, qk.y + rr], null, cmul(c1, 0.45), max(4, (26 * (1 - k_)) | 0));
        dr.ellipse([qk.x - rr, qk.y - rr, qk.x + rr, qk.y + rr], null, c1, max(2, (9 * (1 - k_)) | 0));
        const rnd = new Rng(qk.id);
        for (let j = 0; j < 9; j++) {
          const a_ = j * TAU / 9 + rnd.uniform(-0.25, 0.25), r0 = qk.r * 0.35, r1 = qk.r * 0.92;
          dr.line([0, 0.35, 0.7, 1].map(t_ => { const aa = a_ + rnd.uniform(-0.1, 0.1); return [qk.x + cos(aa) * (r0 + (r1 - r0) * t_), qk.y + sin(aa) * (r0 + (r1 - r0) * t_)]; }), [25, 20, 16], 5);
        }
      }
    },
    celebrate(E, me, ph) {
      if (ph > 130) return; const r = E.rng;
      if (ph % 22 === 0) {
        E.rings.push([E.W / 2, (E.AY0 + E.AY1) / 2 - 60, 120, 26, 26, [150, 255, 110]]); E.shake = max(E.shake, 10); E.ev("stomp");
        for (let i = 0; i < 22; i++) { const a_ = r.uniform(0, 6.28), v = r.uniform(6, 16); E.parts.push([E.W / 2 + cos(a_) * 150, (E.AY0 + E.AY1) / 2 - 60 + sin(a_) * 150, cos(a_) * v, sin(a_) * v, r.randint(20, 34), r.choice([[120, 96, 74], [165, 136, 104]])]); }
      }
      for (let i = 0; i < 2; i++) E.embers.push([r.uniform(0, E.W), E.H + 10, r.uniform(-1, 1), -r.uniform(4, 9), r.uniform(0, 6.28), r.randint(60, 110)]);
    },
    draw_win(E, me, ctx, dr, wx, wy, ph2) {
      const rk = min(1, ph2 / 10), rnd = new Rng(E.SEED + 77);
      for (let j = 0; j < 11; j++) {
        const a_ = j * TAU / 11 + rnd.uniform(-0.2, 0.2), pts = [[wx, wy]]; let dist_ = 0; const L_max = 560 * rk;
        while (dist_ < L_max) { dist_ += rnd.uniform(50, 90); const off = rnd.uniform(-35, 35); pts.push([wx + cos(a_) * dist_ - sin(a_) * off, wy + sin(a_) * dist_ + cos(a_) * off]); }
        if (pts.length > 1) { dr.line(pts, [30, 70, 22], 12); dr.line(pts, [150, 230, 110], 3); }
      }
    },
    draw_win_fx(E, me, ctx, dr) { for (const e_ of E.embers) { const rr = 3 + (e_[5] % 3); dr.ellipse([e_[0] - rr, e_[1] - rr, e_[0] + rr, e_[1] + rr], e_[5] % 4 ? [120, 255, 160] : [220, 255, 230]); } },
  };
  CHARS.hulk = C;
})();

// ---------------- WOLVERINE ----------------
(() => {
  const COLOR = [250, 205, 40];
  const DASH_DMG = 9, TOUCH_DMG = 5, XCUT_DMG = 14, XCUT_CD = 6.0, CARC_HITS = 8, CARC_DMG = 5, CARC_THROW = 6, CARC_JUMP = 16, CARC_GRAB = 42;
  const REGEN = 0.8, FURY_MAX = 0.5, BERSERK_HP = 0.4;
  const BALL = {}, BERS = {};
  const busy = (E, me) => me.st.xcut !== null || me.st.carc !== null;
  const C = {
    NAME: "WOLVERINE", SIZE: "medio", COLOR, BODY: [60, 90, 200], BOOM_COLS: [[255, 220, 120], [255, 255, 255], [240, 190, 60]],
    SHARDS: [[60, 90, 200], [30, 50, 140], [250, 205, 40], [255, 255, 255]], THEME: [[250, 205, 40], [55, 46, 20], [26, 22, 10], [18, 16, 10]],
    FICHA: ["Garras · 2s", "Corte em X · 6s", "Passiva: Fúria Incontrolável", "ULT: Pulo do Carcaju"], ULT_NAME: "PULO DO CARCAJU",
    sprite(E, me, ang) {
      const k = E.qa(ang), berserk = me.hp < BERSERK_HP * me.maxhp;
      return spriteCache(berserk ? BERS : BALL, k, () => make_face_ball([[60, 90, 200], [30, 50, 140]], [255, 255, 255], berserk ? [255, 70, 50] : [250, 210, 60], (d, P, q) => wolv_face(d, P, q, berserk), dirAng(k), me.base_r));
    },
    setup(E, me) {
      me.st = { xcut: null, carc: null, next_x: 5.0 * E.FPS };
      E.SHOT_KINDS.slashwave = {
        hit: (E, s) => E.add_slash(s.x, s.y, atan2(s.vy, s.vx) + PI / 2, 110),
        draw: (E, s, ctx, dr) => { const a_ = deg(atan2(s.vy, s.vx)); dr.arc([s.x - 34, s.y - 34, s.x + 34, s.y + 34], a_ - 70, a_ + 70, [200, 30, 40], 12); dr.arc([s.x - 31, s.y - 31, s.x + 31, s.y + 31], a_ - 65, a_ + 65, [255, 255, 255], 6); },
      };
    },
    damage_out: (E, me, dmg) => dmg * comum.furia_mult(me, FURY_MAX),
    busy, ult_active: (E, me) => me.st.carc !== null,
    air: (E, me) => { const c = me.st.carc; return c !== null && c.ph === "jump" ? c.h : 0; },
    on_top: (E, me) => me.st.carc !== null,
    basic(E, me, ox, oy, mult = 1.0) {
      const foe = E.foe_of(me);
      if (ox !== undefined) {
        const ang = atan2(foe.y - oy, foe.x - ox);
        E.shots.push({ x: ox + cos(ang) * me.base_r, y: oy + sin(ang) * me.base_r, vx: cos(ang) * 24, vy: sin(ang) * 24, team: me.team, col: [255, 255, 255], glow: [220, 60, 60], dmg: 6 * mult, r: 16, trail: [], home: 0, kind: "slashwave", tipo: "corte" });
        E.ev("slash", ox); return;
      }
      if (busy(E, me) || me.held) return;
      const a = atan2(foe.y - me.y, foe.x - me.x) + E.rng.uniform(-0.12, 0.12);
      E.launch(me, a, 27); me.dash = 14; me.boost = 0;
      for (let i = 0; i < 14; i++) { const a2 = a + PI + E.rng.uniform(-0.5, 0.5), v = E.rng.uniform(4, 10); E.parts.push([me.x, me.y, cos(a2) * v, sin(a2) * v, 14, [250, 210, 60]]); }
      E.ev("dash", me.x);
    },
    contact(E, me, foe, nx, ny, mx, my) {
      if (me.hitcd) return; const dm = me.dash ? DASH_DMG : TOUCH_DMG; me.hitcd = 15;
      const dd = E.damage(foe, dm, foe.x - nx * foe.r * 0.5, foe.y - ny * foe.r * 0.5, [255, 255, 255], ["path", E.histOf(me), COLOR]);
      if (dd) E.float_text(foe, `-${round(dd)}`, [255, 240, 200]);
      E.add_slash(foe.x - nx * foe.r * 0.3, foe.y - ny * foe.r * 0.3, atan2(ny, nx) + PI / 2 + E.rng.uniform(-0.5, 0.5), 130); E.ev("slash", mx);
    },
    ult_start(E, me) {
      me.st.xcut = null; me.st.carc = { ph: "jump", t: 0, sx: me.x, sy: me.y, hits: 0, h: 0 };
      E.burst(me.x, me.y, 30, [250, 210, 60], 4, 14, 20); E.rings.push([me.x, me.y, me.r, 14, 16, [255, 255, 255]]); E.ev("carc_jump", me.x);
      me.nomove = me.nocollide = true;
    },
    update(E, me) {
      const st = me.st, foe = E.foe_of(me), FPS = E.FPS, f = E.f, r = E.rng;
      comum.furia_incontrolavel(E, me, REGEN, BERSERK_HP);
      if (st.xcut === null && st.carc === null && f >= st.next_x && !me.frozen && !me.held) {
        const a_ = atan2(foe.y - me.y, foe.x - me.x); E.launch(me, a_, 30); me.dash = 20; st.xcut = { start: f };
        E.float_text(me, "CORTE EM X!", [255, 240, 200]); E.ev("dash", me.x);
      }
      const xc = st.xcut;
      if (xc !== null) {
        if (st.carc !== null) st.xcut = null;
        else if (hypot(foe.x - me.x, foe.y - me.y) < me.r + foe.r + 60) {
          const dd = E.damage(foe, XCUT_DMG, foe.x, foe.y, [255, 255, 255], ["path", E.histOf(me), COLOR]);
          if (dd) E.float_text(foe, `-${round(dd)}`, [255, 240, 200]);
          E.add_slash(foe.x, foe.y, PI / 4, 230, 3, 18, true); E.add_slash(foe.x, foe.y, -PI / 4, 230, 3, 18, true);
          E.burst(foe.x, foe.y, 30, [255, 255, 255], 4, 14, 16); E.burst(foe.x, foe.y, 16, [230, 50, 50], 3, 10, 16);
          E.shake = max(E.shake, 12); E.ev("xcut", foe.x); st.xcut = null; st.next_x = f + XCUT_CD * FPS; me.hitcd = 10;
        } else if (f - xc.start > 30 || me.frozen) { st.xcut = null; st.next_x = f + 3.0 * FPS; }
      }
      let c = st.carc;
      if (c !== null) {
        c.t += 1;
        if (c.ph === "jump") {
          const k = min(1, c.t / CARC_JUMP), e = k * k * (3 - 2 * k), ga = atan2(c.sy - foe.y, c.sx - foe.x); c.ga = ga;
          const tx = foe.x + cos(ga) * (foe.r + me.r - 28), ty = foe.y + sin(ga) * (foe.r + me.r - 28);
          me.x = c.sx + (tx - c.sx) * e; me.y = c.sy + (ty - c.sy) * e; c.h = sin(PI * k) * 110; me.vx = me.vy = 0;
          if (c.t >= CARC_JUMP) {
            c.ph = "grab"; c.t = 0; c.h = 0; E.shake = max(E.shake, 14); E.ev("grab", me.x); E.hook(foe, "interrupt");
            E.texts.push([foe.x, foe.y - foe.r - 70, "AGARROU!", COLOR, 34]); E.burst(me.x, me.y, 24, [255, 255, 255], 4, 12, 14);
          }
        } else if (c.ph === "grab") {
          const ga = c.ga + sin(c.t * 0.35) * 0.25;
          me.x = clamp(foe.x + cos(ga) * (foe.r + me.r - 28), E.AX0 + me.r, E.AX1 - me.r); me.y = clamp(foe.y + sin(ga) * (foe.r + me.r - 28), E.AY0 + me.r, E.AY1 - me.r); me.vx = me.vy = 0;
          if (!foe.frozen) { foe.vx *= 0.85; foe.vy *= 0.85; }
          if (c.t % ((CARC_GRAB / CARC_HITS) | 0) === 0 && c.hits < CARC_HITS && foe.hp > 0) {
            c.hits += 1; const dd = E.damage(foe, CARC_DMG, foe.x, foe.y, [255, 255, 255], ["path", E.histOf(me), COLOR]); c.tot = (c.tot || 0) + (dd || 0);
            E.add_slash(foe.x + r.uniform(-25, 25), foe.y + r.uniform(-25, 25), r.uniform(0, PI), 170, 3, 10); E.shake = max(E.shake, 7); E.ev("slash", foe.x);
          }
          if (c.t >= CARC_GRAB) {
            c.ph = "throw"; c.t = 0; const a_ = c.ga + PI;
            const dd = E.damage(foe, CARC_THROW, foe.x, foe.y, [255, 255, 255], ["path", E.histOf(me), COLOR]); const tot_ = (c.tot || 0) + (dd || 0);
            if (tot_) E.texts.push([foe.x, foe.y - foe.r - 20, `-${round(tot_)}`, [255, 240, 200], 44]);
            if (!foe.frozen) { E.launch(foe, a_, 32); foe.boost = 14; }
            E.launch(me, c.ga, 14); E.texts.push([foe.x, foe.y - foe.r - 70, "ARREMESSOU!", COLOR, 34]);
            E.rings.push([foe.x, foe.y, foe.r, 16, 16, [255, 255, 255]]); E.shake = max(E.shake, 18); E.ev("throw", foe.x);
          }
        } else if (c.t >= 12) st.carc = null;
      }
      c = st.carc; me.nomove = me.nocollide = c !== null && (c.ph === "jump" || c.ph === "grab");
    },
    end(E, me) { me.st.xcut = null; me.st.carc = null; },
    celebrate(E, me, ph) {
      if (ph % 16 === 4 && ph <= 100) { const r = E.rng; const fx_ = r.uniform(200, E.W - 200), fy_ = r.choice([r.uniform(E.AY0 - 60, E.AY0 + 260), r.uniform(E.AY1 - 420, E.AY1 - 120)]); E.add_slash(fx_, fy_, r.uniform(-1.2, -0.4), 420, 3, 26, true); E.burst(fx_, fy_, 20, [255, 255, 255], 3, 10, 16); E.ev("slash", fx_); }
    },
    draw_win: raysWin(COLOR),
  };
  CHARS.wolverine = C;
})();

// ---------------- HOMEM-ARANHA ----------------
(() => {
  const COLOR = [240, 70, 75];
  const WEB_DMG = 7, WEB_SLOW = 2.0, SWING_DMG = 16, SWING_CD = 6.0, COMBO_HITS = 10, COMBO_DMG = 4, COMBO_FINAL = 10, PUNCH = 4, DODGE = 0.20, CARC_SHOOT = 9, COMBO_T = 8;
  const BALL = {}, COCOON = {};
  const busy = (E, me) => me.st.swing !== null || me.st.combo !== null;
  function cocoon_spr(r) {
    return spriteCache(COCOON, r, () => {
      const R_ = r + 14, n = (R_ + 10) * 2, c = n / 2; const [cv, ctx] = sprCanvas(n); const d = new Dr(ctx); const rs = new Rng(r);
      d.ellipse([c - R_, c - R_ * 1.08, c + R_, c + R_ * 1.08], [235, 235, 240, 215], [255, 255, 255], 4);
      for (let j = 0; j < 16; j++) { const y_ = -R_ + (j + 0.5) * 2 * R_ / 16, hw = Math.sqrt(max(0, R_ * R_ - y_ * y_)); d.line([[c - hw, c + y_ + rs.uniform(-6, 6)], [c + hw, c + y_ + rs.uniform(-6, 6)]], [170, 170, 185], 3); }
      for (let j = 0; j < 5; j++) { const a_ = rs.uniform(0, PI); d.line([[c + cos(a_) * R_, c + sin(a_) * R_], [c - cos(a_) * R_, c - sin(a_) * R_]], [200, 200, 210], 2); }
      return cv;
    });
  }
  function web_ball(dr, x, y, rot) {
    const r = 16; dr.ellipse([x - r, y - r, x + r, y + r], [240, 240, 245], [150, 150, 165], 2);
    const k_ = pmod((rot * 4) | 0, 12);
    for (let j = 0; j < 6; j++) { const a_ = k_ * PI / 36 + j * PI / 3; dr.line([[x, y], [x + cos(a_) * (r + 5), y + sin(a_) * (r + 5)]], [160, 160, 175], 2); }
    dr.ellipse([x - r * 0.5, y - r * 0.5, x + r * 0.5, y + r * 0.5], null, [160, 160, 175], 2);
  }
  const C = {
    NAME: "HOMEM-ARANHA", SIZE: "pequeno", COLOR, BODY: [220, 40, 50], BOOM_COLS: [[255, 255, 255], [230, 230, 240], [40, 80, 200]],
    SHARDS: [[220, 40, 50], [140, 15, 25], [30, 70, 170], [255, 255, 255]], THEME: [[235, 55, 60], [60, 22, 26], [28, 12, 14], [20, 10, 12]],
    FICHA: ["Teia · 2s", "Balanço de Teia · 6s", "Passiva: Sentido Aranha", "ULT: Teia Máxima"], ULT_NAME: "TEIA MÁXIMA",
    sprite(E, me, ang) { const k = E.qa(ang); return spriteCache(BALL, k, () => make_face_ball([[225, 45, 55], [140, 15, 25]], [255, 255, 255], [255, 90, 90], spider_face, dirAng(k), me.base_r)); },
    setup(E, me) {
      me.st = { swing: null, combo: null, next_swing: 5.0 * E.FPS, sense: 0, webs_fx: [] };
      E.SHOT_KINDS.web = {
        tick: (E, s) => { s.rot += 0.3; },
        hit: (E, s, u, dd) => {
          E.burst(s.x, s.y, 14, [240, 240, 245], 3, 9, 14); E.ev("web_hit", s.x);
          if (u.main && dd) E.float_text(u, `-${round(dd)}`, [245, 245, 250]);
          if (dd && !u.frozen) u.slow = (WEB_SLOW * E.FPS) | 0;
          if (u.main && dd) E.texts.push([u.x, u.y - u.r - 70, "LENTO!", [210, 210, 225], 22]);
        },
        draw: (E, s, ctx, dr) => { for (const [tx, ty] of s.trail) dr.ellipse([tx - 3, ty - 3, tx + 3, ty + 3], [200, 200, 215]); web_ball(dr, s.x, s.y, s.rot); },
      };
    },
    basic(E, me, ox, oy, mult = 1.0) {
      if (ox === undefined && busy(E, me)) return;
      ox = ox ?? me.x; oy = oy ?? me.y; const tg = E.nearest(me.team, ox, oy) || E.foe_of(me), ang = atan2(tg.y - oy, tg.x - ox);
      E.shots.push({ x: ox + cos(ang) * (me.base_r + 6), y: oy + sin(ang) * (me.base_r + 6), vx: cos(ang) * 24, vy: sin(ang) * 24, team: me.team, col: [245, 245, 250], glow: [150, 150, 165], dmg: WEB_DMG * mult, r: 16, trail: [], home: 0.02, kind: "web", tipo: "teia", rot: E.rng.uniform(0, 6.28) });
      E.ev("web", ox);
    },
    busy, ult_active: (E, me) => me.st.combo !== null,
    dodge(E, me, kind) {
      if (me.frozen || me.st.combo !== null || E.rng.random() >= DODGE) return false;
      const foe = E.foe_of(me), a_ = atan2(me.y - foe.y, me.x - foe.x) + E.rng.choice([-1, 1]) * PI / 2;
      me.vx += cos(a_) * 16; me.vy += sin(a_) * 16; me.st.sense = 20;
      E.burst(me.x, me.y, 10, [255, 255, 255], 3, 8, 10); E.texts.push([me.x, me.y - me.r - 70, "DESVIOU!", [255, 120, 120], 26]); E.ev("sense", me.x);
      return true;
    },
    contact(E, me, foe, nx, ny) {
      if (me.hitcd) return; me.hitcd = 15;
      const dd = E.damage(foe, PUNCH, foe.x - nx * foe.r * 0.5, foe.y - ny * foe.r * 0.5, [255, 200, 200], ["path", E.histOf(me), COLOR]);
      if (dd) E.float_text(foe, `-${round(dd)}`, [255, 190, 190]);
    },
    ult_start(E, me) {
      me.st.swing = null; me.st.combo = { ph: "shoot", t: 0, sx: me.x, sy: me.y, hits: 0, h: 0, tot: 0 };
      E.burst(me.x, me.y, 24, [255, 255, 255], 4, 12, 16); E.rings.push([me.x, me.y, me.r, 14, 16, [255, 255, 255]]); E.ev("web_big", me.x);
      me.nomove = me.nocollide = true;
    },
    update(E, me) {
      const st = me.st, foe = E.foe_of(me), FPS = E.FPS, f = E.f, r = E.rng;
      st.sense = max(0, st.sense - 1);
      if (st.swing === null && st.combo === null && f >= st.next_swing && !me.frozen) {
        const p0 = [me.x, me.y], dx_ = foe.x - me.x, dy_ = foe.y - me.y, dd0 = hypot(dx_, dy_) || 1, ux_ = dx_ / dd0, uy_ = dy_ / dd0;
        const p2 = [clamp(foe.x + ux_ * 240, E.AX0 + me.r + 10, E.AX1 - me.r - 10), clamp(foe.y + uy_ * 240, E.AY0 + me.r + 10, E.AY1 - me.r - 10)];
        const mx0 = (me.x + foe.x) / 2, my0 = (me.y + foe.y) / 2; let best_ = null;
        for (const sg of [1, -1]) { const nx_ = -uy_ * sg, ny_ = ux_ * sg; const [ax_, ay_] = E.ray_end(mx0, my0, atan2(-ny_, -nx_), me.team); const L0 = hypot(ax_ - mx0, ay_ - my0); if (best_ === null || L0 > best_[0]) best_ = [L0, [ax_, ay_], [nx_, ny_]]; }
        const [, anc, [nx_, ny_]] = best_;
        st.swing = { start: f, p0, p1: [mx0 + nx_ * 170, my0 + ny_ * 170], p2, anc, hit: false, h: 0, T: 24 };
        E.float_text(me, "BALANÇO DE TEIA!", [255, 140, 140]); E.ev("web", me.x); E.ev("swing", me.x);
      }
      const sw = st.swing;
      if (sw !== null) {
        if (st.combo !== null || me.frozen) { st.swing = null; st.next_swing = f + 3.0 * FPS; }
        else {
          const k = min(1, (f - sw.start) / sw.T), [p0, p1, p2] = [sw.p0, sw.p1, sw.p2];
          const bx_ = (1 - k) ** 2 * p0[0] + 2 * (1 - k) * k * p1[0] + k * k * p2[0], by_ = (1 - k) ** 2 * p0[1] + 2 * (1 - k) * k * p1[1] + k * k * p2[1];
          me.vx = bx_ - me.x; me.vy = by_ - me.y; me.x = clamp(bx_, E.AX0 + me.r, E.AX1 - me.r); me.y = clamp(by_, E.AY0 + me.r, E.AY1 - me.r);
          sw.h = sin(PI * k) * 40;
          if (!sw.hit && hypot(foe.x - me.x, foe.y - me.y) < me.r + foe.r + 10) {
            sw.hit = true;
            const dd = E.damage(foe, SWING_DMG, (me.x + foe.x) / 2, (me.y + foe.y) / 2, [255, 255, 255], ["path", E.histOf(me), COLOR]);
            if (dd) E.float_text(foe, `-${round(dd)}`, [255, 190, 190]);
            E.texts.push([foe.x, foe.y - foe.r - 70, "CHUTE!", [255, 120, 120], 26]);
            const sp_ = hypot(me.vx, me.vy) || 1; if (!foe.frozen) { foe.vx += me.vx / sp_ * 20; foe.vy += me.vy / sp_ * 20; }
            E.rings.push([(me.x + foe.x) / 2, (me.y + foe.y) / 2, 20, 16, 14, [255, 255, 255]]); E.burst((me.x + foe.x) / 2, (me.y + foe.y) / 2, 24, [255, 255, 255], 4, 14, 14);
            E.shake = max(E.shake, 12); E.ev("kick", me.x); me.hitcd = 12;
          }
          if (k >= 1) { const sp_ = hypot(me.vx, me.vy) || 1; E.launch(me, atan2(me.vy, me.vx), min(E.MAX_SPEED * 0.8, max(E.BASE_SPEED, sp_))); st.next_swing = f + (sw.hit ? SWING_CD : 3.0) * FPS; st.swing = null; }
        }
      }
      const cb = st.combo;
      if (cb !== null) {
        cb.t += 1;
        if (cb.ph === "shoot") {
          const k = min(1, cb.t / CARC_SHOOT); cb.wx = cb.sx + (foe.x - cb.sx) * k; cb.wy = cb.sy + (foe.y - cb.sy) * k;
          me.vx *= 0.8; me.vy *= 0.8; me.x += me.vx * 0.3; me.y += me.vy * 0.3;
          if (cb.t >= CARC_SHOOT) {
            cb.ph = "combo"; cb.t = 0; if (!foe.frozen) foe.saved_v = [foe.vx, foe.vy];
            foe.frozen = COMBO_HITS * COMBO_T + 14; { const fr_ = foe.r; foe.frozen_spr = () => cocoon_spr(fr_); } foe.vx = foe.vy = 0; E.hook(foe, "interrupt");
            E.texts.push([foe.x, foe.y - foe.r - 70, "PRESO NO CASULO!", [255, 255, 255], 40]); E.burst(foe.x, foe.y, 30, [255, 255, 255], 4, 12, 16);
            E.rings.push([foe.x, foe.y, foe.r, 14, 16, [255, 255, 255]]); E.shake = max(E.shake, 10); E.ev("cocoon", foe.x);
            cb.a0 = atan2(me.y - foe.y, me.x - foe.x); cb.a1 = cb.a0;
          }
        } else if (cb.ph === "combo") {
          const tk = cb.t % COMBO_T, rr = foe.r + me.r + 6;
          if (tk === 1) { cb.a0 = cb.a1; cb.a1 = cb.a0 + r.choice([-1, 1]) * r.uniform(1.6, 2.6); }
          const e_ = min(1, tk / (COMBO_T * 0.6)), a_ = cb.a0 + (cb.a1 - cb.a0) * e_ * e_ * (3 - 2 * e_);
          me.x = clamp(foe.x + cos(a_) * rr, E.AX0 + me.r, E.AX1 - me.r); me.y = clamp(foe.y + sin(a_) * rr, E.AY0 + me.r, E.AY1 - me.r); me.vx = me.vy = 0;
          cb.h = tk ? sin(PI * e_) * 30 : 0;
          if (tk === 0 && cb.hits < COMBO_HITS && foe.hp > 0) {
            cb.hits += 1;
            const dd = E.damage(foe, COMBO_DMG, foe.x + cos(a_) * foe.r * 0.6, foe.y + sin(a_) * foe.r * 0.6, [255, 255, 255], ["path", E.histOf(me), COLOR]); cb.tot += dd || 0;
            const hx_ = foe.x + cos(a_) * foe.r, hy_ = foe.y + sin(a_) * foe.r;
            E.rings.push([hx_, hy_, 12, 10, 10, [255, 255, 255]]); E.burst(hx_, hy_, 10, [255, 230, 230], 3, 9, 10);
            E.texts.push([hx_, hy_ - 30, r.choice(["POW!", "SOCO!", "CHUTE!", "BAM!"]), [255, 255, 255], 14]); E.shake = max(E.shake, 6); E.ev("punch_s", hx_);
          }
          if (cb.hits >= COMBO_HITS && tk === COMBO_T - 1) {
            const dd = E.damage(foe, COMBO_FINAL, foe.x, foe.y, [255, 255, 255], ["path", E.histOf(me), COLOR]); const tot_ = cb.tot + (dd || 0);
            if (tot_) E.texts.push([foe.x, foe.y - foe.r - 20, `-${round(tot_)}`, [255, 190, 190], 44]);
            const a2 = atan2(foe.y - me.y, foe.x - me.x); foe.frozen = 0; foe.frozen_spr = null;
            E.launch(foe, a2, 30); foe.boost = 14; E.launch(me, a2 + PI, 16);
            E.texts.push([foe.x, foe.y - foe.r - 70, "CHUTE FINAL!", [255, 120, 120], 34]);
            for (let i = 0; i < 26; i++) { const a3 = r.uniform(0, 6.28), v = r.uniform(4, 13); E.parts.push([foe.x, foe.y, cos(a3) * v, sin(a3) * v, r.randint(14, 26), r.choice([[240, 240, 245], [200, 200, 210]])]); }
            E.rings.push([foe.x, foe.y, foe.r, 16, 16, [255, 255, 255]]); E.shake = max(E.shake, 18); E.ev("kick", foe.x);
            st.combo = null;
          }
        }
      }
      me.nomove = me.nocollide = busy(E, me);
    },
    end(E, me) { me.st.swing = null; if (me.st.combo !== null) E.foe_of(me).frozen_spr = null; me.st.combo = null; },
    air: (E, me) => { const cb = me.st.combo, sw = me.st.swing; return (cb !== null ? cb.h || 0 : 0) + (sw !== null ? sw.h : 0); },
    on_top: () => true,
    overlay(E, me, ctx, dr, bx, by) {
      if (me.st.sense > 0) {
        dr.text(bx, by - me.r - 58, "!", FMED, [255, 70, 70], "mm", 6, [255, 255, 255]);
        for (let k = 0; k < 6; k++) { const a3 = -PI / 2 + (k - 2.5) * 0.35; dr.line([[bx + cos(a3) * (me.r + 8), by + sin(a3) * (me.r + 8)], [bx + cos(a3) * (me.r + 22), by + sin(a3) * (me.r + 22)]], [255, 90, 90], 3); }
      }
    },
    draw_under(E, me, ctx, dr) {
      const sw = me.st.swing, cb = me.st.combo;
      if (sw !== null && !me.dead) {
        const [ax_, ay_] = sw.anc; dr.line([[ax_, ay_], [me.x, me.y - sw.h]], [120, 120, 135], 6); dr.line([[ax_, ay_], [me.x, me.y - sw.h]], [250, 250, 255], 3);
        for (let j = 0; j < 6; j++) { const a3 = j * PI / 3; dr.line([[ax_, ay_], [ax_ + cos(a3) * 22, ay_ + sin(a3) * 22]], [235, 235, 245], 3); }
        dr.ellipse([ax_ - 9, ay_ - 9, ax_ + 9, ay_ + 9], null, [235, 235, 245], 3);
      }
      if (cb !== null && cb.ph === "shoot") {
        const wx_ = cb.wx ?? me.x, wy_ = cb.wy ?? me.y; dr.line([[me.x, me.y], [wx_, wy_]], [250, 250, 255], 4);
        const rr = 26; dr.ellipse([wx_ - rr, wy_ - rr, wx_ + rr, wy_ + rr], [240, 240, 245], [150, 150, 165], 3);
        for (let j = 0; j < 8; j++) { const a3 = j * PI / 4 + E.f * 0.3; dr.line([[wx_, wy_], [wx_ + cos(a3) * (rr + 10), wy_ + sin(a3) * (rr + 10)]], [170, 170, 185], 3); }
      }
    },
    celebrate(E, me, ph) {
      if (ph % 14 === 4 && ph <= 100) { const r = E.rng; const x_ = r.uniform(120, E.W - 120), y_ = r.choice([r.uniform(E.AY0 - 40, E.AY0 + 240), r.uniform(E.AY1 - 420, E.AY1 - 120)]); me.st.webs_fx.push([x_, y_, 0, r.uniform(70, 120)]); E.ev("web", x_); }
    },
    tick(E, me) { for (const wf of me.st.webs_fx) wf[2] = min(1, wf[2] + 0.2); },
    draw_win(E, me, ctx, dr, wx, wy, ph2) {
      const rk = min(1, ph2 / 12);
      for (let j = 0; j < 16; j++) { const a_ = j * PI / 8; dr.line([[wx, wy], [wx + cos(a_) * 1400 * rk, wy + sin(a_) * 1400 * rk]], [235, 235, 245], 3); }
      for (let rr = 90; rr < 1300 * rk; rr += 85) { const pts = []; for (let j = 0; j < 17; j++) pts.push([wx + cos(j * PI / 8) * rr, wy + sin(j * PI / 8) * rr]); dr.line(pts, [200, 200, 215], 2); }
      for (const [x_, y_, k_, rr0] of me.st.webs_fx) {
        const rr = rr0 * k_; for (let j = 0; j < 8; j++) { const a_ = j * PI / 4; dr.line([[x_, y_], [x_ + cos(a_) * rr, y_ + sin(a_) * rr]], [250, 250, 255], 3); }
        for (const r2 of [rr * 0.35, rr * 0.7, rr]) { const pts = []; for (let j = 0; j < 9; j++) pts.push([x_ + cos(j * PI / 4) * r2, y_ + sin(j * PI / 4) * r2]); dr.line(pts, [230, 230, 240], 2); }
      }
    },
  };
  CHARS.aranha = C;
})();

// ---------------- VENOM ----------------
(() => {
  const COLOR = [225, 225, 240], GOD_R = 116;
  const TENT_DMG = 5, TENT_RANGE = 430, TENT_PULL = 15, BITE_DMG = 14, BITE_HEAL = 6, BITE_CD = 6.0, PUNCH = 7, PUNCH_G = 9, SYMB_HEAL = 2, GOD_TENT_DMG = 4;
  const BALL = {}, GOD = {};
  const symb_heal = (E, me, v) => { if (E.heal(me, v) > 0.5) for (let i = 0; i < 4; i++) E.parts.push([me.x + E.rng.uniform(-me.r * 0.6, me.r * 0.6), me.y + E.rng.uniform(-me.r * 0.3, me.r * 0.5), E.rng.uniform(-1, 1), -2.5, 14, E.rng.choice([[235, 235, 245], [60, 60, 75]])]); };
  const tentacle = (E, me, ox, oy, ang, maxlen, dmg, pull, follow, god = false, n = 2) => {
    const [ex_, ey_] = E.ray_end(ox, oy, ang, me.team); const ml = min(maxlen, hypot(ex_ - ox, ey_ - oy) - 8);
    me.st.tents.push({ x: ox, y: oy, ang, L: 0, ml, t: 0, dmg, pull, follow, god, hit: false, n, wob: E.rng.uniform(0, 6.28), base_r: follow ? me.r : me.base_r * 0.5 });
  };
  const interrupt = (E, me) => { if (me.st.bite !== null) { me.st.bite = null; me.st.next_bite = E.f + 3.0 * E.FPS; } };
  const C = {
    NAME: "VENOM", SIZE: "grande", COLOR, BODY: [40, 40, 52], BOOM_COLS: [[255, 255, 255], [230, 230, 240], [20, 20, 26]],
    SHARDS: [[40, 40, 52], [15, 15, 20], [230, 230, 240], [255, 255, 255]], THEME: [[215, 215, 235], [40, 40, 52], [16, 16, 22], [11, 11, 15]],
    FICHA: ["Tentáculos · 2s", "Mordida · 6s", "Passiva: Simbiose", "ULT: Fúria do Simbionte"], ULT_NAME: "FÚRIA DO SIMBIONTE", GOD_R,
    sprite(E, me, ang) {
      const k = E.qa(ang);
      if (me.god) return spriteCache(GOD, k, () => make_face_ball([[45, 45, 58], [5, 5, 8]], [235, 235, 250], [150, 130, 230], (d, P, q) => venom_face(d, P, q, true), dirAng(k), GOD_R, true));
      return spriteCache(BALL, k, () => make_face_ball([[55, 55, 68], [8, 8, 12]], [255, 255, 255], [170, 170, 210], venom_face, dirAng(k), me.base_r));
    },
    setup(E, me) { me.st = { bite: null, next_bite: 4.0 * E.FPS, tents: [], chomps: [] }; },
    basic(E, me, ox, oy, mult = 1.0) {
      const follow = ox === undefined; if (follow && me.st.bite !== null) return;
      ox = ox ?? me.x; oy = oy ?? me.y; const foe = E.foe_of(me); const ang = atan2(foe.y + foe.vy * 6 - oy, foe.x + foe.vx * 6 - ox);
      tentacle(E, me, ox, oy, ang, TENT_RANGE, TENT_DMG * mult, TENT_PULL, follow, false, 2);
      if (follow) E.texts.push([me.x, me.y - me.r - 60, "TENTÁCULOS!", COLOR, 22]);
      E.ev("tent", ox);
    },
    busy: (E, me) => me.st.bite !== null, interrupt,
    contact(E, me, foe, nx, ny, mx, my) {
      if (me.hitcd) return; const dm = me.god ? PUNCH_G : PUNCH; me.hitcd = 15;
      const dd = E.damage(foe, dm, mx, my, [230, 230, 245], ["path", E.histOf(me), COLOR]);
      if (dd) { E.float_text(foe, `-${round(dd)}`, [235, 235, 250]); symb_heal(E, me, SYMB_HEAL); }
      if (!foe.frozen) { foe.vx += nx * 8; foe.vy += ny * 8; }
      E.rings.push([mx, my, 20, 12, 14, [235, 235, 250]]); E.shake = max(E.shake, me.god ? 8 : 5); E.ev("punch", mx);
    },
    ult_start(E, me) {
      me.god = E.ULT_DUR; me.r = GOD_R; me.st.bite = null;
      E.burst(me.x, me.y, 60, [30, 30, 40], 4, 18, 26); E.burst(me.x, me.y, 30, [230, 230, 245], 3, 12, 30);
      E.rings.push([me.x, me.y, GOD_R, 22, 26, [150, 130, 230]]); E.rings.push([me.x, me.y, GOD_R, 14, 22, [235, 235, 250]]); E.ev("venom_god", me.x);
    },
    ult_end(E, me) { E.float_text(me, "VOLTOU AO NORMAL", COLOR); E.burst(me.x, me.y, 30, [30, 30, 40], 3, 10, 18); },
    update(E, me) {
      const st = me.st, foe = E.foe_of(me), FPS = E.FPS, f = E.f, r = E.rng;
      if (me.god) {
        if (!me.frozen && me.god % FPS === 0) { const a0_ = r.uniform(0, 6.28); for (let j = 0; j < 8; j++) tentacle(E, me, me.x, me.y, a0_ + j * PI / 4, 320, GOD_TENT_DMG, 10, true, true, 1); E.ev("tent_all", me.x); E.shake = max(E.shake, 6); }
        if (r.random() < 0.6) E.parts.push([me.x + r.uniform(-GOD_R, GOD_R), me.y + r.uniform(-GOD_R, GOD_R), 0, -2, 16, r.choice([[30, 30, 40], [220, 220, 235]])]);
      }
      if (st.bite === null && f >= st.next_bite && !me.frozen) { const a_ = atan2(foe.y - me.y, foe.x - me.x); E.launch(me, a_, 30); me.dash = 20; st.bite = { start: f }; E.float_text(me, "MORDIDA!", [235, 235, 250]); E.ev("dash", me.x); }
      const bt = st.bite;
      if (bt !== null) {
        if (me.frozen) interrupt(E, me);
        else if (hypot(me.x - foe.x, me.y - foe.y) < foe.r + me.r + 30 && (E.hook(foe, "air") || 0) <= 25) {
          const dd = E.damage(foe, BITE_DMG, foe.x, foe.y, [230, 60, 110], ["path", E.histOf(me), COLOR]);
          if (dd) E.float_text(foe, `-${round(dd)}`, [255, 120, 160]);
          E.heal(me, BITE_HEAL, true); symb_heal(E, me, SYMB_HEAL);
          st.chomps.push([foe.x, foe.y, 0]); E.burst(foe.x, foe.y, 18, [200, 40, 90], 3, 10, 16);
          if (!foe.frozen) { const a2 = atan2(foe.y - me.y, foe.x - me.x); foe.vx += cos(a2) * 14; foe.vy += sin(a2) * 14; }
          E.shake = max(E.shake, 12); E.ev("bite", foe.x); st.bite = null; st.next_bite = f + BITE_CD * FPS; me.hitcd = 10;
        } else if (f - bt.start > 30) { st.bite = null; st.next_bite = f + 3.0 * FPS; }
      }
      const T1 = 7, T2 = 10, T3 = 18;
      for (const cl of st.tents.slice()) {
        cl.t += 1; if (cl.follow) { cl.x = me.x; cl.y = me.y; }
        const t_ = cl.t; cl.L = cl.ml * (t_ <= T1 ? 1 - (1 - t_ / T1) ** 2 : t_ <= T2 ? 1 : max(0, 1 - (t_ - T2) / (T3 - T2)));
        if (me.frozen && cl.follow) cl.t = max(cl.t, T2);
        if (!cl.hit && t_ <= T2) {
          const p1 = [cl.x + cos(cl.ang) * cl.base_r, cl.y + sin(cl.ang) * cl.base_r], p2 = [cl.x + cos(cl.ang) * (cl.base_r + cl.L), cl.y + sin(cl.ang) * (cl.base_r + cl.L)];
          for (const u of E.enemies(me.team)) {
            if (E.seg_dist(u.x, u.y, p1, p2) < u.r + 14) {
              cl.hit = true; if (E.try_dodge(u, "melee_range")) break;
              const dd = E.damage(u, cl.dmg, u.x, u.y, [230, 230, 245], ["line", [cl.x, cl.y], [u.x, u.y], COLOR, f]);
              if (u.main && dd) E.float_text(u, `-${round(dd)}`, [235, 235, 250]);
              if (cl.follow) symb_heal(E, me, 1);
              if (!u.frozen && !u.nomove) { u.vx -= cos(cl.ang) * cl.pull; u.vy -= sin(cl.ang) * cl.pull; }
              E.burst(u.x, u.y, 8, [40, 40, 50], 3, 8, 12); E.ev("tent_hit", u.x); cl.t = max(cl.t, T2 - 1); break;
            }
          }
        }
        if (cl.t >= T3) st.tents.splice(st.tents.indexOf(cl), 1);
      }
    },
    tick(E, me) { filterIn(me.st.chomps, ch => ++ch[2] <= 14); },
    end(E, me) { me.st.bite = null; me.st.tents.length = 0; },
    aura(E, me, ctx, dr, bx, by) { if (me.god) godAuraDraw(ctx, bx, by, GOD_R, [130, 110, 200]); },
    overlay(E, me, ctx, dr, bx, by) {
      if (me.god) for (let k = 0; k < 10; k++) {
        const an = E.f * 0.09 + k * PI / 5, rr_ = GOD_R + 30 + 6 * sin(E.f * 0.3 + k), rx = bx + cos(an) * rr_, ry = by + sin(an) * rr_;
        dr.line([[rx, ry], [rx + cos(an + 1.4) * 16, ry + sin(an + 1.4) * 16]], [20, 20, 28], 7); dr.line([[rx, ry], [rx + cos(an + 1.4) * 16, ry + sin(an + 1.4) * 16]], [200, 200, 230], 2);
      }
    },
    draw_under(E, me, ctx, dr) {
      for (const cl of me.st.tents) {
        if (cl.L < 4) continue;
        for (let j = 0; j < cl.n; j++) {
          const aj = cl.ang + (j - (cl.n - 1) / 2) * 0.16, uxj = cos(aj), uyj = sin(aj), pts = [];
          for (let i = 0; i < 13; i++) { const k_ = i / 12, d_ = cl.base_r * 0.8 + (cl.L + cl.base_r * 0.2) * k_, wv = sin(k_ * 7 + cl.wob + E.f * 0.6 + j * 2) * 16 * k_ * (1 - k_ * 0.4); pts.push([cl.x + uxj * d_ - uyj * wv, cl.y + uyj * d_ + uxj * wv]); }
          const wd = cl.god ? 16 : 20;
          for (const [col, add, mn] of [[[235, 235, 248], 8, 4], [[14, 14, 20], 2, 4], [[46, 46, 60], 0, 3]]) for (let i = 0; i < 12; i++) dr.line([pts[i], pts[i + 1]], col, max(mn, (wd * (1 - i / 14)) | 0) + add, "round");
          dr.line(pts.slice(2), [170, 170, 200], 2);
          const [tx_, ty_] = pts[12]; dr.polygon([[tx_ + uxj * 20, ty_ + uyj * 20], [tx_ - uyj * 11, ty_ + uxj * 11], [tx_ + uyj * 11, ty_ - uxj * 11]], [14, 14, 20], [235, 235, 248], 3);
        }
      }
    },
    draw_top(E, me, ctx, dr) {
      for (const [x_, y_, t_] of me.st.chomps) {
        if (t_ >= 11) continue; const k_ = min(1, t_ / 5), gap = 46 * (1 - k_), wv = 92, hv = 58;
        for (const sg of [-1, 1]) {
          const cy_ = y_ + sg * (gap + 2);
          dr.chord([x_ - wv, cy_ - hv, x_ + wv, cy_ + hv], ...(sg < 0 ? [180, 360] : [0, 180]), [110, 15, 40], [240, 240, 250], 5);
          for (let i = 0; i < 8; i++) { const t0_ = x_ - wv * 0.9 + i * (1.8 * wv / 8), t1_ = t0_ + 1.8 * wv / 8; dr.polygon([[t0_, cy_], [t1_, cy_], [(t0_ + t1_) / 2, cy_ - sg * 26]], [250, 250, 255], [150, 150, 165], 1); }
        }
      }
    },
    celebrate(E, me, ph) {
      if (ph > 130) return; const r = E.rng;
      if (ph % 26 === 0) { E.rings.push([E.W / 2, (E.AY0 + E.AY1) / 2 - 60, 120, 24, 26, [230, 230, 245]]); E.shake = max(E.shake, 8); E.ev("roar_s"); }
      for (let i = 0; i < 2; i++) E.embers.push([r.uniform(0, E.W), -10, r.uniform(-0.5, 0.5), r.uniform(3, 7), r.uniform(0, 6.28), r.randint(70, 120)]);
    },
    draw_win(E, me, ctx, dr, wx, wy, ph2) {
      const rk = min(1, ph2 / 12), rnd = new Rng(E.SEED + 77);
      for (let j = 0; j < 12; j++) {
        const a_ = j * TAU / 12 + rnd.uniform(-0.2, 0.2), L2 = 620 * rk * rnd.uniform(0.7, 1.1), ph_ = rnd.uniform(0, 6.28), pts = [];
        for (let d_ = 0; d_ <= L2; d_ += 30) { const w_ = sin(d_ / 60 + ph_ + ph2 * 0.15) * 24; pts.push([wx + cos(a_) * d_ - sin(a_) * w_, wy + sin(a_) * d_ + cos(a_) * w_]); }
        if (pts.length > 1) { dr.line(pts, [8, 8, 12], 22, "round"); dr.line(pts, [40, 40, 54], 14, "round"); dr.line(pts, [160, 160, 195], 2); }
      }
    },
    draw_win_fx(E, me, ctx, dr) { for (const e_ of E.embers) { const rr = 5 + (e_[5] % 4); dr.ellipse([e_[0] - rr, e_[1] - rr * 1.4, e_[0] + rr, e_[1] + rr], [14, 14, 20], [150, 150, 185], 2); } },
  };
  CHARS.venom = C;
})();
