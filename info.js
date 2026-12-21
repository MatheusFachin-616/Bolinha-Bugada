// ===== tela de info: o que cada personagem faz =====
// Nomes/cooldowns vem da FICHA real de cada personagem (chars.js, base,
// chefe.js, criador); as descricoes abaixo explicam a mecanica de cada golpe
// na mesma ordem da ficha: normal, especial, passiva, ULT.
{
  const DESC = {
    ferro: ["Dois tiros de repulsor mirados no inimigo.",
      "Carrega e dispara um feixe forte em linha reta.",
      "A cada 25% de vida perdida, ganha um escudo rápido que bloqueia golpes.",
      "Chama 3 armaduras aliadas (Igor, Centurião e Hulkbuster) pra lutar junto."],
    destino: ["Orbes de magia perseguidores.",
      "Invoca destinobôs que atiram e explodem perto do inimigo.",
      "Rouba parte da vida com os feitiços que acertam.",
      "Vira Deus Imperador: gigante dourado, cura, mais resistente e com destinobôs reforçados."],
    hulk: ["Avança e dá um tapão que empurra longe.",
      "Pisa no chão e manda uma onda de choque pela arena.",
      "Regenera vida e fica mais forte conforme apanha.",
      "Vira gigante e esmaga com tapões e pisões muito mais fortes."],
    wolverine: ["Avança cortando com as garras.",
      "Investida rápida cortando em X.",
      "Regenera vida e fica mais forte conforme apanha.",
      "Pula no inimigo e desfere uma sequência de cortes."],
    aranha: ["Teia que acerta e deixa o inimigo lento.",
      "Se balança na teia e acerta um chute forte.",
      "Chance de desviar de golpes automaticamente.",
      "Prende o inimigo em teias e acerta uma sequência de golpes com chute final."],
    venom: ["Tentáculos que chicoteiam o inimigo.",
      "Avança e morde, curando parte do dano.",
      "Morde no contato corpo a corpo, roubando vida.",
      "Vira gigante e solta tentáculos pra todos os lados."],
    thor: ["Joga o Mjolnir, que vai e volta acertando duas vezes.",
      "Um raio cai no inimigo depois do aviso no chão.",
      "Acertos do martelo carregam a ULT mais rápido.",
      "Odinforce: forma dourada gigante com raios em cadeia."],
    loki: ["Duas adagas encantadas miradas.",
      "Cria cópias falsas que atraem tiros e atiram de volta.",
      "Chance de desviar sumindo em magia verde.",
      "Invoca um exército de ilusões que atacam e explodem."],
    capitao: ["Joga o escudo, que ricocheteia nas paredes.",
      "Investida com o escudo bloqueando tiros no caminho.",
      "Recebe menos dano e ganha um empurrão de coragem com vida baixa.",
      "O escudo quica várias vezes pela arena acertando todo mundo."],
    caveira: ["Rajada de tiros de energia.",
      "Granada que explode e deixa cratera.",
      "Um soldado Hydra entra pra ajudar a cada 10s.",
      "Aura do Cubo Cósmico: os tiros viram raios perseguidores."],
    superman: ["Sopro que deixa o inimigo lento.",
      "Raios dos olhos que queimam o chão.",
      "Quase não sofre empurrão nem lentidão.",
      "UM MILHÃO: todo dourado, mais rápido e forte, com raios dourados girando."],
    gambit: ["Carta carregada explosiva; às vezes vem dourada com dano dobrado.",
      "Leque de 5 cartas de uma vez.",
      "15% de carta da sorte com dano dobrado, e se move um pouco mais rápido.",
      "5 cartas perseguidoras em sequência, a última é o Ás com empurrão forte."],
    vampira: ["Avança voando e soca com empurrão forte.",
      "Agarra o inimigo e rouba o especial dele pra usar uma vez (70% do dano).",
      "Rouba vida em todo golpe corpo a corpo.",
      "Agarra drenando vida por 3s e arremessa o inimigo na parede."],
    batman: ["Batarangue que vai e volta, acertando na ida e na volta.",
      "Some na fumaça e reaparece atrás do inimigo batendo com a capa.",
      "Esquiva do primeiro golpe e ganha escudo rápido a cada 25% de vida perdida.",
      "O Batmóvel atravessa a arena atropelando; se errar, explode em morcegos perseguidores."],
    lanterna: ["Rajada de energia do anel.",
      "Um punho gigante de construto cai no inimigo, achata e deixa lento.",
      "Até +40% de dano conforme a vida cai.",
      "Anel gigante transparente em volta dele, pulsando ondas que empurram e ele fica imune a empurrão."],
    godzilla: ["Avança e morde com força.",
      "Pulso atômico em área com empurrão.",
      "+10% de dano a cada 10s de luta, até +30%.",
      "Bafo atômico: raio contínuo mirado que gira atrás do inimigo."],
    kong: ["Avança e soca com empurrão forte.",
      "Banana explosiva que explode e deixa a casca: quem pisar escorrega e fica atordoado.",
      "Abaixo de metade da vida, +dano e +velocidade.",
      "3 machadadas em arco; absorve energia e a próxima sai com dano dobrado."],
    mulhermaravilha: ["Avança com a espada, empurrando o inimigo.",
      "O laço se enrola no inimigo, segura um instante e arremessa pra longe — dano extra se bater na parede.",
      "Recebe 15% menos dano e ganha escudo dos braceletes a cada 25% de vida perdida.",
      "Onda de braceletes: explosão dourada ao redor empurrando todo mundo."],
    deadpool: ["Dois tiros de pistola de uma vez.",
      "Teleporta e aparece atrás do inimigo com a katana.",
      "Regenera vida o tempo todo.",
      "Chuva de balas perseguidoras em sequência."],
    thanos_chefe: ["Orbe da Manopla que explode em área, girando o alvo.",
      "Raio em cadeia nos três heróis e invocação de chitauris.",
      "Quase não sofre lentidão, congelamento nem empurrão; fica furioso abaixo de 35% de vida.",
      "Estalo Infinito: onda que atinge o time todo."],
    darkseid_chefe: ["Dois Raios Ômega em zigue-zague perseguindo, girando o alvo.",
      "Invoca Parademônios voadores pra ajudar.",
      "Quase não sofre lentidão nem empurrão.",
      "Sanção Ômega: rajada de raios em zigue-zague em todo mundo."],
  };
  const TAM = { pequeno: "Pequeno", medio: "Médio", grande: "Grande" };
  const ROTULOS = ["Normal", "Especial", "Passiva", "ULT"];
  const $ = id => document.getElementById(id);
  let sel = null;

  const norm = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  function descricoes(k) {
    const ch = CHARS[k];
    if (DESC[k]) return DESC[k];
    if (ch && ch.__bb) {  // criado no criador: descricoes dos golpes escolhidos
      const d = ch.__bb;
      return [DESC[d.basic]?.[0], DESC[d.special]?.[1], DESC[d.passive]?.[2], DESC[d.ult]?.[3]]
        .map(x => x || "Golpe escolhido no criador de personagens.");
    }
    return ROTULOS.map(() => "—");
  }
  function fichaHTML(k) {
    const ch = CHARS[k]; if (!ch) return "";
    const nome = BBApp.nameOf(k);
    const chefe = k === "thanos_chefe" || k === "darkseid_chefe";
    const vida = chefe && typeof BB_CHEFES !== "undefined" && BB_CHEFES[k] ? BB_CHEFES[k].hp : 200;
    const tam = chefe ? "Chefe gigante" : (TAM[ch.SIZE] || ch.SIZE || "Médio");
    const linhas = (ch.FICHA || []).map((ln, i) =>
      `<li><b>${ROTULOS[i] || ""} · ${ln.replace(/^Passiva: |^ULT: /, "")}</b><br>${descricoes(k)[i] || ""}</li>`).join("");
    return `<div class="info-head"><canvas id="info-face" width="168" height="168"></canvas>
      <div><div class="info-name">${nome}</div>
      <p class="note" style="margin:2px 0">${tam} · ${vida} de vida${chefe ? " · só no modo chefe (3 contra 1)" : ""}</p></div></div>
      <ul class="info-ficha">${linhas}</ul>`;
  }
  function mostrar(k) {
    sel = k;
    $("info-detail").innerHTML = fichaHTML(k);
    const cv = $("info-face"); if (cv) BBApp.drawIcon(cv, k, 0);
    for (const btn of document.querySelectorAll("#info-grid .info-pick, #info-bosses .info-pick"))
      btn.setAttribute("aria-pressed", String(btn.dataset.k === k));
  }
  function grade(el, keys) {
    el.innerHTML = keys.map(k =>
      `<button class="info-pick" type="button" data-k="${k}" aria-pressed="false"><canvas width="112" height="112"></canvas><span></span></button>`).join("");
    for (const btn of el.children) {
      btn.querySelector("span").textContent = BBApp.nameOf(btn.dataset.k);
      BBApp.drawIcon(btn.querySelector("canvas"), btn.dataset.k, 0);
      btn.addEventListener("click", () => mostrar(btn.dataset.k));
    }
  }
  function montar() {
    const q = norm($("info-search").value.trim());
    const roster = BBApp.roster().map(r => r.k).filter(k => !q || norm(BBApp.nameOf(k)).includes(q));
    grade($("info-grid"), roster);
    const bosses = ["thanos_chefe", "darkseid_chefe"].filter(k => CHARS[k] && (!q || norm(BBApp.nameOf(k)).includes(q)));
    grade($("info-bosses"), bosses);
    $("info-bosses-title").hidden = !bosses.length;
    if (sel && CHARS[sel]) mostrar(sel);
    else if (roster.length) mostrar(roster[0]);
    else $("info-detail").innerHTML = `<p class="note">Nenhum personagem com esse nome.</p>`;
  }
  $("info-search").addEventListener("input", montar);
  $("info").addEventListener("toggle", () => { if ($("info").open) montar(); });
  montar();
}
