// ===== ranking local: vitorias/derrotas/empates por personagem, salvo neste navegador =====
// Conta TODA luta concluida: assistida (1x1, todos contra todos, 2x2, chefe e torneio
// assistido) e simulada rapido no torneio. Luta abandonada no meio nao conta, e as
// simulacoes internas do equilibrio automatico tambem nao (so o resultado final conta).
// Espelho/duplicado (mesmo personagem repetido na mesma luta) nao conta, pra nao
// gerar vitoria+derrota pro mesmo personagem numa luta so.
// 2x2: os dois do time vencedor ganham vitoria, os dois do outro, derrota (mesmo quem caiu).
// Chefe: cada heroi ganha vitoria/derrota conforme o time; o Thanos Chefe tem linha propria.
// Todos contra todos: o campeao ganha vitoria, os outros tres, derrota.
// Tempo esgotado sem vencedor: empate pra todos os participantes.
// Torneio: cada luta conta como 1x1 e o campeao ganha +1 na coluna de titulos.
{
  const $ = id => document.getElementById(id);
  const KEY = "bb_ranking_v1";
  const MODES = ["1x1", "ffa", "2v2", "chefe"];
  const MODE_LABEL = { "1x1": "1x1", ffa: "todos contra todos", "2v2": "2x2", chefe: "chefe" };

  const empty = () => ({ chars: {}, totals: { fights: 0, watched: 0, simulated: 0, titles: 0, byMode: { "1x1": 0, ffa: 0, "2v2": 0, chefe: 0 } } });
  let R = empty();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (raw && raw.chars && raw.totals) {
      R = raw;
      R.totals.byMode = Object.assign(empty().totals.byMode, R.totals.byMode || {});
      for (const k of ["fights", "watched", "simulated", "titles"]) R.totals[k] = R.totals[k] | 0;
    }
  } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(R)); } catch (e) {} };

  const roster = () => (window.BBApp ? window.BBApp.roster() : []);
  const nameOf = k => k === "thanos_chefe" ? "Thanos Chefe" : k === "darkseid_chefe" ? "Darkseid Chefe" : (window.BBApp ? window.BBApp.nameOf(k) : k);
  const known = k => k === "thanos_chefe" || k === "darkseid_chefe" || roster().some(r => r.k === k);

  function entry(k) {
    if (!R.chars[k]) R.chars[k] = { name: nameOf(k), w: 0, l: 0, d: 0, titles: 0 };
    const e = R.chars[k];
    e.w |= 0; e.l |= 0; e.d |= 0; e.titles |= 0;
    if (known(k)) e.name = nameOf(k);  // personagem criado renomeado atualiza o nome aqui
    return e;
  }

  // res: { names:[ids], mode, winnerIdx, winnerGroup, teams:[grupo por vaga] }
  // origem: "assistida" | "simulada"
  function record(res, origem) {
    if (!res || !Array.isArray(res.names) || res.names.length < 2) return false;
    const names = res.names;
    if (new Set(names).size !== names.length) return false;  // espelho/duplicado nao conta
    if (names.includes("custom:rascunho")) return false;  // teste de rascunho nao salvo do criador nao conta
    const mode = MODES.includes(res.mode) ? res.mode : (names.length > 2 ? "ffa" : "1x1");
    const teams = Array.isArray(res.teams) && res.teams.length === names.length
      ? res.teams
      : names.map((_, i) => mode === "2v2" ? (i < 2 ? 0 : 1) : mode === "chefe" ? (i < 3 ? 0 : 1) : i);
    const hasWinner = res.winnerIdx !== null && res.winnerIdx !== undefined;
    const winnerGroup = hasWinner
      ? (res.winnerGroup !== null && res.winnerGroup !== undefined ? res.winnerGroup : teams[res.winnerIdx])
      : null;
    names.forEach((k, i) => {
      const e = entry(k);
      if (!hasWinner) e.d++;
      else if (teams[i] === winnerGroup) e.w++;
      else e.l++;
    });
    R.totals.fights++;
    if (origem === "simulada") R.totals.simulated++; else R.totals.watched++;
    R.totals.byMode[mode]++;
    save(); render();
    return true;
  }

  function champion(k) {
    if (!k) return;
    entry(k).titles++;
    R.totals.titles++;
    save(); render();
  }

  // ---------- tabela ----------
  let sortKey = "w";  // w | pct | lutas | l | titles | name
  const lutas = e => e.w + e.l + e.d;
  const pct = e => lutas(e) ? e.w / lutas(e) : -1;

  function rows() {
    const ids = new Set(roster().map(r => r.k));
    ids.add("thanos_chefe"); ids.add("darkseid_chefe");
    for (const k of Object.keys(R.chars)) ids.add(k);  // criado removido continua, com o nome salvo
    const list = [...ids].map(k => {
      const e = R.chars[k] || { name: nameOf(k), w: 0, l: 0, d: 0, titles: 0 };
      return { k, name: known(k) ? nameOf(k) : (e.name || k), removed: !known(k), w: e.w | 0, l: e.l | 0, d: e.d | 0, titles: e.titles | 0 };
    });
    const byName = (a, b) => a.name.localeCompare(b.name, "pt-BR");
    list.sort((a, b) => {
      let c = 0;
      if (sortKey === "name") c = byName(a, b);
      else if (sortKey === "pct") c = pct(b) - pct(a) || b.w - a.w || lutas(b) - lutas(a);
      else if (sortKey === "lutas") c = lutas(b) - lutas(a) || b.w - a.w;
      else if (sortKey === "l") c = b.l - a.l || b.w - a.w;
      else if (sortKey === "titles") c = b.titles - a.titles || b.w - a.w;
      else c = b.w - a.w || pct(b) - pct(a) || lutas(b) - lutas(a);  // vitorias
      return c || byName(a, b);
    });
    return list;
  }

  function render() {
    const box = $("rk-body");
    if (!box) return;
    const t = R.totals;
    $("rk-reset").disabled = !t.fights && !t.titles;
    if (!t.fights && !t.titles) {
      $("rk-status").textContent = "Nenhuma luta contada ainda neste navegador. Lute em qualquer modo (ou simule um torneio) que o ranking começa a encher aqui.";
      box.innerHTML = "";
      return;
    }
    const modes = MODES.filter(m => t.byMode[m]).map(m => `${MODE_LABEL[m]}: ${t.byMode[m]}`).join(" · ");
    $("rk-status").textContent =
      `${t.fights} ${t.fights === 1 ? "luta contada" : "lutas contadas"} neste navegador ` +
      `(${t.watched} assistida${t.watched === 1 ? "" : "s"}, ${t.simulated} simulada${t.simulated === 1 ? "" : "s"} no torneio)` +
      (modes ? ` — ${modes}.` : ".") +
      (t.titles ? ` ${t.titles} ${t.titles === 1 ? "título de torneio" : "títulos de torneio"}.` : "");

    const cols = [
      ["name", "Personagem"], ["w", "V"], ["l", "D"], ["d", "E"], ["lutas", "Lutas"], ["pct", "% vit."], ["titles", "🏆"],
    ];
    const table = document.createElement("table");
    table.className = "rk-table";
    const thead = document.createElement("thead");
    const hr = document.createElement("tr");
    const pos = document.createElement("th"); pos.textContent = "#"; hr.appendChild(pos);
    for (const [key, label] of cols) {
      const th = document.createElement("th");
      if (key === "d") { th.textContent = label; th.title = "Empates (tempo esgotado sem vencedor)"; }
      else {
        const b = document.createElement("button");
        b.type = "button"; b.className = "rk-sort"; b.dataset.sort = key;
        b.textContent = label + (sortKey === key ? " ▾" : "");
        b.title = key === "titles" ? "Títulos de campeão do torneio — toque para ordenar"
          : key === "w" ? "Vitórias — toque para ordenar"
          : key === "l" ? "Derrotas — toque para ordenar"
          : key === "pct" ? "% de vitória (vitórias ÷ lutas) — toque para ordenar"
          : "Toque para ordenar";
        b.setAttribute("aria-pressed", String(sortKey === key));
        b.addEventListener("click", () => { sortKey = key; render(); });
        th.appendChild(b);
      }
      hr.appendChild(th);
    }
    thead.appendChild(hr);
    const tbody = document.createElement("tbody");
    rows().forEach((r, i) => {
      const tr = document.createElement("tr");
      if (!lutas(r) && !r.titles) tr.className = "rk-zero";
      const tdPos = document.createElement("td"); tdPos.textContent = String(i + 1);
      const tdName = document.createElement("td"); tdName.className = "rk-name";
      if (!r.removed && window.BBApp) {
        const cv = document.createElement("canvas");
        cv.width = 72; cv.height = 72; cv.setAttribute("aria-hidden", "true");
        window.BBApp.drawIcon(cv, r.k, 0);
        tdName.appendChild(cv);
      }
      const nm = document.createElement("span");
      nm.textContent = r.name + (r.removed ? " (removido)" : "") + (r.k.endsWith("_chefe") ? " · chefe" : "");
      tdName.appendChild(nm);
      tr.appendChild(tdPos); tr.appendChild(tdName);
      for (const v of [r.w, r.l, r.d, lutas(r)]) {
        const td = document.createElement("td"); td.textContent = String(v); tr.appendChild(td);
      }
      const tdPct = document.createElement("td");
      tdPct.textContent = lutas(r) ? Math.round(pct(r) * 100) + "%" : "—";
      tr.appendChild(tdPct);
      const tdT = document.createElement("td");
      tdT.textContent = r.titles ? String(r.titles) : "—";
      tr.appendChild(tdT);
      tbody.appendChild(tr);
    });
    table.append(thead, tbody);
    box.innerHTML = "";
    box.appendChild(table);
  }

  $("rk-reset").addEventListener("click", () => {
    if (!window.confirm("Zerar o ranking local? Vitórias, derrotas, empates e títulos salvos neste navegador serão apagados.")) return;
    R = empty();
    try { localStorage.removeItem(KEY); } catch (e) {}
    render();
  });

  // personagem criado/editado/removido: nome e retrato acompanham
  if (typeof BBCreator !== "undefined") {
    const prev = BBCreator.onChange;
    BBCreator.onChange = () => { if (prev) prev(); render(); };
  }
  render();
  window.BBRanking = {
    record, champion, render,
    state: () => JSON.parse(JSON.stringify(R)),
  };
}
