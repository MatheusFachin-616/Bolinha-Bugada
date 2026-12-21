// ===== torneio: chave de 8 (quartas, semifinais, final), estado salvo no navegador =====
{
  const $ = id => document.getElementById(id);
  const KEY = "bb_torneio_v1";
  const ROUNDS = [
    { nome: "Quartas de final", lutas: [0, 1, 2, 3] },
    { nome: "Semifinais", lutas: [4, 5] },
    { nome: "Final", lutas: [6] },
  ];
  const LABEL = ["Quartas 1", "Quartas 2", "Quartas 3", "Quartas 4", "Semifinal 1", "Semifinal 2", "Final"];
  const roster = () => window.BBApp.roster();
  const known = k => roster().some(r => r.k === k);
  const nameOf = k => k ? window.BBApp.nameOf(k) : "A definir";

  let T = null;  // { picks:[8], started, baseSeed, results:[7 x null|{w,secs,hp,seed,sim,timeout}] }
  try { T = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
  if (!T || !Array.isArray(T.picks) || T.picks.length !== 8 || !Array.isArray(T.results) || T.results.length !== 7) {
    const r = roster().map(x => x.k);
    T = { picks: r.slice(0, 8), started: false, baseSeed: 0, results: Array(7).fill(null) };
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(T)); } catch (e) {} };

  // participantes da luta i: quartas vêm das vagas; semi/final, dos vencedores anteriores
  function pair(i) {
    if (i < 4) return [T.picks[2 * i], T.picks[2 * i + 1]];
    const src = i === 4 ? [0, 1] : i === 5 ? [2, 3] : [4, 5];
    return src.map(j => {
      const res = T.results[j];
      return res ? pair(j)[res.w] : null;
    });
  }
  const seedOf = i => T.baseSeed + i * 101;
  const current = () => {
    if (!T.started) return -1;
    for (let i = 0; i < 7; i++) if (!T.results[i] && pair(i).every(Boolean)) return i;
    return -1;
  };
  const champion = () => (T.results[6] ? pair(6)[T.results[6].w] : null);

  function record(i, res, sim) {
    let w = res.winnerIdx, timeout = false;
    if (w === null || w === undefined) {  // tempo esgotado: avança quem terminou com mais vida (empate: vaga de cima)
      timeout = true;
      w = res.hp[1] > res.hp[0] ? 1 : 0;
    }
    T.results[i] = { w, secs: res.secs, hp: res.hp, seed: seedOf(i), sim: !!sim, timeout };
    if (i === 6 && window.BBRanking) window.BBRanking.champion(pair(6)[w]);
    save(); render();
  }

  function buildPicks() {
    const box = $("tr-picks");
    box.innerHTML = "";
    const opts = roster();
    T.picks.forEach((pick, i) => {
      const lab = document.createElement("label");
      lab.className = "tr-pick";
      lab.textContent = "Vaga " + (i + 1);
      const sel = document.createElement("select");
      sel.id = "tr-pick-" + i;
      sel.setAttribute("aria-label", "Vaga " + (i + 1) + " do torneio");
      for (const r of opts) {
        const o = document.createElement("option");
        o.value = r.k; o.textContent = r.name;
        sel.appendChild(o);
      }
      if (!known(pick)) {
        const o = document.createElement("option");
        o.value = pick; o.textContent = pick + " (removido)";
        sel.appendChild(o);
      }
      sel.value = pick;
      sel.disabled = T.started;
      sel.addEventListener("change", () => { T.picks[i] = sel.value; save(); render(); });
      lab.appendChild(sel);
      box.appendChild(lab);
    });
  }

  function fighterRow(k, state, tag) {
    const row = document.createElement("div");
    row.className = "tr-fighter" + (state ? " " + state : "");
    const cv = document.createElement("canvas");
    cv.width = 80; cv.height = 80;
    if (k && known(k)) window.BBApp.drawIcon(cv, k, 0);
    const nm = document.createElement("span");
    nm.className = "nm";
    nm.textContent = k ? nameOf(k) + (known(k) ? "" : " (removido)") : "A definir";
    row.append(cv, nm);
    if (tag) {
      const t = document.createElement("span");
      t.className = "tag"; t.textContent = tag;
      row.appendChild(t);
    }
    return row;
  }

  function render() {
    buildPicks();
    const cur = current(), champ = champion();
    $("tr-random").disabled = T.started;
    $("tr-start").disabled = T.started;
    $("tr-start").textContent = T.started ? "Torneio em andamento" : "Começar torneio";
    $("tr-simall").disabled = !!champ;
    const done = T.results.filter(Boolean).length;
    $("tr-status").textContent = champ
      ? `Torneio encerrado: ${nameOf(champ)} é o campeão. Zere para montar outro.`
      : T.started
        ? `Torneio em andamento: ${done} de 7 lutas feitas. Próxima: ${LABEL[cur]} — ${nameOf(pair(cur)[0])} x ${nameOf(pair(cur)[1])}. Salvo neste navegador.`
        : "Monte as 8 vagas (espelho liberado, criados do criador entram) ou sorteie, e comece: quartas, semifinais e final, lutas 1x1 normais. O torneio fica salvo neste navegador — pode recarregar e continuar de onde parou.";

    const box = $("tr-bracket");
    box.innerHTML = "";
    for (const round of ROUNDS) {
      const h = document.createElement("p");
      h.className = "tr-round"; h.textContent = round.nome;
      box.appendChild(h);
      for (const i of round.lutas) {
        const [a, b] = pair(i), res = T.results[i];
        const card = document.createElement("div");
        card.className = "tr-match" + (i === cur ? " now" : "");
        card.id = "tr-match-" + i;
        [a, b].forEach((k, side) => {
          const state = res ? (res.w === side ? "won" : "lost") : "";
          const tag = res ? (res.w === side ? "venceu · vida " + res.hp[side] : "vida " + res.hp[side]) : "";
          card.appendChild(fighterRow(k, state, tag));
        });
        const meta = document.createElement("p");
        meta.className = "tr-meta";
        meta.textContent = res
          ? `${LABEL[i]} · ${nameOf(pair(i)[res.w])} venceu em ${res.secs} s · seed ${res.seed}${res.sim ? " · simulada" : " · assistida"}${res.timeout ? " · tempo esgotado, avançou na vida restante" : ""}`
          : !T.started ? `${LABEL[i]} · aguardando o torneio começar`
          : a && b ? (i === cur ? `${LABEL[i]} · é a próxima luta · seed ${seedOf(i)}` : `${LABEL[i]} · aguardando a vez · seed ${seedOf(i)}`)
          : `${LABEL[i]} · aguardando os vencedores anteriores`;
        card.appendChild(meta);
        if (i === cur) {
          const missing = [a, b].some(k => !known(k));
          const actions = document.createElement("div");
          actions.className = "tr-actions";
          const watch = document.createElement("button");
          watch.className = "btn"; watch.type = "button"; watch.id = "tr-watch";
          watch.textContent = "Assistir luta";
          watch.disabled = missing;
          watch.addEventListener("click", () => {
            const label = i === 6 ? "Ver o campeão 🏆" : "Voltar à chave";
            window.BBApp.fightTournament(a, b, seedOf(i), label, res2 => {
              record(i, res2, false);
              $("tournament").open = true;
              $("tournament").scrollIntoView({ behavior: "smooth", block: "start" });
            });
          });
          const sim = document.createElement("button");
          sim.className = "btn"; sim.type = "button"; sim.id = "tr-sim";
          sim.textContent = "Simular rápido";
          sim.disabled = missing;
          sim.addEventListener("click", () => record(i, window.BBApp.simulate(a, b, seedOf(i)), true));
          actions.append(watch, sim);
          card.appendChild(actions);
          if (missing) {
            const warn = document.createElement("p");
            warn.className = "tr-meta";
            warn.textContent = "Um lutador desta luta foi removido do criador. Zere o torneio para montar outro.";
            card.appendChild(warn);
          }
        }
        box.appendChild(card);
      }
    }
    if (champ) {
      const div = document.createElement("div");
      div.className = "tr-champ"; div.id = "tr-champ";
      const cols = ["#ffcd28", "#ff5a46", "#4dd0e1", "#ba68c8", "#81c784", "#f48fb1"];
      for (let n = 0; n < 24; n++) {
        const c = document.createElement("span");
        c.className = "tr-confetti";
        c.style.left = (n * 4.2) + "%";
        c.style.background = cols[n % cols.length];
        c.style.animationDelay = (n % 8) * 0.32 + "s";
        div.appendChild(c);
      }
      const trophy = document.createElement("div");
      trophy.className = "trophy"; trophy.textContent = "🏆";
      const cv = document.createElement("canvas");
      cv.width = 220; cv.height = 220;
      if (known(champ)) window.BBApp.drawIcon(cv, champ, 0);
      const who = document.createElement("p");
      who.className = "who"; who.textContent = nameOf(champ);
      const sub = document.createElement("p");
      sub.className = "sub2"; sub.textContent = "Campeão do torneio Bolinha Bugada";
      div.append(trophy, cv, who, sub);
      box.appendChild(div);
    }
  }

  $("tr-random").addEventListener("click", () => {
    const pool = roster().map(r => r.k);
    T.picks = [];
    for (let i = 0; i < 8 && pool.length; i++) T.picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    save(); render();
  });
  $("tr-start").addEventListener("click", () => {
    if (T.picks.some(k => !known(k))) {
      $("tr-status").textContent = "Uma vaga está com personagem removido. Troque essa vaga ou sorteie 8 antes de começar.";
      return;
    }
    T.started = true;
    T.baseSeed = 1 + Math.floor(Math.random() * 99999);
    T.results = Array(7).fill(null);
    save(); render();
  });
  $("tr-simall").addEventListener("click", () => {
    if (!T.started) $("tr-start").click();
    if (!T.started) return;
    let guard = 0;
    while (current() >= 0 && guard++ < 7) {
      const i = current(), [a, b] = pair(i);
      if (!known(a) || !known(b)) break;
      record(i, window.BBApp.simulate(a, b, seedOf(i)), true);
    }
    render();
    const champEl = $("tr-champ");
    if (champEl) champEl.scrollIntoView({ behavior: "smooth", block: "center" });
  });
  $("tr-reset").addEventListener("click", () => {
    T.started = false; T.baseSeed = 0; T.results = Array(7).fill(null);
    save(); render();
  });

  // personagem criado/editado/removido no criador entra (ou sai) dos seletores do torneio
  if (typeof BBCreator !== "undefined") {
    const prev = BBCreator.onChange;
    BBCreator.onChange = () => { if (prev) prev(); render(); };
  }
  render();
  window.BBTournament = { state: () => JSON.parse(JSON.stringify(T)), render };
}
