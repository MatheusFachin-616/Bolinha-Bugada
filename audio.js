// ===== sons sintetizados (mesma ideia do audio do engine.py, feito com Web Audio) =====
// camada: ["o", tipo, f0, f1, dur, vol, ataque, decaimento, atraso] ou ["n", lo, hi, dur, vol, ataque, decaimento, atraso]
const SFX = (() => {
  const o = (t, f0, f1, d, v, a = 0.005, dc = d / 4, dl = 0) => ["o", t, f0, f1, d, v, a, dc, dl];
  const n = (lo, hi, d, v, a = 0.005, dc = d / 4, dl = 0) => ["n", lo, hi, d, v, a, dc, dl];
  const S = {
    repulsor: [o("sine", 2400, 500, .16, .5, .005, .05), n(3000, 18000, .16, .4, .005, .03), o("triangle", 220, 110, .16, .4, .005, .05)],
    spell: [o("sine", 659, 665, .5, .22, .01, .15), o("sine", 784, 792, .5, .22, .01, .15), o("sine", 988, 998, .5, .22, .01, .15), o("sine", 1800, 3000, .5, .08, .02, .1)],
    botshot: [o("square", 1400, 700, .06, .12, .005, .02)],
    hit: [o("sine", 180, 45, .18, .9, .005, .06), n(800, 6000, .18, .6, .005, .01)],
    botdie: [n(100, 3000, .35, .7, .005, .1), o("square", 600, 80, .35, .12, .005, .1)],
    bump: [o("sine", 120, 40, .25, 1, .005, .08), n(200, 2500, .25, .6, .005, .03)],
    swell: [o("sawtooth", 180, 1500, .8, .35, .7, .3)],
    wallhit: [o("triangle", 140, 70, .15, .5, .005, .04), n(100, 1500, .15, .5, .005, .03)],
    ult: [o("sawtooth", 120, 900, 1.3, .25, 1.0, .4), o("sawtooth", 122, 905, 1.3, .25, 1.0, .4), n(2000, 9000, 1.3, .2, 1.0, .3)],
    armor: [o("sine", 523, 512, .8, .18, .002, .25), o("sine", 1107, 1085, .8, .18, .002, .25), o("sine", 1690, 1656, .8, .18, .002, .25), n(300, 4000, .8, .5, .05, .3), o("sine", 80, 40, .8, .8, .005, .2)],
    armor_off: [o("sine", 400, 1600, .4, .25, .01, .15), n(1000, 6000, .4, .3, .005, .1)],
    punch: [o("sine", 140, 40, .3, 1.1, .005, .07), n(100, 3000, .3, .8, .005, .04)],
    firework: [n(500, 9000, .9, .5, .003, .25), o("sine", 900, 300, .9, .15, .005, .08)],
    zap: [n(1500, 12000, .35, .6, .002, .08), o("square", 2400, 200, .35, .12, .005, .06)],
    dash: [n(300, 5000, .5, .6, .08, .15), o("sawtooth", 200, 700, .5, .12, .05, .12)],
    crack: [n(80, 6000, .35, .9, .002, .07), o("sine", 150, 50, .35, .7, .005, .08)],
    impact: [o("sine", 90, 30, .9, 1, .001, .3), n(40, 2500, .9, .9, .001, .2), n(4000, 14000, .9, .5, .001, .06)],
    slowmo: [o("sawtooth", 400, 60, 1.8, .2, .01, .9), n(50, 600, 1.8, .3, .01, .9)],
    shatter: [o("sine", 1800, 1750, .5, .12, .001, .12), o("sine", 2650, 2570, .5, .12, .001, .12), o("sine", 3400, 3300, .5, .12, .001, .12), n(2500, 12000, .5, .6, .001, .1), o("sine", 160, 60, .5, .6, .005, .08)],
    wall: [o("sine", 260, 120, .06, .25, .005, .015)],
    boost: [n(500, 4000, .3, .3, .05, .1), o("sine", 300, 1200, .3, .2, .02, .1)],
    spawn: [o("sine", 1320, 1320, .1, .2, .005, .04), o("sine", 1760, 1760, .1, .2, .005, .05, .07)],
    block: [n(300, 3000, .15, .5, .005, .04), o("triangle", 500, 250, .15, .3, .005, .04)],
    explode: [n(30, 1200, .9, 1, .005, .25), o("sine", 90, 30, .9, .8, .005, .3)],
    unfreeze: [n(3000, 12000, .3, .4, .005, .08)],
    charge: [o("sawtooth", 150, 900, .6, .2, .5, .3)],
    beam: [o("sawtooth", 110, 100, .55, .35, .01, .3), o("sawtooth", 221, 199, .55, .25, .01, .3), n(200, 5000, .55, .3, .01, .3)],
    summon: [o("sawtooth", 110, 108, .9, .25, .08, .4), o("sawtooth", 155.6, 154, .9, .25, .08, .4), o("square", 55, 55, .9, .1, .08, .4)],
    pu_cura: [523, 659, 784, 1047, 1319].map((fq, j) => o("sine", fq, fq, .09, .3, .005, .05, j * .09)),
    pu_parede: [o("square", 80, 60, .4, .2, .005, .12), n(50, 800, .4, .6, .005, .1)],
    pu_missil: [n(200, 3000, .7, .5, .05, .3), o("sawtooth", 200, 900, .7, .12, .05, .25)],
    pu_congelar: [o("sine", 2093, 2093, .6, .15, .005, .2), o("sine", 2637, 2637, .6, .15, .005, .2), o("sine", 3136, 3136, .6, .15, .005, .2), n(4000, 14000, .6, .3, .005, .15)],
    pu_escudo: [o("sine", 784, 784, .5, .16, .01, .2), o("sine", 1175, 1175, .5, .16, .01, .2), o("sine", 1568, 1568, .5, .16, .01, .2), o("triangle", 300, 900, .5, .15, .02, .15)],
    pu_furia: [o("sawtooth", 90, 70, .7, .35, .02, .25), n(600, 5000, .7, .35, .05, .2)],
    pu_bomba: [o("triangle", 500, 250, .35, .3, .01, .1), n(2000, 8000, .35, .15, .01, .06)],
    pu_clone: [o("sine", 330, 495, .7, .14, .02, .25), o("sine", 495, 742, .7, .14, .02, .25), o("sine", 660, 990, .7, .14, .02, .25)],
    pu_teleporte: [o("sine", 300, 2400, .12, .3, .01, .08), o("sine", 2400, 300, .2, .3, .01, .1, .12)],
    shield_hit: [o("triangle", 1400, 900, .2, .3, .002, .07), n(3000, 9000, .2, .25, .005, .04)],
    shield_break: [o("sine", 1900, 1800, .6, .13, .001, .15), o("sine", 2700, 2560, .6, .13, .001, .15), n(2500, 12000, .6, .5, .005, .15)],
    bomb_land: [o("sine", 160, 60, .15, .6, .005, .04)],
    bomb_tick: [o("square", 1800, 1800, .05, .15, .005, .02)],
    bomb_boom: [n(30, 1500, 1.2, 1.1, .002, .35), o("sine", 70, 25, 1.2, .9, .002, .4), n(2000, 9000, 1.2, .3, .005, .2)],
    clone_off: [o("triangle", 900, 300, .3, .2, .01, .1)],
    slash: [n(2500, 12000, .18, .7, .002, .04), o("sawtooth", 3000, 900, .18, .12, .002, .03)],
    xcut: [n(2500, 12000, .18, .7, .002, .04), n(2500, 12000, .18, .77, .002, .04, .18), o("sine", 150, 50, .3, .7, .005, .08)],
    stomp: [o("sine", 70, 25, 1, 1.1, .002, .3), n(30, 900, 1, .9, .002, .25), n(1500, 6000, 1, .25, .05, .3)],
    rock: [n(150, 1800, .3, .5, .02, .08), o("triangle", 200, 120, .3, .2, .005, .06)],
    clap: [n(1500, 12000, .5, 1, .001, .03), o("sine", 90, 35, .5, .9, .002, .15), n(60, 800, .5, .5, .01, .12)],
    slam_hit: [o("sine", 80, 28, .6, 1.2, .001, .18), n(40, 1500, .6, .9, .001, .12)],
    intro_vs: [o("sine", 110, 35, .7, 1.2, .001, .2), n(30, 1500, .7, .9, .001, .12), n(3000, 12000, .7, .4, .001, .05)],
    rockhit: [n(60, 3000, .4, .9, .002, .1), o("sine", 120, 50, .4, .6, .005, .1)],
    god: [o("sawtooth", 95, 70, 1.6, .3, .06, .7), o("sawtooth", 97, 72, 1.6, .3, .06, .7), o("square", 140, 100, 1.6, .12, .06, .7), o("sine", 55, 25, 1.6, .9, .005, .5)],
    roar_s: [o("sawtooth", 130, 85, .8, .3, .04, .35), o("sawtooth", 133, 88, .8, .3, .04, .35)],
    carc_jump: [n(400, 5000, .5, .6, .05, .15), o("sawtooth", 250, 900, .5, .15, .05, .12)],
    grab: [o("sine", 160, 50, .3, .9, .005, .08), n(300, 4000, .3, .6, .005, .05)],
    throw: [n(300, 6000, .6, .7, .02, .2), o("sine", 120, 40, .6, .8, .005, .15)],
    nano: [o("sine", 660, 990, .6, .12, .01, .2), o("sine", 990, 1485, .6, .12, .01, .2), o("sine", 1320, 1980, .6, .12, .01, .2), n(3000, 9000, .6, .25, .2, .2)],
    steal: [o("sine", 500, 900, .25, .12, .01, .08)],
    doom_god: [o("sawtooth", 110, 110, 1.6, .15, .02, .8), o("sawtooth", 138.6, 138.6, 1.6, .15, .02, .8), o("sawtooth", 164.8, 164.8, 1.6, .15, .02, .8), o("sine", 880, 882, 1.6, .08, .02, .8), o("sine", 60, 30, 1.6, .8, .005, .4)],
    web: [n(2500, 11000, .22, .6, .004, .05), o("triangle", 1800, 600, .22, .18, .003, .04)],
    web_big: [n(2500, 11000, .22, .6, .004, .05), n(2500, 11000, .22, .66, .004, .05, .22), o("sawtooth", 300, 900, .3, .12, .02, .1)],
    web_hit: [n(500, 4000, .2, .5, .002, .05), o("sine", 300, 150, .2, .3, .005, .05)],
    swing: [n(200, 3000, .8, .5, .35, .3)],
    kick: [o("sine", 160, 45, .3, 1.1, .005, .07), n(200, 5000, .3, .7, .005, .03)],
    punch_s: [o("sine", 220, 70, .15, .8, .005, .04), n(500, 6000, .15, .5, .005, .02)],
    cocoon: [0, 1, 2, 3, 4].map(j => n(2500, 11000, .22, .36, .004, .05, j * .07)),
    sense: [o("triangle", 2600, 2600, .2, .25, .002, .06), o("sine", 3900, 3900, .2, .15, .002, .04)],
    tent: [n(150, 2500, .35, .6, .03, .08), o("sawtooth", 90, 60, .35, .12, .02, .1)],
    tent_all: [n(80, 2000, .6, .8, .03, .2), o("sawtooth", 70, 45, .6, .2, .02, .2)],
    tent_hit: [o("sine", 130, 50, .25, .9, .005, .06), n(100, 2000, .25, .6, .005, .04)],
    bite: [n(300, 5000, .3, .8, .002, .04), o("sine", 110, 40, .3, 1, .005, .08), n(1000, 8000, .1, .5, .005, .02, .08)],
    venom_god: [o("sawtooth", 70, 50, 1.6, .3, .06, .7), o("sawtooth", 72, 51, 1.6, .3, .06, .7), o("square", 105, 75, 1.6, .15, .06, .7), o("sine", 50, 25, 1.6, .9, .005, .5)],
  };
  S.boom = [...S.explode, o("sine", 70, 22, 1.8, 1, .005, .6), n(2000, 9000, 1.5, .35, .005, .4, .05)];
  S.break = [...S.explode, o("sine", 55, 20, 1.6, 1, .003, .5), ...[0, 1, 2, 3, 4].map(j => n(80, 6000, .35, .6, .002, .07, j * .05))];
  S.slam = [o("sine", 110, 35, .6, 1, .005, .15), n(30, 900, .6, .8, .005, .1), n(5000, 14000, 2, .25, .005, .6),
    ...[[523, .18], [659, .18], [784, .18], [1047, 1.2]].flatMap(([fq, ln], j) => [o("sawtooth", fq, fq, ln, .14, .01, ln * .6, .15 + j * .18), o("square", fq * 1.005, fq * 1.005, ln, .08, .01, ln * .6, .15 + j * .18), o("sine", fq / 2, fq / 2, ln, .14, .01, ln * .6, .15 + j * .18)])];
  return S;
})();

const Audio_ = {
  ctx: null, on: false, last: {}, noise: null, master: null, music: null,
  init() {
    if (this.ctx) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC(); const c = this.ctx;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(c.destination);
    this.master = c.createGain(); this.master.gain.value = 0.5; this.master.connect(comp);
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
  },
  play(kind, x = W / 2, vol = 1) {
    if (!this.on || !this.ctx) return; const recipe = SFX[kind]; if (!recipe) return;
    const c = this.ctx, now = c.currentTime;
    if (this.last[kind] !== undefined && now - this.last[kind] < 0.06) return;
    // no maximo 10 sons tocando juntos (celular engasga com muitos)
    this.voices = (this.voices || []).filter(t => t > now); if (this.voices.length >= 10) return;
    this.last[kind] = now; let endT = now;
    for (const L of recipe) { const isO = L[0] === "o"; const [dur, , , , dl] = isO ? L.slice(4) : L.slice(3); endT = max(endT, now + (dl || 0) + dur); }
    this.voices.push(endT);
    const pan = c.createStereoPanner ? c.createStereoPanner() : null; const out = c.createGain(); out.gain.value = vol * 0.55;
    if (pan) { pan.pan.value = clamp((x - W / 2) / (W / 2), -1, 1) * 0.6; out.connect(pan); pan.connect(this.master); } else out.connect(this.master);
    for (const L of recipe) {
      const isO = L[0] === "o"; const [dur, v, att, dec, dl] = isO ? L.slice(4) : L.slice(3);
      const t0 = now + (dl || 0), g = c.createGain(); g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(v, t0 + att); g.gain.setTargetAtTime(0, t0 + att, max(0.005, dec)); g.connect(out);
      let src;
      if (isO) { src = c.createOscillator(); src.type = L[1]; src.frequency.setValueAtTime(max(1, L[2]), t0); src.frequency.exponentialRampToValueAtTime(max(1, L[3]), t0 + dur); src.connect(g); }
      else {
        src = c.createBufferSource(); src.buffer = this.noise; src.loop = true;
        const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = max(20, L[1]);
        const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = min(18000, L[2]);
        src.connect(hp); hp.connect(lp); lp.connect(g);
      }
      src.start(t0); src.stop(t0 + dur + 0.05);
    }
  },
  // trilha simples: bumbo + chimbal + baixo, 120 bpm
  beatT: 0, beatN: 0,
  musicTick(playing) {
    if (!this.on || !this.ctx || !playing) { this.beatT = 0; return; }
    const c = this.ctx, now = c.currentTime; if (this.beatT < now) this.beatT = now + 0.05;
    while (this.beatT < now + 0.3) {
      const t = this.beatT, n_ = this.beatN++, bq = [55, 55, 65.4, 49][((n_ / 4) | 0) % 4];
      const kick = c.createOscillator(), kg = c.createGain(); kick.frequency.setValueAtTime(110, t); kick.frequency.exponentialRampToValueAtTime(40, t + 0.18);
      kg.gain.setValueAtTime(0.3, t); kg.gain.setTargetAtTime(0, t, 0.05); kick.connect(kg); kg.connect(this.master); kick.start(t); kick.stop(t + 0.25);
      const bs = c.createOscillator(), bg = c.createGain(), lp = c.createBiquadFilter(); bs.type = "sawtooth"; bs.frequency.value = bq; lp.type = "lowpass"; lp.frequency.value = 400;
      bg.gain.setValueAtTime(0, t); bg.gain.linearRampToValueAtTime(0.14, t + 0.01); bg.gain.setTargetAtTime(0, t + 0.01, 0.2); bs.connect(lp); lp.connect(bg); bg.connect(this.master); bs.start(t); bs.stop(t + 0.5);
      const hs = c.createBufferSource(), hg = c.createGain(), hp = c.createBiquadFilter(); hs.buffer = this.noise; hp.type = "highpass"; hp.frequency.value = 6000;
      hg.gain.setValueAtTime(0.08, t + 0.25); hg.gain.setTargetAtTime(0, t + 0.25, 0.012); hs.connect(hp); hp.connect(hg); hg.connect(this.master); hs.start(t + 0.25); hs.stop(t + 0.33);
      this.beatT += 0.5;
    }
  },
};
