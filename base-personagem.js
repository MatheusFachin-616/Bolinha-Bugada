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
// especial do inimigo para usar uma vez) e "absorcao" (agarra drenando vida
// e arremessa no fim). Passivas: "regeneracao", "furia",
// "escudo_periodico", "desvio", "resistencia", "roubo_de_vida", "carga_ult",
// "sorte" (chance de tiro critico dourado), "velocidade" (anda mais rapido)
// e "dreno_contato" (cura um valor fixo a cada golpe corpo a corpo).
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
//        curtos; iris na cor de rosto.corOlhos)
// boca:  sorriso | sorriso_lado | reta | dentes | aberta | presas | batom
// detalhe (na cor secundaria): nenhum | cabelo | cabelo_longo (volumoso,
//        descendo dos lados) | faixa | mascara | capuz | chifres | orelhas |
//        antenas | estrela | espinhos
// detalhe2 + corDetalhe2: segunda peca por cima (cabelo_espetado |
//        faixa_mecha: faixa na corDetalhe2 com mecha branca no meio)
// Tambem aceita rosto como funcao (d, P, q, cores) para desenho livre.
function bbBaseFace(rosto, cor, sec) {
  const det = sec || bbBaseDetail(cor);
  const det2 = rosto.corDetalhe2 ? bbBaseCor(rosto.corDetalhe2, det) : det;
  const olhos = bbBaseNorm(rosto.olhos || "bravos"), boca = bbBaseNorm(rosto.boca || "sorriso");
  const detalhe = bbBaseNorm(rosto.detalhe || "nenhum");
  const detalhe2 = bbBaseNorm(rosto.detalhe2 || "nenhum");
  const escuro = [22, 24, 34];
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
    } else if (detalhe === "estrela") {
      const pts = []; for (let k = 0; k < 10; k++) { const a = -PI / 2 + k * PI / 5, rr = k % 2 ? 8 : 19; pts.push(P(cos(a) * rr, -40 + sin(a) * rr)); }
      d.polygon(pts, det, bbBaseShade(det, 0.7), 1);
    }
    if (detalhe2 === "cabelo_espetado") {
      d.polygon([P(-50, -34), P(-46, -52), P(-30, -42), P(-20, -56), P(-6, -44), P(6, -58), P(18, -44), P(32, -54), P(42, -42), P(50, -50), P(50, -34)], det2);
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
      } else if (olhos === "redondos") {
        d.ellipse(b(sx * 22 - 12, -26, sx * 22 + 12, 4), [255, 255, 255]);
        d.ellipse(b(sx * 22 - 5.5, -16, sx * 22 + 5.5, -4), escuro);
        d.ellipse(b(sx * 22 - 2, -14, sx * 22 + 2, -9), [255, 255, 255]);
      } else { // bravos (padrao do elenco)
        d.polygon([P(sx * 36, -32), P(sx * 8, -20), P(sx * 8, -13), P(sx * 34, -19)], escuro);
        d.ellipse(b(sx * 22 - 10, -18, sx * 22 + 10, 2), [255, 255, 255]);
        d.ellipse(b(sx * 22 - 4.5, -12, sx * 22 + 4.5, -2), escuro);
      }
    }
    // boca
    if (boca === "batom") d.arc(b(-16, 14, 16, 38), 20, 160, [185, 40, 70], Lq(q, 4));
    else if (boca === "sorriso_lado") d.line([P(-13, 24), P(4, 29), P(15, 21)], [120, 70, 45], Lq(q, 4));
    else if (boca === "reta") d.line([P(-14, 26), P(14, 26)], escuro, Lq(q, 5));
    else if (boca === "aberta") { d.ellipse(b(-17, 12, 17, 42), [90, 20, 25]); d.ellipse(b(-10, 28, 10, 40), [200, 80, 90]); }
    else if (boca === "dentes" || boca === "presas") {
      d.rrect(b(-28, 14, 28, 40), Lq(q, 8), [80, 18, 28]);
      for (let i = 0; i < 5; i++) { const x = -24 + i * 12; d.polygon([P(x, 15), P(x + 10, 15), P(x + 5, boca === "presas" ? 34 : 27)], [250, 250, 245]); }
      if (boca === "dentes") for (let i = 0; i < 4; i++) { const x = -18 + i * 12; d.polygon([P(x, 39), P(x + 10, 39), P(x + 5, 29)], [250, 250, 245]); }
    } else d.arc(b(-20, 6, 20, 38), 20, 160, escuro, Lq(q, 5)); // sorriso
  };
  let behind = null;
  if (detalhe === "chifres") behind = (d, P) => {
    for (const sx of [-1, 1]) d.polygon([P(sx * 24, -42), P(sx * 50, -104), P(sx * 60, -106), P(sx * 44, -36)], det, bbBaseShade(det, 0.7), 1);
  };
  else if (detalhe === "orelhas") behind = (d, P) => {
    for (const sx of [-1, 1]) {
      d.polygon([P(sx * 30, -34), P(sx * 52, -92), P(sx * 64, -88), P(sx * 54, -24)], det, bbBaseShade(det, 0.7), 1);
      d.polygon([P(sx * 40, -38), P(sx * 52, -76), P(sx * 58, -74), P(sx * 50, -32)], bbBaseTint(det, 0.35));
    }
  };
  else if (detalhe === "antenas") behind = (d, P, q) => {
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
    if (!dd || !alvo || alvo.dead) return;
    if (golpe.roubo) E.heal(me, dd * golpe.roubo);
    if (corpo) { const stc = estado(me); if (stc && stc.stats) stc.stats.corpo++; for (const p of passivas) if (p.tipo === "dreno_contato") E.heal(me, p.valor ?? 1); }
    if (golpe.lentidao && alvo.main) alvo.slow = max(alvo.slow, golpe.lentidao * E.FPS);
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
      dmg: dano, r, trail: [],
      home: golpe.tipo === "perseguidor" ? (golpe.curva ?? 0.09) : 0,
      kind: kindTiro, tipo: golpe.tipoMarca || (golpe.tipo === "perseguidor" ? "magia" : "tiro"),
      base: { golpe: gFinal, dono: me, sorte, ultimo, rot: E.rng.uniform(0, 6.28) },
    });
    if (sorte) E.ev("sorte", ox);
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
          stats: { toques: 0, roubosUsados: 0, absorcoes: 0, corpo: 0 },
          ultAte: 0, efeitoProx: Infinity,
          escudoProx: E.f + 5 * E.FPS, escudoNivel: 0, fila: [],
        },
      };
      // desenho/acerto dos tiros desta base (kind proprio, sem colidir)
      E.SHOT_KINDS[kindTiro] = {
        tick(E2, s) { if (s.base.golpe.desenho === "carta") s.base.rot += 0.35; },
        draw(E2, s, ctx, dr) {
          s.trail.forEach(([tx, ty], j) => { const rr = s.r * (0.3 + j * 0.12); dr.ellipse([tx - rr, ty - rr, tx + rr, ty + rr], s.glow); });
          if (s.base.golpe.desenho === "carta") {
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
          } else paste_c(ctx, orb(s.r, s.col, s.glow), s.x, s.y);
        },
        hit(E2, s, u, dd) {
          const dono = s.base.dono, golpe = s.base.golpe;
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
      if (estado(me).agarrado) return; // agarrando: sem golpe normal no meio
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
    ult_active(E, me) { return me.god > 0 || E.f < estado(me).ultAte || estado(me).fila.length > 0; },
    busy(E, me) { const st = estado(me); return E.f < st.socoAte - 6 || !!st.agarrado; },
    dodge(E, me) {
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
        if (p.tipo === "roubo_de_vida" && dmg > 0 && me.hp > 0) E.heal(me, dmg * mult * (p.fracao ?? 0.15));
        if (p.tipo === "carga_ult" && dmg > 0 && !me.god && E.end_f === null) me.ult = min(100, me.ult + dmg * (p.bonus ?? 0.12));
      }
      return dmg * mult;
    },
    damage_in(E, me, dmg) {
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
        if (me.frozen || me.held || st.agarrado) st.proxEspecial = f + 15;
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
    aura(E, me, ctx, dr, bx, by) { if (me.god > 0) godAuraDraw(ctx, bx, by, GOD_R, ultCol); },
    overlay(E, me, ctx, dr, bx, by) {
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
