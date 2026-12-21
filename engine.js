// ===== motor da batalha (porta do engine.py): simulacao + desenho de um quadro =====
const W = 1080, H = 1920, FPS = 30;
const SIZES = { pequeno: 52, medio: 70, grande: 96 };
const PU = {
  cura: ["CURA", [80, 220, 120]], parede: ["PAREDE", [220, 150, 70]], missil: ["MÍSSIL", [255, 120, 40]],
  congelar: ["CONGELAR", [120, 215, 255]], teleporte: ["TELEPORTE", [185, 105, 255]],
  escudo: ["ESCUDO", [90, 200, 255]], furia: ["FÚRIA", [255, 70, 50]], bomba: ["BOMBA", [255, 200, 60]], clone: ["CLONE", [200, 140, 255]],
  ima: ["ÍMÃ", [255, 90, 90]], espelho: ["ESPELHO", [215, 228, 245]], relogio: ["RELÓGIO", [255, 170, 60]], cogumelo: ["COGUMELO", [255, 80, 70]]
};
// pesos rebalanceados em 21/12 p/ caber os 4 novos sem aumentar a frequencia (spawn segue a cada 8s)
const RARITY = { cura: ["comum", 15], parede: ["comum", 13], escudo: ["comum", 13], missil: ["comum", 11], congelar: ["incomum", 8], teleporte: ["incomum", 8], furia: ["incomum", 7], ima: ["incomum", 7], espelho: ["incomum", 7], bomba: ["raro", 4], relogio: ["raro", 4], cogumelo: ["raro", 4], clone: ["epico", 2] };
const RAR_COL = { comum: [175, 180, 195], incomum: [90, 220, 120], raro: [80, 160, 255], epico: [190, 100, 255] };
const MARK_LIFE = { tiro: 1.5, onda: 1.8, corte: 2.0, magia: 1.4, teia: 2.5, raio: 2.2, explosao: 2.0 };
const MARK_ALPHA = 0.5;

class Unit {
  constructor(name, color, x, y, r, hp, team, main) {
    Object.assign(this, { name, color, x, y, r, hp, maxhp: hp, team, main });
    this.vx = this.vy = 0; this.shown = hp; this.flash = 0; this.dead = false;
    this.boost = 0; this.frozen = 0; this.saved_v = [0, 0]; this.cool = 0;
    this.shield = 0; this.shield_until = 0; this.fury = 0; this.blocked_f = -9;
    this.magnet = 0; this.mirror = 0; this.giant = 0;  // power-ups novos (21/12): ima, espelho, cogumelo
    this.dlevel = 0; this.trail = hp; this.dash = 0; this.ult = 0; this.god = 0; this.kind = "bot"; this.expire = null; this.hitcd = 0;
    this.slow = 0; this.st = {}; this.nomove = false; this.nocollide = false; this.frozen_spr = null; this.ch = null; this.base_r = r;
    this.ai = null; this.spr = null; this.cracks_wall = false; this.held = false; this.lift = 0;
  }
}

// Battle(a, b, seed, mult) = 1x1 classico. Battle([a,b,c,d], seed, {mode:"ffa"|"2v2"|"chefe", mult:[...]}) = 4 lutadores.
// No "chefe" os 3 primeiros sao o time e o 4o e o chefe gigante (vida/raio/dano de BB_CHEFE, em chefe.js).
// team de cada lutador principal continua sendo o slot unico dele (0..3) e os bots herdam o slot do dono,
// entao todo o codigo dos personagens (balls[s.team], u.team === me.team) segue valendo; quem decide
// alianca e E.teams[slot] (FFA: cada um no seu grupo; 2x2: [0,0,1,1]).
function Battle(nameA, nameB, SEED, mult, optsIn) {
  const E = {};
  let names, opts = {};
  if (Array.isArray(nameA)) { names = nameA.slice(); opts = SEED || {}; SEED = nameB; mult = opts.mult; }
  else { names = [nameA, nameB]; opts = optsIn || {}; }
  const N = names.length;
  const CH = names.map(k => CHARS[k]);
  E.mode = N > 2 ? (opts.mode === "2v2" ? "2v2" : opts.mode === "chefe" ? "chefe" : "ffa") : "1x1";
  E.teams = opts.teams || (N === 2 ? [0, 1] : E.mode === "2v2" ? [0, 0, 1, 1] : E.mode === "chefe" ? [0, 0, 0, 1] : names.map((_, i) => i));
  const CHEFE = E.mode === "chefe" ? ((typeof BB_CHEFES !== "undefined" && BB_CHEFES[names[3]]) || (typeof BB_CHEFE !== "undefined" ? BB_CHEFE : { hp: 640, raio: 132, dano: 1 })) : null;
  E.groupOf = team => E.teams[team];
  E.names = names.slice();
  const rng = new Rng(SEED), crng = new Rng(SEED + 12345), drng = new Rng(SEED + 777);  // drng = so desenho
  Object.assign(E, { W, H, FPS, R, SEED, BASE_SPEED: 17, MAX_SPEED: 30, NDIR: 24, ULT_DUR: 10 * FPS, rng, crng, drng, Unit, CH });
  // mapa maior no modo 4: HUD compacta em cima, sem fichas embaixo (960x1240 -> 1008x1540, +30% de area)
  E.arena = N > 2 ? { x0: 36, y0: 316, x1: W - 36, y1: H - 64 } : { x0: 60, y0: 420, x1: W - 60, y1: H - 260 };
  E.AX0 = E.arena.x0; E.AY0 = E.arena.y0; E.AX1 = E.arena.x1; E.AY1 = E.arena.y1;
  const OAX0 = E.arena.x0, OAY0 = E.arena.y0, OAX1 = E.arena.x1, OAY1 = E.arena.y1;
  const NAX0 = 12, NAY0 = 12, NAX1 = W - 12, NAY1 = H - 12;
  const BW = 16, WALL_HALF = 22, PU_R = 38;
  // ajuste fino por personagem so no modo 4 (medido em centenas de lutas; 1x1 intacto)
  const MODE4_MULT = { ferro: 1.1, destino: 1.12, hulk: 0.98, wolverine: 1.02, aranha: 1.1, venom: 0.85, thor: 1.08, loki: 1.02, capitao: 0.88, caveira: 1.05, superman: 1.08, darkseid: 1.22, gambit: 1.05, vampira: 0.9, batman: 0.92, lanterna: 1.0, godzilla: 1.35, kong: 1.35 };
  // MODE4_MULT e calibracao do FFA/2x2; o chefe tem calibracao propria (BB_CHEFE)
  const MULT = names.map((k, i) => ((mult && mult[i]) || 1.0) * (N > 2 && E.mode !== "chefe" ? (MODE4_MULT[k] || 1) : 1));
  if (CHEFE) MULT[3] *= CHEFE.dano;
  const MAXHP = 200;
  const MODE4_DMG = 0.72;  // dano global do modo 4 (ajuste de duracao sem mexer no 1x1)
  const hook = E.hook = (b, name, ...a) => {
    const fn = b && b.ch ? b.ch[name] : null; if (!fn) return undefined;
    const prev = E._actor; E._actor = b;  // quem esta agindo (p/ creditar dano/ULT no modo 4)
    try { return fn(E, b, ...a); } finally { E._actor = prev; }
  };
  const hookd = (b, name, def, ...a) => { const v = hook(b, name, ...a); return v === undefined ? def : v; };
  const launch = E.launch = (u, ang, sp) => { u.vx = sp * cos(ang); u.vy = sp * sin(ang); };
  const SPAWN = E.mode === "chefe"
    ? [[0.2, 0.13], [0.8, 0.13], [0.5, 0.36], [0.5, 0.8]].map(([fx, fy]) => [E.AX0 + fx * (E.AX1 - E.AX0), E.AY0 + fy * (E.AY1 - E.AY0)])
    : N > 2
    ? [[0.2, 0.15], [0.8, 0.15], [0.2, 0.85], [0.8, 0.85]].map(([fx, fy]) => [E.AX0 + fx * (E.AX1 - E.AX0), E.AY0 + fy * (E.AY1 - E.AY0)])
    : [[300, 900], [780, 1300]];
  // modo de 4: bolinhas ~18% menores (pedido 21/12) p/ a batalha ficar
  // menos confusa; hitbox e desenho seguem o raio. 1x1 e chefe intactos.
  const ESCALA4 = (E.mode === "ffa" || E.mode === "2v2") ? 0.82 : 1;
  const balls = E.balls = names.map((k, i) => {
    const u = new Unit(CH[i].NAME, CH[i].BODY, SPAWN[i][0], SPAWN[i][1], round(SIZES[CH[i].SIZE] * ESCALA4), MAXHP, i, true);
    u.ch = CH[i]; u.slot = i; return u;
  });
  if (opts.carry && N === 2) {  // modo infinito: o campeao mantem vida/ULT e fica onde estava (fluxo continuo)
    balls[0].hp = balls[0].shown = balls[0].trail = clamp(opts.carry.hp, 1, MAXHP);
    balls[0].ult = clamp(opts.carry.ult || 0, 0, 100);
    if (opts.carry.x !== undefined) {
      balls[0].x = clamp(opts.carry.x, E.AX0 + balls[0].r, E.AX1 - balls[0].r);
      balls[0].y = clamp(opts.carry.y, E.AY0 + balls[0].r, E.AY1 - balls[0].r);
      // desafiante entra direto, no spawn mais longe do campeao
      const spawns = [[300, 900], [780, 1300]];
      const longe = spawns.reduce((a, s) => hypot(s[0] - balls[0].x, s[1] - balls[0].y) > hypot(a[0] - balls[0].x, a[1] - balls[0].y) ? s : a);
      balls[1].x = longe[0]; balls[1].y = longe[1];
    }
  }
  if (CHEFE) {  // chefe gigante turbinado: vida e raio escalados (ficha em chefe.js)
    const boss = balls[3];
    boss.isBoss = true; boss.base_r = boss.r = CHEFE.raio;
    boss.hp = boss.maxhp = boss.shown = boss.trail = CHEFE.hp;
    E.boss = boss;
  }
  const im = balls[0], doom = balls[1];
  for (const b of balls) launch(b, rng.uniform(0, 6.28), E.BASE_SPEED);
  if (opts.carry && N === 2 && opts.carry.vx !== undefined) {  // campeao segue com o embalo que tinha
    balls[0].vx = opts.carry.vx; balls[0].vy = opts.carry.vy;
    const sp = hypot(balls[0].vx, balls[0].vy);
    if (sp < 6) launch(balls[0], atan2(balls[1].y - balls[0].y, balls[1].x - balls[0].x), E.BASE_SPEED);
  }
  const bots = E.bots = [];
  const shots = E.shots = [], missiles = E.missiles = [], parts = E.parts = [], texts = E.texts = [], walls = E.walls = [], pups = E.pups = [], events = E.events = [];
  const bombs = E.bombs = [], clones = E.clones = [], slashes = E.slashes = [];
  const tickbombs = E.tickbombs = [];  // bomba-relogio colada num lutador
  const rings = E.rings = [], confetti = [], embers = E.embers = [], bolts_ = E.bolts_ = [], smoke = E.smoke = [];
  const shards = E.shards = [], marks = E.marks = [], cracks = E.cracks = [], scorches = E.scorches = [], craters = E.craters = [];
  E.SHOT_KINDS = {}; E.HIST = new Map();
  const PU_ONCE = new Set(["clone"]); const PU_USED = new Set(); E.last_pu = null;
  E.THEME = new Rng(SEED * 7919).choice(names.map((_, i) => i));
  // arena tematica (arenas.js): so visual, nao consome sorteio da luta. Automatica =
  // arena da casa do lutador sorteado acima (chefe: espaco); manual vem em opts.arena.
  E.arenaTema = typeof BB_ARENAS !== "undefined"
    ? BB_ARENAS.resolver(opts.arena || "auto", names, E.mode, E.THEME) : null;
  const palTema = E.arenaTema ? BB_ARENAS.tema(E.arenaTema).pal : null;
  const [TH_BORDER, TH_GRID, TH_FLOOR, TH_BG] = palTema
    ? [palTema.border, palTema.grid, palTema.floor, palTema.bg] : CH[E.THEME].THEME;
  E.TH = { TH_BORDER, TH_GRID, TH_FLOOR, TH_BG };
  E.f = 0; E.end_f = null; E.winner = null; E.loser = null; E.eliminated = []; E.winnerGroup = null; E.shake = 0; E.flash_a = 0; E.KILL = null;
  E.impact = null; E.impact_used = false; E.BROKEN = false; E.break_f = null; E.cine = null; E.win_start = [W / 2, H / 2];
  E.next_shot = 2.0 * FPS; E.next_pu = 8.0 * FPS; E.last_bump = 0; E.ULTLOG = []; E.timeout = false;
  // eventos raros (eventos.js): no maximo 1 por luta; chefe fora dos novos
  const EVCFG = typeof BB_EVENTOS !== "undefined" ? BB_EVENTOS : { chanceJoia: 0.015, chancePortal: 0.015, chanceThanos: 0.015, elencoPortal: [], portalSegundos: 10, thanosSegundos: 12 };
  const erng = new Rng(SEED + 424242);
  E.evento = null; E.eventoBanner = null; E.forma = null; E.portais = [];
  E.eventoForcado = opts.evento || (typeof BB_EVENTO_FORCADO !== "undefined" ? BB_EVENTO_FORCADO : null);
  E.semEventos = !!(opts.semEventos || E.eventoForcado === "nenhum");  // modo infinito: sem eventos raros
  if (E.semEventos) E.eventoForcado = null;
  E.eventoAgendado = null;
  if (E.mode !== "chefe" && !E.semEventos) {
    if (E.eventoForcado === "garantido")  // opcao da interface: sorteia um dos quatro
      E.eventoForcado = erng.choice(["arena", "joia", "portal", "thanos"]);
    if (E.eventoForcado && E.eventoForcado !== "arena")
      E.eventoAgendado = { tipo: E.eventoForcado === "circulo" || E.eventoForcado === "octogono" ? "joia" : E.eventoForcado, forma: E.eventoForcado === "circulo" || E.eventoForcado === "octogono" ? E.eventoForcado : null, em: 5 * FPS };
    else if (!E.eventoForcado) {
      const r_ = erng.random(), cj = EVCFG.chanceJoia, cp = cj + EVCFG.chancePortal, ct = cp + EVCFG.chanceThanos;
      const tipo = r_ < cj ? "joia" : r_ < cp ? "portal" : r_ < ct ? "thanos" : null;
      if (tipo) E.eventoAgendado = { tipo, forma: null, em: round(erng.uniform(12, 28) * FPS) };
    }
  }
  const IMPACT_LEN = 12, IMPACT_DMG = 15, CINE = 34, CELEB = 44;
  // modo infinito: explosao quase imediata (8 quadros) p/ o desafiante entrar
  // sem pausa; nos outros modos o swell de 24 quadros continua igual
  const SWELL = opts.morteRapida ? 8 : 24;
  Object.assign(E, { SWELL, CELEB, CINE, BW });
  const CRACK_SPEED = 22, BREAK_SPEED = 23.5, BREAK_CHANCE = 0.008, BREAK_MIN_T = 15 * FPS;  // calibrado: ~3% das lutas (1 em 30-40), medido em simulacao
  const BOMB_LAND = 12, BOMB_FUSE = 2 * FPS, BOMB_R = 165;
  const team_col = E.team_col = b => b.ch ? b.ch.COLOR : [255, 255, 255];
  const qa = E.qa = a => pmod(round(a / TAU * 24), 24);
  const ev = E.ev = (kind, x = W / 2) => { events.push([E.f, kind, x]); };
  const burst = E.burst = (x, y, n, col, vmin = 4, vmax = 12, life = 18) => {
    for (let i = 0; i < n; i++) { const a = rng.uniform(0, 6.28), v = rng.uniform(vmin, vmax); parts.push([x, y, cos(a) * v, sin(a) * v, life, col]); }
  };
  const float_text = E.float_text = (u, txt, col) => {
    if (txt.startsWith("-") && u.blocked_f === E.f) return;
    texts.push([u.x, u.y - u.r - 60, txt, col, 40]);
  };
  const enemies = E.enemies = team => balls.concat(bots).filter(u => !u.dead && E.groupOf(u.team) !== E.groupOf(team));
  const nearest = E.nearest = (team, x, y) => {
    let best = null, bd = 1e18; for (const u of enemies(team)) { const d = hypot(u.x - x, u.y - y); if (d < bd) { bd = d; best = u; } } return best;
  };
  const seg_dist = E.seg_dist = (px, py, p1, p2) => {
    const [x1, y1] = p1, [x2, y2] = p2; const dx = x2 - x1, dy = y2 - y1; const L = dx * dx + dy * dy || 1;
    const u = clamp(((px - x1) * dx + (py - y1) * dy) / L, 0, 1); return hypot(px - (x1 + u * dx), py - (y1 + u * dy));
  };
  const seg_closest = (px, py, p1, p2) => {
    const [x1, y1] = p1, [x2, y2] = p2; const dx = x2 - x1, dy = y2 - y1; const L2 = dx * dx + dy * dy || 1;
    const u = clamp(((px - x1) * dx + (py - y1) * dy) / L2, 0, 1); return [x1 + u * dx, y1 + u * dy];
  };
  const blocked = E.blocked = (x, y, r, team) => {
    for (const w of walls) if (E.groupOf(w.owner) !== E.groupOf(team) && seg_dist(x, y, w.p1, w.p2) < r + 10) { burst(x, y, 8, [220, 150, 70], 3, 8, 12); ev("block", x); return true; }
    return false;
  };
  const ray_end = E.ray_end = (x, y, a, team) => {
    const dx = cos(a), dy = sin(a); let best = 3000;
    for (const [lim, comp, d_] of [[E.AX0, x, dx], [E.AX1, x, dx], [E.AY0, y, dy], [E.AY1, y, dy]]) {
      if (d_ !== 0) { const tt = (lim - comp) / d_; if (tt > 0) best = min(best, tt); }
    }
    for (const w of walls) {
      if (E.groupOf(w.owner) === E.groupOf(team)) continue;
      const [x1, y1] = w.p1, [x2, y2] = w.p2; const ex = x2 - x1, ey = y2 - y1; const den = dx * ey - dy * ex;
      if (abs(den) < 1e-9) continue;
      const tt = ((x1 - x) * ey - (y1 - y) * ex) / den, uu = ((x1 - x) * dy - (y1 - y) * dx) / den;
      if (tt > 0 && uu >= 0 && uu <= 1) best = min(best, tt);
    }
    return [x + dx * best, y + dy * best];
  };
  const ult_active = E.ult_active = b => !!hookd(b, "ult_active", b.god > 0);
  const try_dodge = E.try_dodge = (u, kind) => !!(u.main && E.end_f === null && hookd(u, "dodge", false, kind));
  const heal = E.heal = (u, v, show = false, col = [120, 255, 150]) => {
    if (u.dead || u.hp <= 0 || E.end_f !== null) return 0;
    const h_ = min(v, u.maxhp - u.hp); u.hp += h_;
    if (show && h_ >= 1) texts.push([u.x, u.y - u.r - 30, `+${round(h_)}`, col, 30]);
    return h_;
  };
  // inimigo principal mais perto (no 1x1 e o outro; no modo 4, mira em quem esta perto e vivo)
  const foe_of = E.foe_of = b => {
    let best = null, bd = 1e18, any = null, ad = 1e18;
    for (const u of balls) {
      if (u === b || E.groupOf(u.team) === E.groupOf(b.team)) continue;
      const d = hypot(u.x - b.x, u.y - b.y);
      if (d < ad) { ad = d; any = u; }
      if (!u.dead && u.hp > 0 && d < bd) { bd = d; best = u; }
    }
    return best || any || b;
  };
  const damage = E.damage = (u, dmg, x, y, col, src = null) => {
    if (u.dead) return 0;
    // atacante: quem esta agindo (hook/tiro/bot/bomba), senao o inimigo mais perto da vitima
    const act = E._actor;
    const att_ = (act && act.team !== undefined && E.groupOf(act.team) !== E.groupOf(u.team)) ? balls[act.team] : foe_of(u);
    dmg *= MULT[att_.team] * (N > 2 ? MODE4_DMG : 1);
    if (!att_.dead) dmg = hookd(att_, "damage_out", dmg, dmg);
    if (att_.giant) dmg *= 1.3;  // cogumelo gigante: +30% de dano
    if (u.main) dmg = hookd(u, "damage_in", dmg, dmg);
    if (u.main && u.shield > 0 && E.end_f === null) {
      u.shield -= 1; u.blocked_f = E.f; burst(x, y, 12, [150, 230, 255], 3, 9, 14); rings.push([u.x, u.y, u.r + 20, 6, 10, [170, 235, 255]]);
      if (u.shield === 0) shield_break(u);
      else { texts.push([u.x, u.y - u.r - 60, "BLOQUEOU!", [150, 230, 255], 30]); ev("shield_hit", x); }
      return 0;
    }
    if (u.main && dmg >= IMPACT_DMG && !E.impact_used && E.end_f === null && u.hp - dmg > 0 && E.f >= 8 * FPS) {
      E.impact_used = true; E.impact = { x, y, start: E.f + 1 }; ev("impact", x);
    }
    u.hp -= dmg; u.flash = 6; burst(x, y, u.main ? 10 : 6, col);
    if (u.main && u.mirror > 0 && att_ !== u && !att_.dead && att_.hp > 0 && dmg >= 1 && E.end_f === null) {
      const refl = dmg * 0.4; att_.hp -= refl; att_.flash = 6;  // espelho: devolve 40% sem recursao
      burst(att_.x, att_.y, 8, [215, 228, 245], 3, 9, 14);
      if (refl >= 1) float_text(att_, `-${round(refl)}`, [215, 228, 245]);
      ev("shield_hit", att_.x);
    }
    if (u.main && u.hp <= 0 && src !== null) {
      // trajetoria da camera lenta so no golpe que encerra a luta (sobra 1 grupo)
      const aliveGroups = new Set(balls.filter(b_ => b_.hp > 0).map(b_ => E.groupOf(b_.team)));
      if (aliveGroups.size <= 1) E.KILL = src;
    }
    if (E.end_f === null) {
      const att = att_;
      // carga de ULT (revisao 20/12: ULT mais cedo, ~20s; era 0.42/0.30 sem passiva)
      if (att.ult < 100 && !ult_active(att)) att.ult = min(100, att.ult + dmg * 0.58 * (att.isBoss ? 0.45 : 1));
      if (u.main && u.ult < 100 && !ult_active(u)) u.ult = min(100, u.ult + dmg * 0.42 * (u.isBoss ? 0.35 : 1));
    }
    if (!u.main && u.hp <= 0 && !u.dead) {
      u.dead = true; burst(u.x, u.y, 26, [170, 175, 185], 4, 12, 20); burst(u.x, u.y, 10, team_col(balls[u.team]), 3, 8, 16); ev("botdie", u.x);
    } else ev("hit", x);
    return dmg;
  };
  const hist = u => E.HIST.get(u) ? E.HIST.get(u).slice() : [];
  E.histOf = hist;
  const fire_basic = b => { hook(b, "basic"); for (const c of clones) if (c.owner === b) hook(b, "basic", c.x, c.y, 0.5); };
  E.add_slash = (x, y, ang, L = 120, n = 3, life = 12, big = false) => slashes.push([x, y, ang, L, n, life, life, big]);

  function spawn_pu() {
    let x, y;
    for (let k = 0; k < 50; k++) {
      x = rng.uniform(E.AX0 + 80, E.AX1 - 80); y = rng.uniform(E.AY0 + 80, E.AY1 - 80);
      if (dentroDaForma(x, y, 60) && balls.every(b => hypot(x - b.x, y - b.y) > 220) && pups.every(p => hypot(x - p.x, y - p.y) > 150)) break;
    }
    const opts = Object.keys(RARITY).filter(k => !(PU_ONCE.has(k) && PU_USED.has(k)) && k !== E.last_pu);
    const kind = rng.choices(opts, opts.map(k => RARITY[k][1]));
    E.last_pu = kind; if (PU_ONCE.has(kind)) PU_USED.add(kind);
    pups.push({ x, y, kind, born: E.f }); burst(x, y, 12, PU[kind][1], 2, 6, 14); ev("spawn", x);
  }
  function apply_pu(b, kind) {
    const i = b.team, o = foe_of(b), col = PU[kind][1]; E._actor = b;
    if (kind === "cura") { const hh = min(30, b.maxhp - b.hp); b.hp += hh; float_text(b, `+${hh | 0}`, col); burst(b.x, b.y, 20, col, 3, 9, 22); }
    else if (kind === "parede") {
      const dx = o.x - b.x, dy = o.y - b.y, dist = hypot(dx, dy) || 1, nx = dx / dist, ny = dy / dist;
      const cx = b.x + nx * min(dist * 0.45, 200), cy = b.y + ny * min(dist * 0.45, 200), px = -ny * 150, py = nx * 150;
      walls.push({ p1: [cx + px, cy + py], p2: [cx - px, cy - py], owner: i, col: team_col(b), until: E.f + 5 * FPS }); float_text(b, "PAREDE!", col);
    } else if (kind === "missil") {
      const a = atan2(o.y - b.y, o.x - b.x);
      missiles.push({ x: b.x + cos(a) * b.r, y: b.y + sin(a) * b.r, a, team: i, col: team_col(b), life: 5 * FPS, trail: [], path: [] }); float_text(b, "MÍSSIL!", col);
    } else if (kind === "congelar") {
      if (!o.frozen) o.saved_v = [o.vx, o.vy];
      o.frozen = (2.5 * FPS) | 0; o.vx = o.vy = 0; float_text(o, "CONGELADO!", col); burst(o.x, o.y, 24, col, 3, 10, 22);
    } else if (kind === "teleporte") {
      burst(b.x, b.y, 24, col, 3, 12, 20);
      const sp = hypot(o.vx, o.vy); let bx_, by_;
      if (sp > 1) { bx_ = -o.vx / sp; by_ = -o.vy / sp; } else { const dd = hypot(o.x - b.x, o.y - b.y) || 1; bx_ = (o.x - b.x) / dd; by_ = (o.y - b.y) / dd; }
      let x = o.x + bx_ * (b.r + o.r + 50), y = o.y + by_ * (b.r + o.r + 50);
      if (!(E.AX0 + b.r <= x && x <= E.AX1 - b.r && E.AY0 + b.r <= y && y <= E.AY1 - b.r)) { x = o.x - bx_ * (b.r + o.r + 50); y = o.y - by_ * (b.r + o.r + 50); }
      b.x = clamp(x, E.AX0 + b.r, E.AX1 - b.r); b.y = clamp(y, E.AY0 + b.r, E.AY1 - b.r); burst(b.x, b.y, 24, col, 3, 12, 20); float_text(b, "TELEPORTE!", col);
    } else if (kind === "escudo") { b.shield = 3; b.shield_until = E.f + 8 * FPS; float_text(b, "ESCUDO!", col); burst(b.x, b.y, 20, col, 3, 9, 20); }
    else if (kind === "furia") { b.fury = 5 * FPS; float_text(b, "FÚRIA!", col); burst(b.x, b.y, 26, col, 3, 11, 20); }
    else if (kind === "bomba") {
      const tx = clamp(o.x + rng.uniform(-50, 50), E.AX0 + 40, E.AX1 - 40), ty = clamp(o.y + rng.uniform(-50, 50), E.AY0 + 40, E.AY1 - 40);
      bombs.push({ x0: b.x, y0: b.y, tx, ty, x: b.x, y: b.y, start: E.f, team: i, path: [], h: 0 }); float_text(b, "BOMBA!", col);
    } else if (kind === "ima") { b.magnet = 4 * FPS; float_text(b, "ÍMÃ!", col); burst(b.x, b.y, 22, col, 3, 10, 20); rings.push([b.x, b.y, b.r, 10, 14, col]); }
    else if (kind === "espelho") { b.mirror = 6 * FPS; float_text(b, "ESPELHO!", col); burst(b.x, b.y, 22, col, 3, 10, 20); rings.push([b.x, b.y, b.r + 16, 6, 12, col]); }
    else if (kind === "relogio") {
      // cola no inimigo mais perto; encostar em outro lutador inimigo passa a bomba adiante
      tickbombs.push({ holder: o, owner: i, until: E.f + 3.5 * FPS, grace: E.f + 0.8 * FPS, lastTick: 0 });
      float_text(o, "RELÓGIO!", col); burst(o.x, o.y, 18, col, 3, 10, 18);
    } else if (kind === "cogumelo") {
      b.giant = 6 * FPS;
      if (!b.god) b.r = min(150, round(b.base_r * (b.isBoss ? 1.22 : 1.45)));
      b.x = clamp(b.x, E.AX0 + b.r, E.AX1 - b.r); b.y = clamp(b.y, E.AY0 + b.r, E.AY1 - b.r);
      float_text(b, "GIGANTE!", col); burst(b.x, b.y, 30, col, 3, 12, 22); rings.push([b.x, b.y, b.r, 14, 16, col]); E.shake = max(E.shake, 8);
    } else if (kind === "clone") {
      const a_ = atan2(o.y - b.y, o.x - b.x) + PI;
      clones.push({ owner: b, x: b.x + cos(a_) * 120, y: b.y + sin(a_) * 120, until: E.f + 6 * FPS });
      float_text(b, "CLONE!", col); burst(b.x, b.y, 30, col, 3, 12, 22); rings.push([b.x, b.y, b.r, 12, 16, col]);
    }
    // sons originais reaproveitados (audio.js intacto): ima~teleporte, espelho~escudo, relogio~bomba, cogumelo~furia
    const SOM_PU = { ima: "pu_teleporte", espelho: "pu_escudo", relogio: "pu_bomba", cogumelo: "pu_furia" };
    ev(SOM_PU[kind] || "pu_" + kind, b.x);
  }
  E.apply_pu = apply_pu;  // p/ testes forcados
  E.spawn_pu_kind = (kind, x, y) => { pups.push({ x: x ?? (E.AX0 + E.AX1) / 2, y: y ?? (E.AY0 + E.AY1) / 2, kind, born: E.f }); };
  function shield_break(u, small = false) {
    u.shield = 0;
    for (let k = 0; k < (small ? 10 : 22); k++) {
      const a = crng.uniform(0, 6.28), v = crng.uniform(4, 13);
      shards.push([u.x + cos(a) * (u.r + 18), u.y + sin(a) * (u.r + 18), cos(a) * v, sin(a) * v - 2, crng.uniform(0, 6.28), crng.uniform(-0.4, 0.4),
        crng.uniform(6, 13), crng.choice([[150, 230, 255], [210, 245, 255], [90, 200, 255]]), crng.randint(20, 34)]);
    }
    rings.push([u.x, u.y, u.r + 20, 10, 12, [200, 240, 255]]);
    if (!small) texts.push([u.x, u.y - u.r - 60, "ESCUDO QUEBROU!", [150, 230, 255], 34]);
    ev("shield_break", u.x);
  }
  function update_bombs_clones() {
    for (const bm of bombs.slice()) {
      const t = E.f - bm.start;
      if (t <= BOMB_LAND) {
        const k = t / BOMB_LAND; bm.x = bm.x0 + (bm.tx - bm.x0) * k; bm.y = bm.y0 + (bm.ty - bm.y0) * k; bm.h = 4 * k * (1 - k) * 90;
        bm.path.push([E.f, bm.x, bm.y]);
        if (t === BOMB_LAND) { ev("bomb_land", bm.x); burst(bm.x, bm.y, 8, [160, 160, 170], 2, 6, 12); }
      } else if (t < BOMB_LAND + BOMB_FUSE) { if ((t - BOMB_LAND) % 15 === 0) ev("bomb_tick", bm.x); }
      else {
        const x = bm.x, y = bm.y; bombs.splice(bombs.indexOf(bm), 1); E._actor = balls[bm.team];
        for (const u of enemies(bm.team)) {
          const dd = hypot(u.x - x, u.y - y);
          if (dd < BOMB_R + u.r * 0.5) {
            const dmg = u.main ? 20 : 99;
            const dd_ = damage(u, dmg, u.x, u.y, [255, 160, 60], ["path", bm.path.slice(), [255, 170, 60]]);
            if (u.main) float_text(u, `-${round(dd_)}`, [255, 140, 40]);
            if (!u.frozen) { const nx = (u.x - x) / (dd || 1), ny = (u.y - y) / (dd || 1); u.vx += nx * 22; u.vy += ny * 22; }
          }
        }
        burst(x, y, 60, [255, 160, 60], 4, 18, 26); burst(x, y, 30, [255, 240, 180], 3, 12, 18); burst(x, y, 24, [90, 90, 100], 2, 8, 30);
        rings.push([x, y, 30, 22, 18, [255, 220, 140]]); rings.push([x, y, 20, 14, 16, [255, 120, 40]]);
        craters.push(make_crater(x, y, 62)); E.shake = max(E.shake, 20); E.flash_a = max(E.flash_a, 0.25); ev("bomb_boom", x);
      }
    }
    for (const c of clones.slice()) {
      const b = c.owner;
      if (E.f >= c.until || b.dead || E.end_f !== null) { burst(c.x, c.y, 24, [200, 140, 255], 3, 10, 18); clones.splice(clones.indexOf(c), 1); ev("clone_off", c.x); continue; }
      const sp = hypot(b.vx, b.vy); let tx, ty;
      if (sp > 1) { tx = b.x - b.vx / sp * 120; ty = b.y - b.vy / sp * 120; } else { tx = b.x - 120; ty = b.y; }
      tx += cos(E.f * 0.07) * 30; ty += sin(E.f * 0.09) * 30;
      c.x += (tx - c.x) * 0.12; c.y += (ty - c.y) * 0.12;
      c.x = clamp(c.x, E.AX0 + R, E.AX1 - R); c.y = clamp(c.y, E.AY0 + R, E.AY1 - R);
      if (E.f % 3 === 0) parts.push([c.x + rng.uniform(-20, 20), c.y + rng.uniform(-20, 20), 0, -1, 12, [200, 150, 255]]);
    }
  }
  function update_new_pus() {
    for (const b of balls) {
      if (b.magnet > 0) {
        b.magnet -= 1;
        if (!b.dead && b.hp > 0 && E.end_f === null) {
          for (const u of enemies(b.team)) {
            if (u.frozen || u.held || u.nomove) continue;
            const dx = b.x - u.x, dy = b.y - u.y, dd = hypot(dx, dy) || 1;
            if (dd < 580 && dd > b.r + u.r + 6) { const pull = u.isBoss ? 0.25 : 0.9; u.vx += dx / dd * pull; u.vy += dy / dd * pull; }
          }
          if (E.f % 4 === 0) { const a = rng.uniform(0, 6.28); parts.push([b.x + cos(a) * (b.r + 70), b.y + sin(a) * (b.r + 70), -cos(a) * 6, -sin(a) * 6, 10, [255, 120, 120]]); }
        }
      }
      if (b.mirror > 0) b.mirror -= 1;
      if (b.giant > 0) {
        b.giant -= 1;
        if (b.giant === 0 && !b.god && !b.dead) { b.r = b.base_r; burst(b.x, b.y, 16, [255, 120, 110], 3, 9, 16); ev("armor_off", b.x); }
      }
    }
    for (const tb of tickbombs.slice()) {
      const h = tb.holder;
      if (E.end_f !== null || !h || h.dead || h.hp <= 0) { tickbombs.splice(tickbombs.indexOf(tb), 1); continue; }
      const left = tb.until - E.f;
      if (left <= 0) {
        tickbombs.splice(tickbombs.indexOf(tb), 1);
        const x = h.x, y = h.y; E._actor = balls[tb.owner];
        for (const u of enemies(tb.owner)) {
          const dd = hypot(u.x - x, u.y - y);
          if (dd < 175 + u.r * 0.5) {
            const dd_ = damage(u, u.main ? 18 : 60, u.x, u.y, [255, 170, 60], ["path", hist(h), [255, 170, 60]]);
            if (u.main) float_text(u, `-${round(dd_)}`, [255, 140, 40]);
            if (!u.frozen) { const nx = (u.x - x) / (dd || 1), ny = (u.y - y) / (dd || 1); u.vx += nx * 20; u.vy += ny * 20; }
          }
        }
        burst(x, y, 55, [255, 170, 60], 4, 17, 24); burst(x, y, 26, [255, 240, 180], 3, 11, 16);
        rings.push([x, y, 30, 20, 16, [255, 220, 140]]); craters.push(make_crater(x, y, 55));
        E.shake = max(E.shake, 18); E.flash_a = max(E.flash_a, 0.22); ev("bomb_boom", x);
        continue;
      }
      if (E.f - tb.lastTick >= (left < FPS ? 8 : 15)) { tb.lastTick = E.f; ev("bomb_tick", h.x); }
      // passa adiante encostando num lutador de outro grupo (depois da graca inicial)
      if (E.f >= tb.grace) for (const u of balls) {
        if (u === h || u.dead || u.hp <= 0 || E.groupOf(u.team) === E.groupOf(h.team)) continue;
        if (hypot(u.x - h.x, u.y - h.y) < u.r + h.r + 4) {
          tb.holder = u; tb.grace = E.f + 0.8 * FPS;
          float_text(u, "PASSOU!", [255, 170, 60]); burst(u.x, u.y, 14, [255, 170, 60], 3, 9, 14); ev("pu_bomba", u.x);
          break;
        }
      }
    }
  }
  function shatter(b) {
    const cols = b.ch.SHARDS;
    for (let k = 0; k < 18 + 6 * b.dlevel; k++) {
      const a = crng.uniform(0, TAU), v = crng.uniform(6, 16), sz = crng.uniform(8, 18);
      shards.push([b.x + cos(a) * b.r * 0.8, b.y + sin(a) * b.r * 0.8, cos(a) * v, sin(a) * v - 3, crng.uniform(0, 6.28), crng.uniform(-0.4, 0.4), sz, crng.choice(cols), crng.randint(28, 44)]);
    }
    rings.push([b.x, b.y, b.r, 10, 14, [255, 255, 255]]); b.flash = 8; E.shake = max(E.shake, 10); ev("shatter", b.x);
  }
  const wall_mark = E.wall_mark = (x, y, col, r, tipo = "tiro") => {
    if (E.BROKEN) return;
    const dl = abs(x - E.AX0), dr_ = abs(x - E.AX1), dt = abs(y - E.AY0), db = abs(y - E.AY1), m_ = min(dl, dr_, dt, db);
    x = clamp(x, E.AX0 + 24, E.AX1 - 24); y = clamp(y, E.AY0 + 24, E.AY1 - 24); let n;
    if (m_ === dl) { x = E.AX0; n = [1, 0]; } else if (m_ === dr_) { x = E.AX1; n = [-1, 0]; } else if (m_ === dt) { y = E.AY0; n = [0, 1]; } else { y = E.AY1; n = [0, -1]; }
    tipo = MARK_LIFE[tipo] ? tipo : "tiro";
    const rr = tipo === "tiro" ? max(7, min(13, r * 0.8)) : max(10, min(30, r));
    const streaks = []; const ns = crng.randint(3, 5); for (let k = 0; k < ns; k++) streaks.push([crng.uniform(-1.2, 1.2), crng.uniform(0.9, 1.7)]);
    const life = (MARK_LIFE[tipo] * FPS) | 0;
    marks.push([x, y, col, rr, life, n, streaks, tipo, life, crng.random()]);
    if (tipo === "onda") for (let k = 0; k < 10; k++) parts.push([x + crng.uniform(-40, 40) * abs(n[1]), y + crng.uniform(-40, 40) * abs(n[0]), n[0] * crng.uniform(1, 4) + crng.uniform(-2, 2), n[1] * crng.uniform(1, 4) + crng.uniform(-2, 2), 16, [170, 160, 140]]);
    if (marks.length > 60) marks.shift();
  };
  const dmg_level = b => { const fr = b.hp / b.maxhp; return fr < 0.25 ? 3 : fr < 0.5 ? 2 : fr < 0.75 ? 1 : 0; };
  E.dmg_level = dmg_level;
  function crack(pt, nrm, power) {
    const [x0, y0] = pt, [nx, ny] = nrm; const k = min(1.6, power / CRACK_SPEED); const lines = [];
    const base = atan2(-ny, -nx);
    const angs = [base - 1.45, base + 1.45]; const nn = crng.randint(3, 5); for (let i = 0; i < nn; i++) angs.push(base + crng.uniform(-1.1, 1.1));
    angs.forEach((a, j) => {
      const L = (j < 2 ? crng.uniform(55, 115) : crng.uniform(14, 30)) * k;
      const pts = [[x0, y0]]; let d_ = 0, x_ = x0, y_ = y0;
      while (d_ < L) {
        const st = crng.uniform(6, 12); d_ += st; const aa = a + crng.uniform(-0.35, 0.35);
        x_ += cos(aa) * st; y_ += sin(aa) * st;
        if (j < 2) {
          const dep = (x_ - x0) * -nx + (y_ - y0) * -ny;
          if (dep > BW - 5) { x_ += nx * (dep - (BW - 5)); y_ += ny * (dep - (BW - 5)); }
          if (dep < 2) { x_ -= nx * (2 - dep); y_ -= ny * (2 - dep); }
        }
        pts.push([x_, y_]);
        if (j < 2 && crng.random() < 0.35) { const ba = a + crng.choice([-1, 1]) * crng.uniform(0.4, 0.9), bl = crng.uniform(5, 10); lines.push([[x_, y_], [x_ + cos(ba) * bl, y_ + sin(ba) * bl]]); }
      }
      lines.push(pts);
    });
    cracks.push({ lines, life: 4 * FPS, max: 4 * FPS, pt: [x0, y0], nrm, k });
    for (let i = 0; i < (14 * k) | 0; i++) {
      const a = atan2(ny, nx) + crng.uniform(-1.2, 1.2), v = crng.uniform(4, 12);
      parts.push([x0, y0, cos(a) * v, sin(a) * v, crng.randint(14, 24), crng.choice([TH_BORDER, [200, 200, 210], [120, 120, 130]])]);
    }
    E.shake = max(E.shake, 6 * k); ev("crack", x0);
  }
  function break_arena(pt, nrm) {
    E.BROKEN = true; E.break_f = E.f;
    if (!E.evento) { E.evento = { tipo: "arena", f: E.f }; E.eventoAgendado = null; } const [x0, y0] = pt, [nx, ny] = nrm, tx = -ny, ty = nx;
    E.hole = pt; E.AX0 = NAX0; E.AY0 = NAY0; E.AX1 = NAX1; E.AY1 = NAY1;
    cracks.length = 0; marks.length = 0;
    for (let i = 0; i < 90; i++) {
      const o = crng.uniform(-170, 170), a = atan2(-ny, -nx) + crng.uniform(-1.3, 1.3) + (crng.random() < 0.3 ? PI : 0), v = crng.uniform(6, 22);
      shards.push([x0 + tx * o, y0 + ty * o, cos(a) * v, sin(a) * v, crng.uniform(0, 6.28), crng.uniform(-0.5, 0.5), crng.uniform(10, 26), crng.choice([TH_BORDER, cmul(TH_BORDER, 0.55), cadd(TH_BORDER, 70), [150, 150, 160]]), crng.randint(40, 70)]);
    }
    for (let i = 0; i < 60; i++) { const a = crng.uniform(0, 6.28), v = crng.uniform(4, 16); parts.push([x0, y0, cos(a) * v, sin(a) * v, crng.randint(18, 34), crng.choice([TH_BORDER, [230, 230, 240], [120, 120, 130]])]); }
    rings.push([x0, y0, 30, 30, 22, [255, 255, 255]]); rings.push([x0, y0, 20, 18, 18, TH_BORDER]);
    E.shake = 30; E.flash_a = 0.55; ev("break", x0);
  }
  // marcas no chao: so a geometria e sorteada aqui (desenho fica no draw)
  E.make_scorch = (p0, p1) => {
    const [xa, ya] = p0, [xb, yb] = p1; const L = hypot(xb - xa, yb - ya) || 1, ux = (xb - xa) / L, uy = (yb - ya) / L, nx = -uy, ny = ux;
    const band = (wid, jit, step = 14) => {
      const top = [], bot = []; let t = 0;
      while (t <= L) {
        const k = min(1, t / 60, (L - t) / 40 + 0.35); const w1 = wid * k + crng.uniform(-jit, jit), w2 = wid * k + crng.uniform(-jit, jit);
        const cx = xa + ux * t, cy = ya + uy * t; top.push([cx + nx * w1, cy + ny * w1]); bot.push([cx - nx * w2, cy - ny * w2]); t += step;
      }
      return top.concat(bot.reverse());
    };
    const ash = band(34, 9), s1 = band(20, 6), s2 = band(11, 3), s3 = band(5, 2); const dots = [];
    for (let i = 0; i < (L / 18) | 0; i++) { const t = crng.uniform(0, L), o = crng.choice([-1, 1]) * crng.uniform(22, 40), r_ = crng.uniform(2, 6); dots.push([xa + ux * t + nx * o, ya + uy * t + ny * o, r_]); }
    const hot = []; for (let i = 0; i < (L / 10) | 0; i++) { const t = crng.uniform(0, L), o = crng.uniform(-12, 12), r_ = crng.uniform(1.5, 3.5); hot.push([xa + ux * t + nx * o, ya + uy * t + ny * o, r_]); }
    return { ash, s1, s2, s3, dots, hot, p0, p1, born: E.f };
  };
  function make_crater(x, y, r = 60) {
    const blob = []; for (let i = 0; i < 26; i++) blob.push([cos(i * 6.28 / 26) * r * crng.uniform(0.9, 1.08), sin(i * 6.28 / 26) * r * crng.uniform(0.9, 1.08)]);
    const sparks = []; for (let i = 0; i < 22; i++) { const a = crng.uniform(0, 6.28), dd = crng.uniform(r * 1.1, r * 1.8), rr = crng.uniform(1.5, 3.5); sparks.push([cos(a) * dd, sin(a) * dd, rr, crng.randint(150, 220)]); }
    return { kind: "fire", x, y, r, blob, sparks, born: E.f, life: 4 * FPS };
  }
  function make_impact_crater(x, y, r = 60) {
    const lines = [];
    for (let i = 0; i < 9; i++) {
      const a = i * 6.28 / 9 + crng.uniform(-0.25, 0.25), pts = [], L = crng.uniform(r * 1.5, r * 2.1);
      for (const t of [0.85, 1.15, 1.45, 1.75, 2.1]) { if (t * r > L) break; const aa = a + crng.uniform(-0.12, 0.12); pts.push([cos(aa) * t * r, sin(aa) * t * r]); }
      if (pts.length > 1) lines.push(pts);
    }
    const blob = []; for (let i = 0; i < 26; i++) blob.push([cos(i * 6.28 / 26) * r * crng.uniform(0.88, 1.1), sin(i * 6.28 / 26) * r * crng.uniform(0.88, 1.1)]);
    const rocks = []; for (let i = 0; i < 14; i++) { const a = crng.uniform(0, 6.28), dd = crng.uniform(r * 1.05, r * 1.7), s_ = crng.uniform(3, 7) * r / 70; rocks.push([cos(a) * dd, sin(a) * dd, s_, [crng.randint(110, 150), crng.randint(92, 120), crng.randint(70, 90)]]); }
    return { kind: "impact", x, y, r, lines, blob, rocks, born: E.f, life: 6 * FPS };
  }
  E.add_crater = (x, y, r) => {
    x = clamp(x, E.AX0 + r * 0.6, E.AX1 - r * 0.6); y = clamp(y, E.AY0 + r * 0.6, E.AY1 - r * 0.6);
    craters.push(make_impact_crater(x, y, r)); if (craters.length > 14) craters.shift();
  };
  // ---------- eventos raros ----------
  function bannerEvento(txt, sub, col) { E.eventoBanner = { txt, sub, col, f0: E.f }; }
  function formaPontos(tipo) {  // octogono inscrito na arena
    const cx = (OAX0 + OAX1) / 2, cy = (OAY0 + OAY1) / 2, hw = (OAX1 - OAX0) / 2, hh = (OAY1 - OAY0) / 2;
    const kx = hw * 0.42, ky = hh * 0.30;
    return [[cx - kx, OAY0], [cx + kx, OAY0], [OAX1, cy - ky], [OAX1, cy + ky],
            [cx + kx, OAY1], [cx - kx, OAY1], [OAX0, cy + ky], [OAX0, cy - ky]];
  }
  function dentroDaForma(x, y, margem = 0) {
    const fm = E.forma; if (!fm) return true;
    if (fm.tipo === "circulo") {
      const dx = (x - fm.cx) / max(1, fm.rx - margem), dy = (y - fm.cy) / max(1, fm.ry - margem);
      return dx * dx + dy * dy <= 1;
    }
    for (const e_ of fm.arestas) if (e_[0] * (x - fm.cx) + e_[1] * (y - fm.cy) > e_[2] - margem) return false;
    return true;
  }
  E.dentroDaForma = dentroDaForma;
  function conterNaForma(u, refletir) {  // colisao real com circulo/octogono
    const fm = E.forma; if (!fm || u.dead) return;
    if (fm.tipo === "circulo") {
      const rx = max(40, fm.rx - u.r), ry = max(40, fm.ry - u.r);
      let dx = (u.x - fm.cx) / rx, dy = (u.y - fm.cy) / ry;
      const q = dx * dx + dy * dy;
      if (q > 1) {
        const k = 1 / Math.sqrt(q); u.x = fm.cx + dx * k * rx; u.y = fm.cy + dy * k * ry;
        if (refletir) {  // normal da elipse no ponto
          let nx = (u.x - fm.cx) / (rx * rx), ny = (u.y - fm.cy) / (ry * ry);
          const nl = hypot(nx, ny) || 1; nx /= nl; ny /= nl;
          const vn = u.vx * nx + u.vy * ny;
          if (vn > 0) { u.vx -= 2 * vn * nx; u.vy -= 2 * vn * ny; if (u.main) ev("wall", u.x); }
        }
      }
      return;
    }
    for (const [nx, ny, h] of fm.arestas) {
      const d_ = nx * (u.x - fm.cx) + ny * (u.y - fm.cy), lim = h - u.r;
      if (d_ > lim) {
        u.x -= nx * (d_ - lim); u.y -= ny * (d_ - lim);
        if (refletir) {
          const vn = u.vx * nx + u.vy * ny;
          if (vn > 0) { u.vx -= 2 * vn * nx; u.vy -= 2 * vn * ny; if (u.main) ev("wall", u.x); }
        }
      }
    }
  }
  function eventoJoia(formaForcada) {
    const tipo = formaForcada || (erng.random() < 0.5 ? "circulo" : "octogono");
    const cx = (OAX0 + OAX1) / 2, cy = (OAY0 + OAY1) / 2;
    if (tipo === "circulo") {
      const r_ = min(OAX1 - OAX0, OAY1 - OAY0) / 2;
      E.forma = { tipo, cx, cy, rx: r_, ry: r_ };
    } else {
      const pts = formaPontos(tipo), arestas = [];
      for (let i = 0; i < pts.length; i++) {
        const [xa, ya] = pts[i], [xb, yb] = pts[(i + 1) % pts.length];
        let nx = yb - ya, ny = -(xb - xa); const nl = hypot(nx, ny) || 1; nx /= nl; ny /= nl;
        if (nx * ((xa + xb) / 2 - cx) + ny * ((ya + yb) / 2 - cy) < 0) { nx = -nx; ny = -ny; }
        arestas.push([nx, ny, nx * (xa - cx) + ny * (ya - cy)]);
      }
      E.forma = { tipo, cx, cy, pts, arestas };
    }
    marks.length = 0; cracks.length = 0;
    for (const u of balls.concat(bots)) conterNaForma(u, false);
    for (let i = 0; i < 70; i++) { const a = erng.uniform(0, 6.28), rr = erng.uniform(120, 460);
      parts.push([cx + cos(a) * rr, cy + sin(a) * rr * 1.25, -cos(a) * 5, -sin(a) * 5, erng.randint(16, 30), erng.choice([[255, 90, 90], [255, 215, 110], [120, 230, 255], [200, 140, 255]])]); }
    rings.push([cx, cy, 60, 34, 20, [255, 215, 110]]); rings.push([cx, cy, 30, 24, 18, [200, 140, 255]]);
    E.shake = max(E.shake, 16); E.flash_a = max(E.flash_a, 0.35);
    bannerEvento("JOIA DA REALIDADE!", tipo === "circulo" ? "a arena virou um circulo" : "a arena virou um octogono", [255, 215, 110]);
    ev("god", cx);
  }
  function pontoLivre(r_) {  // ponto dentro da arena/forma, longe dos lutadores
    for (let k = 0; k < 60; k++) {
      const x = erng.uniform(E.AX0 + r_ + 30, E.AX1 - r_ - 30), y = erng.uniform(E.AY0 + r_ + 30, E.AY1 - r_ - 30);
      if (!dentroDaForma(x, y, r_)) continue;
      if (balls.every(b => b.dead || hypot(x - b.x, y - b.y) > 300)) return [x, y];
    }
    return [(E.AX0 + E.AX1) / 2, (E.AY0 + E.AY1) / 2];
  }
  function abrirPortal(x, y, col, dur = 1.6 * FPS) {
    E.portais.push({ x, y, col, born: E.f, until: E.f + dur });
    burst(x, y, 42, col, 3, 13, 22); rings.push([x, y, 24, 16, 16, col]);
    ev("pu_teleporte", x);
  }
  function eventoPortal() {
    const pool = EVCFG.elencoPortal.filter(k => CHARS[k] && !names.includes(k));
    if (!pool.length) return false;
    const chave = erng.choice(pool), ch = CHARS[chave];
    // ajuda o lado que esta perdendo (mais vida faltando): vira o jogo sem decidir sozinho
    const vivos = balls.filter(b => !b.dead && b.hp > 0);
    if (!vivos.length) return false;
    const ajudado = vivos.slice().sort((a, b) => (a.hp / a.maxhp) - (b.hp / b.maxhp))[0];
    const r_ = round(SIZES[ch.SIZE] * 0.85);
    const [x, y] = pontoLivre(r_);
    const u = new Unit(ch.NAME, ch.BODY, x, y, r_, 80, ajudado.team, false);
    u.base_r = r_; u.kind = "portal_ajudante"; u.expire = E.f + EVCFG.portalSegundos * FPS;
    u.ai = { acc: 0.5, vmax: 13, punch: [5, 16], target_nearest: true, label: ch.NAME + " AJUDA!", glow: ch.COLOR };
    u.spr = ang => ch.sprite(E, u, ang);
    launch(u, atan2(ajudado.y - y, ajudado.x - x), 14);
    bots.push(u);
    abrirPortal(x, y, ch.COLOR);
    bannerEvento("PORTAL!", ch.NAME + " entrou p/ ajudar " + ajudado.name, ch.COLOR);
    return true;
  }
  function eventoThanos() {
    const ch = CHARS.thanos_chefe; if (!ch) return false;
    const r_ = 105, [x, y] = pontoLivre(r_);
    // team 90: nao e de nenhum lado, ataca todos e nunca entra na conta do vencedor
    const u = new Unit("THANOS", ch.BODY, x, y, r_, 300, 90, false);
    u.base_r = r_; u.kind = "thanos_invasor"; u.expire = E.f + EVCFG.thanosSegundos * FPS;
    u.ai = { acc: 0.34, vmax: 10.5, punch: [8, 20], alvoPrincipal: true, label: "THANOS INVADIU!", glow: [196, 132, 255] };
    u.spr = ang => ch.sprite(E, u, ang);
    launch(u, erng.uniform(0, 6.28), 11);
    bots.push(u);
    abrirPortal(x, y, [196, 132, 255], 2 * FPS);
    E.shake = max(E.shake, 22); E.flash_a = max(E.flash_a, 0.4);
    bannerEvento("THANOS INVADIU!", "ele ataca todo mundo — e some logo", [196, 132, 255]);
    ev("summon", x); ev("roar_s", x);
    return true;
  }
  function dispararEvento(tipo, forma) {
    if (E.semEventos || E.evento || E.end_f !== null) return;
    let ok = true;
    if (tipo === "joia") eventoJoia(forma);
    else if (tipo === "portal") ok = eventoPortal();
    else if (tipo === "thanos") ok = eventoThanos();
    if (ok) { E.evento = { tipo, f: E.f }; E.eventoAgendado = null; }
  }
  function tickEventos(f) {
    if (E.semEventos || E.end_f !== null) return;
    if (E.eventoForcado === "arena" && !E.evento && f >= 5 * FPS && E.mode !== "chefe") {
      break_arena([(OAX0 + OAX1) / 2, OAY0], [0, 1]);
      return;
    }
    const ag = E.eventoAgendado;
    if (ag && !E.evento && f >= ag.em) {
      const grupos = new Set(balls.filter(b => !b.dead && b.hp > 0).map(b => E.groupOf(b.team)));
      if (grupos.size >= 2) dispararEvento(ag.tipo, ag.forma);
      else E.eventoAgendado = null;
    }
    // portal de saida quando o ajudante/invasor esta p/ sumir
    for (const u of bots) if ((u.kind === "portal_ajudante" || u.kind === "thanos_invasor") && u.expire !== null && f === u.expire - FPS)
      abrirPortal(u.x, u.y, u.kind === "thanos_invasor" ? [196, 132, 255] : [200, 140, 255]);
    filterIn(E.portais, p_ => f < p_.until);
  }
  function move(u, friction = true) {
    if (friction) {
      u.vx *= 0.996; u.vy *= 0.996;
      if (hypot(u.vx, u.vy) < 6) {
        const a_ = atan2(u.vy, u.vx) + rng.uniform(-0.6, 0.6); launch(u, a_, E.BASE_SPEED); u.boost = 12;
        for (let i = 0; i < 14; i++) { const a2 = a_ + PI + rng.uniform(-0.5, 0.5), v = rng.uniform(4, 10); parts.push([u.x - cos(a_) * u.r, u.y - sin(a_) * u.r, cos(a2) * v, sin(a2) * v, 16, [255, 210, 80]]); }
        ev("boost", u.x);
      }
    }
    u.boost = max(0, u.boost - 1);
    let slow_ = u.slow > 0 ? (u.isBoss ? 0.85 : 0.55) : 1.0; if (u.slow > 0) u.slow -= 1;  // passiva do chefe: lentidao quase nao pega
    if (u.giant) slow_ *= 0.82;  // cogumelo: gigante um pouco mais lento p/ equilibrar
    if (u.isBoss) { const spb = hypot(u.vx, u.vy); if (spb > 16) { u.vx *= 16 / spb; u.vy *= 16 / spb; } }  // e empurrao nao arremessa o gigante
    u.x += u.vx * slow_; u.y += u.vy * slow_; let hit = false, imp = null;
    if (u.x < E.AX0 + u.r) { imp = [abs(u.vx), [E.AX0, u.y], [1, 0]]; u.x = E.AX0 + u.r; u.vx = abs(u.vx); hit = true; }
    if (u.x > E.AX1 - u.r) { imp = [abs(u.vx), [E.AX1, u.y], [-1, 0]]; u.x = E.AX1 - u.r; u.vx = -abs(u.vx); hit = true; }
    if (u.y < E.AY0 + u.r) { imp = [abs(u.vy), [u.x, E.AY0], [0, 1]]; u.y = E.AY0 + u.r; u.vy = abs(u.vy); hit = true; }
    if (u.y > E.AY1 - u.r) { imp = [abs(u.vy), [u.x, E.AY1], [0, -1]]; u.y = E.AY1 - u.r; u.vy = -abs(u.vy); hit = true; }
    if (imp && u.main && !E.semEventos && !E.BROKEN && !E.evento && E.end_f === null && E.f > BREAK_MIN_T && imp[0] >= BREAK_SPEED && crng.random() < BREAK_CHANCE) {
      break_arena(imp[1], imp[2]); const [nx_, ny_] = imp[2]; if (nx_) u.vx = -u.vx; if (ny_) u.vy = -u.vy; hit = false; imp = null;
    }
    if (imp && !E.BROKEN && imp[0] >= CRACK_SPEED && (u.main || u.cracks_wall)) crack(imp[1], imp[2], imp[0]);
    if (hit && imp && u.main && E.end_f === null) hook(u, "on_wall", imp);
    if (hit && u.main) { const sp = hypot(u.vx, u.vy) || 1, ns = min(E.MAX_SPEED * 0.8, sp * 1.12); u.vx *= ns / sp; u.vy *= ns / sp; ev("wall", u.x); }
    if (E.forma) conterNaForma(u, true);
  }
  for (const b of balls) hook(b, "setup");

  // ============ um quadro de simulacao ============
  E.step = function () {
    const f = E.f;
    if (E.end_f === null && E.cine === null) {
      for (const b of balls) if (b.ult >= 100 && !b.frozen && !b.dead && b.hp > 0 && !hookd(b, "busy", false)) {
        E.cine = { who: b, start: f, applied: false }; b.ult = 0; ev("ult", b.x); E.ULTLOG.push([(f / FPS).toFixed(1), b.name]); break;
      }
    }
    if (E.cine !== null && f - E.cine.start >= CINE) E.cine = null;
    if (E.cine !== null && !E.cine.applied) { E.cine.applied = true; hook(E.cine.who, "ult_start"); E.shake = max(E.shake, 18); }
    if (E.impact !== null && f - E.impact.start >= IMPACT_LEN) E.impact = null;
    if (E.end_f === null && E.impact === null) simBlock(f);
    for (const u_ of balls.concat(bots)) { let h_ = E.HIST.get(u_); if (!h_) E.HIST.set(u_, h_ = []); h_.push([f, u_.x, u_.y]); if (h_.length > 60) h_.splice(0, h_.length - 60); }
    if (E.end_f === null) {
      const fallen = balls.filter(b => b.hp <= 0 && !b.dead);
      if (fallen.length) {
        const aliveGroups = new Set(balls.filter(b => b.hp > 0).map(b => E.groupOf(b.team)));
        if (aliveGroups.size > 1) {
          // eliminacao no meio da luta de 4: explode, sai de cena e a luta segue
          for (const b of fallen) {
            b.dead = true; b.frozen = 0; b.boost = 0; b.god = 0; b.r = b.base_r; b.slow = 0; b.frozen_spr = null; b.magnet = b.mirror = b.giant = 0;
            b.nomove = b.nocollide = b.held = false; b.lift = 0;
            E.eliminated.push(b);
            const cols = [b.color, ...b.ch.BOOM_COLS];
            for (let i = 0; i < 130; i++) { const a_ = rng.uniform(0, 6.28), v = rng.uniform(6, 26); parts.push([b.x, b.y, cos(a_) * v, sin(a_) * v, rng.randint(20, 46), rng.choice(cols)]); }
            rings.push([b.x, b.y, R * 0.8, 30, 26, [255, 255, 255]], [b.x, b.y, R * 0.5, 22, 32, team_col(b)]);
            for (const u of bots) if (u.team === b.team && !u.dead) { u.dead = true; burst(u.x, u.y, 20, [170, 175, 185], 4, 12, 18); }
            for (const c of clones.slice()) if (c.owner === b) { burst(c.x, c.y, 24, [200, 140, 255], 3, 10, 18); clones.splice(clones.indexOf(c), 1); }
            if (!b._ended) { b._ended = true; hook(b, "end"); }
            E.shake = max(E.shake, 22); E.flash_a = max(E.flash_a, 0.5); ev("boom", b.x);
          }
          filterIn(bots, u => !u.dead);
          if (E.cine && E.cine.who.dead) E.cine = null;
        } else {
          E.loser = fallen[fallen.length - 1];
          const survivors = balls.filter(b => b.hp > 0);
          E.winner = survivors.length ? survivors.reduce((a, b) => b.hp > a.hp ? b : a) : balls.find(b => E.groupOf(b.team) !== E.groupOf(E.loser.team)) || E.loser;
          E.winnerGroup = E.groupOf(E.winner.team);
          E.end_f = f; E.zoom_c = [E.loser.x, E.loser.y];
          shots.length = 0; missiles.length = 0; pups.length = 0; walls.length = 0; texts.length = 0;
          for (const u of bots) { u.dead = true; burst(u.x, u.y, 20, [170, 175, 185], 4, 12, 18); }
          bots.length = 0;
          for (const b_ of balls) {
            b_.frozen = 0; b_.boost = 0; b_.god = 0; b_.r = b_.base_r; b_.slow = 0; b_.frozen_spr = null; b_.magnet = b_.mirror = b_.giant = 0;
            b_.nomove = b_.nocollide = b_.held = false; b_.lift = 0;
            if (!b_._ended) { b_._ended = true; hook(b_, "end"); }
          }
          ev("swell", E.loser.x);
        }
      }
    } else {
      const ph = f - E.end_f, loser = E.loser;
      if (ph === SWELL) {
        loser.dead = true; E.shake = 36; E.flash_a = 0.9; E.win_start = [E.winner.x, E.winner.y];
        const cols = [loser.color, ...loser.ch.BOOM_COLS];
        for (let i = 0; i < 170; i++) { const a_ = rng.uniform(0, 6.28), v = rng.uniform(6, 30); parts.push([loser.x, loser.y, cos(a_) * v, sin(a_) * v, rng.randint(20, 50), rng.choice(cols)]); }
        for (let i = 0; i < 26; i++) { const a_ = rng.uniform(0, 6.28), v = rng.uniform(8, 20); parts.push([loser.x, loser.y, cos(a_) * v, sin(a_) * v, rng.randint(50, 70), rng.choice([cols[0], ...cols.slice(3)])]); }
        rings.push([loser.x, loser.y, R * 0.8, 34, 28, [255, 255, 255]], [loser.x, loser.y, R * 0.5, 24, 34, team_col(loser)], [loser.x, loser.y, R * 0.3, 15, 40, [255, 200, 80]]);
        ev("boom", loser.x);
      }
      if (ph === CELEB) ev("slam");
      if (ph >= CELEB) hook(E.winner, "celebrate", ph - CELEB);
      if (ph === CELEB + 8) E.shake = max(E.shake, 22);
    }
    for (const r_ of rings.slice()) { r_[2] += r_[3]; r_[3] *= 0.9; r_[4] -= 1; if (r_[4] <= 0) rings.splice(rings.indexOf(r_), 1); }
    E.shake *= 0.86; E.flash_a *= 0.8;
    filterIn(cracks, c_ => --c_.life > 0);
    filterIn(marks, mk => --mk[4] > 0);
    filterIn(shards, sh => { sh[0] += sh[2]; sh[1] += sh[3]; sh[3] += 0.5; sh[2] *= 0.97; sh[4] += sh[5]; sh[8] -= 1; return sh[8] > 0; });
    filterIn(embers, e_ => { e_[4] += 0.1; e_[0] += e_[2] + sin(e_[4]) * 1.5; e_[1] += e_[3]; e_[5] -= 1; return !(e_[5] <= 0 || e_[1] < -20 || e_[1] > H + 20); });
    for (const b_ of balls) hook(b_, "tick");
    filterIn(bolts_, b_ => --b_[1] > 0);
    filterIn(smoke, sm => { sm[2] += 0.9; sm[1] -= 0.6; sm[3] -= 1; return sm[3] > 0; });
    for (const b of balls) {
      if (E.end_f === null && !b.dead && b.hp > 0 && dmg_level(b) > b.dlevel) { b.dlevel = dmg_level(b); shatter(b); }
      b.shown += (max(b.hp, 0) - b.shown) * 0.2; b.flash = max(0, b.flash - 1);
      if (b.trail > b.shown) b.trail -= max(0.25, (b.trail - b.shown) * 0.025); else b.trail = b.shown;
    }
    for (const u of bots) u.flash = max(0, u.flash - 1);
    filterIn(slashes, sl => --sl[5] > 0);
    filterIn(parts, p => { p[0] += p[2]; p[1] += p[3]; p[2] *= 0.92; p[3] *= 0.92; p[4] -= 1; return p[4] > 0; });
    filterIn(texts, tx => { tx[1] -= 2; tx[4] -= 1; return tx[4] > 0; });
    if (E.end_f === null) for (const b of balls) if (!b.dead && b.dash) b.dash -= 1;  // (no video o rastro da investida gasta 1 por quadro)
    if (E.impact !== null && f === E.impact.start) E.shake = max(E.shake, 30);
    craters.length && filterIn(craters, cr => f - cr.born < cr.life);
    scorches.length && filterIn(scorches, sc => f - sc.born < SCORCH_LIFE);
  };
  E.finished = () => (E.end_f !== null && E.f - E.end_f > CELEB + 4.5 * FPS) || E.f > 120 * FPS;

  function simBlock(f) {
    tickEventos(f);
    // carga passiva de ULT por tempo (0.5/s) p/ ninguem ficar sem ULT
    if (E.end_f === null) for (const b of balls) if (!b.dead && b.ult < 100 && !ult_active(b)) b.ult = min(100, b.ult + 0.5 / FPS);
    for (const b of balls) {
      if (b.dead) continue;
      if (b.frozen) {
        if (b.isBoss && b.frozen > 24) b.frozen = 24;  // passiva do chefe: congelamento dura no maximo 0,8s
        b.frozen -= 1;
        if (b.frozen === 0) {
          [b.vx, b.vy] = b.saved_v; if (hypot(b.vx, b.vy) < E.BASE_SPEED) launch(b, rng.uniform(0, 6.28), E.BASE_SPEED);
          burst(b.x, b.y, 16, [200, 240, 255], 3, 10, 14); ev("unfreeze", b.x);
        }
        continue;
      }
      if (b.nomove || b.held) continue;
      move(b);
    }
    for (const b of balls) b.hitcd = max(0, b.hitcd - 1);
    for (const u of bots) {
      if (u.dead) continue;
      const ai = u.ai || {};
      if (u.expire !== null && f >= u.expire) { u.dead = true; burst(u.x, u.y, 26, ai.glow || [200, 200, 210], 4, 14, 20); ev("armor_off", u.x); continue; }
      let tg = ai.alvoPrincipal
        ? balls.filter(b => !b.dead && b.hp > 0).sort((a, b) => hypot(a.x - u.x, a.y - u.y) - hypot(b.x - u.x, b.y - u.y))[0]
        : ai.target_nearest ? nearest(u.team, u.x, u.y) : foe_of(u);
      if (!tg || tg === u || tg.dead) continue;
      const dx = tg.x - u.x, dy = tg.y - u.y, dist = hypot(dx, dy) || 1; const acc = ai.acc ?? 0.35, vmax = ai.vmax ?? 10;
      if (ai.orbit) { const sgn = dist > ai.orbit ? 1 : -1, od = ai.orbit_dir || 1; u.vx += (dx / dist * sgn - dy / dist * 0.7 * od) * acc; u.vy += (dy / dist * sgn + dx / dist * 0.7 * od) * acc; }
      else { u.vx += dx / dist * acc; u.vy += dy / dist * acc; }
      if (ai.dash) {
        u.cool += 1;
        if (u.cool > 2 * FPS && u.dash === 0) { launch(u, atan2(dy, dx), 25); u.dash = 18; u.cool = 0; texts.push([u.x, u.y - u.r - 40, "INVESTIDA!", [255, 210, 80], 30]); ev("dash", u.x); }
      }
      const sp = hypot(u.vx, u.vy);
      if (u.dash > 0) { u.dash -= 1; for (let k = 0; k < 2; k++) parts.push([u.x, u.y, -u.vx * 0.2 + rng.uniform(-2, 2), -u.vy * 0.2 + rng.uniform(-2, 2), 12, [255, 210, 80]]); }
      else if (sp > vmax) { u.vx *= vmax / sp; u.vy *= vmax / sp; }
      move(u, false); u.hitcd = max(0, u.hitcd - 1);
      for (const e of enemies(u.team)) {
        if (e.main === false && !ai.kamikaze) continue;
        if (hypot(u.x - e.x, u.y - e.y) < u.r + e.r) {
          if (ai.kamikaze) {
            u.dead = true; const dk_ = ai.kamikaze; E._actor = balls[u.team]; damage(e, dk_, u.x, u.y, [170, 175, 185], ["path", hist(u), [255, 160, 60]]); burst(u.x, u.y, 26, [255, 160, 60], 4, 14, 18);
            if (e.main) float_text(e, `-${dk_}`, [200, 200, 210]); ev("botdie", u.x);
          } else if (ai.punch && u.hitcd === 0 && e.main) {
            const [dmg, kb] = ai.punch; const dd = hypot(e.x - u.x, e.y - u.y) || 1, nx = (e.x - u.x) / dd, ny = (e.y - u.y) / dd;
            E._actor = balls[u.team]; const ddP = damage(e, dmg, (u.x + e.x) / 2, (u.y + e.y) / 2, [255, 220, 140], ["path", hist(u), [255, 220, 140]]); float_text(e, `-${dmg}`, [255, 220, 140]);
            if (u.kind === "portal_ajudante" || u.kind === "thanos_invasor") E.eventoDano = (E.eventoDano || 0) + ddP;
            if (!e.frozen) { e.vx += nx * kb; e.vy += ny * kb; }
            u.vx -= nx * 10; u.vy -= ny * 10; u.hitcd = 25; u.cool = 0; u.dash = 0;
            rings.push([(u.x + e.x) / 2, (u.y + e.y) / 2, 20, 12, 14, [255, 230, 160]]); E.shake = max(E.shake, 8); ev("punch", u.x);
          }
          break;
        }
      }
    }
    { // atracao quando longe do inimigo mais perto
      for (const b_ of balls) {
        if (b_.dead || b_.frozen || b_.hp <= 0) continue;
        const o_ = foe_of(b_); if (o_ === b_) continue;
        const dx_ = o_.x - b_.x, dy_ = o_.y - b_.y, dd_ = hypot(dx_, dy_) || 1;
        if (dd_ > 500) {
          const pull = 0.2 + 0.35 * min(1, (f - E.last_bump) / (4 * FPS));
          b_.vx += dx_ / dd_ * pull; b_.vy += dy_ / dd_ * pull;
        }
      }
    }
    const units_ = balls.concat(bots).filter(u => !u.dead);
    for (let i1 = 0; i1 < units_.length; i1++) for (let i2 = i1 + 1; i2 < units_.length; i2++) {
      const a = units_[i1], c = units_[i2]; if (a.main && c.main) continue;
      const dx = c.x - a.x, dy = c.y - a.y, dist = hypot(dx, dy);
      if (!(dist > 0 && dist < a.r + c.r)) continue;
      const nx = dx / dist, ny = dy / dist, ov = a.r + c.r - dist;
      const ma = a.frozen ? 0 : a.r * a.r, mc = c.frozen ? 0 : c.r * c.r; if (ma + mc === 0) continue;
      const wa = ma ? mc / (ma + mc) : 0, wc_ = mc ? ma / (ma + mc) : 0;
      a.x -= nx * ov * wa; a.y -= ny * ov * wa; c.x += nx * ov * wc_; c.y += ny * ov * wc_;
      const vrel = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
      if (vrel < 0) {
        if (ma === 0) { c.vx -= 2 * vrel * nx; c.vy -= 2 * vrel * ny; }
        else if (mc === 0) { a.vx += 2 * vrel * nx; a.vy += 2 * vrel * ny; }
        else { const j = -2 * vrel / (1 / ma + 1 / mc); a.vx -= j / ma * nx; a.vy -= j / ma * ny; c.vx += j / mc * nx; c.vy += j / mc * ny; }
        if (a.team !== c.team && abs(vrel) > 6) burst(a.x + nx * a.r, a.y + ny * a.r, 6, [255, 255, 255], 3, 8, 10);
      }
      for (const u_ of [a, c]) { u_.x = clamp(u_.x, E.AX0 + u_.r, E.AX1 - u_.r); u_.y = clamp(u_.y, E.AY0 + u_.r, E.AY1 - u_.r); }
    }
    for (let i1 = 0; i1 < balls.length; i1++) for (let i2 = i1 + 1; i2 < balls.length; i2++) {
      const a = balls[i1], c = balls[i2];
      if (a.dead || c.dead || a.hp <= 0 || c.hp <= 0 || a.nocollide || c.nocollide || a.held || c.held) continue;
      const dx = c.x - a.x, dy = c.y - a.y, dist = hypot(dx, dy);
      if (!(dist > 0 && dist < a.r + c.r)) continue;
      const nx = dx / dist, ny = dy / dist, ov = a.r + c.r - dist;
      // peso inverso: o chefe e pesado e quase nao sai do lugar na trombada
      let ma = a.frozen ? 0 : a.isBoss ? 0.18 : 1, mc = c.frozen ? 0 : c.isBoss ? 0.18 : 1; if (ma + mc === 0) ma = mc = 1;
      a.x -= nx * ov * ma / (ma + mc); a.y -= ny * ov * ma / (ma + mc); c.x += nx * ov * mc / (ma + mc); c.y += ny * ov * mc / (ma + mc);
      if (!a.frozen && !c.frozen && !a.isBoss && !c.isBoss) { const va = a.vx * nx + a.vy * ny, vc = c.vx * nx + c.vy * ny; a.vx += (vc - va) * nx; a.vy += (vc - va) * ny; c.vx += (va - vc) * nx; c.vy += (va - vc) * ny; }
      if (!a.frozen) { const ka = a.isBoss ? 2.5 : a.giant ? 7 : c.giant ? 19 : 12; a.vx -= nx * ka; a.vy -= ny * ka; }
      if (!c.frozen) { const kc = c.isBoss ? 2.5 : c.giant ? 7 : a.giant ? 19 : 12; c.vx += nx * kc; c.vy += ny * kc; }
      for (const b_ of [a, c]) { const sp_ = hypot(b_.vx, b_.vy); if (sp_ > E.MAX_SPEED) { b_.vx *= E.MAX_SPEED / sp_; b_.vy *= E.MAX_SPEED / sp_; } }
      burst((a.x + c.x) / 2, (a.y + c.y) / 2, 16, [255, 255, 255], 6, 16, 14); ev("bump", (a.x + c.x) / 2); E.last_bump = f;
      const mx_ = (a.x + c.x) / 2, my_ = (a.y + c.y) / 2;
      if (E.end_f === null && E.groupOf(a.team) !== E.groupOf(c.team)) {
        hook(a, "contact", c, nx, ny, mx_, my_);
        if (!c.dead && c.hp > 0 && !a.dead && a.hp > 0) hook(c, "contact", a, -nx, -ny, mx_, my_);
      }
    }
    if (E.end_f === null && f >= E.next_pu) { E.next_pu += 8.0 * FPS; spawn_pu(); }
    for (const p of pups.slice()) for (const b of balls) { if (!b.dead && b.hp > 0 && hypot(p.x - b.x, p.y - b.y) < b.r + PU_R) { pups.splice(pups.indexOf(p), 1); apply_pu(b, p.kind); break; } }
    filterIn(walls, w => w.until > f);
    for (const u of balls.concat(bots)) {
      if (u.dead || u.frozen) continue;
      for (const w of walls) {
        if (E.groupOf(w.owner) === E.groupOf(u.team)) continue;
        const [cx_, cy_] = seg_closest(u.x, u.y, w.p1, w.p2); const dx = u.x - cx_, dy = u.y - cy_, dist = hypot(dx, dy) || 0.01;
        if (dist < u.r + WALL_HALF) {
          const nx = dx / dist, ny = dy / dist; u.x = cx_ + nx * (u.r + WALL_HALF); u.y = cy_ + ny * (u.r + WALL_HALF);
          const vn = u.vx * nx + u.vy * ny; if (vn < 0) { u.vx -= 2 * vn * nx; u.vy -= 2 * vn * ny; burst(cx_, cy_, 8, w.col, 3, 8, 12); ev("wallhit", cx_); }
        }
      }
    }
    if (E.end_f === null && f >= E.next_shot) { E.next_shot += 2.0 * FPS; for (const b_ of balls) if (!b_.dead && b_.hp > 0 && !b_.frozen) fire_basic(b_); }
    if (E.end_f === null && f === E.next_shot - FPS) for (const b_ of balls) if (b_.fury && !b_.frozen && !b_.dead && b_.hp > 0) fire_basic(b_);
    for (const b_ of balls) {
      if (b_.fury) { b_.fury -= 1; if (rng.random() < 0.5) parts.push([b_.x + rng.uniform(-b_.r, b_.r), b_.y + rng.uniform(-b_.r, b_.r) * 0.5, rng.uniform(-1, 1), -3, 14, [255, rng.randint(60, 160), 40]]); }
      if (b_.shield && (f >= b_.shield_until || E.end_f !== null)) shield_break(b_, true);
    }
    update_bombs_clones(); update_new_pus();
    for (const b_ of balls) if (!b_.dead && b_.hp > 0 && E.end_f === null) hook(b_, "update");
    for (const b_ of balls) if (b_.god && E.end_f === null) { b_.god -= 1; if (b_.god === 0) { b_.r = b_.giant ? min(150, round(b_.base_r * (b_.isBoss ? 1.22 : 1.45))) : b_.base_r; hook(b_, "ult_end"); ev("armor_off", b_.x); } }
    for (const u of bots) { const ai = u.ai || {}; if (u.dead || E.end_f !== null || !ai.shoot) continue; u.cool -= 1; if (u.cool <= 0) u.cool = ai.shoot(E, u); }
    for (const s of shots.slice()) {
      s.trail.push([s.x, s.y]); if (s.trail.length > (s.trail_n || 6)) s.trail.shift(); (s.path = s.path || []).push([f, s.x, s.y]);
      if (s.home) {
        const tg = nearest(s.team, s.x, s.y);
        if (tg) { const want = atan2(tg.y - s.y, tg.x - s.x); let cur = atan2(s.vy, s.vx); const sp = hypot(s.vx, s.vy); const da = pmod(want - cur + PI, TAU) - PI; cur += clamp(da, -s.home, s.home); s.vx = cos(cur) * sp; s.vy = sin(cur) * sp; }
      }
      s.x += s.vx; s.y += s.vy;
      const K = E.SHOT_KINDS[s.kind];
      if (K && K.tick) K.tick(E, s);
      if (s.kind === "spell") { smoke.push([s.x + rng.uniform(-5, 5), s.y + rng.uniform(-5, 5), rng.uniform(6, 10), 22, 22]); if (rng.random() < 0.35) parts.push([s.x, s.y, rng.uniform(-2, 2), rng.uniform(-3, 0), 12, [190, 255, 200]]); }
      if (blocked(s.x, s.y, s.r, s.team)) { shots.splice(shots.indexOf(s), 1); continue; }
      let hit_u = enemies(s.team).find(u => hypot(s.x - u.x, s.y - u.y) < u.r + s.r - 2) || null;
      if (hit_u && hit_u.main && !s.sensed) { s.sensed = 1; if (try_dodge(hit_u, "shot")) hit_u = null; }
      if (hit_u) {
        E._actor = balls[s.team];
        const dd_ = damage(hit_u, s.dmg, s.x, s.y, s.col, ["path", s.path.concat([[f, s.x, s.y]]), team_col(balls[s.team])]);
        if (K && K.hit) { const prev_ = E._actor; E._actor = balls[s.team]; K.hit(E, s, hit_u, dd_); E._actor = prev_; }
        shots.splice(shots.indexOf(s), 1); continue;
      }
      if (!(E.AX0 < s.x && s.x < E.AX1 && E.AY0 < s.y && s.y < E.AY1) || (E.forma && !dentroDaForma(s.x, s.y))) { burst(s.x, s.y, 4, [150, 150, 170], 3, 4, 10); shots.splice(shots.indexOf(s), 1); if (!E.forma) wall_mark(s.x, s.y, s.col, s.r, s.tipo || "tiro"); }
    }
    for (const m of missiles.slice()) {
      const tgt = foe_of({ team: m.team, x: m.x, y: m.y });
      const want = atan2(tgt.y - m.y, tgt.x - m.x), da = pmod(want - m.a + PI, TAU) - PI;
      m.a += clamp(da, -0.09, 0.09); m.trail.push([m.x, m.y]); if (m.trail.length > 12) m.trail.shift(); m.path.push([f, m.x, m.y]);
      m.x += cos(m.a) * 16; m.y += sin(m.a) * 16; m.life -= 1;
      const rm = () => missiles.splice(missiles.indexOf(m), 1);
      if (blocked(m.x, m.y, 16, m.team)) { burst(m.x, m.y, 30, [255, 160, 60], 4, 14, 20); rm(); continue; }
      if (!tgt.dead && !m.sensed && hypot(m.x - tgt.x, m.y - tgt.y) < tgt.r + 40) { m.sensed = 1; if (try_dodge(tgt, "missile")) { burst(m.x, m.y, 20, [255, 160, 60], 3, 10, 16); ev("block", m.x); rm(); continue; } }
      if (!tgt.dead && tgt.hp > 0 && hypot(m.x - tgt.x, m.y - tgt.y) < tgt.r + 14) {
        E._actor = balls[m.team];
        const dd_ = damage(tgt, 18, m.x, m.y, [255, 160, 60], ["path", m.path.concat([[f, m.x, m.y]]), [255, 160, 60]]); tgt.flash = 8; float_text(tgt, `-${round(dd_)}`, [255, 120, 40]);
        burst(m.x, m.y, 40, [255, 160, 60], 4, 16, 24); ev("explode", m.x); rm(); continue;
      }
      const out = !(E.AX0 < m.x && m.x < E.AX1 && E.AY0 < m.y && m.y < E.AY1) || (E.forma && !dentroDaForma(m.x, m.y));
      if (m.life <= 0 || out) { burst(m.x, m.y, 20, [255, 160, 60], 3, 10, 16); ev("block", m.x); rm(); if (out) wall_mark(m.x, m.y, [255, 150, 50], 22, "explosao"); }
    }
    filterIn(bots, u => !u.dead);
    if (E.forma) for (const u of balls.concat(bots)) if (!u.dead) conterNaForma(u, false);
  }
  E.ULT_NAME = CH.map(c => c.ULT_NAME);
  E.dims = { OAX0, OAY0, OAX1, OAY1, NAX0, NAY0, NAX1, NAY1, BW, WALL_HALF, PU_R, BOMB_LAND, BOMB_FUSE, BOMB_R };
  return E;
}
const SCORCH_LIFE = (3.5 * FPS) | 0;
function filterIn(arr, keep) { let j = 0; for (let i = 0; i < arr.length; i++) if (keep(arr[i])) arr[j++] = arr[i]; arr.length = j; }
