// ===== SFX sintetizados (Web Audio, sem nenhum sample externo) =====
// Identidade arcade/jogo de luta: cada efeito e montado em camadas —
// transiente (clique/estalo), corpo (sub com pitch drop), ruido filtrado com
// varredura, parciais metalicos FM e, nos grandes, distorcao + reverb curto.
// Master com limitador (compressor forte) pra nada estourar no celular.
// Variacao leve de pitch a cada disparo pra nao enjoar.
//
// Camadas das receitas:
//   o(tipo, f0, f1, dur, vol, ataque, decaimento, atraso)  oscilador
//   n(lo, hi, dur, vol, ataque, decaimento, atraso, varre) ruido filtrado;
//        "varre" = frequencia final do filtro (varredura), opcional
//   m(freq, razao, indice, dur, vol, ataque, decaimento, atraso) FM metalico
const SFX = (() => {
  const o = (t, f0, f1, d, v, a = 0.004, dc = d / 4, dl = 0) => ["o", t, f0, f1, d, v, a, dc, dl];
  const n = (lo, hi, d, v, a = 0.004, dc = d / 4, dl = 0, sw = 0) => ["n", lo, hi, d, v, a, dc, dl, sw];
  const m = (f, r, ix, d, v, a = 0.002, dc = d / 4, dl = 0) => ["m", f, r, ix, d, v, a, dc, dl];
  // sub grave com queda de pitch: o "peso" dos impactos
  const sub = (f0, f1, d, v, dl = 0) => o("sine", f0, f1, d, v, 0.003, d * 0.42, dl);
  // estalo inicial curtissimo
  const click = (v = 0.5, dl = 0) => n(2500, 16000, 0.03, v, 0.001, 0.008, dl);
  const S = {
    // ---------- tiros e projeteis ----------
    repulsor: [click(.35), o("sawtooth", 2600, 420, .18, .16, .003, .05), o("sine", 1900, 380, .18, .3, .003, .05),
      n(3500, 16000, .14, .22, .003, .03, 0, 900), sub(240, 90, .16, .35)],
    botshot: [click(.2), o("square", 1500, 650, .07, .09, .003, .02), n(4000, 14000, .05, .1, .002, .015)],
    spell: [m(659, 2.01, 3, .55, .12, .008, .2), m(784, 2.01, 3, .55, .12, .008, .2), m(988, 2.01, 3, .55, .12, .008, .2),
      o("sine", 1600, 3200, .5, .07, .03, .15), n(5000, 15000, .45, .08, .06, .15, 0, 9000)],
    beam: [o("sawtooth", 110, 98, .6, .22, .01, .3), o("sawtooth", 223, 197, .6, .16, .01, .3),
      o("sawtooth", 55, 49, .6, .2, .01, .3), n(1200, 9000, .6, .2, .01, .25, 0, 3500), click(.3)],
    charge: [o("sawtooth", 140, 980, .65, .13, .5, .3), o("sine", 280, 1960, .65, .08, .5, .3),
      n(2000, 12000, .65, .1, .45, .25, 0, 14000)],
    zap: [click(.6), n(1800, 16000, .4, .42, .001, .07, 0, 2500), o("square", 2800, 180, .35, .09, .002, .05),
      sub(320, 60, .4, .5), n(120, 900, .55, .3, .01, .2, .03)],
    web: [n(3000, 13000, .2, .4, .003, .04, 0, 1400), o("triangle", 2100, 520, .18, .13, .003, .035),
      n(700, 3500, .16, .22, .006, .05, .02)],
    web_big: [n(3000, 13000, .2, .42, .003, .04, 0, 1400), n(2600, 12000, .2, .46, .003, .04, .2, 1200),
      o("sawtooth", 280, 980, .35, .1, .02, .12, .05), sub(200, 80, .3, .3, .1)],
    web_hit: [n(600, 4500, .2, .38, .002, .045), sub(320, 130, .18, .35), n(2500, 9000, .1, .15, .01, .04, .03)],
    swing: [n(250, 4500, .85, .34, .4, .3, 0, 500), o("sine", 180, 420, .8, .05, .35, .3)],
    cocoon: [0, 1, 2, 3, 4].map(j => n(2800, 12000, .2, .3, .003, .04, j * .07, 1500)),
    // carta do Gambit: papel cortando o ar + brilho de energia
    card: [n(3500, 15000, .16, .4, .002, .035, 0, 1800), o("triangle", 2400, 900, .14, .1, .002, .03),
      m(1568, 3.01, 2, .22, .07, .004, .07, .02)],
    sorte: [n(4000, 16000, .18, .35, .002, .04, 0, 2200), m(2093, 2.99, 3, .4, .13, .003, .12, .03),
      m(2637, 2.99, 3, .4, .11, .003, .12, .1), m(3136, 2.99, 3, .45, .1, .003, .14, .17)],
    // ---------- impactos corpo a corpo ----------
    hit: [click(.55), sub(190, 45, .2, .75), n(900, 7000, .16, .42, .002, .03, 0, 1200)],
    punch: [click(.7), sub(155, 38, .32, .95), n(250, 4500, .26, .55, .002, .05, 0, 500),
      o("triangle", 420, 140, .12, .25, .002, .04)],
    punch_s: [click(.45), sub(230, 65, .16, .65), n(700, 7500, .12, .38, .002, .025)],
    kick: [click(.6), sub(175, 42, .3, .9), n(400, 6500, .2, .5, .002, .035, 0, 700),
      o("sawtooth", 900, 300, .1, .08, .002, .03)],
    bump: [sub(130, 42, .26, .85), n(250, 3000, .2, .45, .003, .04), o("triangle", 300, 150, .14, .2, .003, .05)],
    wallhit: [sub(150, 65, .16, .5), n(150, 2200, .14, .45, .003, .035), m(620, 1.5, 2, .18, .1, .002, .06)],
    wall: [o("triangle", 280, 130, .07, .2, .003, .02), n(500, 3000, .05, .12, .002, .015)],
    grab: [sub(170, 55, .3, .75), n(350, 5000, .22, .45, .003, .05), o("sawtooth", 220, 90, .22, .1, .01, .08)],
    throw: [n(350, 7000, .6, .5, .03, .2, 0, 600), sub(130, 45, .55, .6, .05)],
    dash: [n(400, 6500, .45, .45, .07, .14, 0, 500), o("sawtooth", 220, 760, .42, .07, .05, .12)],
    carc_jump: [n(500, 6500, .45, .45, .05, .14, 0, 600), o("sawtooth", 260, 980, .42, .09, .04, .12),
      m(1175, 2.01, 2, .3, .07, .01, .1, .08)],
    slash: [n(3200, 16000, .17, .55, .001, .032, 0, 1600), o("sawtooth", 3400, 800, .15, .07, .001, .028)],
    xcut: [n(3200, 16000, .17, .55, .001, .032, 0, 1600), n(3000, 15000, .17, .62, .001, .032, .17, 1400),
      sub(160, 48, .32, .65, .17)],
    bite: [click(.65), n(400, 6500, .26, .55, .001, .035), sub(120, 40, .3, .85),
      n(1500, 10000, .1, .35, .003, .02, .09)],
    tent: [n(200, 3200, .35, .45, .03, .08, 0, 500), o("sawtooth", 95, 58, .35, .09, .02, .1), sub(120, 55, .3, .4)],
    tent_all: [n(120, 2600, .65, .6, .03, .2, 0, 400), o("sawtooth", 75, 45, .65, .14, .02, .2), sub(95, 38, .6, .6)],
    tent_hit: [sub(140, 50, .26, .75), n(150, 2600, .2, .45, .003, .045)],
    rock: [n(200, 2400, .3, .4, .02, .08, 0, 500), o("triangle", 220, 120, .28, .16, .004, .06)],
    rockhit: [click(.5), n(90, 4000, .4, .65, .002, .09), sub(130, 50, .38, .6), m(480, 1.41, 2, .3, .09, .002, .1)],
    crack: [click(.8), n(120, 8000, .38, .65, .001, .06, 0, 900), sub(165, 50, .36, .65),
      n(2500, 12000, .3, .3, .02, .1, .06)],
    // ---------- explosoes e golpes grandes ----------
    explode: [click(.7), n(40, 1600, .95, .8, .003, .24, 0, 220), sub(100, 28, .95, .85),
      n(2500, 11000, .5, .28, .003, .12, .02, 900)],
    bomb_land: [sub(175, 62, .16, .55), n(300, 3500, .1, .3, .003, .03), m(880, 1.5, 2, .14, .08, .002, .05)],
    bomb_tick: [o("square", 1900, 1900, .05, .1, .002, .018), click(.15)],
    bomb_boom: [click(.9), n(35, 1800, 1.25, .9, .002, .32, 0, 180), sub(78, 24, 1.25, .95),
      n(2500, 11000, .7, .3, .003, .18, .02, 700), n(90, 700, 1.1, .4, .05, .4, .08)],
    impact: [click(1), sub(95, 28, .95, 1), n(50, 3000, .9, .7, .001, .18, 0, 300),
      n(4500, 16000, .6, .35, .001, .07, .01, 1500)],
    slam_hit: [click(.85), sub(88, 27, .65, 1), n(50, 2000, .55, .65, .001, .11, 0, 250)],
    stomp: [click(.8), sub(76, 24, 1.05, .95), n(40, 1100, 1, .7, .002, .22, 0, 160),
      n(1800, 8000, .7, .2, .06, .25, .04, 600)],
    clap: [click(1), n(1800, 15000, .45, .7, .001, .028, 0, 900), sub(98, 34, .55, .85),
      n(70, 1000, .5, .4, .01, .12, .02)],
    shatter: [m(1800, 2.76, 4, .55, .11, .001, .16), m(2650, 2.76, 4, .55, .1, .001, .16),
      m(3400, 2.76, 4, .55, .09, .001, .16), n(3000, 15000, .5, .45, .001, .09, 0, 5000), sub(170, 60, .45, .5)],
    firework: [n(600, 11000, .9, .4, .002, .22, 0, 1500), sub(220, 70, .5, .3),
      m(1568, 3.01, 2, .5, .06, .01, .18, .12), m(2093, 3.01, 2, .5, .05, .01, .18, .24)],
    // ---------- defesa, cura e estados ----------
    block: [m(720, 1.5, 3, .2, .16, .001, .07), n(400, 4500, .14, .38, .002, .035), sub(260, 140, .14, .3)],
    shield_hit: [m(1450, 2.4, 3, .24, .15, .001, .09), n(3500, 11000, .16, .2, .003, .035), o("sine", 900, 1400, .18, .08, .005, .07)],
    shield_break: [m(1950, 2.76, 4, .65, .11, .001, .18), m(2750, 2.76, 4, .65, .1, .001, .18),
      n(3000, 15000, .6, .42, .002, .13, 0, 4000), sub(200, 70, .5, .45)],
    nano: [m(660, 2.01, 2, .6, .09, .008, .2), m(990, 2.01, 2, .6, .09, .008, .2, .07),
      m(1320, 2.01, 2, .6, .09, .008, .2, .14), n(3500, 11000, .55, .16, .15, .18, 0, 8000)],
    steal: [o("sine", 520, 980, .28, .1, .01, .09), m(1047, 2.01, 2, .3, .07, .01, .1, .06)],
    roubou: [o("sawtooth", 900, 240, .45, .09, .02, .16), o("sine", 1400, 500, .45, .12, .02, .16),
      n(2500, 10000, .4, .18, .05, .14, 0, 1200), m(1568, 2.99, 2, .4, .08, .01, .13, .18)],
    absorcao: [o("sawtooth", 160, 65, 1.1, .13, .15, .5), o("sine", 800, 260, 1.1, .11, .15, .5),
      n(600, 6000, 1.1, .2, .2, .45, 0, 500), sub(110, 42, .9, .5, .1)],
    sense: [m(2637, 2.01, 2, .24, .13, .001, .08), o("sine", 3951, 3951, .2, .07, .001, .06, .04)],
    unfreeze: [n(3500, 15000, .32, .32, .003, .07, 0, 6000), m(2349, 2.76, 3, .35, .07, .002, .12)],
    spawn: [m(1319, 2.01, 2, .16, .12, .003, .06), m(1760, 2.01, 2, .18, .12, .003, .07, .07)],
    boost: [n(600, 5500, .32, .26, .05, .1, 0, 9000), o("sine", 320, 1350, .3, .16, .02, .1)],
    clone_off: [o("triangle", 950, 280, .32, .16, .008, .1), n(2000, 9000, .25, .14, .01, .08, 0, 900)],
    botdie: [n(150, 4000, .4, .55, .003, .1, 0, 300), o("square", 650, 75, .38, .09, .003, .1), sub(180, 50, .35, .5)],
    // ---------- invocacao e transformacao ----------
    summon: [o("sawtooth", 110, 107, .95, .16, .07, .42), o("sawtooth", 155.6, 152, .95, .16, .07, .42),
      o("square", 55, 55, .95, .08, .07, .42), n(300, 5000, .8, .14, .25, .35, 0, 7000), sub(82, 40, .8, .45)],
    armor: [m(523, 2.4, 3, .85, .13, .002, .28), m(1107, 2.4, 3, .85, .11, .002, .28),
      m(1690, 2.4, 3, .85, .09, .002, .28), n(400, 5500, .8, .32, .05, .28, 0, 900), sub(88, 42, .8, .65)],
    armor_off: [o("sine", 420, 1700, .42, .18, .01, .15), n(1200, 8000, .4, .22, .004, .09, 0, 10000)],
    god: [o("sawtooth", 95, 68, 1.7, .2, .05, .7), o("sawtooth", 97.5, 70, 1.7, .2, .05, .7),
      o("square", 142, 98, 1.7, .08, .05, .7), sub(58, 26, 1.6, .8), n(500, 9000, 1.2, .14, .3, .5, 0, 12000)],
    doom_god: [o("sawtooth", 110, 110, 1.7, .11, .02, .8), o("sawtooth", 138.6, 138.6, 1.7, .11, .02, .8),
      o("sawtooth", 164.8, 164.8, 1.7, .11, .02, .8), m(880, 2.01, 2, 1.4, .06, .02, .7),
      sub(64, 30, 1.5, .65), n(400, 7000, 1.2, .12, .3, .5, 0, 9000)],
    venom_god: [o("sawtooth", 70, 48, 1.7, .2, .05, .7), o("sawtooth", 72, 50, 1.7, .2, .05, .7),
      o("square", 105, 72, 1.7, .1, .05, .7), sub(54, 25, 1.6, .8), n(200, 3500, 1.3, .2, .25, .5, 0, 600)],
    roar_s: [o("sawtooth", 135, 82, .85, .2, .04, .36), o("sawtooth", 138, 85, .85, .2, .04, .36),
      o("square", 68, 45, .85, .12, .04, .36), n(300, 3500, .7, .2, .08, .3)],
    swell: [o("sawtooth", 170, 1600, .85, .2, .68, .3), o("sine", 340, 3200, .85, .08, .68, .3),
      n(1000, 13000, .85, .12, .6, .28, 0, 15000)],
    slowmo: [o("sawtooth", 420, 55, 1.9, .14, .01, .95), n(60, 800, 1.9, .24, .01, .95, 0, 120),
      sub(90, 30, 1.6, .4)],
    // ---------- ULT, K.O. e vitoria ----------
    ult: [o("sawtooth", 120, 950, 1.15, .15, .85, .35), o("sawtooth", 122.5, 968, 1.15, .15, .85, .35),
      n(2500, 13000, 1.15, .14, .8, .3, 0, 16000), sub(70, 34, 1.2, .55, .55),
      m(1047, 2.01, 3, .7, .1, .005, .25, .92), m(1319, 2.01, 3, .7, .09, .005, .25, 1.0)],
    intro_vs: [click(.9), sub(118, 34, .75, 1), n(40, 2000, .7, .65, .001, .11, 0, 250),
      n(3500, 15000, .5, .3, .001, .05, .01, 1200), m(392, 1.5, 3, .6, .12, .002, .2, .03)],
    ko: [click(1), sub(100, 26, 1.1, 1), n(45, 2200, 1, .75, .001, .2, 0, 220),
      m(784, 1.5, 3, .8, .12, .002, .3, .05), m(523, 1.5, 3, .9, .1, .002, .35, .22)],
    // ---------- power-ups ----------
    pu_cura: [523, 659, 784, 1047, 1319].map((fq, j) => m(fq, 2.01, 2, .35, .13, .004, .13, j * .085)),
    pu_parede: [o("square", 85, 58, .45, .14, .004, .13), n(60, 1100, .45, .5, .004, .1), sub(120, 55, .4, .5)],
    pu_missil: [n(250, 4500, .75, .42, .05, .3, 0, 9000), o("sawtooth", 210, 980, .75, .08, .05, .26)],
    pu_congelar: [m(2093, 2.76, 3, .7, .09, .003, .24), m(2637, 2.76, 3, .7, .08, .003, .24, .06),
      m(3136, 2.76, 3, .7, .07, .003, .24, .12), n(4500, 16000, .65, .22, .004, .16, 0, 7000)],
    pu_escudo: [m(784, 2.01, 2, .6, .11, .008, .22), m(1175, 2.01, 2, .6, .1, .008, .22, .06),
      m(1568, 2.01, 2, .6, .09, .008, .22, .12), o("triangle", 320, 960, .55, .1, .02, .16)],
    pu_furia: [o("sawtooth", 95, 68, .75, .24, .02, .27), o("sawtooth", 98, 70, .75, .2, .02, .27),
      n(700, 6500, .7, .26, .05, .2), sub(80, 38, .7, .55)],
    pu_bomba: [o("triangle", 520, 240, .38, .22, .008, .11), n(2500, 10000, .35, .12, .008, .06),
      m(1047, 2.01, 2, .3, .07, .005, .1, .05)],
    pu_clone: [o("sine", 330, 495, .75, .1, .02, .27), o("sine", 495, 742, .75, .1, .02, .27, .08),
      o("sine", 660, 990, .75, .1, .02, .27, .16), n(3000, 11000, .6, .1, .1, .2, 0, 13000)],
    pu_teleporte: [o("sine", 300, 2600, .13, .22, .008, .07), o("sine", 2600, 320, .22, .22, .008, .09, .12),
      n(3000, 14000, .3, .16, .01, .1, 0, 1500)],
    // ---------- interface ----------
    ui_click: [click(.3), o("triangle", 1250, 900, .07, .14, .002, .03)],
    ui_select: [m(1047, 2.01, 2, .22, .1, .003, .08), m(1568, 2.01, 2, .26, .09, .003, .1, .06)],
  };
  S.boom = [...S.explode, sub(74, 22, 1.9, .9, .02), n(2500, 11000, 1.5, .26, .004, .4, .05, 800),
    n(60, 650, 1.7, .4, .08, .6, .1)];
  S.break = [...S.explode, sub(58, 20, 1.7, .9, .02),
    ...[0, 1, 2, 3, 4].map(j => n(100, 8000, .38, .45, .002, .07, j * .055, 700))];
  // fanfarra do vencedor: acorde subindo com tambor
  S.slam = [click(.8), sub(118, 36, .65, .9), n(40, 1200, .6, .6, .003, .12, 0, 250),
    ...[[523, .2], [659, .2], [784, .2], [1047, 1.35]].flatMap(([fq, ln], j) => [
      o("sawtooth", fq, fq, ln, .1, .008, ln * .62, .16 + j * .19),
      o("square", fq * 1.005, fq * 1.005, ln, .055, .008, ln * .62, .16 + j * .19),
      o("sine", fq / 2, fq / 2, ln, .12, .008, ln * .62, .16 + j * .19),
      m(fq * 2, 2.01, 2, ln, .045, .008, ln * .5, .16 + j * .19)])];
  S.vitoria = S.slam;
  S.freeze = S.pu_congelar;
  S.heal = S.pu_cura;
  S.thunder = S.zap;
  return S;
})();

// ===== motor de reproducao: master + limitador + reverb curto =====
const Audio_ = {
  ctx: null, on: false, last: {}, voices: [], master: null, analyser: null,
  played: 0, _cache: new WeakMap(),
  // sons grandes ganham distorcao/reverb e furam a fila de vozes
  BIG: new Set(["explode", "boom", "break", "impact", "slam_hit", "stomp", "clap", "bomb_boom", "ko", "intro_vs", "slam"]),
  MAGIC: new Set(["spell", "summon", "god", "doom_god", "venom_god", "ult", "nano", "armor", "pu_cura", "pu_escudo", "pu_clone", "sorte", "absorcao", "roubou"]),
  FREQ: new Set(["hit", "punch", "punch_s", "kick", "wall", "wallhit", "botshot", "slash", "web", "card", "bomb_tick", "bump"]),
  init() {
    if (this.ctx) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC();
    this._liveBus = this._bus(this.ctx);
    this.master = this._liveBus.in; this.analyser = this._liveBus.analyser;
  },
  _noiseBuf(c, pink) {
    let per = this._cache.get(c); if (!per) { per = {}; this._cache.set(c, per); }
    const key = pink ? "pink" : "white"; if (per[key]) return per[key];
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (pink) { // ruido rosa aproximado: grave mais cheio, sem chiado duro
        b0 = 0.997 * b0 + 0.029 * w; b1 = 0.985 * b1 + 0.032 * w; b2 = 0.95 * b2 + 0.048 * w;
        d[i] = (b0 + b1 + b2 + w * 0.05) * 3.2;
      } else d[i] = w;
    }
    return per[key] = buf;
  },
  _impulse(c) {
    let per = this._cache.get(c); if (!per) { per = {}; this._cache.set(c, per); }
    if (per.ir) return per.ir;
    const len = Math.floor(c.sampleRate * 1.35), buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    return per.ir = buf;
  },
  // cadeia master: entrada -> analyser -> limitador -> saida; reverb em paralelo
  _bus(c, dest) {
    const input = c.createGain(); input.gain.value = 0.75;
    const analyser = c.createAnalyser(); analyser.fftSize = 2048;
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -7; lim.knee.value = 4; lim.ratio.value = 20;
    lim.attack.value = 0.002; lim.release.value = 0.18;
    const out = c.createGain(); out.gain.value = 0.95;
    input.connect(analyser); analyser.connect(lim); lim.connect(out); out.connect(dest || c.destination);
    const verb = c.createConvolver(); verb.buffer = this._impulse(c);
    const wet = c.createGain(); wet.gain.value = 0.5;
    const vIn = c.createGain(); vIn.connect(verb); verb.connect(wet); wet.connect(analyser);
    return { in: input, verbIn: vIn, analyser };
  },
  _distCurve() {
    if (this._curve) return this._curve;
    const n_ = 256, curve = new Float32Array(n_);
    for (let i = 0; i < n_; i++) { const x = i / (n_ - 1) * 2 - 1; curve[i] = Math.tanh(2.4 * x); }
    return this._curve = curve;
  },
  duration(kind) {
    const r = SFX[kind]; if (!r) return 0;
    let end = 0;
    for (const L of r) { const isO = L[0] !== "n"; const dur = isO ? L[4] : L[3], dl = isO ? L[8] : L[7]; end = Math.max(end, (dl || 0) + dur); }
    return end;
  },
  kinds() { return Object.keys(SFX); },
  // sintetiza um efeito num contexto qualquer (ao vivo ou offline)
  _synth(c, bus, kind, t0, x = W / 2, vol = 1, pitch = 1) {
    const recipe = SFX[kind]; if (!recipe) return 0;
    const out = c.createGain(); out.gain.value = vol * 0.5;
    let head = out;
    if (this.BIG.has(kind)) { // saturacao leve nos impactos grandes
      const ws = c.createWaveShaper(); ws.curve = this._distCurve(); ws.oversample = "2x";
      out.connect(ws); head = ws;
    }
    const pan = c.createStereoPanner ? c.createStereoPanner() : null;
    if (pan) { pan.pan.value = clamp((x - W / 2) / (W / 2), -1, 1) * 0.55; head.connect(pan); pan.connect(bus.in); }
    else head.connect(bus.in);
    const wetAmt = this.BIG.has(kind) ? 0.34 : this.MAGIC.has(kind) ? 0.26 : 0.09;
    const send = c.createGain(); send.gain.value = wetAmt; head.connect(send); send.connect(bus.verbIn);
    for (const L of recipe) {
      const kindL = L[0];
      const [dur, v, att, dec, dl] = kindL === "n" ? L.slice(3, 8) : L.slice(4, 9);
      const t = t0 + (dl || 0), g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + Math.max(0.001, att));
      g.gain.setTargetAtTime(0.0001, t + att, Math.max(0.004, dec));
      g.connect(out);
      const stop = t + dur + 0.08;
      if (kindL === "o") {
        const mk = (det, gv) => {
          const src = c.createOscillator(); src.type = L[1];
          src.frequency.setValueAtTime(Math.max(1, L[2] * pitch), t);
          src.frequency.exponentialRampToValueAtTime(Math.max(1, L[3] * pitch), t + dur);
          if (det) src.detune.value = det;
          if (gv !== 1) { const gg = c.createGain(); gg.gain.value = gv; src.connect(gg); gg.connect(g); }
          else src.connect(g);
          src.start(t); src.stop(stop);
        };
        mk(0, 1);
        // chorus sutil nas serras longas (transformacoes/ULT) pra engrossar
        if ((L[1] === "sawtooth" || L[1] === "square") && dur > 0.5) mk(7, 0.45);
      } else if (kindL === "m") { // FM: portadora + moduladora = metal/vidro/sino
        const car = c.createOscillator(); car.type = "sine";
        car.frequency.setValueAtTime(Math.max(1, L[1] * pitch), t);
        const mod = c.createOscillator(); mod.type = "sine";
        mod.frequency.value = Math.max(1, L[1] * L[2] * pitch);
        const mg = c.createGain();
        mg.gain.setValueAtTime(L[1] * L[3], t);
        mg.gain.setTargetAtTime(0.0001, t, Math.max(0.01, dec * 0.8));
        mod.connect(mg); mg.connect(car.frequency); car.connect(g);
        car.start(t); car.stop(stop); mod.start(t); mod.stop(stop);
      } else { // ruido com filtros e varredura opcional
        const src = c.createBufferSource();
        src.buffer = this._noiseBuf(c, L[1] < 900); src.loop = true;
        src.playbackRate.value = pitch;
        const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = Math.max(20, L[1]);
        const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 0.7;
        lp.frequency.setValueAtTime(Math.min(18000, L[2]), t);
        if (L[8]) lp.frequency.exponentialRampToValueAtTime(Math.max(40, L[8]), t + dur);
        src.connect(hp); hp.connect(lp); lp.connect(g);
        src.start(t, Math.random() * 1.5); src.stop(stop);
      }
    }
    return this.duration(kind);
  },
  play(kind, x = W / 2, vol = 1) {
    if (!this.on || !this.ctx || !SFX[kind]) return false;
    const c = this.ctx, now = c.currentTime;
    const gap = this.FREQ.has(kind) ? 0.045 : 0.07;
    if (this.last[kind] !== undefined && now - this.last[kind] < gap) return false;
    this.voices = this.voices.filter(t => t > now);
    if (this.voices.length >= 14 && !this.BIG.has(kind) && kind !== "ult") return false;
    this.last[kind] = now;
    const spread = this.FREQ.has(kind) ? 0.06 : 0.025;
    const pitch = 1 + (Math.random() * 2 - 1) * spread;
    if (!this._liveBus) return false;
    const dur = this._synth(c, this._liveBus, kind, now, x, vol, pitch);
    this.voices.push(now + dur); this.played++;
    return true;
  },
  // render offline (amostra/teste): lista de [tempo, kind, x] -> AudioBuffer
  async renderEvents(events, seconds, withMusic = false) {
    const sr = 44100, OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const c = new OC(2, Math.ceil(sr * seconds), sr);
    const bus = this._bus(c);
    for (const [t, kind, x] of events) this._synth(c, bus, kind, t, x ?? W / 2, 1, 1);
    if (withMusic) for (let n_ = 0, t = 0; t < seconds; n_++, t += 0.5) this._beat(c, bus, t, n_);
    return c.startRendering();
  },
  _beat(c, bus, t, n_) {
    const bq = [55, 55, 65.4, 49][((n_ / 4) | 0) % 4];
    const kick = c.createOscillator(), kg = c.createGain();
    kick.frequency.setValueAtTime(130, t); kick.frequency.exponentialRampToValueAtTime(42, t + 0.16);
    kg.gain.setValueAtTime(0.5, t); kg.gain.setTargetAtTime(0, t, 0.045);
    kick.connect(kg); kg.connect(bus.in); kick.start(t); kick.stop(t + 0.25);
    const bs = c.createOscillator(), bg = c.createGain(), lp = c.createBiquadFilter();
    bs.type = "sawtooth"; bs.frequency.value = bq; lp.type = "lowpass";
    lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(300, t + 0.3);
    bg.gain.setValueAtTime(0, t); bg.gain.linearRampToValueAtTime(0.16, t + 0.01);
    bg.gain.setTargetAtTime(0, t + 0.01, 0.18);
    bs.connect(lp); lp.connect(bg); bg.connect(bus.in); bs.start(t); bs.stop(t + 0.5);
    const hat = (tt, v, dc) => {
      const hs = c.createBufferSource(), hg = c.createGain(), hp = c.createBiquadFilter();
      hs.buffer = this._noiseBuf(c, false); hp.type = "highpass"; hp.frequency.value = 7000;
      hg.gain.setValueAtTime(v, tt); hg.gain.setTargetAtTime(0, tt, dc);
      hs.connect(hp); hp.connect(hg); hg.connect(bus.in); hs.start(tt); hs.stop(tt + 0.12);
    };
    hat(t + 0.25, 0.07, 0.012); hat(t, 0.03, 0.008);
    if (n_ % 2 === 1) { // caixa nos tempos fracos
      const sn = c.createBufferSource(), sg = c.createGain(), bp = c.createBiquadFilter();
      sn.buffer = this._noiseBuf(c, false); bp.type = "bandpass"; bp.frequency.value = 1900; bp.Q.value = 0.8;
      sg.gain.setValueAtTime(0.16, t); sg.gain.setTargetAtTime(0, t, 0.04);
      sn.connect(bp); bp.connect(sg); sg.connect(bus.in); sn.start(t); sn.stop(t + 0.2);
    }
    if (n_ % 8 === 0) { // acorde curto no inicio do compasso
      for (const fq of [220, 261.6, 329.6]) {
        const os = c.createOscillator(), og = c.createGain(), ol = c.createBiquadFilter();
        os.type = "sawtooth"; os.frequency.value = fq; ol.type = "lowpass"; ol.frequency.value = 1400;
        og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(0.035, t + 0.02);
        og.gain.setTargetAtTime(0, t + 0.02, 0.25);
        os.connect(ol); ol.connect(og); og.connect(bus.in); os.start(t); os.stop(t + 0.9);
      }
    }
  },
  // trilha: bumbo + caixa + chimbal + baixo + acorde, 120 bpm
  beatT: 0, beatN: 0,
  musicTick(playing) {
    if (!this.on || !this.ctx || !playing || !this._liveBus) { this.beatT = 0; return; }
    const now = this.ctx.currentTime; if (this.beatT < now) this.beatT = now + 0.05;
    while (this.beatT < now + 0.3) { this._beat(this.ctx, this._liveBus, this.beatT, this.beatN++); this.beatT += 0.5; }
  },
};
