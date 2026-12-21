// ===== base de personagens: criar um lutador novo sem entender o motor =====
//
// Em vez de escrever sprite/setup/basic/update/ult_start na mao (como em
// chars.js), voce descreve o personagem com objetos simples e a base monta
// tudo: desenho, ficha, tema da arena, golpe normal, especial, ULT e passiva.
//
// Exemplo minimo (o completo esta em personagem-exemplo.js):
//
//   registrarPersonagem({
//     id: "fagulha", nome: "Fagulha", tamanho: "medio",
//     cor: "#ff7a1a", corSecundaria: "#ffe066",
//     rosto: { olhos: "bravos", boca: "sorriso", detalhe: "cabelo" },
//     normal:   { tipo: "tiro",    nome: "Faisca",       dano: 7 },
//     especial: { tipo: "rajada",  nome: "Leque de Fogo", dano: 5, quantidade: 5, cooldown: 6 },
//     ult:      { tipo: "transformacao", nome: "Supernova", danoExtra: 0.5 },
//     passiva:  { tipo: "regeneracao", nome: "Brasa Viva", porSegundo: 0.8 },
//   });
//
// Tipos de golpe (normal, especial e ULT): "tiro", "perseguidor", "rajada",
// "soco", "area", "escudo", "cura", "lentidao", "aliado", "transformacao"
// (esta ultima so na ULT), "roubo_especial" (avanca, agarra e rouba o
// especial do inimigo para usar uma vez), "absorcao" (agarra drenando vida
// e arremessa no fim), "bumerangue" (vai e volta acertando nas duas
// passagens), "fumaca" (some invulneravel e reaparece atras do inimigo
// batendo), "veiculo" (atravessa a arena atropelando; se errar, explode em
// perseguidores), "construto" (punho gigante cai sobre o inimigo),
// "anel" (aura com anel em volta pulsando dano em area, sem atirar),
// "raio_continuo" (raio mirado por alguns segundos) e "machadadas"
// (golpes em arco em sequencia, absorvendo projetil de energia) e
// "armadilha_explosiva" (explode em area e deixa casca que atordoa).
// Qualquer golpe aceita "carrega" (segundos de aviso antes de sair) e
// "veneno" ({chance, danoPorSegundo, duracao}) ao acertar.
// Passivas: "regeneracao", "furia", "escudo_periodico", "desvio",
// "resistencia", "roubo_de_vida", "carga_ult", "sorte" (chance de tiro
// critico dourado), "velocidade" (anda mais rapido), "dreno_contato" (cura
// um valor fixo a cada golpe corpo a corpo), "esquiva_primeira" (o primeiro
// golpe da luta nao causa dano), "carga_tempo" (+dano a cada X segundos de
// luta, com teto) e "furia_limiar" (+dano e velocidade abaixo de X% de vida).
// Parametros comuns: nome, dano, cooldown (s, no especial), velocidade, cor,
// quantidade, raio, duracao (s), empurrao, lentidao (s), roubo (0 a 1),
// desenho: "carta" (projetil carta girando), sequencia (s entre tiros),
// ultimoDano/ultimoEmpurrao (ultimo tiro da sequencia mais forte),
// areaRaio/areaDano (explosao ao acertar). Personagem: corTime (HUD/tema,
// se diferente da cor do corpo) e corBorda.
// Guia completo: GUIA-CRIAR-PERSONAGEM.md
"use strict";

// ---------- utilidades de cor (proprias, para a base nao depender do criador) ----------
const bbBaseHexRgb = h => { const n = parseInt(String(h).replace("#", ""), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
function bbBaseCor(v, padrao) {
  if (Array.isArray(v) && v.length >= 3) return [clamp(v[0], 0, 255), clamp(v[1], 0, 255), clamp(v[2], 0, 255)];
  if (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v)) return bbBaseHexRgb(v);
  return padrao ? padrao.slice() : [150, 150, 170];
}
const bbBaseLum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const bbBaseTint = (c, t) => cmix(c, [255, 255, 255], t);
const bbBaseShade = (c, k) => cmul(c, k);
// cor de time/HUD: clareia so o suficiente para ler no fundo escuro (o corpo
// continua na cor escolhida, igual ao criador visual: preto e preto)
function bbBaseBright(c) { let o = c.slice(); while (bbBaseLum(o) < 95) o = bbBaseTint(o, 0.18); return o; }
function bbBaseEdge(c) { const l = bbBaseLum(c); return l < 42 ? bbBaseTint(c, 0.32) : l > 212 ? bbBaseShade(c, 0.72) : bbBaseShade(c, 0.78); }
function bbBaseDetail(c) { return bbBaseLum(c) < 80 ? bbBaseTint(c, 0.42) : bbBaseShade(c, 0.42); }

const bbBaseNorm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\s-]+/g, "_");
const BB_BASE_GOLPES = {
  tiro: "tiro", tiro_reto: "tiro", projetil: "tiro",
  perseguidor: "perseguidor", tiro_perseguidor: "perseguidor", teleguiado: "perseguidor",
  rajada: "rajada", leque: "rajada",
  soco: "soco", dash: "soco", investida: "soco", corpo_a_corpo: "soco",
  area: "area", explosao: "area", onda: "area",
  escudo: "escudo", cura: "cura", curar: "cura",
  lentidao: "lentidao", gelo: "lentidao", congelar: "lentidao",
  aliado: "aliado", invocacao: "aliado", ajudante: "aliado",
  transformacao: "transformacao", transformar: "transformacao", forma: "transformacao",
  roubo_especial: "roubo_especial", toque: "roubo_especial", absorver: "roubo_especial", copiar_especial: "roubo_especial",
  absorcao: "absorcao", agarrar_dreno: "absorcao", dreno_agarrado: "absorcao",
  bumerangue: "bumerangue", boomerang: "bumerangue",
  fumaca: "fumaca", sumico: "fumaca", teleporte_atras: "fumaca",
  veiculo: "veiculo", atropelamento: "veiculo",
  construto: "construto", punho: "construto",
  anel: "anel", aura: "anel", aura_pulsante: "anel",
  raio_continuo: "raio_continuo", raio: "raio_continuo", bafo: "raio_continuo",
  armadilha_explosiva: "armadilha_explosiva", banana: "armadilha_explosiva",
  machadadas: "machadadas", machado: "machadadas", golpes_em_arco: "machadadas",
  laco: "laco", laco_da_verdade: "laco", prender_puxar: "laco",
};
const BB_BASE_PASSIVAS = {
  regeneracao: "regeneracao", regen: "regeneracao",
  furia: "furia", dano_vida_baixa: "furia",
  escudo_periodico: "escudo_periodico", escudo: "escudo_periodico",
  desvio: "desvio", esquiva: "desvio",
  resistencia: "resistencia", armadura: "resistencia",
  roubo_de_vida: "roubo_de_vida", roubo: "roubo_de_vida", vampirismo: "roubo_de_vida",
  carga_ult: "carga_ult", ult_rapida: "carga_ult",
  sorte: "sorte", critico: "sorte",
  velocidade: "velocidade", rapido: "velocidade",
  dreno_contato: "dreno_contato", dreno: "dreno_contato",
  esquiva_primeira: "esquiva_primeira", preparo: "esquiva_primeira",
  carga_tempo: "carga_tempo", rei: "carga_tempo",
  furia_limiar: "furia_limiar", furia_primitiva: "furia_limiar",
};

// ---------- especiais roubaveis do elenco feito a mao (chars.js) ----------
// O golpe "roubo_especial" precisa executar o especial do inimigo. Quem foi
// criado nesta base expoe a descricao do especial (vale a de verdade); quem
// veio do criador visual expoe a fonte (__bb.special); o elenco de chars.js
// tem o especial em codigo, entao aqui vai a representacao dele em descricao
// da base, com o dano original aproximado — quem rouba aplica a fracao.
// Qualquer personagem futuro que copie golpe (ex.: uma Mistica) usa a mesma
// tabela; personagem novo feito a mao entra com uma linha aqui.
const BB_ESPECIAIS_ROUBAVEIS = {
  ferro:    { tipo: "tiro", nome: "Feixe forte", dano: 15, velocidade: 34, raio: 16, cor: "#b4f0ff", brilho: "#5ac8ff", tipoMarca: "raio" },
  destino:  { tipo: "aliado", nome: "Destinobôs", quantidade: 2, vidaAliado: 30, dano: 5, tiroAliado: 3, duracao: 10, nomeAliado: "DESTINOBÔ" },
  hulk:     { tipo: "area", nome: "Pisão Sísmico", dano: 11, raio: 250, alvo: "si", empurrao: 18, cor: "#5ac850" },
  wolverine:{ tipo: "soco", nome: "Corte em X", dano: 19, velocidade: 38, empurrao: 12 },
  aranha:   { tipo: "soco", nome: "Balanço de Teia", dano: 17, velocidade: 36, empurrao: 16 },
  venom:    { tipo: "soco", nome: "Mordida", dano: 15, velocidade: 34, roubo: 0.4 },
  thor:     { tipo: "area", nome: "Chamado do Trovão", dano: 15, raio: 190, alvo: "inimigo", cor: "#aad2ff", tipoMarca: "raio" },
  loki:     { tipo: "aliado", nome: "Ilusão", quantidade: 2, vidaAliado: 25, dano: 6, duracao: 8, nomeAliado: "ILUSÃO" },
  capitao:  { tipo: "soco", nome: "Investida com Escudo", dano: 12, velocidade: 34, empurrao: 22 },
  caveira:  { tipo: "area", nome: "Granada", dano: 20, raio: 200, alvo: "inimigo", cratera: true, cor: "#ffb060" },
  superman: { tipo: "tiro", nome: "Visão de Calor", dano: 18, velocidade: 36, raio: 15, cor: "#ff5a3c", brilho: "#ff8a5a", tipoMarca: "raio" },
  darkseid: { tipo: "aliado", nome: "Parademônios", quantidade: 2, vidaAliado: 40, dano: 6, duracao: 10, nomeAliado: "PARADEMÔNIO" },
};
// descricao do especial de um lutador, para quem rouba/copia golpe
function bbBaseEspecialDe(foe) {
  const ch = foe && foe.ch;
  if (ch && ch.__base && ch.__base.especialGolpe) return { ...ch.__base.especialGolpe };
  const fonte = ch && ch.__bb ? ch.__bb.special
    : Object.keys(typeof CHARS !== "undefined" ? CHARS : {}).find(k => CHARS[k] === ch);
  if (fonte && BB_ESPECIAIS_ROUBAVEIS[fonte]) return { ...BB_ESPECIAIS_ROUBAVEIS[fonte] };
  // desconhecido: rajada perseguidora generica (o padrao do toque manual)
  return { tipo: "perseguidor", nome: "Especial roubado", dano: 16, quantidade: 3, abertura: 0.36, curva: 0.03, velocidade: 26, raio: 14 };
}
function bbBaseErro(msg) { throw new Error("[base de personagem] " + msg); }
function bbBaseGolpe(cfg, slot) {
  if (!cfg || typeof cfg !== "object") bbBaseErro(`falta o objeto "${slot}" (ex.: ${slot}: { tipo: "tiro", nome: "Meu Golpe", dano: 7 }).`);
  const tipo = BB_BASE_GOLPES[bbBaseNorm(cfg.tipo)];
  if (!tipo) bbBaseErro(`tipo de golpe desconhecido em "${slot}": "${cfg.tipo}". Tipos: ${[...new Set(Object.values(BB_BASE_GOLPES))].join(", ")}.`);
  if (tipo === "transformacao" && slot !== "ult") bbBaseErro(`"transformacao" so pode ser a ULT (veio em "${slot}").`);
  return { ...cfg, tipo, nome: String(cfg.nome || tipo) };
}
function bbBasePassivas(cfg) {
  if (!cfg) return [];
  const lista = Array.isArray(cfg) ? cfg : [cfg];
  return lista.map(p => {
    if (!p || typeof p !== "object") bbBaseErro('passiva tem que ser objeto (ex.: passiva: { tipo: "regeneracao", nome: "Brasa Viva", porSegundo: 0.8 }).');
    const tipo = BB_BASE_PASSIVAS[bbBaseNorm(p.tipo)];
    if (!tipo) bbBaseErro(`tipo de passiva desconhecido: "${p.tipo}". Tipos: ${[...new Set(Object.values(BB_BASE_PASSIVAS))].join(", ")}.`);
    return { ...p, tipo, nome: String(p.nome || tipo) };
  });
}

// ---------- rosto simples por descricao ----------
// olhos: bravos | redondos | lentes | fechados | brilhantes | vermelhos
//        (fundo preto, pupila vermelha) | amendoados (femininos, cilios
//        curtos; iris na cor de rosto.corOlhos) | brancos_angulares (olho
//        branco de mascara) | amarelos (olho amarelo de raiva, com
//        sobrancelha pesada)
// boca:  sorriso | sorriso_lado | reta | seria | dentes | aberta | presas |
//        batom   (rosto.corBoca muda a cor de reta/seria)
// detalhe (na cor secundaria): nenhum | cabelo | cabelo_longo (volumoso,
//        descendo dos lados) | faixa | mascara | capuz | chifres | orelhas |
//        antenas | estrela | espinhos | mascara_morcego (mascara grafite com
//        queixo de pele, padrao Wolverine recolorido) | mascara_domino
//        (domino menor, so nos olhos) | focinho_dentes (focinho claro com
//        dentes afiados) | focinho_presas (testa de gorila + focinho com
//        presas pra cima)
// detalhe2 + corDetalhe2: segunda peca por cima (cabelo_espetado |
//        cabelo_curto: franja curta | faixa_mecha: faixa na corDetalhe2 com
//        mecha branca no meio)
// atras + corAtras: peca atras do corpo, presa na curva (chifres | orelhas |
//        antenas | orelhas_morcego: orelhas saindo de tras da cabeca |
//        placas_dorsais: placas no lado oposto ao olhar, seguindo a curva)
// Tambem aceita rosto como funcao (d, P, q, cores) para desenho livre.
function bbBaseFace(rosto, cor, sec) {
  const det = sec || bbBaseDetail(cor);
  const det2 = rosto.corDetalhe2 ? bbBaseCor(rosto.corDetalhe2, det) : det;
  const olhos = bbBaseNorm(rosto.olhos || "bravos"), boca = bbBaseNorm(rosto.boca || "sorriso");
  const detalhe = bbBaseNorm(rosto.detalhe || "nenhum");
  const detalhe2 = bbBaseNorm(rosto.detalhe2 || "nenhum");
  const atras = bbBaseNorm(rosto.atras || "nenhum");
  const corAtras = rosto.corAtras ? bbBaseCor(rosto.corAtras, det) : det;
  const escuro = [22, 24, 34];
  const corBoca = rosto.corBoca ? bbBaseCor(rosto.corBoca, escuro) : escuro;
  const face = (d, P, q) => {
    const b = (x0, y0, x1, y1) => [...P(x0, y0), ...P(x1, y1)];
    if (detalhe === "cabelo") {
      d.chord(b(-64, -80, 64, 22), 180, 360, det);
      d.polygon([P(-52, -38), P(-34, -24), P(-16, -38), P(0, -24), P(16, -38), P(34, -24), P(52, -38), P(52, -58), P(-52, -58)], det);
    } else if (detalhe === "faixa") {
      d.polygon([P(-62, -46), P(62, -46), P(58, -22), P(-58, -22)], det);
      d.polygon([P(-10, -46), P(10, -46), P(0, -24)], bbBaseShade(det, 0.8));
    } else if (detalhe === "capuz") {
      // laterais + faixa fina na testa, rosto livre no meio (padrao Gambit)
      for (const sx of [-1, 1]) d.polygon([P(sx * 52, -36), P(sx * 54, 26), P(sx * 36, 38), P(sx * 38, -8), P(sx * 30, -26)], det);
      d.polygon([P(-52, -44), P(52, -44), P(50, -22), P(24, -27), P(0, -23), P(-24, -27), P(-50, -22)], det);
    } else if (detalhe === "mascara") {
      d.chord(b(-64, -82, 64, 14), 180, 360, det);
      d.rect(b(-64, -20, 64, -8), det);
    } else if (detalhe === "cabelo_longo") {
      // topo + laterais descendo ate o queixo (padrao heroina de cabelo solto)
      d.chord(b(-58, -94, 58, 25), 180, 360, det);
      for (const sx of [-1, 1])
        d.polygon([P(sx * 56, -32), P(sx * 54, 31), P(sx * 43, 40), P(sx * 40, 9), P(sx * 43, -13), P(sx * 40, -29)], det);
    } else if (detalhe === "mascara_morcego") {
      // mascara grafite (cor secundaria) com queixo de pele: wolv_face recolorido
      d.chord(b(-46, -40, 46, 64), 0, 180, cor);
      d.rect(b(-46, 10, 46, 14), cor);
      for (const sx of [-1, 1]) d.polygon([P(sx * 46, 6), P(sx * 30, 10), P(sx * 26, 36), P(sx * 38, 44), P(sx * 48, 26)], bbBaseShade(det, 0.62));
      d.chord(b(-60, -76, 60, 40), 180, 360, det); d.rect(b(-60, -18, 60, 10), det);
      for (const sx of [-1, 1])
        d.polygon([P(sx * 4, -2), P(sx * 22, -14), P(sx * 44, -60), P(sx * 58, -70), P(sx * 50, -30), P(sx * 40, 4), P(sx * 14, 8)], bbBaseShade(det, 0.55));
    } else if (detalhe === "mascara_domino") {
      // domino menor, so nos olhos, pontas laterais e recorte no nariz
      d.polygon([P(-49, -7), P(-42, -21), P(-18, -25), P(-5, -18), P(0, -12), P(5, -18),
                 P(18, -25), P(42, -21), P(49, -7), P(39, 7), P(16, 11), P(5, 5),
                 P(0, 9), P(-5, 5), P(-16, 11), P(-39, 7)], det, bbBaseShade(det, 0.62), Lq(q, 3));
    } else if (detalhe === "focinho_dentes" || detalhe === "focinho_presas") {
      const focinho = bbBaseTint(cor, 0.38), nariz = bbBaseShade(cor, 0.45);
      if (detalhe === "focinho_presas") {
        // testa de gorila (cor secundaria), sem orelha/cabelo
        d.rrect(b(-46, -36, 46, -6), Lq(q, 10), det);
        for (const sx of [-1, 1]) d.polygon([P(sx * 44, -28), P(sx * 8, -14), P(sx * 8, -4), P(sx * 42, -10)], bbBaseShade(det, 0.8));
      }
      d.rrect(b(-40, 4, 40, 48), Lq(q, 14), focinho);
      for (const sx of [-1, 1]) d.ellipse(b(sx * 15 - 6, 10, sx * 15 + 6, 20), nariz);
      if (detalhe === "focinho_dentes") {
        d.polygon([P(-36, 22), P(36, 22), P(28, 44), P(-28, 44)], bbBaseShade(cor, 0.4));
        for (let i = 0; i < 5; i++) { const x = -30 + i * 13; d.polygon([P(x, 24), P(x + 11, 24), P(x + 5.5, 40)], [245, 245, 240]); }
      } else {
        for (const sx of [-1, 1]) d.polygon([P(sx * 23, 46), P(sx * 35, 46), P(sx * 29, 24)], [245, 245, 240]);
        d.line([P(-30, 45), P(30, 45)], bbBaseShade(cor, 0.5), Lq(q, 5));
      }
    } else if (detalhe === "mascara_deadpool") {
      // manchas pretas grandes ao redor dos olhos (cor secundaria)
      for (const sx of [-1, 1])
        d.polygon([P(sx * 6, -22), P(sx * 30, -30), P(sx * 48, -14), P(sx * 44, 12), P(sx * 24, 20), P(sx * 8, 8)], det);
      d.line([P(0, -58), P(0, 52)], bbBaseShade(cor, 0.72), Lq(q, 3)); // costura central
    } else if (detalhe === "estrela") {
      const pts = []; for (let k = 0; k < 10; k++) { const a = -PI / 2 + k * PI / 5, rr = k % 2 ? 8 : 19; pts.push(P(cos(a) * rr, -40 + sin(a) * rr)); }
      d.polygon(pts, det, bbBaseShade(det, 0.7), 1);
    }
    if (detalhe2 === "cabelo_curto") {
      d.chord(b(-62, -92, 62, -6), 180, 360, det2);
      d.polygon([P(-60, -38), P(-40, -26), P(-18, -40), P(4, -28), P(26, -42), P(46, -28), P(60, -38), P(60, -54), P(-60, -54)], det2);
    } else if (detalhe2 === "cabelo_espetado") {
      d.polygon([P(-50, -34), P(-46, -52), P(-30, -42), P(-20, -56), P(-6, -44), P(6, -58), P(18, -44), P(32, -54), P(42, -42), P(50, -50), P(50, -34)], det2);
    } else if (detalhe2 === "tiara") {
      // tiara dourada com estrela vermelha no meio (corDetalhe2 = dourado)
      d.polygon([P(-54, -30), P(54, -30), P(50, -12), P(14, -18), P(0, -10), P(-14, -18), P(-50, -12)], det2, bbBaseShade(det2, 0.65), Lq(q, 3));
      const pts = []; for (let k = 0; k < 10; k++) { const a = -PI / 2 + k * PI / 5, rr = k % 2 ? 5 : 12; pts.push(P(cos(a) * rr, -21 + sin(a) * rr)); }
      d.polygon(pts, [210, 40, 45]);
    } else if (detalhe2 === "faixa_mecha") {
      // faixa na testa (corDetalhe2) com mecha branca caindo no meio;
      // laterais do cabelo por cima das pontas da faixa
      d.rect(b(-52, -34, 52, -22), det2);
      for (const sx of [-1, 1])
        d.polygon([P(sx * 56, -36), P(sx * 54, 31), P(sx * 43, 40), P(sx * 41, -5), P(sx * 45, -27)], det);
      d.polygon([P(-14, -60), P(0, -68), P(14, -60), P(8, -24), P(0, -32), P(-8, -24)], [245, 245, 248]);
    }
    // olhos
    for (const sx of [-1, 1]) {
      if (olhos === "lentes") {
        const pts = [P(sx * 4, -18), P(sx * 20, -30), P(sx * 42, -28), P(sx * 50, -8), P(sx * 38, 12), P(sx * 12, 10)];
        d.polygon(pts, escuro);
        const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
        d.polygon(pts.map(([x, y]) => [cx + (x - cx) * 0.76, cy + (y - cy) * 0.7]), [250, 250, 255]);
      } else if (olhos === "vermelhos") {
        d.ellipse(b(sx * 23 - 12, -12, sx * 23 + 12, 5), [15, 12, 18]);
        d.ellipse(b(sx * 23 - 5, -8, sx * 23 + 5, 2), [255, 35, 35]);
      } else if (olhos === "fechados") {
        d.arc(b(sx * 22 - 13, -24, sx * 22 + 13, 2), 15, 165, escuro, Lq(q, 5));
      } else if (olhos === "brilhantes") {
        d.ellipse(b(sx * 22 - 11, -24, sx * 22 + 11, 2), det);
        d.ellipse(b(sx * 22 - 5, -16, sx * 22 + 5, -4), [255, 255, 255]);
        d.polygon([P(sx * 36, -34), P(sx * 10, -27), P(sx * 10, -21), P(sx * 34, -25)], escuro);
      } else if (olhos === "amendoados") {
        const iris = rosto.corOlhos ? bbBaseCor(rosto.corOlhos, det) : det;
        d.polygon([P(sx * 8, -6), P(sx * 22, -17), P(sx * 39, -13), P(sx * 37, 2), P(sx * 22, 6), P(sx * 9, 2)], [255, 255, 255]);
        d.ellipse(b(sx * 24 - 7, -12, sx * 24 + 7, 3), iris);
        for (const [lx, ly] of [[37, -12], [32, -16]])
          d.line([P(sx * lx, ly), P(sx * (lx + 3), ly - 3)], [40, 26, 18], Lq(q, 3));
        d.line([P(sx * 11, -20), P(sx * 24, -23), P(sx * 36, -19)], bbBaseShade(det, 0.85), Lq(q, 3));
      } else if (olhos === "brancos_angulares") {
        d.polygon([P(sx * 7, -9), P(sx * 21, -16), P(sx * 37, -12), P(sx * 35, -2), P(sx * 19, 3), P(sx * 9, 0)], [250, 252, 255]);
      } else if (olhos === "amarelos") {
        d.polygon([P(sx * 42, -26), P(sx * 10, -14), P(sx * 10, -4), P(sx * 40, -10)], bbBaseShade(cor, 0.42));
        d.ellipse(b(sx * 26 - 8, -18, sx * 26 + 8, -2), rosto.corOlhos ? bbBaseCor(rosto.corOlhos, [255, 210, 60]) : [255, 210, 60]);
      } else if (olhos === "redondos") {
        d.ellipse(b(sx * 22 - 12, -26, sx * 22 + 12, 4), [255, 255, 255]);
        d.ellipse(b(sx * 22 - 5.5, -16, sx * 22 + 5.5, -4), rosto.corOlhos ? bbBaseCor(rosto.corOlhos, escuro) : escuro);
        d.ellipse(b(sx * 22 - 2, -14, sx * 22 + 2, -9), [255, 255, 255]);
      } else { // bravos (padrao do elenco)
        d.polygon([P(sx * 36, -32), P(sx * 8, -20), P(sx * 8, -13), P(sx * 34, -19)], escuro);
        d.ellipse(b(sx * 22 - 10, -18, sx * 22 + 10, 2), [255, 255, 255]);
        d.ellipse(b(sx * 22 - 4.5, -12, sx * 22 + 4.5, -2), escuro);
      }
    }
    // boca (focinho_dentes/focinho_presas ja desenham a propria boca)
    if (detalhe === "focinho_dentes" || detalhe === "focinho_presas") { /* sem boca extra */ }
    else if (boca === "seria") d.line([P(-12, 30), P(0, 26), P(12, 30)], corBoca, Lq(q, 4));
    else if (boca === "batom") d.arc(b(-16, 14, 16, 38), 20, 160, [185, 40, 70], Lq(q, 4));
    else if (boca === "sorriso_lado") d.line([P(-13, 24), P(4, 29), P(15, 21)], [120, 70, 45], Lq(q, 4));
    else if (boca === "reta") d.line([P(-16, 28), P(16, 28)], corBoca, Lq(q, 4));
    else if (boca === "aberta") { d.ellipse(b(-17, 12, 17, 42), [90, 20, 25]); d.ellipse(b(-10, 28, 10, 40), [200, 80, 90]); }
    else if (boca === "dentes" || boca === "presas") {
      d.rrect(b(-28, 14, 28, 40), Lq(q, 8), [80, 18, 28]);
      for (let i = 0; i < 5; i++) { const x = -24 + i * 12; d.polygon([P(x, 15), P(x + 10, 15), P(x + 5, boca === "presas" ? 34 : 27)], [250, 250, 245]); }
      if (boca === "dentes") for (let i = 0; i < 4; i++) { const x = -18 + i * 12; d.polygon([P(x, 39), P(x + 10, 39), P(x + 5, 29)], [250, 250, 245]); }
    } else d.arc(b(-20, 6, 20, 38), 20, 160, escuro, Lq(q, 5)); // sorriso
  };
  let behind = null;
  const pecaAtras = atras !== "nenhum" ? atras : detalhe;
  if (pecaAtras === "orelhas_morcego") behind = (d, P) => {
    // orelhas grafite com contorno branco, saindo de tras da cabeca
    for (const sx of [-1, 1])
      d.polygon([P(sx * 14, -30), P(sx * 34, -86), P(sx * 46, -20)], corAtras, [250, 250, 255], 3);
  };
  else if (pecaAtras === "placas_dorsais") behind = (d, P, q, ang) => {
    // placas no lado oposto ao olhar, seguindo a curva do corpo
    const tras = (ang || 0) + PI;
    for (const [off, h, w] of [[-0.95, 34, 17], [-0.5, 46, 21], [0, 52, 23], [0.5, 46, 21], [0.95, 34, 17]]) {
      const a = tras + off, ux = cos(a), uy = sin(a), px = -uy, py = ux;
      const bx = ux * 46, by = uy * 46;
      d.polygon([P(bx + px * w, by + py * w), P(ux * (46 + h), uy * (46 + h)), P(bx - px * w, by - py * w)],
        corAtras, [250, 250, 255], 2.5);
    }
  };
  else if (pecaAtras === "chifres") behind = (d, P) => {
    for (const sx of [-1, 1]) d.polygon([P(sx * 24, -42), P(sx * 50, -104), P(sx * 60, -106), P(sx * 44, -36)], det, bbBaseShade(det, 0.7), 1);
  };
  else if (pecaAtras === "orelhas") behind = (d, P) => {
    for (const sx of [-1, 1]) {
      d.polygon([P(sx * 30, -34), P(sx * 52, -92), P(sx * 64, -88), P(sx * 54, -24)], det, bbBaseShade(det, 0.7), 1);
      d.polygon([P(sx * 40, -38), P(sx * 52, -76), P(sx * 58, -74), P(sx * 50, -32)], bbBaseTint(det, 0.35));
    }
  };
  else if (pecaAtras === "antenas") behind = (d, P, q) => {
    for (const sx of [-1, 1]) {
      d.line([P(sx * 18, -52), P(sx * 34, -92)], det, Lq(q, 5));
      d.ellipse([...P(sx * 34 - 9, -104), ...P(sx * 34 + 9, -86)], det);
    }
  };
  return { face, behind, spikes: detalhe === "espinhos" };
}

// ---------- a fabrica ----------
function criarPersonagem(cfg) {
  if (!cfg || typeof cfg !== "object") bbBaseErro("criarPersonagem precisa de um objeto de descricao.");
  const id = String(cfg.id || "").replace(/[^a-zA-Z0-9_-]/g, "");
  if (!id) bbBaseErro('falta o "id" (nome curto sem espacos, ex.: id: "fagulha").');
  const nome = String(cfg.nome || id).trim() || id;
  const tamanho = ["pequeno", "medio", "grande"].includes(bbBaseNorm(cfg.tamanho)) ? bbBaseNorm(cfg.tamanho) : "medio";
  const cor = bbBaseCor(cfg.cor, [150, 90, 230]);
  const sec = cfg.corSecundaria == null ? null : bbBaseCor(cfg.corSecundaria, null);
  const COLOR = bbBaseBright(cfg.corTime ? bbBaseCor(cfg.corTime, cor) : cor);
  const corBorda = cfg.corBorda ? bbBaseCor(cfg.corBorda, null) : null;
  const normal = bbBaseGolpe(cfg.normal, "normal");
  const especial = bbBaseGolpe(cfg.especial, "especial");
  const ult = bbBaseGolpe(cfg.ult, "ult");
  const passivas = bbBasePassivas(cfg.passiva);
  const cdEspecial = especial.cooldown ?? 6;
  const GOD_R = SIZES[tamanho] + (ult.tamanhoExtra ?? 22);
  const ultCol = bbBaseCor(ult.cor, [255, 210, 80]);
  const kindTiro = "base_" + id;
  const sprCache = {}, aliadoCache = {};

  // rosto: objeto simples ou funcao livre (d, P, q, { cor, corSecundaria })
  let faceFn, behindFn = null, spikes = false;
  if (typeof cfg.rosto === "function") {
    const livre = cfg.rosto;
    faceFn = (d, P, q) => livre(d, P, q, { cor, corSecundaria: sec });
  } else {
    const r = bbBaseFace(cfg.rosto || {}, cor, sec);
    faceFn = r.face; behindFn = r.behind; spikes = r.spikes;
  }
  function spriteDe(ang, r, god) {
    const k = pmod(round(ang / TAU * 24), 24), key = (god ? "g" : "n") + "|" + r + "|" + k;
    if (sprCache[key]) return sprCache[key];
    const body = god ? [bbBaseTint(ultCol, 0.25), bbBaseShade(ultCol, 0.72)] : [bbBaseTint(cor, 0.07), bbBaseShade(cor, 0.74)];
    return sprCache[key] = make_face_ball(body, god ? ultCol : (corBorda || bbBaseEdge(cor)), god ? ultCol : COLOR,
      faceFn, dirAng(k), r, spikes, behindFn);
  }
  function spriteAliado(ang, r) {
    const k = pmod(round(ang / TAU * 24), 24), key = r + "|" + k;
    if (aliadoCache[key]) return aliadoCache[key];
    return aliadoCache[key] = make_face_ball([bbBaseTint(cor, 0.18), bbBaseShade(cor, 0.8)], sec || bbBaseEdge(cor),
      bbBaseEdge(cor), faceFn, dirAng(k), r, false, behindFn);
  }

  const estado = me => me.st.base;
  function mirar(E, me, ox, oy) {
    const tg = E.nearest(me.team, ox, oy) || E.foe_of(me);
    return atan2(tg.y - oy, tg.x - ox);
  }
  // dano aplicado de verdade -> efeitos que dependem dele (roubo, lentidao, empurrao)
  // corpo=true: golpe corpo a corpo (soco, contato, toque) -> passiva dreno_contato
  function posDano(E, me, alvo, dd, golpe, ang, corpo = false) {
    // laco: enrola mesmo se o escudo/resistencia zerou o dano (dd=0)
    if ((!dd && !golpe.arremessar) || !alvo || alvo.dead) return;
    if (golpe.veneno && alvo.main && E.rng.random() < (golpe.veneno.chance ?? 0.4)) {
      const stv = estado(me);
      stv.venenos = stv.venenos.filter(v => v.alvo !== alvo);
      stv.venenos.push({ alvo, ate: E.f + round((golpe.veneno.duracao ?? 3) * E.FPS),
        prox: E.f + round(0.5 * E.FPS), dps: golpe.veneno.danoPorSegundo ?? 2,
        cor: bbBaseCor(golpe.veneno.cor, [90, 220, 255]) });
      stv.stats.venenos++;
    }
    if (golpe.roubo) E.heal(me, dd * golpe.roubo);
    if (corpo) { const stc = estado(me); if (stc && stc.stats) stc.stats.corpo++; for (const p of passivas) if (p.tipo === "dreno_contato") E.heal(me, p.valor ?? 1); }
    if (golpe.lentidao && alvo.main) alvo.slow = max(alvo.slow, golpe.lentidao * E.FPS);
    if (golpe.arremessar && alvo.main && !alvo.frozen && E.end_f === null) {
      // laco que enrola e arremessa: segura o alvo um instante e joga pra longe
      const stl = estado(me);
      if (stl && !stl.entidades.some(e => e.tipo === "laco_enrolado" && e.alvo === alvo)) {
        alvo.held = true; alvo.vx = alvo.vy = 0;
        stl.entidades.push({ tipo: "laco_enrolado", golpe, alvo, t: 0, rot: 0,
          dur: round((golpe.enrolar ?? 0.55) * E.FPS), fase: "enrolando" });
        stl.stats.lacoAcertos = (stl.stats.lacoAcertos || 0) + 1;
        E.rings.push([alvo.x, alvo.y, alvo.r + 14, 4, 12, [255, 215, 90]]);
        E.ev("web_hit", alvo.x);
      }
    } else if (golpe.puxar && alvo.main && !alvo.frozen) {
      // laco: prende e puxa o alvo pra perto de quem lancou
      const dx = me.x - alvo.x, dy = me.y - alvo.y, dd = hypot(dx, dy) || 1;
      alvo.vx = dx / dd * golpe.puxar; alvo.vy = dy / dd * golpe.puxar;
      alvo.slow = max(alvo.slow, 0.9 * E.FPS);
      E.rings.push([alvo.x, alvo.y, alvo.r + 14, 4, 12, [255, 215, 90]]);
    }
    if (golpe.empurrao && alvo.main && !alvo.frozen && ang != null) {
      alvo.vx += cos(ang) * golpe.empurrao; alvo.vy += sin(ang) * golpe.empurrao;
    }
  }
  function atirar(E, me, ox, oy, ang, golpe, mult, ultimo = false) {
    const vel = golpe.velocidade ?? 26, r = golpe.raio ?? 13;
    const colTiro = bbBaseCor(golpe.cor, bbBaseTint(cor, 0.55));
    // passiva "sorte": chance de o tiro virar critico dourado
    const pSorte = passivas.find(p => p.tipo === "sorte");
    const sorte = !!(pSorte && E.rng.random() < (pSorte.chance ?? 0.15));
    let dano = (golpe.dano ?? 7) * mult;
    if (sorte) dano *= pSorte.multiplicador ?? 2;
    if (ultimo && golpe.ultimoDano != null) dano = golpe.ultimoDano * mult * (sorte ? (pSorte.multiplicador ?? 2) : 1);
    const gFinal = ultimo && golpe.ultimoEmpurrao != null ? { ...golpe, empurrao: golpe.ultimoEmpurrao } : golpe;
    E.shots.push({
      x: ox + cos(ang) * (me.r * 0.8), y: oy + sin(ang) * (me.r * 0.8),
      vx: cos(ang) * vel, vy: sin(ang) * vel, team: me.team,
      col: sorte ? [255, 240, 250] : colTiro,
      glow: sorte ? [255, 210, 80] : bbBaseCor(golpe.brilho, COLOR),
      dmg: dano, r, trail: [], trail_n: golpe.desenho === "bala" ? 3 : golpe.desenho === "laco" ? 2 : 6,
      home: golpe.tipo === "perseguidor" || golpe.tipo === "laco" ? (golpe.curva ?? 0.09) : 0,
      kind: kindTiro, tipo: golpe.tipoMarca || (golpe.tipo === "perseguidor" ? "magia" : "tiro"),
      base: { golpe: gFinal, dono: me, sorte, ultimo, rot: E.rng.uniform(0, 6.28) },
    });
    if (sorte) E.ev("sorte", ox);
    if (golpe.desenho === "bala") {  // clarão seco na saída da arma
      const mx = ox + cos(ang) * (me.r * 0.95), my = oy + sin(ang) * (me.r * 0.95);
      E.burst(mx, my, 7, [255, 205, 90], 5, 15, 7);
      E.parts.push([mx, my, cos(ang) * 16, sin(ang) * 16, 6, [255, 240, 180]]);
      E.rings.push([mx, my, 10, 5, 6, [255, 190, 80]]);
    }
  }
  // sequencia: tiros um por um (ex.: ULT Royal Flush do Gambit)
  function sequenciar(E, me, golpe, mult, ox, oy) {
    const qtd = golpe.quantidade ?? 1;
    const st = estado(me);
    for (let i = 0; i < qtd; i++)
      st.fila.push({ frame: E.f + round(i * (golpe.sequencia ?? 0.33) * E.FPS), golpe, mult, ultimo: i === qtd - 1 });
  }
  function area(E, me, golpe, mult) {
    const foe = E.foe_of(me);
    const cx = golpe.alvo === "si" ? me.x : foe.x, cy = golpe.alvo === "si" ? me.y : foe.y;
    const raio = golpe.raio ?? 210, colFx = bbBaseCor(golpe.cor, COLOR);
    E.rings.push([cx, cy, 24, raio / 9, 16, colFx]);
    E.burst(cx, cy, 34, colFx, 4, 15, 20);
    if (golpe.cratera) E.add_crater(cx, cy, min(70, raio * 0.35));
    E.shake = max(E.shake, 10); E.ev(golpe.som || "explode", cx);
    for (const u of E.enemies(me.team)) {
      const dd0 = hypot(u.x - cx, u.y - cy);
      if (dd0 > raio + u.r * 0.5) continue;
      if (u.main && E.try_dodge(u, "base_area")) continue;
      const dd = E.damage(u, (golpe.dano ?? 14) * mult, u.x, u.y, colFx, ["path", E.histOf(me), COLOR]);
      if (u.main && dd) E.float_text(u, `-${round(dd)}`, bbBaseTint(colFx, 0.35));
      posDano(E, me, u, dd, golpe, atan2(u.y - cy, u.x - cx));
    }
  }
  function invocar(E, me, golpe, mult) {
    const ativos = E.bots.filter(u => !u.dead && u.baseDono === me).length;
    const qtd = min(golpe.quantidade ?? 2, max(0, (golpe.maxAliados ?? 4) - ativos)), rA = golpe.raioAliado ?? 34;
    const dur = golpe.duracao ?? 10;
    for (let i = 0; i < qtd; i++) {
      const a = E.rng.uniform(0, TAU);
      const u = new E.Unit(golpe.nomeAliado || "AJUDANTE", bbBaseShade(cor, 0.85),
        clamp(me.x + cos(a) * (me.r + rA + 16), E.AX0 + rA, E.AX1 - rA),
        clamp(me.y + sin(a) * (me.r + rA + 16), E.AY0 + rA, E.AY1 - rA),
        rA, golpe.vidaAliado ?? 45, me.team, false);
      u.expire = E.f + dur * E.FPS; u.cool = 24 + i * 10; u.baseDono = me;
      u.spr = ang => spriteAliado(ang, rA);
      u.ai = {
        acc: 0.45, vmax: golpe.velocidade ?? 11, glow: COLOR,
        punch: [(golpe.dano ?? 6) * mult, golpe.empurrao ?? 14],
        label: golpe.mostrarNome ? (golpe.nomeAliado || "AJUDANTE") : null,
      };
      if (golpe.tiroAliado) u.ai.shoot = (E2, bot) => {
        const tg = E2.nearest(bot.team, bot.x, bot.y); if (!tg) return 36;
        const ang = atan2(tg.y - bot.y, tg.x - bot.x);
        E2.shots.push({
          x: bot.x + cos(ang) * bot.r, y: bot.y + sin(ang) * bot.r,
          vx: cos(ang) * 24, vy: sin(ang) * 24, team: bot.team,
          col: bbBaseTint(cor, 0.55), glow: COLOR, dmg: golpe.tiroAliado * mult, r: 11,
          trail: [], home: 0, kind: kindTiro, tipo: "tiro", base: { golpe, dono: me },
        });
        E2.ev("botshot", bot.x);
        return round((golpe.tiroCooldown ?? 1.6) * E2.FPS);
      };
      E.launch(u, a, 10);
      E.bots.push(u);
      E.burst(u.x, u.y, 18, COLOR, 3, 10, 16);
    }
    E.ev(golpe.som || "summon", me.x);
  }
  // ---------- golpes novos: entidades proprias da base ----------
  // dano com esquiva opcional + numero na tela + efeitos do posDano
  function causar(E, me, u, dano, golpe, ang, corpo = false, esquiva = true) {
    if (!u || u.dead || E.end_f !== null) return 0;
    if (esquiva && u.main && E.try_dodge(u, "base_" + golpe.tipo)) return 0;
    const dd = E.damage(u, dano, u.x, u.y, COLOR, ["path", E.histOf(me), COLOR]);
    if (u.main && dd) E.float_text(u, `-${round(dd)}`, bbBaseTint(cor, 0.45));
    posDano(E, me, u, dd, golpe, ang, corpo);
    return dd;
  }
  const transparente = (() => { let cv = null; return () => cv || (cv = mkCanvas(4, 4)); })();
  function atordoar(E, me, foe, segundos) {
    if (!foe || foe.dead || !foe.main) return;
    if (!foe.frozen) foe.saved_v = [foe.vx, foe.vy];
    foe.frozen = max(foe.frozen, round(segundos * E.FPS));
    foe.vx = foe.vy = 0;
    foe.frozen_spr = transparente; // sem gelo: as estrelinhas vao no draw_top
    estado(me).atordoados.push({ alvo: foe, ate: E.f + round(segundos * E.FPS) });
    estado(me).stats.atordoamentos++;
  }
  function desenharMorcego(dr, x, y, esc, col, flap) {
    const w = 26 * esc, h = (10 + flap * 6) * esc;
    dr.polygon([[x, y], [x - w, y - h], [x - w * 0.55, y + 2 * esc], [x - w * 0.3, y - 4 * esc]], col);
    dr.polygon([[x, y], [x + w, y - h], [x + w * 0.55, y + 2 * esc], [x + w * 0.3, y - 4 * esc]], col);
    dr.ellipse([x - 6 * esc, y - 5 * esc, x + 6 * esc, y + 7 * esc], col);
  }
  // bumerangue: vai, acerta, volta pro dono acertando de novo
  function lancarBumerangue(E, me, golpe, mult, ox, oy) {
    const ang = mirar(E, me, ox, oy), vel = golpe.velocidade ?? 31;
    estado(me).entidades.push({ tipo: "bumerangue", golpe, mult, t: 0, fase: "ida",
      x: ox + cos(ang) * me.r * 0.8, y: oy + sin(ang) * me.r * 0.8,
      vx: cos(ang) * vel, vy: sin(ang) * vel, rot: ang, hit: new Set(), path: [] });
    E.ev(golpe.som || "throw", ox);
  }
  // fumaca: some invulneravel/invisivel e reaparece atras do inimigo batendo
  function iniciarFumaca(E, me, golpe, mult) {
    const st = estado(me);
    st.fumaca = { ate: E.f + round((golpe.duracao ?? 1.5) * E.FPS), golpe, mult };
    me.nomove = me.nocollide = true;
    E.burst(me.x, me.y, 34, [120, 125, 145], 3, 11, 24);
    E.rings.push([me.x, me.y, me.r, 10, 16, [150, 155, 175]]);
    E.ev(golpe.som || "pu_teleporte", me.x);
  }
  function sairDaFumaca(E, me) {
    const st = estado(me), { golpe, mult } = st.fumaca;
    st.fumaca = null; me.nomove = me.nocollide = false;
    const foe = E.foe_of(me);
    E.burst(me.x, me.y, 26, [120, 125, 145], 3, 10, 20);
    if (!foe || foe.dead || E.end_f !== null) return;
    const sp = hypot(foe.vx, foe.vy);
    const dir = sp > 2 ? atan2(foe.vy, foe.vx) : atan2(foe.y - me.y, foe.x - me.x);
    me.x = clamp(foe.x - cos(dir) * (me.r + foe.r + 8), E.AX0 + me.r, E.AX1 - me.r);
    me.y = clamp(foe.y - sin(dir) * (me.r + foe.r + 8), E.AY0 + me.r, E.AY1 - me.r);
    E.launch(me, dir, E.BASE_SPEED);
    E.burst(me.x, me.y, 30, [90, 95, 120], 3, 11, 20);
    E.add_slash(foe.x, foe.y, dir + PI / 2, 150, 3, 12, true);
    const dd = causar(E, me, foe, (golpe.dano ?? 14) * mult, golpe, dir, true);
    if (dd) st.stats.fumacaAcertos++;
    E.shake = max(E.shake, 10); E.ev("slash", foe.x);
  }
  // veiculo: atravessa a arena em linha reta; se errar, explode em perseguidores
  function lancarVeiculo(E, me, golpe, mult) {
    const foe = E.foe_of(me), ang = atan2(foe.y - me.y, foe.x - me.x);
    let t = 0; // comeca na borda da arena, na linha do inimigo
    while (t < 2400) { const x = foe.x - cos(ang) * t, y = foe.y - sin(ang) * t;
      if (x < E.AX0 - 90 || x > E.AX1 + 90 || y < E.AY0 - 90 || y > E.AY1 + 90) break; t += 30; }
    estado(me).entidades.push({ tipo: "veiculo", golpe, mult, ang, acertou: false, hit: new Set(),
      x: foe.x - cos(ang) * t, y: foe.y - sin(ang) * t,
      vx: cos(ang) * (golpe.velocidade ?? 36), vy: sin(ang) * (golpe.velocidade ?? 36), path: [] });
    E.ev(golpe.som || "dash", me.x);
  }
  // construto: punho gigante cai sobre o inimigo, achata e deixa lento
  function lancarConstruto(E, me, golpe, mult) {
    const foe = E.foe_of(me);
    estado(me).entidades.push({ tipo: "construto", golpe, mult, t: 0,
      queda: round((golpe.queda ?? 0.45) * E.FPS), x: foe.x, y: foe.y });
    E.ev(golpe.som || "charge", foe.x);
  }
  // armadilha explosiva: voa em arco, explode e deixa a casca no chao
  function lancarArmadilha(E, me, golpe, mult) {
    const foe = E.foe_of(me);
    estado(me).entidades.push({ tipo: "banana", golpe, mult, t: 0,
      dur: round((golpe.voo ?? 0.55) * E.FPS),
      x0: me.x, y0: me.y, tx: foe.x, ty: foe.y, x: me.x, y: me.y, rot: 0 });
    E.ev(golpe.som || "throw", me.x);
  }
  function tickEntidades(E, me) {
    const st = estado(me), f = E.f;
    for (const e of st.entidades.slice()) {
      const g = e.golpe, tirar = () => st.entidades.splice(st.entidades.indexOf(e), 1);
      if (e.tipo === "bumerangue") {
        e.t++; e.rot += 0.5; e.path.push([f, e.x, e.y]);
        if (e.fase === "ida" && e.t >= (g.ida ?? 15)) { e.fase = "volta"; e.hit = new Set(); }
        if (e.fase === "volta") {
          const a = atan2(me.y - e.y, me.x - e.x);
          e.vx += cos(a) * 5.4; e.vy += sin(a) * 5.4;
          const sp = hypot(e.vx, e.vy) || 1, vmax = g.velocidadeVolta ?? 35;
          if (sp > vmax) { e.vx *= vmax / sp; e.vy *= vmax / sp; }
          if (e.t > 20 && hypot(me.x - e.x, me.y - e.y) < me.r + 22) { tirar(); continue; }
        }
        e.x += e.vx; e.y += e.vy;
        for (const u of E.enemies(me.team)) {
          if (e.hit.has(u) || hypot(e.x - u.x, e.y - u.y) > u.r + (g.raio ?? 30)) continue;
          e.hit.add(u);
          if (causar(E, me, u, (g.dano ?? 7) * e.mult, g, atan2(e.vy, e.vx))) st.stats.bumerangueAcertos++;
          E.burst(e.x, e.y, 14, COLOR, 3, 10, 12); E.ev("rockhit", e.x);
        }
        if (e.t > 110) tirar();
      } else if (e.tipo === "veiculo") {
        e.path.push([f, e.x, e.y]); e.x += e.vx; e.y += e.vy;
        if (f % 2 === 0) E.parts.push([e.x - e.vx * 1.6, e.y - e.vy * 1.6, -e.vx * 0.1, -e.vy * 0.1, 12, [255, 200, 80]]);
        for (const u of E.enemies(me.team)) {
          if (e.hit.has(u) || hypot(e.x - u.x, e.y - u.y) > u.r + 58) continue;
          e.hit.add(u);
          if (causar(E, me, u, (g.dano ?? 25) * e.mult, g, e.ang)) { e.acertou = true; st.stats.veiculoAcertos++; }
          E.shake = max(E.shake, 16); E.ev("slam_hit", u.x);
        }
        if (e.x < E.AX0 - 110 || e.x > E.AX1 + 110 || e.y < E.AY0 - 110 || e.y > E.AY1 + 110) {
          tirar();
          E.burst(clamp(e.x, E.AX0, E.AX1), clamp(e.y, E.AY0, E.AY1), 40, [255, 180, 80], 4, 15, 22);
          E.ev("explode", e.x);
          if (!e.acertou && g.morcegos) { // errou: explode em morcegos perseguidores
            st.entidades.push({ tipo: "morcegos", golpe: g, mult: e.mult,
              x: clamp(e.x, E.AX0 + 40, E.AX1 - 40), y: clamp(e.y, E.AY0 + 40, E.AY1 - 40),
              ate: f + round((g.morcegosDuracao ?? 3) * E.FPS), prox: f + 15 });
            st.stats.morcegosSoltos++;
          }
        }
      } else if (e.tipo === "morcegos") {
        const foe = E.foe_of(me);
        if (f >= e.ate || !foe || foe.dead) { tirar(); continue; }
        const a = atan2(foe.y - e.y, foe.x - e.x), d = hypot(foe.x - e.x, foe.y - e.y);
        if (d > foe.r + 30) { e.x += cos(a) * 19; e.y += sin(a) * 19; }
        else { e.x += (foe.x - e.x) * 0.2; e.y += (foe.y - e.y) * 0.2; }
        if (f >= e.prox && d < foe.r + 190) {
          e.prox = f + round(0.5 * E.FPS);
          causar(E, me, foe, (g.morcegosDanoPorSegundo ?? 3) / 2 * e.mult, g, a, false, false);
          st.stats.morcegosTicks++;
        }
      } else if (e.tipo === "construto") {
        const foe = E.foe_of(me);
        if (foe && !foe.dead) { e.x += (foe.x - e.x) * 0.16; e.y += (foe.y - e.y) * 0.16; }
        if (++e.t >= e.queda) {
          tirar();
          E.rings.push([e.x, e.y, 30, 16, 16, bbBaseCor(g.cor, COLOR)]);
          E.burst(e.x, e.y, 40, bbBaseCor(g.cor, COLOR), 4, 15, 20);
          E.add_crater(e.x, e.y, 62); E.shake = max(E.shake, 16); E.ev("slam_hit", e.x);
          for (const u of E.enemies(me.team)) {
            if (hypot(u.x - e.x, u.y - e.y) > (g.raio ?? 155) + u.r * 0.5) continue;
            if (causar(E, me, u, (g.dano ?? 16) * e.mult, g, atan2(u.y - e.y, u.x - e.x))) st.stats.construtoAcertos++;
          }
        }
      } else if (e.tipo === "banana") {
        e.t++; e.rot += 0.42;
        const k = min(1, e.t / e.dur);
        e.x = e.x0 + (e.tx - e.x0) * k; e.y = e.y0 + (e.ty - e.y0) * k;
        if (k >= 1) {
          tirar();
          E.rings.push([e.x, e.y, 26, 15, 16, [255, 210, 80]]);
          E.burst(e.x, e.y, 42, [255, 210, 80], 4, 15, 20);
          E.add_crater(e.x, e.y, 56); E.shake = max(E.shake, 14); E.ev("explode", e.x);
          for (const u of E.enemies(me.team)) {
            if (hypot(u.x - e.x, u.y - e.y) > (g.raio ?? 175) + u.r * 0.5) continue;
            if (causar(E, me, u, (g.dano ?? 14) * e.mult, g, atan2(u.y - e.y, u.x - e.x))) st.stats.bananaAcertos++;
          }
          st.entidades.push({ tipo: "casca", golpe: g, mult: e.mult, x: e.x, y: e.y,
            armadaEm: f + 12, ate: f + round((g.cascaDuracao ?? 6) * E.FPS) });
        }
      } else if (e.tipo === "casca") {
        if (f >= e.ate) { tirar(); continue; }
        if (f < e.armadaEm) continue;
        const u = E.enemies(me.team).find(u => u.main && hypot(u.x - e.x, u.y - e.y) < u.r + 34);
        if (u) {
          tirar(); atordoar(E, me, u, g.atordoa ?? 0.8); st.stats.cascaAcertos++;
          E.burst(u.x, u.y, 24, [255, 225, 110], 3, 11, 16); E.ev("web_hit", u.x);
        }
      } else if (e.tipo === "laco_enrolado") {
        const alvo = e.alvo;
        if (!alvo || alvo.dead || me.dead || E.end_f !== null) {
          if (alvo) alvo.held = false;
          tirar(); continue;
        }
        e.t++; e.rot += 0.55;
        if (e.fase === "enrolando") {
          alvo.held = true; alvo.vx = alvo.vy = 0;
          if (e.t % 3 === 0) E.parts.push([alvo.x + cos(e.rot) * alvo.r, alvo.y + sin(e.rot) * alvo.r * 0.7,
            0, -2, 10, [255, 225, 130]]);
          if (e.t >= e.dur) {  // arremessa pra longe de quem lancou
            e.fase = "arremessado"; e.t = 0; alvo.held = false;
            const ang = atan2(alvo.y - me.y, alvo.x - me.x), vel = g.arremessar ?? 36;
            alvo.vx = cos(ang) * vel; alvo.vy = sin(ang) * vel - (g.subida ?? 6);
            alvo.slow = max(alvo.slow, 0.4 * E.FPS);
            E.burst(alvo.x, alvo.y, 26, [255, 215, 90], 4, 13, 16);
            E.float_text(me, g.textoArremesso || "ARREMESSO!", [255, 215, 90]);
            E.shake = max(E.shake, 12); E.ev("punch", alvo.x);
            st.stats.lacoArremessos = (st.stats.lacoArremessos || 0) + 1;
          }
        } else {  // voando: se bater na parede, dano de impacto
          const bateu = alvo.x <= E.AX0 + alvo.r + 2 || alvo.x >= E.AX1 - alvo.r - 2 ||
            alvo.y <= E.AY0 + alvo.r + 2 || alvo.y >= E.AY1 - alvo.r - 2;
          if (e.t > 4 && bateu && hypot(alvo.vx, alvo.vy) > 14) {
            causar(E, me, alvo, g.danoParede ?? 6, g, null, false, false);
            E.burst(alvo.x, alvo.y, 30, [255, 215, 90], 4, 14, 18);
            E.shake = max(E.shake, 14); E.ev("slam_hit", alvo.x);
            st.stats.lacoParede = (st.stats.lacoParede || 0) + 1;
            tirar();
          } else if (e.t > round(1.4 * E.FPS)) tirar();
        }
      }
    }
    // veneno aplicado (irradiado etc.)
    for (const v of st.venenos.slice()) {
      if (f >= v.ate || v.alvo.dead || E.end_f !== null) { st.venenos.splice(st.venenos.indexOf(v), 1); continue; }
      if (f % 4 === 0) E.parts.push([v.alvo.x + E.rng.uniform(-v.alvo.r, v.alvo.r) * 0.7,
        v.alvo.y + E.rng.uniform(-v.alvo.r, v.alvo.r) * 0.7, 0, -2, 12, v.cor]);
      if (f >= v.prox) {
        v.prox = f + round(0.5 * E.FPS);
        causar(E, me, v.alvo, v.dps / 2, { tipo: "veneno" }, null, false, false);
      }
    }
    // limpa o sprite transparente do atordoamento quando ele acaba
    for (const a of st.atordoados.slice())
      if (f >= a.ate) { if (a.alvo.frozen_spr === transparente) a.alvo.frozen_spr = null;
        st.atordoados.splice(st.atordoados.indexOf(a), 1); }
  }
  function desenharEntidades(E, me, ctx, dr, camada) {
    const st = estado(me);
    if (!st) return;
    for (const e of st.entidades) {
      const g = e.golpe;
      if (camada === "under") {
        if (e.tipo === "construto") {
          const k = e.t / e.queda, rr = (g.raio ?? 155) * (0.4 + 0.6 * k);
          dr.ellipse([e.x - rr, e.y - rr, e.x + rr, e.y + rr], null, bbBaseCor(g.cor, COLOR), 4);
          dr.ellipse([e.x - rr * k, e.y - rr * k, e.x + rr * k, e.y + rr * k], [...bbBaseCor(g.cor, COLOR), 70]);
        } else if (e.tipo === "casca") {
          const pisca = e.ate - E.f < E.FPS && ((E.f / 3) | 0) % 2;
          if (!pisca) for (let j = 0; j < 4; j++) {
            const a = j * PI / 2 + 0.5;
            dr.line([[e.x, e.y], [e.x + cos(a) * 34, e.y + sin(a) * 34 - 8]], [255, 215, 60], 9, "round");
          }
          dr.ellipse([e.x - 10, e.y - 8, e.x + 10, e.y + 8], [240, 190, 50]);
        } else if (e.tipo === "banana") {
          const k = min(1, e.t / e.dur);
          dr.ellipse([e.tx - 46, e.ty - 16, e.tx + 46, e.ty + 16], [0, 0, 0, 90]);
          dr.ellipse([e.tx - 46 * k, e.ty - 16 * k, e.tx + 46 * k, e.ty + 16 * k], null, [255, 210, 80], 3);
        }
        continue;
      }
      if (e.tipo === "bumerangue") {
        if (g.desenho === "morcego") {
          // batarangue bem visivel (21/12): rastro claro, brilho, maior e com contorno
          const tr = e.path.slice(-9);
          tr.forEach((pt, j) => { const rr = 6 + j * 2.2; dr.ellipse([pt[1] - rr, pt[2] - rr, pt[1] + rr, pt[2] + rr], [150, 190, 255, 26 + j * 16]); });
          dr.ellipse([e.x - 52, e.y - 52, e.x + 52, e.y + 52], [140, 185, 255, 70]);
          desenharMorcego(dr, e.x, e.y, 1.85, [245, 248, 255], sin(e.rot * 2));
          desenharMorcego(dr, e.x, e.y, 1.55, [35, 42, 68], sin(e.rot * 2));
          dr.ellipse([e.x - 7, e.y - 7, e.x + 7, e.y + 7], [255, 220, 90]);
        }
        else { ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot);
          dr.arc([-26, -26, 26, 26], -50, 230, bbBaseCor(g.cor, COLOR), 11); ctx.restore(); }
      } else if (e.tipo === "veiculo") {
        ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.ang);
        dr.polygon([[-95, 30], [-70, -18], [-30, -34], [35, -30], [85, -8], [98, 22], [60, 36], [-60, 36]],
          [24, 26, 38], [120, 130, 165], 3);
        dr.polygon([[-88, 28], [-108, -42], [-62, 6]], [24, 26, 38], [120, 130, 165], 3); // barbatana
        dr.polygon([[-88, 28], [-108, 66], [-62, 34]], [24, 26, 38], [120, 130, 165], 3);
        dr.polygon([[-28, -28], [30, -25], [52, -6], [-12, -4]], [255, 205, 70]); // vidro amarelo
        for (const wx of [-58, 58]) { dr.ellipse([wx - 17, 18, wx + 17, 52], [10, 10, 14], [150, 155, 175], 4);
          dr.ellipse([wx - 6, 29, wx + 6, 41], [190, 195, 210]); }
        dr.ellipse([88, -4, 104, 12], [255, 240, 170]); // farol
        ctx.restore();
      } else if (e.tipo === "morcegos") {
        for (let j = 0; j < 6; j++) {
          const a = E.f * 0.16 + j * PI / 3, rr = 62 + 22 * sin(E.f * 0.11 + j);
          desenharMorcego(dr, e.x + cos(a) * rr, e.y + sin(a) * rr * 0.8, 1.05,
            [245, 248, 255], sin(E.f * 0.7 + j * 1.7));
          desenharMorcego(dr, e.x + cos(a) * rr, e.y + sin(a) * rr * 0.8, 0.9,
            [35, 42, 68], sin(E.f * 0.7 + j * 1.7));
        }
      } else if (e.tipo === "construto") {
        const k = e.t / e.queda, col = bbBaseCor(g.cor, COLOR);
        const y = e.y - (1 - k) * 340, esc = 0.75 + 0.45 * k;
        ctx.save(); ctx.translate(e.x, y); ctx.scale(esc, esc);
        dr.rrect([-78, -70, 78, 46], 26, [...col, 185], [235, 255, 240], 4);
        for (let j = 0; j < 4; j++) dr.rrect([-72 + j * 38, 30, -42 + j * 38, 78], 12, [...col, 200], [235, 255, 240], 3);
        dr.rrect([-96, -6, -66, 52], 14, [...col, 200], [235, 255, 240], 3); // polegar
        ctx.restore();
      } else if (e.tipo === "banana") {
        const k = min(1, e.t / e.dur), h = 4 * k * (1 - k) * 150;
        ctx.save(); ctx.translate(e.x, e.y - h); ctx.rotate(e.rot);
        dr.arc([-34, -34, 34, 34], 20, 300, [255, 215, 60], 15);
        dr.arc([-34, -34, 34, 34], 20, 300, [240, 180, 40], 6);
        ctx.restore();
      } else if (e.tipo === "laco_enrolado" && e.alvo && !e.alvo.dead) {
        // corda dourada da mao ate o inimigo + voltas enroladas girando ao redor dele
        const alvo = e.alvo, enrolando = e.fase === "enrolando";
        const alfa = enrolando ? 255 : max(0, 255 - e.t * 28);
        if (alfa > 0) {
          const mx = (me.x + alvo.x) / 2, my = (me.y + alvo.y) / 2 + 46;  // corda com barriga
          dr.line([[me.x, me.y], [mx, my], [alvo.x, alvo.y]], [255, 200, 60, alfa], 8, "round");
          dr.line([[me.x, me.y], [mx, my], [alvo.x, alvo.y]], [255, 242, 180, alfa], 3, "round");
          for (let j = -1; j <= 1; j++) {
            ctx.save(); ctx.translate(alvo.x, alvo.y + j * alvo.r * 0.34);
            ctx.rotate(e.rot * 0.35 + j * 0.45); ctx.scale(1, 0.42);
            const rr = alvo.r + 12 + (enrolando ? 4 * sin(e.rot * 2 + j) : 0);
            dr.ellipse([-rr, -rr, rr, rr], null, [255, 205, 70, alfa], 10);
            dr.ellipse([-rr, -rr, rr, rr], null, [255, 244, 190, alfa], 4);
            ctx.restore();
          }
          if (enrolando) for (let j = 0; j < 4; j++) {
            const a = e.rot + j * PI / 2;
            dr.ellipse([alvo.x + cos(a) * (alvo.r + 16) - 6, alvo.y + sin(a) * (alvo.r + 16) * 0.7 - 6,
              alvo.x + cos(a) * (alvo.r + 16) + 6, alvo.y + sin(a) * (alvo.r + 16) * 0.7 + 6], [255, 240, 170]);
          }
        }
      }
    }
    // estrelinhas do atordoado
    if (camada === "top") for (const a of st.atordoados) {
      if (a.alvo.dead) continue;
      for (let j = 0; j < 3; j++) {
        const an = E.f * 0.14 + j * TAU / 3;
        const x = a.alvo.x + cos(an) * a.alvo.r * 0.75, y = a.alvo.y - a.alvo.r - 16 + sin(an) * 10;
        dr.polygon([[x, y - 11], [x + 4, y - 3], [x + 11, y - 3], [x + 5, y + 2], [x + 7, y + 10],
          [x, y + 5], [x - 7, y + 10], [x - 5, y + 2], [x - 11, y - 3], [x - 4, y - 3]], [255, 225, 110]);
      }
    }
  }

  // ---------- agarrar (roubo_especial e absorcao) ----------
  // Segura o inimigo principal colado ao lado; solta com arremesso opcional.
  function soltar(E, me, arremesso) {
    const st = estado(me), foe = st.agarrado;
    st.agarrado = null; st.agarrarAte = 0; st.absorcao = null;
    if (!foe || foe.dead) return;
    foe.held = false;
    if (arremesso && E.end_f === null) {
      const dir = foe.x < E.W / 2 ? -1 : 1; // arremessa na parede mais perto
      foe.vx = dir * (arremesso.velocidade ?? 34); foe.vy = arremesso.subida ?? -14;
      if (arremesso.dano) {
        const dd = E.damage(foe, arremesso.dano, foe.x, foe.y, COLOR, ["path", E.histOf(me), COLOR]);
        if (dd) E.float_text(foe, `-${round(dd)}`, bbBaseTint(cor, 0.45));
      }
      if (arremesso.texto) E.float_text(me, arremesso.texto, COLOR);
      E.shake = max(E.shake, 10); E.ev("punch", foe.x);
    }
  }
  // toque que acertou: dano + cura + agarra + guarda o especial roubado
  function aplicarToque(E, me, foe, golpe, mult) {
    const st = estado(me);
    const dd = E.damage(foe, (golpe.dano ?? 10) * mult, foe.x, foe.y, COLOR, ["path", E.histOf(me), COLOR]);
    if (dd) E.float_text(foe, `-${round(dd)}`, bbBaseTint(cor, 0.45));
    E.heal(me, (golpe.cura ?? golpe.dano ?? 10) * mult);
    posDano(E, me, foe, dd, golpe, null, true);
    E.burst(foe.x, foe.y, 24, COLOR, 4, 14, 18);
    E.rings.push([foe.x, foe.y, 20, 12, 14, bbBaseTint(cor, 0.5)]);
    E.shake = max(E.shake, 8); E.ev(golpe.som || "roubou", foe.x);
    // rouba o especial: uso unico, automatico apos "usarApos" s (dentro da
    // "validade"), com "fracaoDano" do dano original
    st.roubado = {
      golpe: bbBaseEspecialDe(foe),
      usarEm: E.f + round((golpe.usarApos ?? 2) * E.FPS),
      expiraEm: E.f + round((golpe.validade ?? 8) * E.FPS),
      fracao: golpe.fracaoDano ?? 0.7, texto: golpe.textoUso || "ESPECIAL ROUBADO!",
    };
    st.stats.toques++;
    E.float_text(me, golpe.textoRoubo || "ROUBOU O ESPECIAL!", COLOR);
    if ((golpe.agarrar ?? 0.8) > 0 && !foe.dead && E.end_f === null) {
      foe.held = true; st.agarrado = foe;
      st.agarrarAte = E.f + round((golpe.agarrar ?? 0.8) * E.FPS);
      st.soltarCom = { velocidade: golpe.soltarVelocidade ?? 22, subida: -8 };
    }
  }
  // absorcao: agarra drenando por "duracao" s e arremessa no fim.
  // Com tamanhoExtra: 0 na ULT ela nao cresce (so aura/brilho de ULT).
  function iniciarAbsorcao(E, me, golpe, mult) {
    const st = estado(me), foe = E.foe_of(me);
    const dur = golpe.duracao ?? 3;
    me.god = max(me.god, round(dur * E.FPS)); me.r = GOD_R;
    foe.held = true; st.agarrado = foe;
    st.agarrarAte = E.f + round(dur * E.FPS);
    st.absorcao = { golpe, mult, proxDreno: E.f + round(0.5 * E.FPS) };
    st.soltarCom = {
      dano: (golpe.arremessoDano ?? 10) * mult,
      velocidade: golpe.arremessoVelocidade ?? 34, subida: -14,
      texto: golpe.textoArremesso || "ARREMESSO!",
    };
    st.stats.absorcoes++;
    E.burst(me.x, me.y, 45, ultCol, 4, 16, 22);
    E.rings.push([me.x, me.y, me.r, 14, 20, ultCol]);
    E.shake = max(E.shake, 14); E.ev(golpe.som || "absorcao", me.x);
  }
  // executa um golpe de qualquer slot; mult = clone/furia do motor
  function executar(E, me, golpe, mult = 1, ox, oy, slot = "especial") {
    const pad = (normal, outro) => slot === "normal" ? normal : outro;
    ox = ox ?? me.x; oy = oy ?? me.y;
    const st = estado(me);
    if (golpe.carrega) { // aviso antes de sair (placas acendendo, etc.)
      st.agendados.push({ frame: E.f + round(golpe.carrega * E.FPS),
        golpe: { ...golpe, carrega: 0 }, mult, slot });
      E.rings.push([me.x, me.y, me.r + 26, -4, round(golpe.carrega * E.FPS), bbBaseCor(golpe.cor, COLOR)]);
      E.ev("charge", me.x);
      return;
    }
    switch (golpe.tipo) {
      case "tiro": case "perseguidor": {
        golpe = { dano: golpe.tipo === "perseguidor" ? 6 : 7, ...golpe };
        if (golpe.sequencia) { sequenciar(E, me, golpe, mult, ox, oy); E.ev(golpe.som || "repulsor", ox); break; }
        const qtd = golpe.quantidade ?? 1, abertura = golpe.abertura ?? 0.14;
        const base = mirar(E, me, ox, oy);
        for (let i = 0; i < qtd; i++) atirar(E, me, ox, oy, base + (i - (qtd - 1) / 2) * abertura, golpe, mult, i === qtd - 1 && qtd > 1);
        E.ev(golpe.som || "repulsor", ox);
        break;
      }
      case "rajada": {
        golpe = { dano: pad(4, 5), ...golpe };
        if (golpe.sequencia) { sequenciar(E, me, golpe, mult, ox, oy); E.ev(golpe.som || "repulsor", ox); break; }
        const qtd = golpe.quantidade ?? 5, abertura = golpe.abertura ?? 0.2;
        const base = mirar(E, me, ox, oy);
        for (let i = 0; i < qtd; i++) atirar(E, me, ox, oy, base + (i - (qtd - 1) / 2) * abertura, golpe, mult);
        E.burst(ox, oy, 16, COLOR, 3, 10, 14); E.ev(golpe.som || "repulsor", ox);
        break;
      }
      case "soco": {
        const ang = mirar(E, me, me.x, me.y);
        E.launch(me, ang, golpe.velocidade ?? 30);
        me.dash = max(me.dash, 16);
        st.socoAte = E.f + round((golpe.duracao ?? 0.55) * E.FPS);
        st.socoGolpe = golpe; st.socoMult = mult; st.socoAcertou = new Set();
        E.ev(golpe.som || "dash", me.x);
        break;
      }
      case "area": area(E, me, { dano: pad(8, 14), raio: pad(170, 210), ...golpe }, mult); break;
      case "lentidao": {
        if ((golpe.raio ?? 0) >= 120 || golpe.forma === "area") area(E, me, { dano: 6, ...golpe }, mult);
        else {
          const g = { dano: 4, lentidao: 1.6, cor: [140, 220, 255], tipoMarca: "teia", ...golpe, tipo: "tiro" };
          atirar(E, me, ox, oy, mirar(E, me, ox, oy), g, mult);
          E.ev(golpe.som || "web", ox);
        }
        break;
      }
      case "escudo": {
        me.shield = max(me.shield, golpe.golpes ?? pad(1, 3));
        me.shield_until = E.f + (golpe.duracao ?? pad(2, 8)) * E.FPS;
        E.burst(me.x, me.y, 20, [150, 230, 255], 3, 9, 18); E.ev(golpe.som || "nano", me.x);
        break;
      }
      case "cura": {
        const h = E.heal(me, (golpe.valor ?? golpe.dano ?? pad(5, 25)) * mult, true);
        if (h > 0) E.burst(me.x, me.y, 22, [120, 255, 150], 2, 8, 20);
        E.ev(golpe.som || "pu_cura", me.x);
        break;
      }
      case "aliado": invocar(E, me, { quantidade: pad(1, 2), vidaAliado: pad(30, 45), duracao: pad(6, 10), dano: pad(5, 6), ...golpe }, mult); break;
      case "roubo_especial": {
        // avanca voando no inimigo; o toque vale ao encostar (janela curta)
        const foe = E.foe_of(me);
        E.launch(me, atan2(foe.y - me.y, foe.x - me.x), golpe.velocidade ?? 36);
        me.dash = max(me.dash, 16);
        st.toqueAte = E.f + round((golpe.duracao ?? 0.6) * E.FPS);
        st.toqueGolpe = golpe; st.toqueMult = mult;
        E.ev(golpe.som || "dash", me.x);
        break;
      }
      case "absorcao": iniciarAbsorcao(E, me, golpe, mult); break;
      case "laco": {
        const g = { dano: 8, velocidade: 30, raio: 20, curva: 0.05, puxar: 26, desenho: "laco",
          cor: "#ffd75a", brilho: "#ffe98a", tipoMarca: "magia", ...golpe };
        atirar(E, me, ox, oy, mirar(E, me, ox, oy), g, mult);
        E.ev(golpe.som || "web", ox);
        break;
      }
      case "bumerangue": lancarBumerangue(E, me, { dano: 7, ...golpe }, mult, ox, oy); break;
      case "fumaca": iniciarFumaca(E, me, { dano: 14, duracao: 1.5, ...golpe }, mult); break;
      case "veiculo": lancarVeiculo(E, me, { dano: 25, ...golpe }, mult); break;
      case "construto": lancarConstruto(E, me, { dano: 16, ...golpe }, mult); break;
      case "armadilha_explosiva": lancarArmadilha(E, me, { dano: 14, ...golpe }, mult); break;
      case "anel": { // aura: anel em volta pulsando, sem atirar, imune a empurrao
        st.auraAte = E.f + round((golpe.duracao ?? 6) * E.FPS);
        st.auraGolpe = { dano: 8, raio: 310, intervalo: 1, empurrao: 18, ...golpe };
        st.auraMult = mult;
        st.auraProx = E.f + round(0.2 * E.FPS);
        E.burst(me.x, me.y, 50, bbBaseCor(golpe.cor, COLOR), 4, 16, 24);
        E.ev(golpe.som || "spell", me.x);
        break;
      }
      case "raio_continuo": {
        st.raio = { golpe: { danoPorSegundo: 10, duracao: 3, ...golpe }, mult,
          ang: mirar(E, me, me.x, me.y), ate: E.f + round((golpe.duracao ?? 3) * E.FPS),
          prox: E.f, fim: null };
        E.ev(golpe.som || "beam", me.x);
        break;
      }
      case "machadadas": {
        st.machado = { golpe: { dano: 12, quantidade: 3, intervalo: 0.75, ...golpe }, mult,
          restantes: golpe.quantidade ?? 3, indice: 0, prox: E.f + 8,
          carregado: false, absorveuRaio: false, swingAte: 0, swingAng: 0, swingLado: 1 };
        E.ev(golpe.som || "roar_s", me.x);
        break;
      }
      case "transformacao": { // so via ult_start
        me.god = round((golpe.duracao ?? 10) * E.FPS); me.r = GOD_R;
        st.efeitoProx = E.f + round((golpe.efeito?.intervalo ?? 1) * E.FPS);
        E.burst(me.x, me.y, 55, ultCol, 4, 17, 24);
        E.rings.push([me.x, me.y, GOD_R, 20, 24, ultCol]);
        E.shake = max(E.shake, 16); E.ev("god", me.x);
        break;
      }
    }
  }

  const C = {
    NAME: nome.toUpperCase(), SIZE: tamanho, COLOR, BODY: bbBaseShade(cor, 0.85),
    BOOM_COLS: [bbBaseTint(cor, 0.55), [255, 255, 255], bbBaseShade(cor, 0.6)],
    SHARDS: [cor, bbBaseShade(cor, 0.55), bbBaseTint(cor, 0.6), [255, 255, 255]],
    THEME: [COLOR, bbBaseShade(COLOR, 0.24), bbBaseShade(COLOR, 0.13), bbBaseShade(COLOR, 0.09)],
    FICHA: cfg.ficha || [
      `${normal.nome} · 2s`,
      `${especial.nome} · ${cdEspecial}s`,
      `Passiva: ${passivas.map(p => p.nome).join(" + ") || "—"}`,
      `ULT: ${ult.nome}`,
    ],
    ULT_NAME: ult.nome.toUpperCase(), ULT_COL: ultCol, GOD_R,
    __base: {
      id, nome, tamanho, cor, corSecundaria: sec, normal: normal.nome, especial: especial.nome, ult: ult.nome,
      passivas: passivas.map(p => p.nome),
      // descricoes completas: quem rouba/copia especial executa a de verdade
      normalGolpe: normal, especialGolpe: especial, ultGolpe: ult,
    },
    sprite(E, me, ang) { return spriteDe(ang, me.god > 0 ? GOD_R : me.base_r, me.god > 0); },
    setup(E, me) {
      me.st = {
        base: {
          proxEspecial: E.f + round((especial.atrasoInicial ?? max(2, cdEspecial - 2)) * E.FPS),
          socoAte: 0, socoGolpe: null, socoMult: 1, socoAcertou: new Set(),
          toqueAte: 0, toqueGolpe: null, toqueMult: 1,
          agarrado: null, agarrarAte: 0, absorcao: null, soltarCom: null, roubado: null,
          stats: { toques: 0, roubosUsados: 0, absorcoes: 0, corpo: 0, venenos: 0,
            bumerangueAcertos: 0, fumacaAcertos: 0, veiculoAcertos: 0, morcegosSoltos: 0,
            morcegosTicks: 0, construtoAcertos: 0, bananaAcertos: 0, cascaAcertos: 0,
            atordoamentos: 0, pulsosAnel: 0, raioTicks: 0, machadadas: 0, absorcoesEnergia: 0,
            esquivaPrimeira: 0 },
          ultAte: 0, efeitoProx: Infinity,
          escudoProx: E.f + 5 * E.FPS, escudoNivel: 0, fila: [],
          entidades: [], agendados: [], venenos: [], atordoados: [],
          fumaca: null, auraAte: 0, auraGolpe: null, auraMult: 1, auraProx: 0,
          raio: null, machado: null, primeiroUsado: false,
          furiaLimiarAtiva: false, cargaNivel: 0,
        },
      };
      // desenho/acerto dos tiros desta base (kind proprio, sem colidir)
      E.SHOT_KINDS[kindTiro] = {
        tick(E2, s) {
          if (s.base.golpe.desenho === "carta") s.base.rot += 0.35;
          if (s.base.golpe.desenho === "laco") {
            // mira no lutador principal (ajudante/clone nao rouba o laco),
            // antecipando o movimento dele: acerto confiavel
            const dono = s.base.dono, alvo = E2.foe_of(dono);
            if (alvo && !alvo.dead && alvo.hp > 0) {
              const sp = hypot(s.vx, s.vy) || 1;
              const dist = hypot(alvo.x - s.x, alvo.y - s.y);
              const t = dist / sp;
              const px = alvo.x + alvo.vx * t * 0.72, py = alvo.y + alvo.vy * t * 0.72;
              const quer = atan2(py - s.y, px - s.x), atual = atan2(s.vy, s.vx);
              const da = pmod(quer - atual + PI, TAU) - PI;
              const giro = clamp(da, -0.16, 0.16), na = atual + giro;
              s.vx = cos(na) * sp; s.vy = sin(na) * sp;
            }
          }
        },
        draw(E2, s, ctx, dr) {
          if (s.base.golpe.desenho !== "bala" && s.base.golpe.desenho !== "laco")
            s.trail.forEach(([tx, ty], j) => { const rr = s.r * (0.3 + j * 0.12); dr.ellipse([tx - rr, ty - rr, tx + rr, ty + rr], s.glow); });
          if (s.base.golpe.desenho === "bala") {
            // bala: tracante fino e luminoso na direcao do voo, nucleo branco
            const ang = atan2(s.vy, s.vx), ux = cos(ang), uy = sin(ang);
            dr.line([[s.x - ux * 92, s.y - uy * 92], [s.x + ux * 16, s.y + uy * 16]], [255, 150, 50, 110], 13, "round");
            dr.line([[s.x - ux * 78, s.y - uy * 78], [s.x + ux * 18, s.y + uy * 18]], [255, 205, 90], 7, "round");
            dr.line([[s.x - ux * 46, s.y - uy * 46], [s.x + ux * 20, s.y + uy * 20]], [255, 252, 235], 3.5, "round");
            dr.ellipse([s.x + ux * 14 - 7, s.y + uy * 14 - 7, s.x + ux * 14 + 7, s.y + uy * 14 + 7], [255, 255, 245]);
          } else if (s.base.golpe.desenho === "carta") {
            // carta branca girando, naipe de espadas na cor do brilho
            ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.base.rot || 0);
            const w = s.r * 1.25, h = s.r * 1.8, naipe = s.base.sorte ? [200, 140, 20] : bbBaseCor(s.base.golpe.cor, COLOR);
            dr.rrect([-w - 5, -h - 5, w + 5, h + 5], 8, [...s.glow, 90]);
            dr.rrect([-w, -h, w, h], 6, [255, 250, 252], s.glow, 3);
            dr.polygon([[0, -h * 0.55], [w * 0.45, 0], [-w * 0.45, 0]], naipe);
            dr.ellipse([-w * 0.5, -h * 0.15, 0, h * 0.25], naipe);
            dr.ellipse([0, -h * 0.15, w * 0.5, h * 0.25], naipe);
            dr.polygon([[-w * 0.16, h * 0.5], [w * 0.16, h * 0.5], [0, h * 0.1]], naipe);
            if (s.base.ultimo) dr.text(0, -h - 14, "A", 20, [255, 210, 80], "mm", 4, [10, 11, 18]);
            ctx.restore();
          } else if (s.base.golpe.desenho === "laco") {
            // corda dourada da mao dela ate o laco voando (leitura clara)
            const dono = s.base.dono;
            if (dono && !dono.dead) {
              const mx = (dono.x + s.x) / 2, my = (dono.y + s.y) / 2 + 34;
              dr.line([[dono.x, dono.y], [mx, my], [s.x, s.y]], [255, 200, 60, 190], 7, "round");
              dr.line([[dono.x, dono.y], [mx, my], [s.x, s.y]], [255, 242, 180, 220], 3, "round");
            }
            ctx.save(); ctx.translate(s.x, s.y); ctx.rotate((s.base.rot || 0) + E2.f * 0.3);
            dr.ellipse([-s.r - 8, -s.r - 8, s.r + 8, s.r + 8], null, [...s.glow, 90], 12);
            dr.ellipse([-s.r, -s.r, s.r, s.r], null, [255, 215, 90], 8);
            dr.ellipse([-s.r * 0.55, -s.r * 0.55, s.r * 0.55, s.r * 0.55], null, [255, 240, 170], 4);
            ctx.restore();
          } else paste_c(ctx, orb(s.r, s.col, s.glow), s.x, s.y);
        },
        hit(E2, s, u, dd) {
          const dono = s.base.dono, golpe = s.base.golpe;
          if (golpe.desenho === "bala") {  // impacto seco: faiscas pra tras
            const ang = atan2(s.vy, s.vx);
            for (let j = 0; j < 9; j++) {
              const a = ang + PI + E2.rng.uniform(-0.9, 0.9), v = E2.rng.uniform(6, 17);
              E2.parts.push([s.x, s.y, cos(a) * v, sin(a) * v, 11, j % 2 ? [255, 220, 130] : [255, 255, 245]]);
            }
            E2.rings.push([s.x, s.y, 8, 6, 7, [255, 205, 90]]);
          }
          if (u.main && dd) E2.float_text(u, `-${round(dd)}`, bbBaseTint(s.col, 0.3));
          posDano(E2, dono, u, dd, golpe, atan2(s.vy, s.vx));
          if (golpe.areaRaio) { // explosao ao acertar
            const raio = golpe.areaRaio;
            E2.rings.push([s.x, s.y, 18, raio / 8, 14, s.col]);
            E2.burst(s.x, s.y, 26, s.col, 4, 13, 18); E2.ev("explode", s.x);
            for (const o of E2.enemies(s.team)) {
              if (o === u || hypot(o.x - s.x, o.y - s.y) > raio + o.r * 0.5) continue;
              const d2 = E2.damage(o, (golpe.areaDano ?? golpe.dano ?? 7) * 0.7, o.x, o.y, s.col, ["path", s.path || [], COLOR]);
              if (o.main && d2) E2.float_text(o, `-${round(d2)}`, bbBaseTint(s.col, 0.3));
              posDano(E2, dono, o, d2, golpe, atan2(o.y - s.y, o.x - s.x));
            }
          }
        },
      };
    },
    basic(E, me, ox, oy, mult = 1) {
      const st = estado(me);
      if (st.agarrado || st.fumaca || st.raio || st.machado || E.f < st.auraAte) return;
      executar(E, me, normal, mult, ox, oy, "normal");
    },
    ult_start(E, me) {
      const st = estado(me);
      if (ult.tipo === "transformacao") executar(E, me, ult, 1, null, null, "ult");
      else {
        st.ultAte = E.f + round((ult.duracao ?? 3) * E.FPS);
        executar(E, me, ult, 1, null, null, "ult");
        if (ult.tipo !== "absorcao") { // absorcao ja faz o proprio efeito
          E.burst(me.x, me.y, 45, ultCol, 4, 16, 22);
          E.rings.push([me.x, me.y, me.r, 20, 22, ultCol]);
          E.shake = max(E.shake, 14);
        }
      }
    },
    ult_end(E, me) {
      const st = estado(me);
      if (st.absorcao) soltar(E, me, st.soltarCom); // garante o arremesso
      E.burst(me.x, me.y, 26, ultCol, 3, 10, 16);
    },
    ult_active(E, me) { const st = estado(me);
      return me.god > 0 || E.f < st.ultAte || st.fila.length > 0 || E.f < st.auraAte ||
        !!st.raio || !!st.machado ||
        st.entidades.some(e => e.tipo === "veiculo" || e.tipo === "morcegos"); },
    busy(E, me) { const st = estado(me); return E.f < st.socoAte - 6 || !!st.agarrado || !!st.fumaca; },
    oculto(E, me) { return !!estado(me).fumaca; },
    dodge(E, me) {
      if (estado(me).fumaca) return true;
      const p = passivas.find(p => p.tipo === "desvio");
      if (!p || E.rng.random() >= (p.chance ?? 0.15)) return false;
      E.burst(me.x, me.y, 18, COLOR, 3, 10, 14); E.ev("sense", me.x);
      return true;
    },
    damage_out(E, me, dmg) {
      let mult = 1;
      if (me.god > 0 && ult.tipo === "transformacao") mult *= 1 + (ult.danoExtra ?? 0.5);
      for (const p of passivas) {
        if (p.tipo === "furia") mult *= 1 + (p.extra ?? 0.5) * (1 - max(0, me.hp) / me.maxhp);
        if (p.tipo === "carga_tempo")
          mult *= 1 + min(p.maximo ?? 0.3, floor(E.f / ((p.aCada ?? 10) * E.FPS)) * (p.extra ?? 0.1));
        if (p.tipo === "furia_limiar" && me.hp < (p.limiar ?? 0.5) * me.maxhp)
          mult *= 1 + (p.extra ?? 0.25);
        if (p.tipo === "roubo_de_vida" && dmg > 0 && me.hp > 0) E.heal(me, dmg * mult * (p.fracao ?? 0.15));
        if (p.tipo === "carga_ult" && dmg > 0 && !me.god && E.end_f === null) me.ult = min(100, me.ult + dmg * (p.bonus ?? 0.12));
      }
      return dmg * mult;
    },
    damage_in(E, me, dmg) {
      const st = estado(me);
      if (st.fumaca) return 0;
      const pPrim = passivas.find(p => p.tipo === "esquiva_primeira");
      if (pPrim && !st.primeiroUsado && dmg >= (pPrim.limiar ?? 4) && E.end_f === null) {
        st.primeiroUsado = true; st.stats.esquivaPrimeira++;
        E.burst(me.x, me.y, 26, COLOR, 3, 11, 16);
        E.rings.push([me.x, me.y, me.r + 18, 10, 14, COLOR]);
        E.ev("sense", me.x);
        return 0;
      }
      let f = 1;
      for (const p of passivas) if (p.tipo === "resistencia") f *= 1 - (p.reducao ?? 0.1);
      if (me.god > 0 && ult.tipo === "transformacao" && ult.resistencia) f *= 1 - ult.resistencia;
      return dmg * f;
    },
    contact(E, me, foe, nx, ny, mx, my) {
      const st = estado(me);
      if (E.f < st.socoAte && !st.socoAcertou.has(foe)) {
        st.socoAcertou.add(foe);
        const g = st.socoGolpe;
        if (!E.try_dodge(foe, "base_soco")) {
          const dd = E.damage(foe, (g.dano ?? 12) * st.socoMult, mx, my, COLOR, ["path", E.histOf(me), COLOR]);
          if (dd) E.float_text(foe, `-${round(dd)}`, bbBaseTint(cor, 0.45));
          posDano(E, me, foe, dd, { empurrao: 16, ...g }, atan2(ny, nx), true);
          E.rings.push([mx, my, 20, 12, 14, bbBaseTint(cor, 0.5)]);
          E.shake = max(E.shake, 8); E.ev("punch", mx);
        }
        return;
      }
      // contato comum: soco leve igual ao resto do elenco
      if (me.hitcd) return; me.hitcd = 15;
      const dd = E.damage(foe, cfg.socoContato ?? 4, mx, my, COLOR, ["path", E.histOf(me), COLOR]);
      if (dd) E.float_text(foe, `-${round(dd)}`, bbBaseTint(cor, 0.45));
      posDano(E, me, foe, dd, {}, null, true);
      E.ev("punch", mx);
    },
    update(E, me) {
      const st = estado(me), f = E.f;
      // golpes agendados (carrega) e entidades proprias
      for (const ag of st.agendados.slice())
        if (f >= ag.frame && E.end_f === null && !me.dead) {
          st.agendados.splice(st.agendados.indexOf(ag), 1);
          if (!me.frozen && !st.fumaca) executar(E, me, ag.golpe, ag.mult, null, null, ag.slot);
        }
      if (E.end_f === null && !me.dead) tickEntidades(E, me);
      // fumaca: sai atras do inimigo batendo
      if (st.fumaca && f >= st.fumaca.ate) sairDaFumaca(E, me);
      // anel/aura pulsante: dano + empurrao em area, imune a empurrao
      if (f < st.auraAte && E.end_f === null && !me.dead) {
        const g = st.auraGolpe;
        const spA = hypot(me.vx, me.vy), capA = E.MAX_SPEED * 0.78;
        if (spA > capA && !me.boost) { me.vx *= capA / spA; me.vy *= capA / spA; }
        if (f % 3 === 0) E.parts.push([me.x + E.rng.uniform(-me.r, me.r), me.y + E.rng.uniform(-me.r, me.r) * 0.7,
          0, -2.4, 14, bbBaseCor(g.cor, COLOR)]);
        if (f >= st.auraProx && !me.frozen) {
          st.auraProx = f + round((g.intervalo ?? 1) * E.FPS);
          st.stats.pulsosAnel++;
          E.rings.push([me.x, me.y, me.r + 30, (g.raio ?? 310) / 11, 18, bbBaseCor(g.cor, COLOR)]);
          E.ev("zap", me.x);
          for (const u of E.enemies(me.team)) {
            if (hypot(u.x - me.x, u.y - me.y) > (g.raio ?? 310) + u.r * 0.5) continue;
            causar(E, me, u, (g.dano ?? 8) * st.auraMult, g, atan2(u.y - me.y, u.x - me.x));
          }
        }
      }
      // raio continuo mirado (gira devagar atras do inimigo)
      if (st.raio) {
        const r_ = st.raio, foe = E.foe_of(me);
        if (f >= r_.ate || me.frozen || me.dead || E.end_f !== null || !foe || foe.dead) st.raio = null;
        else {
          const quer = atan2(foe.y - me.y, foe.x - me.x);
          const da = pmod(quer - r_.ang + PI, TAU) - PI;
          r_.ang += clamp(da, -0.045, 0.045);
          r_.fim = E.ray_end(me.x, me.y, r_.ang, me.team);
          if (f >= r_.prox) {
            r_.prox = f + round(0.25 * E.FPS);
            for (const u of E.enemies(me.team)) {
              if (E.seg_dist(u.x, u.y, [me.x, me.y], r_.fim) > u.r + 26) continue;
              if (causar(E, me, u, (r_.golpe.danoPorSegundo ?? 10) * 0.25 * r_.mult,
                r_.golpe, r_.ang, false, false)) st.stats.raioTicks++;
            }
          }
          if (f % 2 === 0) E.burst(r_.fim[0], r_.fim[1], 3, bbBaseCor(r_.golpe.cor, COLOR), 3, 9, 10);
        }
      }
      // machadadas em arco + absorver energia (projetil ou raio continuo)
      if (st.machado) {
        const m = st.machado, g = m.golpe, foe = E.foe_of(me);
        if (me.dead || E.end_f !== null || !foe || foe.dead) st.machado = null;
        else {
          for (const s_ of E.shots.slice())
            if (E.groupOf(s_.team) !== E.groupOf(me.team) &&
                hypot(s_.x - me.x, s_.y - me.y) < me.r + 95) {
              E.shots.splice(E.shots.indexOf(s_), 1);
              if (!m.carregado) { m.carregado = true; st.stats.absorcoesEnergia++;
                E.burst(me.x, me.y, 30, [255, 190, 90], 3, 12, 18); E.ev("charge", me.x); }
            }
          const foeBase = foe.st && foe.st.base;
          if (!m.absorveuRaio && foeBase && foeBase.raio) {
            m.absorveuRaio = true; m.carregado = true; st.stats.absorcoesEnergia++;
            E.burst(me.x, me.y, 34, [120, 220, 255], 3, 12, 18); E.ev("charge", me.x);
          }
          if (f >= m.prox && !me.frozen && !me.held) {
            m.indice++; m.restantes--;
            m.prox = f + round((g.intervalo ?? 0.75) * E.FPS);
            m.swingAte = f + 13; m.swingLado = m.indice % 2 ? 1 : -1;
            m.swingAng = atan2(foe.y - me.y, foe.x - me.x);
            const ultima = m.restantes <= 0;
            const dano = (g.dano ?? 12) * m.mult * (m.carregado ? 2 : 1);
            m.carregado = false;
            st.stats.machadadas++;
            E.ev("slash", me.x); E.shake = max(E.shake, ultima ? 18 : 11);
            for (const u of E.enemies(me.team)) {
              const d = hypot(u.x - me.x, u.y - me.y);
              const da = abs(pmod(atan2(u.y - me.y, u.x - me.x) - m.swingAng + PI, TAU) - PI);
              if (d > (g.raio ?? 300) + u.r * 0.5 || da > 1.15) continue;
              causar(E, me, u, dano, g, atan2(u.y - me.y, u.x - me.x), true);
              if (ultima && u.main) atordoar(E, me, u, g.ultimoAtordoa ?? 1);
            }
            if (ultima) { E.add_crater(me.x + cos(m.swingAng) * 130, me.y + sin(m.swingAng) * 130, 64);
              st.machado = null; }
          }
        }
      }
      // passivas de estado: furia_limiar (bate no peito) e carga_tempo (nivel)
      for (const p of passivas) {
        if (p.tipo === "furia_limiar" && E.end_f === null && !me.dead) {
          const ativa = me.hp > 0 && me.hp < (p.limiar ?? 0.5) * me.maxhp;
          if (ativa && !st.furiaLimiarAtiva) {
            st.furiaLimiarAtiva = true;
            E.burst(me.x, me.y, 40, COLOR, 4, 15, 20);
            E.rings.push([me.x, me.y, me.r, 16, 18, COLOR]); E.ev("roar_s", me.x);
          }
          if (ativa && !me.frozen && !me.held) {
            const sp = hypot(me.vx, me.vy), alvo = E.BASE_SPEED * (1 + (p.velocidade ?? 0.25));
            if (sp > 1 && sp < alvo) { me.vx *= alvo / sp; me.vy *= alvo / sp; }
          }
        }
        if (p.tipo === "carga_tempo" && E.end_f === null && !me.dead) {
          const nivel = min(floor((p.maximo ?? 0.3) / (p.extra ?? 0.1)),
            floor(f / ((p.aCada ?? 10) * E.FPS)));
          if (nivel > st.cargaNivel) {
            st.cargaNivel = nivel;
            E.burst(me.x, me.y, 30, COLOR, 3, 12, 18);
            E.rings.push([me.x, me.y, me.r + 16, 12, 16, COLOR]); E.ev("charge", me.x);
          }
        }
      }
      // agarrando alguem (toque ou absorcao): mantem colado, drena, solta
      if (st.agarrado) {
        const foe = st.agarrado;
        if (foe.dead || me.dead || E.end_f !== null) soltar(E, me, null);
        else {
          foe.held = true;
          foe.x = clamp(me.x + me.r + foe.r * 0.55, E.AX0 + foe.r, E.AX1 - foe.r);
          foe.y = clamp(me.y, E.AY0 + foe.r, E.AY1 - foe.r);
          foe.vx = foe.vy = 0;
          if (st.absorcao && f >= st.absorcao.proxDreno) {
            st.absorcao.proxDreno = f + round(0.5 * E.FPS);
            const g = st.absorcao.golpe, tick = (g.drenoPorSegundo ?? 4) / 2 * st.absorcao.mult;
            const dd = E.damage(foe, tick, foe.x, foe.y, COLOR, ["path", E.histOf(me), COLOR]);
            E.heal(me, tick);
            if (dd) E.float_text(foe, `-${round(dd)}`, bbBaseTint(cor, 0.45));
            E.burst(foe.x, foe.y, 10, ultCol, 2, 8, 14);
          }
          if (f >= st.agarrarAte) soltar(E, me, st.soltarCom);
        }
      }
      // toque em andamento: vale ao encostar no inimigo principal
      if (f < st.toqueAte && E.end_f === null && !me.dead && !st.agarrado) {
        const foe = E.foe_of(me);
        if (f % 2 === 0) E.parts.push([me.x + E.rng.uniform(-me.r, me.r) * 0.6, me.y + E.rng.uniform(-me.r, me.r) * 0.6, -me.vx * 0.15, -me.vy * 0.15, 12, COLOR]);
        if (!foe.dead && !foe.held && hypot(foe.x - me.x, foe.y - me.y) <= me.r + foe.r + (st.toqueGolpe.alcance ?? 10)) {
          st.toqueAte = 0;
          if (!E.try_dodge(foe, "base_toque")) aplicarToque(E, me, foe, st.toqueGolpe, st.toqueMult);
        }
      }
      // especial roubado: uso unico automatico, expira se passar da validade
      if (st.roubado && E.end_f === null && !me.dead) {
        if (f > st.roubado.expiraEm) st.roubado = null;
        else if (f >= st.roubado.usarEm && !me.frozen && !me.held && !st.agarrado) {
          const r = st.roubado; st.roubado = null; st.stats.roubosUsados++;
          E.float_text(me, r.texto, COLOR); E.ev("roubou", me.x);
          executar(E, me, bbBaseGolpe(r.golpe, "especial"), r.fracao, null, null, "especial");
        }
      }
      // tiros em sequencia (um por um, mirando de novo a cada tiro)
      while (st.fila.length && f >= st.fila[0].frame && E.end_f === null && !me.dead) {
        const item = st.fila.shift();
        if (!me.frozen && !me.held) atirar(E, me, me.x, me.y, mirar(E, me, me.x, me.y), item.golpe, item.mult, item.ultimo);
      }
      // passiva "velocidade": mantem o passo um pouco acima do padrao
      const pVel = passivas.find(p => p.tipo === "velocidade");
      if (pVel && !me.frozen && !me.held && !me.dead && E.end_f === null) {
        const sp = hypot(me.vx, me.vy), alvo = E.BASE_SPEED * (1 + (pVel.extra ?? 0.08));
        if (sp > 1 && sp < alvo) { me.vx *= alvo / sp; me.vy *= alvo / sp; }
      }
      // especial no cooldown
      if (f >= st.proxEspecial && E.end_f === null && !me.dead) {
        if (me.frozen || me.held || st.agarrado || st.fumaca || st.raio || st.machado || f < st.auraAte)
          st.proxEspecial = f + 15;
        else { executar(E, me, especial, 1, null, null, "especial"); st.proxEspecial = f + round(cdEspecial * E.FPS); }
      }
      // soco em andamento: acerta quem encostar (inclusive ajudantes)
      if (f < st.socoAte && E.end_f === null) {
        if (f % 2 === 0) E.parts.push([me.x + E.rng.uniform(-me.r, me.r) * 0.6, me.y + E.rng.uniform(-me.r, me.r) * 0.6, -me.vx * 0.15, -me.vy * 0.15, 12, COLOR]);
        for (const u of E.enemies(me.team)) {
          if (st.socoAcertou.has(u) || hypot(u.x - me.x, u.y - me.y) > me.r + u.r + 8) continue;
          st.socoAcertou.add(u);
          if (u.main && E.try_dodge(u, "base_soco")) continue;
          const g = st.socoGolpe;
          const dd = E.damage(u, (g.dano ?? 12) * st.socoMult, u.x, u.y, COLOR, ["path", E.histOf(me), COLOR]);
          if (u.main && dd) E.float_text(u, `-${round(dd)}`, bbBaseTint(cor, 0.45));
          posDano(E, me, u, dd, { empurrao: 16, ...g }, atan2(u.y - me.y, u.x - me.x), true);
          E.rings.push([u.x, u.y, 20, 12, 14, bbBaseTint(cor, 0.5)]);
          E.shake = max(E.shake, 8); E.ev("punch", u.x);
        }
      }
      // efeito periodico da transformacao
      if (me.god > 0 && ult.tipo === "transformacao" && ult.efeito && f >= st.efeitoProx && E.end_f === null && !me.frozen) {
        const ef = bbBaseGolpe(ult.efeito, "ult.efeito");
        executar(E, me, ef, 1, null, null, "ult");
        st.efeitoProx = f + round((ult.efeito.intervalo ?? 1) * E.FPS);
      }
      if (me.god > 0 && f % 3 === 0) E.parts.push([me.x + E.rng.uniform(-me.r, me.r), me.y + E.rng.uniform(-me.r, me.r) * 0.7, 0, -2.4, 14, ultCol]);
      // passivas continuas
      for (const p of passivas) {
        if (p.tipo === "regeneracao" && me.hp > 0 && E.end_f === null) {
          me.hp = min(me.maxhp, me.hp + (p.porSegundo ?? 0.8) / E.FPS);
          if (f % 24 === 0 && me.hp < me.maxhp) E.parts.push([me.x + E.rng.uniform(-me.r * 0.6, me.r * 0.6), me.y + me.r * 0.4, 0, -2.2, 14, [120, 255, 150]]);
        }
        if (p.tipo === "escudo_periodico" && E.end_f === null && !me.dead) {
          if (p.aCadaVida) {
            const nivel = floor((1 - max(0, me.hp) / me.maxhp) / p.aCadaVida);
            if (nivel > st.escudoNivel) {
              st.escudoNivel = nivel;
              me.shield = max(me.shield, p.golpes ?? 2);
              me.shield_until = f + (p.duracao ?? 4) * E.FPS;
              E.burst(me.x, me.y, 18, [150, 230, 255], 3, 9, 16); E.ev("nano", me.x);
            }
          } else if (f >= st.escudoProx) {
            st.escudoProx = f + round((p.intervalo ?? 10) * E.FPS);
            me.shield = max(me.shield, p.golpes ?? 2);
            me.shield_until = f + (p.duracao ?? 5) * E.FPS;
            E.burst(me.x, me.y, 18, [150, 230, 255], 3, 9, 16); E.ev("nano", me.x);
          }
        }
      }
    },
    aura(E, me, ctx, dr, bx, by) {
      const st = estado(me);
      if (st && E.f < st.auraAte) { // anel gigante transparente em volta (simbolo)
        const g = st.auraGolpe, col = bbBaseCor(g.cor, COLOR);
        const rr = me.r + 58 + 6 * sin(E.f * 0.18);
        dr.ellipse([bx - rr, by - rr, bx + rr, by + rr], null, [...col, 205], 17);
        dr.ellipse([bx - rr, by - rr, bx + rr, by + rr], null, [240, 255, 245, 150], 5);
        for (const sy of [-1, 1])
          dr.rect([bx - rr, by + sy * (rr + 22) - 13, bx + rr, by + sy * (rr + 22) + 13], [...col, 190]);
      }
      if (me.god > 0) godAuraDraw(ctx, bx, by, GOD_R, ultCol);
    },
    draw_under(E, me, ctx, dr) {
      const st = estado(me);
      if (!st || me.dead) return;
      desenharEntidades(E, me, ctx, dr, "under");
      if (st.raio && st.raio.fim) {
        const col = bbBaseCor(st.raio.golpe.cor, COLOR);
        const boca = [me.x + cos(st.raio.ang) * me.r * 0.75, me.y + sin(st.raio.ang) * me.r * 0.75];
        const wdt = 30 + 7 * sin(E.f * 0.9);
        dr.line([boca, st.raio.fim], [...col, 130], wdt + 26);
        dr.line([boca, st.raio.fim], col, wdt);
        dr.line([boca, st.raio.fim], [245, 252, 255], max(5, wdt / 2.6));
        dr.ellipse([boca[0] - 22, boca[1] - 22, boca[0] + 22, boca[1] + 22], [245, 252, 255]);
      }
      // placas/detalhe acendendo com a carga (passiva carga_tempo ou aviso)
      const pCarga = passivas.find(p => p.tipo === "carga_tempo");
      if (pCarga && st.cargaNivel > 0) {
        const foe = E.foe_of(me), tras = atan2(foe.y - me.y, foe.x - me.x) + PI;
        for (const off of [-0.7, -0.35, 0, 0.35, 0.7]) {
          const a = tras + off, x = bx0(me, a), y = by0(me, a);
          dr.ellipse([x - 13, y - 13, x + 13, y + 13], [...COLOR, 70 + st.cargaNivel * 55]);
        }
      }
      function bx0(m, a) { return m.x + cos(a) * (m.r + 12); }
      function by0(m, a) { return m.y + sin(a) * (m.r + 12); }
    },
    draw_top(E, me, ctx, dr) {
      const st = estado(me);
      if (!st) return;
      desenharEntidades(E, me, ctx, dr, "top");
      if (st.machado) { // machado ao lado, girando no golpe
        const m = st.machado, foe = E.foe_of(me);
        const baseAng = E.f < m.swingAte ? m.swingAng : atan2(foe.y - me.y, foe.x - me.x);
        const giro = E.f < m.swingAte
          ? m.swingLado * (1.15 - 2.3 * (1 - (m.swingAte - E.f) / 13)) : 0.85;
        const a = baseAng + giro;
        const hx = me.x + cos(a) * (me.r + 62), hy = me.y + sin(a) * (me.r + 62);
        ctx.save(); ctx.translate(hx, hy); ctx.rotate(a + PI / 2);
        dr.line([[0, 74], [0, -66]], [120, 82, 48], 15, "round");
        dr.polygon([[0, -72], [74, -96], [88, -34], [34, -6], [0, -16]],
          m.carregado ? [255, 220, 120] : [185, 195, 210], [70, 78, 92], 4);
        dr.polygon([[0, -72], [40, -84], [46, -38], [10, -18]], [235, 242, 250]);
        ctx.restore();
        if (m.carregado) dr.ellipse([hx - 34, hy - 34, hx + 34, hy + 34], null, [255, 210, 90], 5);
      }
    },
    overlay(E, me, ctx, dr, bx, by) {
      const st = estado(me);
      if (st && st.fumaca) { // nuvem de fumaca onde ele sumiu
        for (let j = 0; j < 9; j++) {
          const a = j * TAU / 9 + E.f * 0.03, rr = me.r * (0.45 + 0.16 * sin(E.f * 0.2 + j));
          const x = bx + cos(a) * rr * 0.8, y = by + sin(a) * rr * 0.8, r2 = me.r * 0.52;
          dr.ellipse([x - r2, y - r2, x + r2, y + r2], [105, 110, 132, 165]);
        }
        dr.ellipse([bx - me.r * 0.7, by - me.r * 0.7, bx + me.r * 0.7, by + me.r * 0.7], [80, 85, 108, 150]);
      }
      if (me.god <= 0) return;
      for (let k = 0; k < 6; k++) {
        const an = E.f * 0.11 + k * PI / 3, rx = bx + cos(an) * (GOD_R + 24), ry = by + sin(an) * (GOD_R + 24);
        dr.line([[rx, ry], [rx + cos(an + 1.5) * 18, ry + sin(an + 1.5) * 18]], ultCol, 5);
      }
    },
    celebrate(E, me, ph) {
      if (ph % 12 === 4 && ph <= 110) for (let i = 0; i < 24; i++)
        E.parts.push([E.rng.uniform(150, E.W - 150), E.AY1 - 40, E.rng.uniform(-2, 2), E.rng.uniform(-14, -6), 34, E.rng.choice(C.BOOM_COLS)]);
    },
    draw_win: raysWin(COLOR),
    end(E, me) {
      const st = estado(me);
      soltar(E, me, null);
      st.socoAte = 0; st.toqueAte = 0; st.roubado = null; st.efeitoProx = Infinity; st.fila = [];
      st.entidades = []; st.agendados = []; st.venenos = []; st.atordoados = [];
      st.fumaca = null; st.raio = null; st.machado = null; st.auraAte = 0;
      me.nomove = me.nocollide = false;
    },
  };
  return C;
}

// Registra no elenco jogavel (seletores dos dois lados). Nao sobrescreve
// personagem existente sem { substituir: true } na descricao.
function registrarPersonagem(cfg) {
  const C = criarPersonagem(cfg);
  const id = C.__base.id;
  if (CHARS[id] && !cfg.substituir) bbBaseErro(`ja existe um personagem com id "${id}". Escolha outro id ou passe substituir: true.`);
  CHARS[id] = C;
  window.BB_EXTRAS = window.BB_EXTRAS || [];
  if (!window.BB_EXTRAS.includes(id)) window.BB_EXTRAS.push(id);
  return C;
}
window.BBBase = { criarPersonagem, registrarPersonagem, ESPECIAIS_ROUBAVEIS: BB_ESPECIAIS_ROUBAVEIS };
