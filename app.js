// ===== tela: escolha dos lutadores, equilibrio, e a luta tocando ao vivo =====
{
  const BASE_ORDER = ["ferro", "destino", "hulk", "wolverine", "aranha", "venom", "thor", "loki", "capitao", "caveira", "superman"];  // darkseid virou chefe (21/12)
  const SHORT = { ferro: "Homem de Ferro", destino: "Doutor Destino", hulk: "Hulk", wolverine: "Wolverine", aranha: "Homem-Aranha", venom: "Venom", thor: "Thor", loki: "Loki", capitao: "Capitão América", caveira: "Caveira Vermelha", superman: "Superman", darkseid: "Darkseid" };
  const order = () => BASE_ORDER.concat((window.BB_EXTRAS || []).filter(k => CHARS[k] && !BASE_ORDER.includes(k)), typeof BBCreator !== "undefined" ? BBCreator.ids() : []);
  const nameOf = k => k === "thanos_chefe" ? "Thanos Chefe" : k === "darkseid_chefe" ? "Darkseid Chefe" : (CHARS[k] && CHARS[k].__bb) ? CHARS[k].__bb.name : (CHARS[k] && CHARS[k].__base) ? CHARS[k].__base.nome : (SHORT[k] || k);
  const $ = id => document.getElementById(id);
  const S = { a: "aranha", b: "venom", mode: "1x1", picks: ["aranha", "venom", "gambit", "vampira"], seed: 7, sound: true, balance: true, record: false, arena: "auto", evento: "aleatorio", chefe: "thanos_chefe" };
  try { Object.assign(S, JSON.parse(localStorage.getItem("bb_setup") || "{}")); } catch (e) {}
  const save = () => { try { localStorage.setItem("bb_setup", JSON.stringify(S)); } catch (e) {} };
  const multCache = {};
  try { Object.assign(multCache, JSON.parse(localStorage.getItem("bb_mult") || "{}")); } catch (e) {}

  // ---------- escolha: carrossel deslizavel (arrastar no celular, setas no desktop) ----------
  // Um componente so p/ todos os seletores: 1x1, modo 4, chefe, torneio e infinito.
  function makeCarousel(el, opts) {
    const items = opts.items, get = opts.get, set = opts.set;
    el.classList.add("carousel");
    if (opts.compact) el.classList.add("compact");
    if (opts.mini) el.classList.add("mini");
    el.innerHTML = `<button class="car-arrow car-prev" type="button" aria-label="Personagem anterior">\u2039</button>` +
      `<div class="car-track" role="group" aria-label="${opts.label || "Escolher personagem"}">` +
      items.map(k => `<button class="car-item pick" type="button" data-k="${k}" style="--c:${CHARS[k] && CHARS[k].COLOR ? css(CHARS[k].COLOR) : "#ffcd28"}" aria-pressed="false"${opts.disabled ? " disabled" : ""}><canvas width="124" height="124"></canvas><span></span></button>`).join("") +
      `</div><button class="car-arrow car-next" type="button" aria-label="Próximo personagem">\u203a</button>`;
    const track = el.querySelector(".car-track");
    const btns = [...track.children];
    for (const btn of btns) btn.querySelector("span").textContent = nameOf(btn.dataset.k);
    let syncing = false, scrollT = 0, drag = null, suppressClick = false;
    const centerOf = btn => btn.offsetLeft + btn.offsetWidth / 2;
    function sync(animate) {
      const btn = btns.find(b => b.dataset.k === get()) || btns[0];
      if (!btn || !track.clientWidth) return;
      for (const b of btns) b.setAttribute("aria-pressed", String(b === btn));
      const left = centerOf(btn) - track.clientWidth / 2;
      if (Math.abs(track.scrollLeft - left) < 2) return;
      syncing = true;
      track.scrollTo({ left, behavior: animate ? "smooth" : "auto" });
      clearTimeout(scrollT); scrollT = setTimeout(() => syncing = false, animate ? 450 : 60);
    }
    function pick(k, animate) {
      if (opts.disabled) return;
      set(k);
      if (opts.onPick) opts.onPick(k);
      sync(animate !== false);
    }
    track.addEventListener("click", e => {
      if (suppressClick) { suppressClick = false; return; }
      const b = e.target.closest(".car-item"); if (b) pick(b.dataset.k);
    });
    track.addEventListener("scroll", () => {
      if (syncing || opts.disabled) return;
      clearTimeout(scrollT);
      scrollT = setTimeout(() => {
        if (syncing || drag) return;
        const mid = track.scrollLeft + track.clientWidth / 2;
        let best = null, bd = 1e9;
        for (const b of btns) { const d = Math.abs(centerOf(b) - mid); if (d < bd) { bd = d; best = b; } }
        if (best && best.dataset.k !== get()) { set(best.dataset.k); if (opts.onPick) opts.onPick(best.dataset.k); }
        sync(true);
      }, 90);
    }, { passive: true });
    const step = dir => {
      const i = Math.max(0, btns.findIndex(b => b.dataset.k === get()));
      pick(btns[(i + dir + btns.length) % btns.length].dataset.k);
    };
    el.querySelector(".car-prev").addEventListener("click", () => step(-1));
    el.querySelector(".car-next").addEventListener("click", () => step(1));
    // arrastar com o mouse no desktop (no celular o deslize nativo ja funciona)
    track.addEventListener("pointerdown", e => {
      if (e.pointerType !== "mouse" || opts.disabled) return;
      drag = { x: e.clientX, left: track.scrollLeft, moved: false };
    });
    track.addEventListener("pointermove", e => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6) { drag.moved = true; track.classList.add("dragging"); }
      if (drag.moved) track.scrollLeft = drag.left - dx;
    });
    const endDrag = () => {
      if (!drag) return;
      const moved = drag.moved; drag = null;
      track.classList.remove("dragging");
      if (moved) { suppressClick = true; track.dispatchEvent(new Event("scroll")); }
    };
    track.addEventListener("pointerup", endDrag);
    track.addEventListener("pointercancel", endDrag);
    track.addEventListener("pointerleave", endDrag);
    // quando o seletor aparece (troca de modo, torneio aberto), centraliza o escolhido
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => { if (track.clientWidth) sync(false); }).observe(track);
    requestAnimationFrame(() => sync(false));
    el._carSync = sync;
    el._carBtns = btns;
    return { sync, btns, track };
  }
  const carousels = {};  // gid -> {sync, btns, track}
  function buildGrid(gid, get, set) {
    const g = $(gid);
    g.className = gid === "gridA" || gid === "gridB" ? "" : "";
    const side = (gid === "gridB" || gid === "grid1" || gid === "grid3") ? PI : 0;
    carousels[gid] = makeCarousel(g, {
      items: order(), get, set, compact: gid !== "gridA" && gid !== "gridB",
      label: "Escolher lutador",
      onPick: () => { save(); refresh(); },
    });
    g._get = get; g._side = side;
  }
  function buildBossCarousel() {
    carousels.chefe = makeCarousel($("chefe-car"), {
      items: ["thanos_chefe", "darkseid_chefe"], get: () => S.chefe, set: k => S.chefe = k,
      compact: true, label: "Escolher o chefe",
      onPick: () => { save(); refresh(); drawIcons(); },
    });
  }
  function buildAllGrids() {
    buildGrid("gridA", () => S.a, k => S.a = k);
    buildGrid("gridB", () => S.b, k => S.b = k);
    for (let i = 0; i < 4; i++) buildGrid("grid" + i, () => S.picks[i], k => S.picks[i] = k);
    buildBossCarousel();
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
    drawIcon($("bossicon"), S.chefe === "darkseid_chefe" ? "darkseid_chefe" : "thanos_chefe", PI);
    for (const gid of ["gridA", "gridB", "grid0", "grid1", "grid2", "grid3", "chefe"]) {
      const car = carousels[gid]; if (!car) continue;
      const side = (gid === "gridB" || gid === "grid1" || gid === "grid3" || gid === "chefe") ? PI : 0;
      for (const btn of car.btns) drawIcon(btn.querySelector("canvas"), btn.dataset.k, side);
    }
  }
  function refresh() {
    if (!CHARS[S.a] || S.a === "darkseid") S.a = "aranha";
    if (!CHARS[S.b] || S.b === "darkseid") S.b = "venom";
    if (!["thanos_chefe", "darkseid_chefe"].includes(S.chefe)) S.chefe = "thanos_chefe";
    if (!Array.isArray(S.picks) || S.picks.length !== 4) S.picks = [S.a, S.b, "gambit", "vampira"];
    S.picks = S.picks.map(k => CHARS[k] && k !== "darkseid" ? k : "aranha");
    if (!["1x1", "ffa", "2v2", "chefe", "infinito"].includes(S.mode)) S.mode = "1x1";
    requestAnimationFrame(() => { for (const gid in carousels) carousels[gid].sync(true); });
    $("nameA").textContent = nameOf(S.a); $("nameB").textContent = nameOf(S.b);
    for (let i = 0; i < 4; i++) {
      $("name" + i).textContent = nameOf(S.picks[i]);
      $("lab" + i).textContent = S.mode === "chefe" ? `Time · herói ${i + 1}` : S.mode === "2v2" ? `Time ${i < 2 ? 1 : 2} · lutador ${i + 1}` : `Lutador ${i + 1}`;
    }
    $("duo").hidden = S.mode !== "1x1" && S.mode !== "infinito";
    $("quad").hidden = S.mode === "1x1" || S.mode === "infinito";
    $("side3").hidden = S.mode === "chefe";
    $("bossside").hidden = S.mode !== "chefe";
    $("bossname").textContent = nameOf(S.chefe);
    $("bossdesc").innerHTML = S.chefe === "darkseid_chefe"
      ? "<li>Raio Ômega em zigue-zague perseguindo, girando o alvo</li><li>Invocação de Parademônios voadores</li><li>Passiva Puro Aço: quase não sofre lentidão nem empurrão</li><li>ULT Sanção Ômega: rajada de raios em zigue-zague</li>"
      : "<li>Orbe da Manopla que explode em área, girando o alvo</li><li>Raio em cadeia nos três e invocação de chitauris</li><li>Passiva Titã Louco: quase não sofre lentidão, congelamento nem empurrão; fica furioso abaixo de 35% de vida</li><li>ULT Estalo Infinito: onda que atinge o time todo</li>";
    $("rand4").textContent = S.mode === "chefe" ? "Sortear 3 heróis" : "Sortear 4 lutadores";
    for (const m of ["1x1", "ffa", "2v2", "chefe", "infinito"]) $("mode-" + m).setAttribute("aria-pressed", String(S.mode === m));
    $("quadnote").textContent = S.mode === "chefe"
      ? `Mapa maior: os 3 heróis juntos contra o ${nameOf(S.chefe)} gigante. O time vence se derrubar o chefe; ele vence se derrubar os três. Espelho liberado.`
      : S.mode === "2v2"
      ? "Mapa maior, times de 2 (lutadores 1+2 contra 3+4): vence o time que sobrar de pé. Espelho liberado."
      : "Mapa maior, cada um por si: o último de pé vence. Espelho liberado.";
    $("balnote").textContent = S.mode === "infinito"
      ? "Modo infinito (rei da arena): começa com os dois escolhidos; quem vence fica com a vida e a ULT que tinha (mínimo de 25 de vida) e o desafiante (pre-carregado durante a luta) entra direto na batalha, sem pausa, sem slow motion/zoom e sem eventos, até você apertar ⏹ Parar. Não conta no ranking, pra maratona não distorcer."
      : S.mode === "1x1"
      ? "Igual ao batalha.py: testa 16 lutas e dá mais dano a quem perde demais, até ficar entre 40% e 60%."
      : S.mode === "chefe"
      ? "No modo chefe o desafio é o ajuste fixo medido do modo (vida e dano do chefe calibrados p/ o time vencer cerca de metade das lutas); o botão acima vale só pro 1x1."
      : "No modo 4 o equilíbrio é o ajuste fixo medido do modo (dano global menor pra luta durar); o botão acima vale só pro 1x1.";
    $("seed").value = S.seed; $("snd").checked = S.sound; $("bal").checked = S.balance; $("rec").checked = !!S.record;
    if (typeof BB_ARENAS !== "undefined") {
      if (S.arena !== "auto" && S.arena !== "classica" && !BB_ARENAS.tema(S.arena)) S.arena = "auto";
      $("arena-sel").value = S.arena;
      const lutadores = S.mode === "1x1" ? [S.a, S.b] : S.mode === "chefe" ? [...S.picks.slice(0, 3), S.chefe] : S.picks;
      const casas = [...new Set(lutadores.map(k => BB_ARENAS.casaDe(k)).filter(Boolean))]
        .map(id => BB_ARENAS.tema(id).nome);
      $("arenanote").textContent = S.arena === "classica"
        ? "Arena clássica: chão limpo com grade, na cor de um dos lutadores (a seed sorteia quem)."
        : S.arena !== "auto"
        ? `Arena fixa: ${BB_ARENAS.tema(S.arena).nome}, em qualquer modo (torneio incluso). É só visual, não muda a luta.`
        : S.mode === "chefe"
        ? `Automática no modo chefe: a luta acontece no Espaço profundo, a arena do ${nameOf(S.chefe)}.`
        : casas.length
        ? `Automática: a seed sorteia um dos lutadores e a luta acontece na arena da casa dele (${casas.join(" ou ")}).`
        : "Automática: personagem criado não tem arena da casa, então vale a clássica na cor dele — ou escolha um tema acima.";
    }
    if (!["aleatorio", "garantido", "arena", "joia", "portal", "thanos"].includes(S.evento)) S.evento = "aleatorio";
    $("evento-sel").value = S.evento;
    $("evento-sel").disabled = S.mode === "infinito";
    $("eventonote").textContent = S.mode === "infinito"
      ? "No modo infinito os eventos não entram (fluxo contínuo, sem pausa); a opção vale nos outros modos e no torneio."
      : S.mode === "chefe"
      ? "No modo chefe os eventos não entram (o chefe já é o evento); a opção vale nos outros modos e no torneio."
      : S.evento === "aleatorio"
      ? "Evento raro: no máximo 1 por luta e só de vez em quando, como sempre foi."
      : S.evento === "garantido"
      ? "Evento garantido: um dos quatro eventos acontece nesta luta (sorteado), poucos segundos depois que ela começa. Vale também nas lutas do torneio."
      : "Este evento acontece nesta luta, poucos segundos depois que ela começa. Vale também nas lutas do torneio.";
  }
  buildAllGrids(); refresh();
  for (const m of ["1x1", "ffa", "2v2", "chefe", "infinito"]) $("mode-" + m).addEventListener("click", () => { S.mode = m; save(); refresh(); drawIcons(); });
  $("rand4").addEventListener("click", () => {
    const pool = order().slice(), antes = S.picks.slice(); S.picks = [];
    const n = S.mode === "chefe" ? 3 : 4;
    for (let i = 0; i < n; i++) S.picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    if (n === 3) S.picks.push(antes[3] || "vampira");
    save(); refresh();
  });
  $("seed").addEventListener("input", () => { const v = parseInt($("seed").value, 10); if (v > 0) { S.seed = v; save(); } });
  $("rand").addEventListener("click", () => { S.seed = 1 + Math.floor(Math.random() * 99999); save(); refresh(); });
  if (typeof BB_ARENAS !== "undefined") {
    $("arena-sel").innerHTML = `<option value="auto">Automática (arena da casa)</option>` +
      BB_ARENAS.lista.map(t => `<option value="${t.id}">${t.nome}</option>`).join("") +
      `<option value="classica">Clássica (cor do lutador)</option>`;
    $("arena-sel").addEventListener("change", () => { S.arena = $("arena-sel").value; save(); refresh(); });
    refresh();
  }
  $("evento-sel").addEventListener("change", () => { S.evento = $("evento-sel").value; save(); refresh(); drawIcons(); });
  $("snd").addEventListener("change", () => { S.sound = $("snd").checked; save(); });
  $("bal").addEventListener("change", () => { S.balance = $("bal").checked; save(); });

  // ---------- equilibrio automatico (igual ao batalha.py) ----------
  function simOnce(names, seed, mult, mode, evento, carry) {
    const E = names.length > 2 ? Battle(names, seed, { mode, mult, evento }) : Battle(names[0], names[1], seed, mult, { evento, carry });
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
  // so o que ja esta em cache (sem simular nada): o modo infinito usa isto
  // p/ a troca ser instantanea — simular o equilibrio na troca travava a
  // maratona por segundos. O elenco ja e equilibrado (46-55%), entao
  // [1,1] quando nao ha cache nao desbalanceia a luta.
  function balanceCached(a, b) {
    const sig = k => CHARS[k] && CHARS[k].__bb ? JSON.stringify(CHARS[k].__bb) : k;
    return multCache[sig(a) + "|" + sig(b)] || [1, 1];
  }

  // ---------- luta ao vivo ----------
  const cv = $("cv"), ctx = cv.getContext("2d", { alpha: false });
  let P = null, raf = 0, paused = false, speed = 1, lastT = 0, acc = 0;
  // resolucao interna: no maximo 720 px de largura (o celular mostra ~400 px CSS); cai sozinha se o aparelho nao aguentar
  let QMAX = 720;
  function sizeCanvas(cap, forceW) {
    const r = cv.getBoundingClientRect(), dpr = min(window.devicePixelRatio || 1, 2);
    const pw = forceW || clamp(Math.round(r.width * dpr), 300, cap || QMAX); cv.width = pw; cv.height = Math.round(pw * 16 / 9);
    return pw / W;
  }
  function setScale(scale) {
    P.view.scale = scale; P.view.bgScale = scale; P.view.bg = make_bg(P.E, scale); P.view.bgBroken = null; P.view.bgForma = null;
  }
  // mede o tempo de desenho; se passar do limite por um tempo, baixa a resolucao (rapido no celular fraco)
  const perf = { n: 0, sum: 0, cool: 0 };
  function adapt(ms) {
    if (REC.mr) return;  // gravando: mantem 1080x1920
    if (perf.cool > 0) { perf.cool--; return; }
    perf.sum += ms; if (++perf.n < 45) return;
    const avg = perf.sum / perf.n; perf.n = 0; perf.sum = 0;
    if (avg > 20 && cv.width > 360) {
      const pw = max(360, Math.round(cv.width * 0.8)); QMAX = pw; cv.width = pw; cv.height = Math.round(pw * 16 / 9);
      setScale(pw / W); perf.cool = 30;
    }
  }
  function warm(E, soIdx) {  // gera os sprites (normal, ULT, furia, ferimentos) antes da luta para nao travar no meio
    for (const b of (soIdx === undefined ? E.balls : [E.balls[soIdx]])) {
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
  const INF = { ativo: false, parado: false, streak: 0, total: 0, recorde: 0, campeao: null, timer: 0, prep: null, prepTimer: 0, swapMs: null };
  function cancelarPrep() { clearTimeout(INF.prepTimer); INF.prep = null; }
  // Pre-carrega a PROXIMA luta do infinito durante a luta atual: sorteia o
  // desafiante e deixa prontas as duas variantes (quem vencer fica), com
  // fundo e sprites gerados em fatias entre quadros. Na troca e so aplicar
  // o carry (vida/ULT/posicao do campeao) e seguir lutando, sem engasgo.
  function prepararInfinito(names, seed) {
    cancelarPrep();
    const pool = order().filter(k => !names.includes(k));
    if (!pool.length) return;
    const desafiante = pool[Math.floor(Math.random() * pool.length)];
    const prep = { desafiante, seed, variantes: {}, tarefas: [] };
    INF.prep = prep;
    for (const vencedor of names) {
      const v = { names: [vencedor, desafiante], seed, mult: S.balance ? balanceCached(vencedor, desafiante) : [1, 1], E: null, view: null, pronto: false };
      prep.variantes[vencedor] = v;
      prep.tarefas.push(() => { v.E = Battle(vencedor, desafiante, seed, v.mult, { arena: S.arena, evento: "nenhum", morteRapida: true }); });
      prep.tarefas.push(() => warm(v.E, 0));
      prep.tarefas.push(() => warm(v.E, 1));
      prep.tarefas.push(() => {
        const scale = cv.width / W;
        v.view = { scale, bgScale: scale, bg: make_bg(v.E, scale), bgBroken: null, bgForma: null };
        v.pronto = true;
      });
    }
    const run = () => {
      if (INF.prep !== prep || !INF.ativo || INF.parado) return;
      const tarefa = prep.tarefas.shift();
      if (tarefa) { try { tarefa(); } catch (e) {} }
      if (prep.tarefas.length) INF.prepTimer = setTimeout(run, 90);
    };
    INF.prepTimer = setTimeout(run, 600);
  }
  // aplica vida/ULT/posicao/embalo do campeao numa luta ja preparada e
  // posiciona o desafiante longe, ja avancando pra cima dele
  function aplicarCarry(E, carry) {
    const camp = E.balls[0], des = E.balls[1];
    camp.hp = camp.shown = camp.trail = clamp(carry.hp, 1, camp.maxhp);
    camp.ult = clamp(carry.ult || 0, 0, 100);
    if (carry.x !== undefined) {
      camp.x = clamp(carry.x, E.AX0 + camp.r, E.AX1 - camp.r);
      camp.y = clamp(carry.y, E.AY0 + camp.r, E.AY1 - camp.r);
      const spawns = [[300, 900], [780, 1300]];
      const longe = spawns.reduce((a, sp) => hypot(sp[0] - camp.x, sp[1] - camp.y) > hypot(a[0] - camp.x, a[1] - camp.y) ? sp : a);
      des.x = longe[0]; des.y = longe[1];
    }
    if (carry.vx !== undefined && hypot(carry.vx, carry.vy) >= 6) { camp.vx = carry.vx; camp.vy = carry.vy; }
    else E.launch(camp, atan2(des.y - camp.y, des.x - camp.x), E.BASE_SPEED);
    E.launch(des, atan2(camp.y - des.y, camp.x - des.x), E.BASE_SPEED + 3);
    E.next_shot = min(E.next_shot, 12);  // primeiro golpe em 0,4s: ja entra lutando
    E.burst(des.x, des.y, 30, E.team_col(des), 4, 14, 18);
    E.rings.push([des.x, des.y, des.r + 16, 12, 16, E.team_col(des)]);
    E.float_text(des, des.name + " ENTROU!", E.team_col(des));
    E.ev("spawn", des.x);
  }
  function infPlacar() {
    const el = $("infplacar");
    el.hidden = !INF.ativo;
    if (INF.ativo) el.textContent = `👑 ${nameOf(INF.campeao)} · ${INF.streak} vitória${INF.streak === 1 ? "" : "s"} seguida${INF.streak === 1 ? "" : "s"} · luta ${INF.total + 1} · recorde ${INF.recorde}`;
    $("infstop").hidden = !INF.ativo;
  }
  function start(names, seed, mode, opts) {
    stopRecording();
    mode = mode || (names.length > 2 ? "ffa" : "1x1");
    const direto = !!(opts && opts.direto);  // infinito: desafiante entra direto, sem intro nem tela de espera
    cancelAnimationFrame(raf); $("end").classList.remove("on"); if (!direto) $("load").classList.add("on");
    const tour = !!(opts && opts.onDone);
    $("again").hidden = tour; $("next").hidden = tour; $("back2").hidden = tour; $("tourback").hidden = true;
    if (tour) $("tourback").textContent = opts.backLabel || "Voltar à chave";
    $("setup").style.display = "none"; $("arena").classList.add("on");
    Audio_.on = S.sound; if (S.sound) { Audio_.init(); Audio_.ctx && Audio_.ctx.resume && Audio_.ctx.resume().catch(() => {}); }
    $("mute").setAttribute("aria-pressed", String(Audio_.on)); $("mute").textContent = Audio_.on ? "Som" : "Mudo";
    const begin = () => {
      const prep = opts && opts.preparado;
      // infinito: nunca simula equilibrio na troca (travava segundos);
      // usa cache ou [1,1] — o elenco ja e equilibrado
      const mult = prep ? prep.mult
        : names.length === 2 && S.balance
          ? (mode === "infinito" ? balanceCached(names[0], names[1]) : balanceFor(names[0], names[1]))
          : names.map(() => 1);
      const evento = mode === "infinito" ? "nenhum"  // infinito: sem eventos raros, mesmo com o seletor em Garantido
        : S.evento && S.evento !== "aleatorio" ? S.evento : undefined;
      const carry = opts && opts.carry;
      // infinito nao tem slow motion/zoom, entao nem precisa pre-simular a luta p/ achar o golpe final
      const pre = mode === "infinito" ? null : simOnce(names, seed, mult, mode, evento, carry);
      const E = prep ? prep.E
        : names.length > 2 ? Battle(names, seed, { mode, mult, arena: S.arena, evento })
        : Battle(names[0], names[1], seed, mult, { arena: S.arena, evento, carry: direto ? null : carry, morteRapida: mode === "infinito" });
      if (direto && carry) aplicarCarry(E, carry);
      if (opts && opts.herdarFx) {  // explosao do perdedor continua na luta nova
        E.parts.push(...opts.herdarFx.parts); E.rings.push(...opts.herdarFx.rings);
        E.texts.push(...opts.herdarFx.texts);
        E.shake = max(E.shake, opts.herdarFx.shake || 0); E.flash_a = max(E.flash_a, opts.herdarFx.flash || 0);
      }
      // troca direta nao reseta o canvas (resetar piscava e custava um quadro)
      const scale = direto && cv.width ? cv.width / W
        : sizeCanvas(0, S.record && mode !== "infinito" ? (QMAX >= 720 ? 1080 : 720) : 0);
      perf.n = 0; perf.sum = 0; perf.cool = 30;
      const view = prep && prep.view ? prep.view : { scale, bgScale: scale, bg: make_bg(E, scale), bgBroken: null, bgForma: null };
      view.scale = scale;
      if (!prep) warm(E);
      P = { names: names.slice(), mode, seed, mult, E, view, pre, KF: pre ? pre.end_f : null, phase: direto ? "fight" : "intro", t: 0, sub: 0, evi: 0, done: false, onDone: (opts && opts.onDone) || null, result: null };
      $("load").classList.remove("on"); paused = false; $("pause").setAttribute("aria-pressed", "false"); $("pause").textContent = "Pausar";
      lastT = performance.now(); acc = 0; raf = requestAnimationFrame(loop);
      if (S.record && mode !== "infinito") startRecording();
      if (mode === "infinito" && INF.ativo && !INF.parado) prepararInfinito(names, seed + 1);
    };
    if (direto) begin(); else setTimeout(begin, 30);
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
    const KF = P.KF, slow = P.mode !== "infinito" && KF !== null && E.f >= KF - SLOW_N && E.f < KF;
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
    if (P.mode !== "infinito" && E.end_f !== null) { const ph = E.f - E.end_f, zt = ph < E.SWELL ? 1 : max(0, 1 - (ph - E.SWELL) / 16); z = 1 + (ZOOM_MAX - 1) * (zt * zt * (3 - 2 * zt)); zc = E.zoom_c; }
    if (show) draw(E, { zoom: z, zc, trace: null });
    E.f++;
    // infinito: logo depois da explosao do perdedor o desafiante ja entra (sem cartao de vencedor)
    if (P.mode === "infinito" && E.end_f !== null && E.f - E.end_f > E.SWELL) finish();
    else if (E.finished()) finish();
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
    if (P.mode === "infinito" && INF.ativo && !INF.parado) {
      INF.total += 1;
      const w = E.winner;
      if (w) {
        const wkey = P.names[w.slot];
        INF.streak = wkey === INF.campeao ? INF.streak + 1 : 1;
        INF.campeao = wkey;
        INF.recorde = max(INF.recorde, INF.streak);
        INF.carry = { hp: max(25, round(w.hp)), ult: w.ult, x: w.x, y: w.y, vx: w.vx, vy: w.vy };
      } else INF.carry = { hp: max(25, round(E.balls[0].hp)), ult: E.balls[0].ult, x: E.balls[0].x, y: E.balls[0].y, vx: E.balls[0].vx, vy: E.balls[0].vy };
      infPlacar();
      // troca direta: usa a luta pre-carregada durante a anterior (desafiante,
      // fundo e sprites prontos); se nao deu tempo, monta na hora sem simular
      // equilibrio. A explosao do perdedor continua na luta nova.
      const t0 = performance.now();
      const prep = INF.prep, variante = prep && prep.seed === P.seed + 1 ? prep.variantes[INF.campeao] : null;
      const desafiante = prep ? prep.desafiante
        : order().filter(k => k !== INF.campeao)[Math.floor(Math.random() * (order().length - 1))];
      const herdarFx = { parts: E.parts.slice(), rings: E.rings.slice(), texts: E.texts.slice(), shake: E.shake, flash: E.flash_a };
      cancelarPrep();
      start([INF.campeao, desafiante], P.seed + 1, "infinito",
        { carry: INF.carry, direto: true, preparado: variante && variante.pronto ? variante : null, herdarFx });
      INF.swapMs = round(performance.now() - t0);
      return;
    }
    let msg;
    if (!E.winner) msg = "Tempo esgotado: ninguém venceu";
    else if (E.mode === "chefe") {
      const mates = E.balls.slice(0, 3).map(b => b.name).join(" + ");
      msg = E.winnerGroup === 0
        ? `O time venceu o chefe (${mates}) em ${Math.round(E.end_f / FPS)} s`
        : `O ${nameOf(P.names[3])} venceu o time (${mates}) em ${Math.round(E.end_f / FPS)} s`;
    } else if (E.mode === "2v2") {
      const mates = E.balls.filter(b => E.teams[b.slot] === E.winnerGroup).map(b => b.name).join(" + ");
      msg = `Time ${E.winnerGroup + 1} venceu (${mates}) em ${Math.round(E.end_f / FPS)} s`;
    } else msg = `${E.winner.name} venceu em ${Math.round(E.end_f / FPS)} s`;
    const m = P.mult; const adj = P.names.length === 2 && (m[0] !== 1 || m[1] !== 1) ? ` · ajuste de dano ${m[0] !== 1 ? "esquerda" : "direita"} ×${max(...m).toFixed(2)}` : "";
    $("endtxt").textContent = msg + adj; $("end").classList.add("on");
    P.result = fightResult(E);
    if (window.BBRanking) window.BBRanking.record(P.result, "assistida");
    if (P.onDone) $("tourback").hidden = false;
    if (REC.mr) REC.stopT = setTimeout(stopRecording, 1300);  // rabinho com o vencedor na tela
  }
  function fightResult(E) {
    return {
      winnerIdx: E.winner ? E.winner.slot : null,
      winnerGroup: E.winnerGroup,
      names: E.names.slice(), mode: E.mode, teams: E.teams.slice(),
      secs: Math.round((E.end_f !== null ? E.end_f : E.f) / FPS),
      hp: E.balls.map(b => Math.max(0, Math.round(b.hp))),
    };
  }
  function simulate(a, b, seed) {  // mesma luta 1x1 do motor, sem desenhar (torneio: simular rápido)
    const mult = S.balance ? balanceFor(a, b) : [1, 1];
    const res = fightResult(simOnce([a, b], seed, mult, "1x1"));
    if (window.BBRanking) window.BBRanking.record(res, "simulada");
    return res;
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

  // ---------- gravar a luta em video vertical ----------
  const REC = { mr: null, sess: null, int: 0, stopT: 0, tap: null, url: null, file: null, pauseStart: 0 };
  const recSupported = () => typeof MediaRecorder !== "undefined" && !!HTMLCanvasElement.prototype.captureStream;
  function recMime() {
    // MP4 de verdade (H.264/AAC, toca em tudo e codifica no hardware) primeiro;
    // "video/mp4" pelado em Chromium vira VP9/Opus pesado, entao fica depois do WebM
    const cs = ["video/mp4;codecs=avc1.640028,mp4a.40.2", "video/mp4;codecs=avc1,mp4a.40.2",
      "video/webm;codecs=vp8,opus", "video/webm;codecs=vp9,opus", "video/mp4", "video/webm"];
    for (const c of cs) { try { if (MediaRecorder.isTypeSupported(c)) return c; } catch (e) {} }
    return "";
  }
  const recClock = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  function recTick() {
    if (!REC.sess) return;
    const s = (performance.now() - REC.sess.t0) / 1000;
    $("rectime").textContent = "Gravando " + recClock(s);
    $("recbtn").textContent = "■ " + recClock(s);
  }
  function recUI(on) {
    $("recind").classList.toggle("on", on);
    $("recbtn").setAttribute("aria-pressed", String(on));
    if (!on) $("recbtn").textContent = "● Gravar";
  }
  function recMsg(txt) {  // aviso honesto no mesmo painel do video pronto
    $("recinfo").textContent = txt;
    $("recdl").hidden = true; $("recshare").hidden = true;
    $("recdone").classList.add("on");
  }
  function startRecording() {
    if (REC.mr || !P || P.done) return false;
    if (!recSupported()) { recMsg("Este navegador não suporta gravar vídeo. Tente no Chrome/Edge ou num Safari atualizado."); return false; }
    try {
      // sobe o canvas pra 1080x1920 de verdade durante a gravacao (o desenho e vetorial, escala limpo);
      // aparelho que ja teve que baixar a resolucao jogando (QMAX<720) grava em 720x1280 pra nao travar
      const recW = QMAX >= 720 ? 1080 : 720;
      if (cv.width !== recW) { cv.width = recW; cv.height = Math.round(recW * 16 / 9); setScale(recW / W); }
      Audio_.init(); if (Audio_.ctx && Audio_.ctx.resume) Audio_.ctx.resume().catch(() => {});
      const stream = cv.captureStream(30);
      if (Audio_.ctx && Audio_.master) {  // deriva o master (sons originais) pro video, sem tirar do alto-falante
        if (!REC.tap) { REC.tap = Audio_.ctx.createMediaStreamDestination(); Audio_.master.connect(REC.tap); }
        for (const tr of REC.tap.stream.getAudioTracks()) stream.addTrack(tr);
      }
      const sess = { chunks: [], mime: recMime(), names: P.names.slice(), mode: P.mode, t0: performance.now(), dur: 0, w: cv.width, h: cv.height };
      const opts = { videoBitsPerSecond: 6000000, audioBitsPerSecond: 128000 };
      if (sess.mime) opts.mimeType = sess.mime;
      const mr = new MediaRecorder(stream, opts);
      mr.ondataavailable = e => { if (e.data && e.data.size) sess.chunks.push(e.data); };
      mr.onerror = e => { sess.err = String((e && e.error && e.error.message) || e); };
      mr.onstop = () => recDone(sess);
      REC.mr = mr; REC.sess = sess;
      mr.start(1000);
      recUI(true); recTick(); REC.int = setInterval(recTick, 250);
      return true;
    } catch (e) {
      REC.mr = null; REC.sess = null; recUI(false);
      recMsg("Não consegui começar a gravação neste navegador (" + (e && e.message || e) + ").");
      return false;
    }
  }
  function stopRecording() {
    clearTimeout(REC.stopT); clearInterval(REC.int);
    if (!REC.mr) return;
    const mr = REC.mr, sess = REC.sess;
    REC.mr = null; REC.sess = null;
    if (sess) sess.dur = (performance.now() - sess.t0) / 1000;
    recUI(false);
    try { if (mr.state !== "inactive") mr.stop(); } catch (e) {}
  }
  const slug = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  function recDone(sess) {
    if (!sess.dur) sess.dur = (performance.now() - sess.t0) / 1000;
    REC.lastErr = sess.err || null;
    if (REC.sess === sess) { REC.mr = null; REC.sess = null; clearInterval(REC.int); clearTimeout(REC.stopT); recUI(false); }
    if (!sess.chunks.length) { recMsg("A gravação saiu vazia — tente gravar de novo."); return; }
    const type = sess.mime || "video/webm", ext = type.includes("mp4") ? "mp4" : "webm";
    const blob = new Blob(sess.chunks, { type });
    const nm = sess.names.map(nameOf);
    const vs = nm.length === 2 ? [nm[0], nm[1]]
      : sess.mode === "2v2" ? [nm.slice(0, 2).join("-"), nm.slice(2).join("-")]
      : sess.mode === "chefe" ? [nm.slice(0, 3).join("-"), nm[3]]
      : [nm.join("-")];
    const d = new Date(), p2 = n => String(n).padStart(2, "0");
    const fname = "bolinha-bugada-" + vs.map(slug).join("-vs-") + "-" +
      d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()) + "-" + p2(d.getHours()) + p2(d.getMinutes()) + "." + ext;
    REC.file = new File([blob], fname, { type });
    if (REC.url) URL.revokeObjectURL(REC.url);
    REC.url = URL.createObjectURL(blob);
    const label = sess.names.map(nameOf).join(sess.names.length === 2 ? " vs " : " + ");
    const mb = (blob.size / 1048576).toFixed(1).replace(".", ",");
    $("recinfo").textContent = (sess.err ? "A gravação parou no meio (o aparelho não aguentou codificar) — vídeo parcial: " : "Vídeo pronto: ") +
      `${label} · ${ext.toUpperCase()} ${sess.w}×${sess.h} · ${mb} MB · ${recClock(sess.dur)}`;
    $("recdl").hidden = false;
    let canShare = false;
    try { canShare = !!(navigator.canShare && navigator.canShare({ files: [REC.file] })); } catch (e) {}
    $("recshare").hidden = !canShare;
    $("recdone").classList.add("on");
    // luta ainda rolando (parou na mao): volta pra resolucao leve
    if (P && !P.done && !REC.mr) setScale(sizeCanvas());
  }

  window.BBApp = {
    fight(a, b) { S.a = a; S.b = b; S.mode = "1x1"; save(); refresh(); start([a, b], S.seed, "1x1"); },
    roster() { return order().map(k => ({ k, name: nameOf(k) })); },
    nameOf, drawIcon, simulate, carousel: makeCarousel,
    recInfo() { return { supported: recSupported(), mime: recMime(), recording: !!REC.mr, state: REC.mr ? REC.mr.state : null, lastErr: REC.lastErr || null, file: REC.file ? { name: REC.file.name, size: REC.file.size, type: REC.file.type } : null, canvas: [cv.width, cv.height] }; },
    fightTournament(a, b, seed, backLabel, onDone) { start([a, b], seed, "1x1", { backLabel, onDone }); },
    arenaInfo() { return { escolha: S.arena, atual: P ? P.E.arenaTema : null, temas: typeof BB_ARENAS !== "undefined" ? BB_ARENAS.lista : [] }; },
    eventoInfo() { return { escolha: S.evento, forcado: P ? P.E.eventoForcado : null, agendado: P ? P.E.eventoAgendado : null, evento: P ? P.E.evento : null, semEventos: P ? !!P.E.semEventos : null }; },
    infInfo() { return { ativo: INF.ativo, total: INF.total, streak: INF.streak, recorde: INF.recorde, campeao: INF.campeao, mode: P ? P.mode : null, phase: P ? P.phase : null, names: P ? P.names.slice() : null, f: P ? P.E.f : null, end_f: P ? P.E.end_f : null, KF: P ? P.KF : null, hp: P ? P.E.balls.map(b => Math.round(b.hp)) : null,
      swapMs: INF.swapMs, proximo: INF.prep ? INF.prep.desafiante : null,
      prepPronto: INF.prep ? Object.values(INF.prep.variantes).every(v => v.pronto) : null }; },
  };
  if (typeof BBCreator !== "undefined") {
    const prev = BBCreator.onChange;
    BBCreator.onChange = () => { if (prev) prev(); buildAllGrids(); drawIcons(); refresh(); };
  }
  $("go").addEventListener("click", () => {
    if (S.mode === "infinito") {
      INF.ativo = true; INF.parado = false; INF.streak = 0; INF.total = 0; INF.campeao = S.a; INF.carry = null;
      infPlacar(); start([S.a, S.b], S.seed, "infinito"); return;
    }
    INF.ativo = false; cancelarPrep(); infPlacar();
    start(S.mode === "1x1" ? [S.a, S.b] : S.mode === "chefe" ? [...S.picks.slice(0, 3), S.chefe] : S.picks.slice(), S.seed, S.mode);
  });
  $("infstop").addEventListener("click", () => {
    INF.parado = true; clearTimeout(INF.timer); cancelarPrep();
    if (P) P.done = true;
    $("endtxt").textContent = `👑 Fim da maratona: ${INF.total} luta${INF.total === 1 ? "" : "s"} · recorde de ${INF.recorde} vitória${INF.recorde === 1 ? "" : "s"} seguida${INF.recorde === 1 ? "" : "s"}${INF.campeao ? ` · último rei: ${nameOf(INF.campeao)} (${INF.streak} seguida${INF.streak === 1 ? "" : "s"})` : ""}`;
    $("again").hidden = true; $("next").hidden = true; $("back2").hidden = false;
    $("end").classList.add("on");
    INF.ativo = false; infPlacar();
  });
  $("again").addEventListener("click", () => start(P.names, P.seed, P.mode));
  $("next").addEventListener("click", () => { S.seed = P.seed + 1; save(); refresh(); start(P.names, S.seed, P.mode); });
  const back = () => { INF.ativo = false; INF.parado = true; clearTimeout(INF.timer); cancelarPrep(); infPlacar(); stopRecording(); cancelAnimationFrame(raf); P = null; $("arena").classList.remove("on"); $("setup").style.display = ""; refresh(); };
  $("back").addEventListener("click", back); $("back2").addEventListener("click", back);
  $("tourback").addEventListener("click", () => {
    const cb = P && P.onDone, res = P && P.result;
    back(); if (cb && res) cb(res);
  });
  $("pause").addEventListener("click", () => { paused = !paused;
    if (REC.mr && REC.sess) { try { if (paused) { REC.mr.pause(); REC.pauseStart = performance.now(); } else { REC.mr.resume(); REC.sess.t0 += performance.now() - REC.pauseStart; } } catch (e) {} } $("pause").setAttribute("aria-pressed", String(paused)); $("pause").textContent = paused ? "Seguir" : "Pausar"; });
  $("spd").addEventListener("click", () => { speed = speed === 1 ? 2 : speed === 2 ? 0.5 : 1; $("spd").textContent = speed === 0.5 ? "0,5x" : speed + "x"; });
  $("mute").addEventListener("click", () => {
    Audio_.on = !Audio_.on; if (Audio_.on) { Audio_.init(); Audio_.ctx && Audio_.ctx.resume && Audio_.ctx.resume().catch(() => {}); }
    S.sound = Audio_.on; save(); $("mute").setAttribute("aria-pressed", String(Audio_.on)); $("mute").textContent = Audio_.on ? "Som" : "Mudo";
  });
  document.addEventListener("keydown", e => { if (!P) return; if (e.code === "Space") { e.preventDefault(); $("pause").click(); } });
  $("rec").addEventListener("change", () => { S.record = $("rec").checked; save(); });
  $("recbtn").addEventListener("click", () => {
    if (REC.mr) { stopRecording(); return; }
    if (!P || P.done) { recMsg("A luta já acabou. Ligue \u201cGravar a luta em vídeo\u201d na tela inicial e lute de novo, ou aperte ● Gravar durante a luta."); return; }
    startRecording();
  });
  $("recdl").addEventListener("click", () => {
    if (!REC.url || !REC.file) return;
    const a = document.createElement("a"); a.href = REC.url; a.download = REC.file.name;
    document.body.appendChild(a); a.click(); a.remove();
  });
  $("recshare").addEventListener("click", async () => {
    if (!REC.file) return;
    try { await navigator.share({ files: [REC.file], title: "Bolinha Bugada" }); } catch (e) {}
  });
  $("recclose").addEventListener("click", () => $("recdone").classList.remove("on"));
  if (!recSupported()) {
    $("rec").disabled = true; $("recbtn").disabled = true;
    $("recnote").textContent = "Este navegador não suporta gravar vídeo (MediaRecorder/captureStream). Para gravar, abra no Chrome/Edge ou num Safari atualizado.";
  } else {
    $("recnote").textContent += recMime().includes("mp4") ? " Neste navegador sai em MP4." : " Neste navegador sai em WebM.";
  }
  // icones depois que a fonte carregar
  (document.fonts ? Promise.all([document.fonts.load("900 40px Inter"), document.fonts.load("600 30px Inter")]).catch(() => {}) : Promise.resolve()).then(drawIcons);
  drawIcons();
  window.claude?.hot?.snapshot?.(() => ({ a: S.a, b: S.b, seed: S.seed }));
  window.claude?.hot?.ready?.(d => { if (d && d.a && CHARS[d.a] && CHARS[d.b]) { Object.assign(S, { a: d.a, b: d.b, seed: d.seed || S.seed }); refresh(); } });
}
