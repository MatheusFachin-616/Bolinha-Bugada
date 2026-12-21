// ===== tela: escolha dos lutadores, equilibrio, e a luta tocando ao vivo =====
{
  const BASE_ORDER = ["ferro", "destino", "hulk", "wolverine", "aranha", "venom", "thor", "loki", "capitao", "caveira", "superman", "darkseid"];
  const SHORT = { ferro: "Homem de Ferro", destino: "Doutor Destino", hulk: "Hulk", wolverine: "Wolverine", aranha: "Homem-Aranha", venom: "Venom", thor: "Thor", loki: "Loki", capitao: "Capitão América", caveira: "Caveira Vermelha", superman: "Superman", darkseid: "Darkseid" };
  const order = () => BASE_ORDER.concat((window.BB_EXTRAS || []).filter(k => CHARS[k] && !BASE_ORDER.includes(k)), typeof BBCreator !== "undefined" ? BBCreator.ids() : []);
  const nameOf = k => k === "thanos_chefe" ? "Thanos Chefe" : (CHARS[k] && CHARS[k].__bb) ? CHARS[k].__bb.name : (CHARS[k] && CHARS[k].__base) ? CHARS[k].__base.nome : (SHORT[k] || k);
  const $ = id => document.getElementById(id);
  const S = { a: "aranha", b: "venom", mode: "1x1", picks: ["aranha", "venom", "gambit", "vampira"], seed: 7, sound: true, balance: true };
  try { Object.assign(S, JSON.parse(localStorage.getItem("bb_setup") || "{}")); } catch (e) {}
  const save = () => { try { localStorage.setItem("bb_setup", JSON.stringify(S)); } catch (e) {} };
  const multCache = {};
  try { Object.assign(multCache, JSON.parse(localStorage.getItem("bb_mult") || "{}")); } catch (e) {}

  // ---------- escolha ----------
  function buildGrid(gid, get, set) {
    const g = $(gid);
    g.innerHTML = order().map(k => `<button class="pick" type="button" data-k="${k}" style="--c:${css(CHARS[k].COLOR)}" aria-pressed="false"><canvas width="112" height="112"></canvas><span></span></button>`).join("");
    for (const btn of g.children) btn.querySelector("span").textContent = nameOf(btn.dataset.k);
    g.onclick = e => {
      const b = e.target.closest(".pick"); if (!b) return;
      set(b.dataset.k); save(); refresh();
    };
    g._get = get;
  }
  function buildAllGrids() {
    buildGrid("gridA", () => S.a, k => S.a = k);
    buildGrid("gridB", () => S.b, k => S.b = k);
    for (let i = 0; i < 4; i++) buildGrid("grid" + i, () => S.picks[i], k => S.picks[i] = k);
  }
  function drawIcon(c, k, side) {
    if (!CHARS[k] || !c) return;
    const fake = { qa: a => pmod(round(a / TAU * 24), 24) };
    const x = c.getContext("2d"), S0 = c.width;
    const me = { base_r: SIZES[CHARS[k].SIZE], god: 0, hp: 200, maxhp: 200, r: SIZES[CHARS[k].SIZE] };
    const spr = CHARS[k].sprite(fake, me, side || 0);
    x.clearRect(0, 0, S0, S0); const sz = spr.lw * (S0 * 100 / 112) / (2 * me.r);
    x.drawImage(spr, S0 / 2 - sz / 2, S0 / 2 - sz / 2, sz, sz);
  }
  function drawIcons() {
    drawIcon($("bossicon"), "thanos_chefe", PI);
    for (const btn of document.querySelectorAll("#gridA .pick, #gridB .pick, #grid0 .pick, #grid1 .pick, #grid2 .pick, #grid3 .pick")) {
      const gid = btn.closest(".grid").id; const side = (gid === "gridB" || gid === "grid1" || gid === "grid3") ? PI : 0;
      drawIcon(btn.querySelector("canvas"), btn.dataset.k, side);
    }
  }
  function refresh() {
    if (!CHARS[S.a]) S.a = "aranha";
    if (!CHARS[S.b]) S.b = "venom";
    if (!Array.isArray(S.picks) || S.picks.length !== 4) S.picks = [S.a, S.b, "gambit", "vampira"];
    S.picks = S.picks.map(k => CHARS[k] ? k : "aranha");
    if (!["1x1", "ffa", "2v2", "chefe"].includes(S.mode)) S.mode = "1x1";
    for (const gid of ["gridA", "gridB", "grid0", "grid1", "grid2", "grid3"]) {
      const g = $(gid); if (!g._get) continue;
      for (const btn of g.children) btn.setAttribute("aria-pressed", String(btn.dataset.k === g._get()));
    }
    $("nameA").textContent = nameOf(S.a); $("nameB").textContent = nameOf(S.b);
    for (let i = 0; i < 4; i++) {
      $("name" + i).textContent = nameOf(S.picks[i]);
      $("lab" + i).textContent = S.mode === "chefe" ? `Time · herói ${i + 1}` : S.mode === "2v2" ? `Time ${i < 2 ? 1 : 2} · lutador ${i + 1}` : `Lutador ${i + 1}`;
    }
    $("duo").hidden = S.mode !== "1x1";
    $("quad").hidden = S.mode === "1x1";
    $("side3").hidden = S.mode === "chefe";
    $("bossside").hidden = S.mode !== "chefe";
    $("rand4").textContent = S.mode === "chefe" ? "Sortear 3 heróis" : "Sortear 4 lutadores";
    for (const m of ["1x1", "ffa", "2v2", "chefe"]) $("mode-" + m).setAttribute("aria-pressed", String(S.mode === m));
    $("quadnote").textContent = S.mode === "chefe"
      ? "Mapa maior: os 3 heróis juntos contra o Thanos Chefe gigante. O time vence se derrubar o chefe; ele vence se derrubar os três. Espelho liberado."
      : S.mode === "2v2"
      ? "Mapa maior, times de 2 (lutadores 1+2 contra 3+4): vence o time que sobrar de pé. Espelho liberado."
      : "Mapa maior, cada um por si: o último de pé vence. Espelho liberado.";
    $("balnote").textContent = S.mode === "1x1"
      ? "Igual ao batalha.py: testa 16 lutas e dá mais dano a quem perde demais, até ficar entre 40% e 60%."
      : S.mode === "chefe"
      ? "No modo chefe o desafio é o ajuste fixo medido do modo (vida e dano do chefe calibrados p/ o time vencer cerca de metade das lutas); o botão acima vale só pro 1x1."
      : "No modo 4 o equilíbrio é o ajuste fixo medido do modo (dano global menor pra luta durar); o botão acima vale só pro 1x1.";
    $("seed").value = S.seed; $("snd").checked = S.sound; $("bal").checked = S.balance;
  }
  buildAllGrids(); refresh();
  for (const m of ["1x1", "ffa", "2v2", "chefe"]) $("mode-" + m).addEventListener("click", () => { S.mode = m; save(); refresh(); drawIcons(); });
  $("rand4").addEventListener("click", () => {
    const pool = order().slice(), antes = S.picks.slice(); S.picks = [];
    const n = S.mode === "chefe" ? 3 : 4;
    for (let i = 0; i < n; i++) S.picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    if (n === 3) S.picks.push(antes[3] || "vampira");
    save(); refresh();
  });
  $("seed").addEventListener("input", () => { const v = parseInt($("seed").value, 10); if (v > 0) { S.seed = v; save(); } });
  $("rand").addEventListener("click", () => { S.seed = 1 + Math.floor(Math.random() * 99999); save(); refresh(); });
  $("snd").addEventListener("change", () => { S.sound = $("snd").checked; save(); });
  $("bal").addEventListener("change", () => { S.balance = $("bal").checked; save(); });

  // ---------- equilibrio automatico (igual ao batalha.py) ----------
  function simOnce(names, seed, mult, mode) {
    const E = names.length > 2 ? Battle(names, seed, { mode, mult }) : Battle(names[0], names[1], seed, mult);
    while (E.end_f === null && E.f <= 150 * FPS) { E.step(); E.f++; } return E;
  }
  function balanceFor(a, b) {
    const sig = k => CHARS[k] && CHARS[k].__bb ? JSON.stringify(CHARS[k].__bb) : k;
    const key = sig(a) + "|" + sig(b); if (multCache[key]) return multCache[key];
    let mult = [1, 1];
    for (let it = 0; it < 6; it++) {
      let wa = 0, ok = 0;
      for (let s = 1; s <= 16; s++) { const E = simOnce([a, b], s, mult); if (E.winner) { ok++; if (E.winner === E.balls[0]) wa++; } }
      const pa = ok ? wa / ok : 0.5;
      if (pa >= 0.4 && pa <= 0.6) break;
      const k = min(1.35, max(1.08, 1 + abs(pa - 0.5) * 0.9));
      if (pa > 0.6) mult[1] *= k; else mult[0] *= k;
      const m0 = min(...mult); mult = mult.map(v => round(v / m0 * 1000) / 1000);
    }
    multCache[key] = mult; try { localStorage.setItem("bb_mult", JSON.stringify(multCache)); } catch (e) {}
    return mult;
  }

  // ---------- luta ao vivo ----------
  const cv = $("cv"), ctx = cv.getContext("2d", { alpha: false });
  let P = null, raf = 0, paused = false, speed = 1, lastT = 0, acc = 0;
  // resolucao interna: no maximo 720 px de largura (o celular mostra ~400 px CSS); cai sozinha se o aparelho nao aguentar
  let QMAX = 720;
  function sizeCanvas(cap) {
    const r = cv.getBoundingClientRect(), dpr = min(window.devicePixelRatio || 1, 2);
    const pw = clamp(Math.round(r.width * dpr), 300, cap || QMAX); cv.width = pw; cv.height = Math.round(pw * 16 / 9);
    return pw / W;
  }
  function setScale(scale) {
    P.view.scale = scale; P.view.bgScale = scale; P.view.bg = make_bg(P.E, scale); P.view.bgBroken = null;
  }
  // mede o tempo de desenho; se passar do limite por um tempo, baixa a resolucao (rapido no celular fraco)
  const perf = { n: 0, sum: 0, cool: 0 };
  function adapt(ms) {
    if (perf.cool > 0) { perf.cool--; return; }
    perf.sum += ms; if (++perf.n < 45) return;
    const avg = perf.sum / perf.n; perf.n = 0; perf.sum = 0;
    if (avg > 20 && cv.width > 360) {
      const pw = max(360, Math.round(cv.width * 0.8)); QMAX = pw; cv.width = pw; cv.height = Math.round(pw * 16 / 9);
      setScale(pw / W); perf.cool = 30;
    }
  }
  function warm(E) {  // gera os sprites (normal, ULT, furia, ferimentos) antes da luta para nao travar no meio
    for (const b of E.balls) {
      const sv = { god: b.god, hp: b.hp, r: b.r };
      for (const god of [false, true]) for (const hp of [sv.hp, 1]) {
        b.god = god ? 1 : 0; b.hp = hp;
        for (let k = 0; k < 24; k++) { try { E.hook(b, "sprite", k * TAU / 24); } catch (e) {} }
      }
      for (const r of new Set([b.base_r, (b.ch && b.ch.GOD_R) || b.base_r])) { b.r = r; for (const lvl of [1, 2, 3]) for (let k = 0; k < 8; k++) damage_spr(E, b, lvl, k * TAU / 8); }
      Object.assign(b, sv);
      for (let v = 0; v < 3; v++) fury_spr(b.base_r, v);
      if (b.ch && b.ch.warm) try { b.ch.warm(E, b); } catch (e) {}
    }
  }
  function start(names, seed, mode, opts) {
    mode = mode || (names.length > 2 ? "ffa" : "1x1");
    cancelAnimationFrame(raf); $("end").classList.remove("on"); $("load").classList.add("on");
    const tour = !!(opts && opts.onDone);
    $("again").hidden = tour; $("next").hidden = tour; $("back2").hidden = tour; $("tourback").hidden = true;
    if (tour) $("tourback").textContent = opts.backLabel || "Voltar à chave";
    $("setup").style.display = "none"; $("arena").classList.add("on");
    Audio_.on = S.sound; if (S.sound) { Audio_.init(); Audio_.ctx && Audio_.ctx.resume && Audio_.ctx.resume().catch(() => {}); }
    $("mute").setAttribute("aria-pressed", String(Audio_.on)); $("mute").textContent = Audio_.on ? "Som" : "Mudo";
    setTimeout(() => {
      const mult = names.length === 2 && S.balance ? balanceFor(names[0], names[1]) : names.map(() => 1);
      const pre = simOnce(names, seed, mult, mode);
      const E = names.length > 2 ? Battle(names, seed, { mode, mult }) : Battle(names[0], names[1], seed, mult);
      const scale = sizeCanvas(); perf.n = 0; perf.sum = 0; perf.cool = 30;
      const view = { scale, bgScale: scale, bg: make_bg(E, scale), bgBroken: null };
      warm(E);
      P = { names: names.slice(), mode, seed, mult, E, view, pre, KF: pre.end_f, phase: "intro", t: 0, sub: 0, evi: 0, done: false, onDone: (opts && opts.onDone) || null, result: null };
      $("load").classList.remove("on"); paused = false; $("pause").setAttribute("aria-pressed", "false"); $("pause").textContent = "Pausar";
      lastT = performance.now(); acc = 0; raf = requestAnimationFrame(loop);
    }, 30);
  }
  const SLOW_N = 20, SLOW_K = 3, ZOOM_MAX = 1.6;
  function playEvents(E) {
    while (P.evi < E.events.length) { const [, k, x] = E.events[P.evi++]; Audio_.play(k, x); }
  }
  function snapshot(E) {
    const m = new Map(); for (const o of [...E.balls, ...E.bots, ...E.shots, ...E.missiles, ...E.clones]) m.set(o, [o.x, o.y]); return m;
  }
  function draw(E, extra) { const t0 = performance.now(); drawFrame(E, ctx, Object.assign(P.view, extra)); adapt(performance.now() - t0); }
  function tick(show) {
    const E = P.E;
    if (P.phase === "intro") {
      if (P.t === 0) Audio_.play("dash"); if (P.t === 11) Audio_.play("intro_vs");
      if (show) drawIntro(E, ctx, P.view, P.t); if (++P.t >= INTRO) P.phase = "fight"; return;
    }
    if (P.done) return;
    const KF = P.KF, slow = KF !== null && E.f >= KF - SLOW_N && E.f < KF;
    if (slow) {
      if (P.sub === 0) { if (E.f === KF - SLOW_N) Audio_.play("slowmo"); P.prev = snapshot(E); E.step(); playEvents(E); }
      const al = (P.sub + 1) / SLOW_K, j = (E.f - (KF - SLOW_N)) * SLOW_K + P.sub, i_ = min(SLOW_N - 1, j / SLOW_K);
      const z = 1 + (ZOOM_MAX - 1) * (1 - (1 - i_ / (SLOW_N - 1)) ** 2);
      if (show) {
        const saved = []; for (const [o, [px, py]] of P.prev) { saved.push([o, o.x, o.y]); o.x = px + (o.x - px) * al; o.y = py + (o.y - py) * al; }
        draw(E, { zoom: z, zc: P.pre.zoom_c, trace: killTrace(j) });
        for (const [o, x, y] of saved) { o.x = x; o.y = y; }
      }
      if (++P.sub >= SLOW_K) { P.sub = 0; E.f++; }
      return;
    }
    E.step(); playEvents(E);
    let z = 1, zc = null;
    if (E.end_f !== null) { const ph = E.f - E.end_f, zt = ph < E.SWELL ? 1 : max(0, 1 - (ph - E.SWELL) / 16); z = 1 + (ZOOM_MAX - 1) * (zt * zt * (3 - 2 * zt)); zc = E.zoom_c; }
    if (show) draw(E, { zoom: z, zc, trace: null });
    E.f++;
    if (E.finished()) finish();
  }
  function killTrace(j) {
    const K = P.pre.KILL; if (!K) return null;
    const t = P.KF - SLOW_N + j / SLOW_K, a = min(1, (j + 1) / 4);
    if (K[0] === "line") { if (t < K[4]) return null; return { pts: [K[1], K[2]], col: K[3], a }; }
    const pts = K[1].filter(p => t - 75 <= p[0] && p[0] <= t).map(p => [p[1], p[2]]);
    return pts.length < 2 ? null : { pts, col: K[2], a };
  }
  function finish() {
    P.done = true; const E = P.E;
    let msg;
    if (!E.winner) msg = "Tempo esgotado: ninguém venceu";
    else if (E.mode === "chefe") {
      const mates = E.balls.slice(0, 3).map(b => b.name).join(" + ");
      msg = E.winnerGroup === 0
        ? `O time venceu o chefe (${mates}) em ${Math.round(E.end_f / FPS)} s`
        : `O chefe Thanos venceu o time (${mates}) em ${Math.round(E.end_f / FPS)} s`;
    } else if (E.mode === "2v2") {
      const mates = E.balls.filter(b => E.teams[b.slot] === E.winnerGroup).map(b => b.name).join(" + ");
      msg = `Time ${E.winnerGroup + 1} venceu (${mates}) em ${Math.round(E.end_f / FPS)} s`;
    } else msg = `${E.winner.name} venceu em ${Math.round(E.end_f / FPS)} s`;
    const m = P.mult; const adj = P.names.length === 2 && (m[0] !== 1 || m[1] !== 1) ? ` · ajuste de dano ${m[0] !== 1 ? "esquerda" : "direita"} ×${max(...m).toFixed(2)}` : "";
    $("endtxt").textContent = msg + adj; $("end").classList.add("on");
    P.result = fightResult(E);
    if (P.onDone) $("tourback").hidden = false;
  }
  function fightResult(E) {
    return {
      winnerIdx: E.winner ? E.winner.slot : null,
      secs: Math.round((E.end_f !== null ? E.end_f : E.f) / FPS),
      hp: E.balls.map(b => Math.max(0, Math.round(b.hp))),
    };
  }
  function simulate(a, b, seed) {  // mesma luta 1x1 do motor, sem desenhar (torneio: simular rápido)
    const mult = S.balance ? balanceFor(a, b) : [1, 1];
    return fightResult(simOnce([a, b], seed, mult, "1x1"));
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = min(200, now - lastT); lastT = now; if (paused || !P) return;
    acc += dt * speed; const step = 1000 / FPS;
    // atrasado: avanca a simulacao sem desenhar e so desenha o ultimo quadro (nao trava em celular lento)
    let n = min(4, Math.floor(acc / step)); acc -= n * step; if (acc > step) acc = 0;
    for (let i = 0; i < n; i++) { tick(i === n - 1); if (P.done) { acc = 0; break; } }
    Audio_.musicTick(P && P.phase === "fight" && !P.done && P.E.end_f === null);
  }
  window.BBApp = {
    fight(a, b) { S.a = a; S.b = b; S.mode = "1x1"; save(); refresh(); start([a, b], S.seed, "1x1"); },
    roster() { return order().map(k => ({ k, name: nameOf(k) })); },
    nameOf, drawIcon, simulate,
    fightTournament(a, b, seed, backLabel, onDone) { start([a, b], seed, "1x1", { backLabel, onDone }); },
  };
  if (typeof BBCreator !== "undefined") {
    const prev = BBCreator.onChange;
    BBCreator.onChange = () => { if (prev) prev(); buildAllGrids(); drawIcons(); refresh(); };
  }
  $("go").addEventListener("click", () => start(
    S.mode === "1x1" ? [S.a, S.b] : S.mode === "chefe" ? [...S.picks.slice(0, 3), "thanos_chefe"] : S.picks.slice(),
    S.seed, S.mode));
  $("again").addEventListener("click", () => start(P.names, P.seed, P.mode));
  $("next").addEventListener("click", () => { S.seed = P.seed + 1; save(); refresh(); start(P.names, S.seed, P.mode); });
  const back = () => { cancelAnimationFrame(raf); P = null; $("arena").classList.remove("on"); $("setup").style.display = ""; refresh(); };
  $("back").addEventListener("click", back); $("back2").addEventListener("click", back);
  $("tourback").addEventListener("click", () => {
    const cb = P && P.onDone, res = P && P.result;
    back(); if (cb && res) cb(res);
  });
  $("pause").addEventListener("click", () => { paused = !paused; $("pause").setAttribute("aria-pressed", String(paused)); $("pause").textContent = paused ? "Seguir" : "Pausar"; });
  $("spd").addEventListener("click", () => { speed = speed === 1 ? 2 : speed === 2 ? 0.5 : 1; $("spd").textContent = speed === 0.5 ? "0,5x" : speed + "x"; });
  $("mute").addEventListener("click", () => {
    Audio_.on = !Audio_.on; if (Audio_.on) { Audio_.init(); Audio_.ctx && Audio_.ctx.resume && Audio_.ctx.resume().catch(() => {}); }
    S.sound = Audio_.on; save(); $("mute").setAttribute("aria-pressed", String(Audio_.on)); $("mute").textContent = Audio_.on ? "Som" : "Mudo";
  });
  document.addEventListener("keydown", e => { if (!P) return; if (e.code === "Space") { e.preventDefault(); $("pause").click(); } });
  // icones depois que a fonte carregar
  (document.fonts ? Promise.all([document.fonts.load("900 40px Inter"), document.fonts.load("600 30px Inter")]).catch(() => {}) : Promise.resolve()).then(drawIcons);
  drawIcons();
  window.claude?.hot?.snapshot?.(() => ({ a: S.a, b: S.b, seed: S.seed }));
  window.claude?.hot?.ready?.(d => { if (d && d.a && CHARS[d.a] && CHARS[d.b]) { Object.assign(S, { a: d.a, b: d.b, seed: d.seed || S.seed }); refresh(); } });
}
