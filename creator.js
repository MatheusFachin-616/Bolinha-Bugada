// ===== criador de personagens: mistura rosto, tamanho, cor e habilidades do elenco =====
// O personagem criado reaproveita as implementacoes de chars.js. Cada fonte guarda seu
// estado em me.st com nomes de campo proprios (beam, smash, carc, combo, bite...), entao
// os estados das fontes envolvidas sao mesclados num objeto so. O adaptador chama apenas
// os hooks do slot escolhido e "fecha a torneira" do resto: especial nao escolhido fica
// com o timer em Infinity, forma gigante de outra ULT fica invisivel para o update alheio
// e a Furia Incontrolavel so regenera se ela for a passiva escolhida.
const BB_BASE = ["ferro", "destino", "hulk", "wolverine", "aranha", "venom", "thor", "loki", "capitao", "caveira", "superman", "darkseid"];
const BB_SHORT = { ferro: "Homem de Ferro", destino: "Doutor Destino", hulk: "Hulk", wolverine: "Wolverine", aranha: "Homem-Aranha", venom: "Venom", thor: "Thor", loki: "Loki", capitao: "Capitão América", caveira: "Caveira Vermelha", superman: "Superman", darkseid: "Darkseid" };
const BB_ABILITIES = {
  basic: {
    ferro: ["Repulsores", "Dois tiros rápidos mirados no inimigo, a cada 2s."],
    destino: ["Orbes mágicos", "Três orbes que perseguem o inimigo, a cada 2s."],
    hulk: ["Tapão Sísmico", "Onda de choque em cone que empurra, a cada 2s. Mais o soco no contato."],
    wolverine: ["Garras", "Avanço rápido a cada 2s; o dano vem do corte no contato."],
    aranha: ["Teia", "Teia que causa dano e deixa o inimigo lento, a cada 2s."],
    venom: ["Tentáculos", "Tentáculos de longo alcance que puxam o inimigo, a cada 2s."],
    thor: ["Arremesso do Mjolnir", "Martelo bumerangue que vai e volta acertando, a cada 2s."],
    loki: ["Adagas Encantadas", "Duas adagas rápidas miradas no inimigo, a cada 2s."],
    capitao: ["Arremesso do Escudo", "Escudo que ricocheteia nas paredes antes de voltar, a cada 2s."],
    caveira: ["Pistola de Energia", "Rajada de 3 tiros rápidos em linha, a cada 2s."],
    superman: ["Sopro Congelante", "Cone gelado que causa dano e deixa o inimigo lento, a cada 2s."],
    darkseid: ["Raio Ômega", "Raio dos olhos que faz curva e persegue o inimigo, a cada 2s."],
  },
  special: {
    ferro: ["Feixe forte", "Carrega e dispara um raio forte em linha reta (6s)."],
    destino: ["Destinobôs", "Invoca 2 robôs que atiram e explodem no contato (7s)."],
    hulk: ["Pisão Sísmico", "Onda circular no chão que danifica e empurra quem estiver perto (6s)."],
    wolverine: ["Corte em X", "Avanço veloz com um corte pesado ao encostar (6s)."],
    aranha: ["Balanço de Teia", "Balança numa teia e chuta o inimigo ao passar (6s)."],
    venom: ["Mordida", "Avanço que morde forte e recupera um pouco de vida (6s)."],
    thor: ["Chamado do Trovão", "Raio cai do céu no inimigo depois de um aviso no chão (6s)."],
    loki: ["Ilusão", "Cria 2 cópias falsas que distraem e atraem os tiros (7s)."],
    capitao: ["Investida com Escudo", "Avança com o escudo na frente, bloqueia tiros e empurra (6s)."],
    caveira: ["Granada", "Granada que explode em área e deixa cratera (6s)."],
    superman: ["Visão de Calor", "Raio vermelho dos olhos em linha reta que queima o chão (6s)."],
    darkseid: ["Parademônios", "Invoca 2 aliados voadores que perseguem e batem (8s)."],
  },
  ult: {
    ferro: ["Protocolo Legião", "Chama 3 armaduras aliadas que lutam ao seu lado."],
    destino: ["Deus Imperador", "Forma gigante: recupera vida, resiste a dano, atira mais orbes e chama robôs."],
    hulk: ["Quebra-Mundos", "Forma gigante que agarra o inimigo e bate ele no chão várias vezes."],
    wolverine: ["Pulo do Carcaju", "Pula no inimigo, agarra, corta várias vezes e arremessa longe."],
    aranha: ["Teia Máxima", "Prende o inimigo num casulo e bate sem parar, com chute final."],
    venom: ["Fúria do Simbionte", "Forma gigante com tentáculos em todas as direções a cada segundo."],
    thor: ["Odinforce", "Transformação dourada: raios em cadeia pulam de alvo em alvo por 10s."],
    loki: ["Exército de Lokis", "5 ilusões que atacam e explodem em magia verde."],
    capitao: ["Vingadores, Avante!", "O escudo quica 6 vezes pela arena, acertando de vários ângulos."],
    caveira: ["Poder do Cubo Cósmico", "Aura azul por 10s: tiros viram raios cósmicos perseguidores."],
    superman: ["UM MILHÃO", "Fica todo dourado por 10s: mais rápido, mais forte, raios girando."],
    darkseid: ["Sanção Ômega", "Rajada gigante de raios em zigue-zague que perseguem o inimigo."],
  },
  passive: {
    ferro: ["Nanotecnologia", "Escudo rápido de 3 golpes a cada 25% de vida perdida."],
    destino: ["Mestre das Artes Místicas", "Rouba 20% de todo o dano que causa, virando vida."],
    hulk: ["Fúria Incontrolável", "Regenera vida sem parar e causa até +50% de dano com a vida baixa."],
    wolverine: ["Fúria Incontrolável", "Regenera vida sem parar e causa até +50% de dano com a vida baixa. (igual à do Hulk)"],
    aranha: ["Sentido Aranha", "20% de chance de desviar de tiros, mísseis e golpes especiais."],
    venom: ["Simbiose", "Recupera vida ao acertar no contato; sem golpe de contato, morde ao encostar."],
    thor: ["Digno", "Todo dano que causa carrega a ULT mais rápido."],
    loki: ["Trapaceiro", "15% de chance de desviar de um golpe sumindo em magia verde."],
    capitao: ["Supersoldado", "Recebe 10% menos dano e, com vida baixa, ganha um empurrão de coragem."],
    caveira: ["Hail Hydra", "Invoca 1 soldado da Hydra que atira, a cada 10s."],
    superman: ["Puro Aço", "Resiste a empurrões e lentidão."],
    darkseid: ["Puro Aço", "Resiste a empurrões e lentidão. (igual à do Superman)"],
  },
};
const BB_SIZES = { pequeno: "Pequeno", medio: "Médio", grande: "Grande" };
// o que a cor secundaria pinta em cada rosto
const BB_DETAIL = {
  ferro: "a placa do rosto", destino: "a máscara", hulk: "o cabelo e a sobrancelha",
  wolverine: "as orelhas da máscara", aranha: "as teias do traje", venom: "os olhos e os dentes",
  thor: "o cabelo e a barba", loki: "os chifres e a faixa dourada", capitao: "as asinhas e o A da máscara",
  caveira: "os olhos e os dentes", superman: "o cabelo", darkseid: "o capuz e os olhos",
};

// ---------- cores ----------
const bbHexRgb = h => { const n = parseInt(String(h).replace("#", ""), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const bbRgbHex = c => "#" + c.map(v => clamp(round(v), 0, 255).toString(16).padStart(2, "0")).join("");
const bbTint = (c, t) => cmix(c, [255, 255, 255], t);
const bbShade = (c, k) => cmul(c, k);
const bbLum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function bbBright(c) { let o = c.slice(); while (bbLum(o) < 95) o = bbTint(o, 0.18); return o; }
// A cor escolhida E a cor do corpo: preto = preto, branco = branco. Nada de
// clarear/saturar por cima (a versao antiga trocava so o matiz do sprite do
// Aranha e preservava o brilho original: preto e branco saiam rosados iguais).
// So a borda ganha contraste leve pra bolinha nao sumir no fundo escuro.
function bbEdge(c) { const l = bbLum(c); return l < 42 ? bbTint(c, 0.32) : l > 212 ? bbShade(c, 0.72) : bbShade(c, 0.78); }
// detalhe (teia, orelha) em contraste legivel sobre o corpo, sem virar outra cor
function bbDetail(c) { return bbLum(c) < 80 ? bbTint(c, 0.42) : bbShade(c, 0.42); }
// rosto do Aranha desenhado ja na cor escolhida (o spider_face original e
// vermelho/azul fixo e cobre quase toda a bolinha)
function bbSpiderFace(col, sec) {
  return (d, P, q) => {
    d.rect([...P(-80, 30), ...P(80, 90)], bbShade(col, 0.82));
    d.ellipse([...P(-62, -70), ...P(62, 56)], col);
    sp_webs(d, P, q, sec || bbDetail(col));
    for (const sx of [-1, 1]) sp_lens(d, P, q, sx);
  };
}
// Hulk com cabelo/sobrancelha na cor secundaria (sem ela, o cabelo original);
// o resto e o hulk_face aprovado
function bbHulkFace(sec, god) {
  return (d, P, q) => {
    const hair = sec || [22, 24, 26], brow = sec ? bbShade(sec, 0.82) : (god ? [30, 80, 30] : [40, 95, 35]);
    const skin_d = god ? [30, 80, 30] : [40, 95, 35];
    const b = (x0, y0, x1, y1) => [...P(x0, y0), ...P(x1, y1)];
    d.chord(b(-62, -92, 62, -6), 180, 360, hair);
    d.polygon([P(-60, -40), P(-46, -28), P(-30, -44), P(-14, -30), P(0, -46), P(14, -30), P(30, -44), P(46, -28), P(60, -40), P(60, -56), P(-60, -56)], hair);
    d.polygon([P(-40, -22), P(-6, -12), P(-6, -6), P(-40, -14)], brow); d.polygon([P(40, -22), P(6, -12), P(6, -6), P(40, -14)], brow);
    const eye = god ? [170, 255, 120] : [255, 255, 255];
    for (const sx of [-1, 1]) {
      d.polygon([P(sx * 34, -14), P(sx * 8, -6), P(sx * 8, 0), P(sx * 32, -4)], [15, 30, 15]);
      const a = P(sx * 20 - 4.5, -9), c = P(sx * 20 + 4.5, -1); d.ellipse([min(a[0], c[0]), a[1], max(a[0], c[0]), c[1]], eye);
    }
    d.rrect(b(-26, 12, 26, 40), Lq(q, 8), [30, 14, 14]);
    d.rect(b(-22, 14, 22, 21), [240, 238, 225]); d.rect(b(-18, 33, 18, 38), [240, 238, 225]);
    d.line([P(-44, 8), P(-30, 16)], skin_d, Lq(q, 3)); d.line([P(44, 8), P(30, 16)], skin_d, Lq(q, 3));
    if (god) for (const pts of [[P(-58, 10), P(-46, 22), P(-50, 40), P(-38, 52)], [P(58, 0), P(48, 18), P(54, 34)], [P(-10, 48), P(0, 58), P(12, 50)], [P(30, -30), P(44, -20)]]) {
      d.line(pts, [40, 255, 60], Lq(q, 4)); d.line(pts, [220, 255, 200], Lq(q, 1.5));
    }
  };
}
// Venom com olhos/dentes na cor secundaria (sem ela, o branco original);
// boca e lingua ficam como no venom_face aprovado
function bbVenomFace(sec, god) {
  return (d, P, q) => {
    const det = sec || WH_, detEdge = sec ? bbEdge(sec) : [160, 160, 175];
    d.arc([...P(-50, -56), ...P(50, 40)], 200, 260, sec ? bbShade(sec, 0.7) : [90, 100, 140], Lq(q, 4));
    for (const sx of [-1, 1]) d.polygon([P(sx * 6, -6), P(sx * 20, -28), P(sx * 40, -46), P(sx * 56, -50), P(sx * 50, -30), P(sx * 40, -10), P(sx * 24, 2)], det, detEdge, 1);
    const y0 = 10, y1 = 46, w = 46, n = 9;
    d.chord([...P(-w, y0 - 30), ...P(w, y1)], 0, 180, [110, 15, 40]);
    for (let i = 0; i < n; i++) { const x0 = -w * 0.92 + i * (2 * w * 0.92) / n, x1 = x0 + (2 * w * 0.92) / n; d.polygon([P(x0, y0 - 2), P(x1, y0 - 2), P((x0 + x1) / 2, y0 + 12)], det); }
    for (let i = 0; i < n - 2; i++) { const x0 = -w * 0.75 + i * (2 * w * 0.75) / (n - 2), x1 = x0 + (2 * w * 0.75) / (n - 2); d.polygon([P(x0, y1 - 6), P(x1, y1 - 6), P((x0 + x1) / 2, y1 - 16)], det); }
    const y = 30; d.polygon([P(-6, y), P(8, y), P(14, y + 20), P(6, y + 34), P(-2, y + 30), P(0, y + 16)], [200, 40, 90]);
    if (god) for (const [x, l] of [[-30, 16], [-8, 22], [16, 14], [34, 18]]) {
      const drip = sec ? bbTint(sec, 0.35) : [200, 235, 215];
      d.line([P(x, 40), P(x + 1, 40 + l)], drip, Lq(q, 3)); d.ellipse([...P(x - 3, 38 + l), ...P(x + 4, 44 + l)], drip);
    }
  };
}
// mascara do Wolverine tambem na cor escolhida (a original e amarela fixa e
// cobre metade da bolinha); queixo de pele e olhos brancos ficam
function bbWolvFace(col, sec, berserk) {
  return (d, P, q) => {
    const b = (x0, y0, x1, y1) => [...P(x0, y0), ...P(x1, y1)];
    d.chord(b(-46, -40, 46, 64), 0, 180, [236, 190, 150]);
    d.rect(b(-46, 10, 46, 14), [236, 190, 150]);
    for (const sx of [-1, 1]) d.polygon([P(sx * 46, 6), P(sx * 30, 10), P(sx * 26, 36), P(sx * 38, 44), P(sx * 48, 26)], [60, 50, 46]);
    d.chord(b(-60, -76, 60, 40), 180, 360, col); d.rect(b(-60, -18, 60, 10), col);
    for (const sx of [-1, 1]) {
      d.polygon([P(sx * 4, -2), P(sx * 22, -14), P(sx * 44, -60), P(sx * 58, -70), P(sx * 50, -30), P(sx * 40, 4), P(sx * 14, 8)], sec || bbDetail(col));
      d.polygon([P(sx * 8, -2), P(sx * 30, -12), P(sx * 34, -4), P(sx * 12, 4)], berserk ? [255, 70, 60] : [250, 252, 255]);
    }
    d.line([P(-12, 30), P(0, 26), P(12, 30)], [120, 60, 50], Lq(q, 3.5));
  };
}

// ---------- definicao ----------
function bbSanitizeDef(raw) {
  if (!raw || typeof raw !== "object") return null;
  const pick = (v, dflt) => BB_BASE.includes(v) ? v : dflt;
  const color = /^#[0-9a-fA-F]{6}$/.test(raw.color || "") ? raw.color.toLowerCase() : "#7c4dff";
  // cor secundaria: personagens salvos antes dela nao tem o campo -> null =
  // detalhe automatico (o contraste/cor original de antes)
  const color2 = /^#[0-9a-fA-F]{6}$/.test(raw.color2 || "") ? raw.color2.toLowerCase() : null;
  return {
    id: String(raw.id || ("c" + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36))).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40) || "c1",
    name: String(raw.name || "Bolinha Nova").trim().slice(0, 20) || "Bolinha Nova",
    size: BB_SIZES[raw.size] ? raw.size : "medio",
    color, color2,
    face: pick(raw.face, "aranha"), basic: pick(raw.basic, "ferro"), special: pick(raw.special, "hulk"),
    ult: pick(raw.ult, "wolverine"), passive: pick(raw.passive, "aranha"),
  };
}

// ---------- sprite proprio a partir dos assets de rostos (sem tocar no cache dos originais) ----------
const BB_GOD_ULTS = ["destino", "hulk", "venom", "thor", "caveira", "superman"];
function bbMakeSprite(def, col, sec, ang, r, god, berserk) {
  const face = god && BB_GOD_ULTS.includes(def.ult) ? def.ult : def.face;
  const body = [bbTint(col, 0.07), bbShade(col, 0.74)], glowc = bbEdge(col), border = bbEdge(col);
  if (face === "ferro") {
    // secundaria pinta a placa do rosto (degrade leve em volta da cor escolhida)
    const plate = sec ? [bbTint(sec, 0.1), bbShade(sec, 0.8)] : [bbTint(col, 0.22), bbTint(col, 0.04)];
    return make_ball(true, ang, r, { body, plate, eye: [150, 240, 255], border, glow: glowc });
  }
  if (face === "destino") {
    // secundaria pinta a mascara; sem ela, o metal tingido de antes
    const mask = sec ? [bbTint(sec, 0.1), bbShade(sec, 0.8)] : [cmix(col, [232, 236, 242], 0.22), cmix(col, [125, 131, 141], 0.3)];
    const sty = god
      ? { god: true, crown: "ring", body: [bbTint(col, 0.28), bbShade(col, 0.85)], mask, eye: bbTint(col, 0.35), border: [255, 210, 80], glow: glowc }
      : { body, mask, eye: bbTint(col, 0.35), border, glow: glowc };
    return make_ball(false, ang, r, sty);
  }
  if (face === "hulk") return make_face_ball(body, god ? bbTint(col, 0.3) : border, glowc, bbHulkFace(sec, god), ang, r);
  if (face === "wolverine") return make_face_ball(body, border, berserk ? [255, 70, 50] : glowc, bbWolvFace(col, sec, berserk), ang, r);
  if (face === "venom") {
    return make_face_ball(body, border, glowc, bbVenomFace(sec, god), ang, r, god);
  }
  if (face === "thor") return make_face_ball(god ? [[255, 225, 110], [230, 170, 40]] : body, god ? [255, 215, 80] : border, god ? [255, 205, 60] : glowc, thor_face({ sec, god }), ang, r);
  if (face === "loki") return make_face_ball(body, border, glowc, loki_face({ col, sec }), ang, r, false, loki_horns({ sec }));
  if (face === "capitao") return make_face_ball(body, border, glowc, capitao_face({ col, sec }), ang, r, false, capitao_wings({ sec }));
  if (face === "caveira") return make_face_ball(body, god ? [140, 220, 255] : border, god ? [110, 205, 255] : glowc, caveira_face({ col, sec, god }), ang, r);
  if (face === "superman") return make_face_ball(god ? [[255, 220, 130], [235, 175, 60]] : body, god ? [255, 215, 80] : border, god ? [255, 205, 60] : glowc, superman_face({ col: god ? [255, 224, 150] : col, sec, god }), ang, r);
  if (face === "darkseid") return make_face_ball(body, border, glowc, darkseid_face({ col, sec }), ang, r);
  return make_face_ball(body, border, glowc, bbSpiderFace(col, sec), ang, r);
}

// ---------- monta o personagem jogavel ----------
function bbBuildChar(def) {
  const col = bbHexRgb(def.color), sec = def.color2 ? bbHexRgb(def.color2) : null, COLOR = bbBright(col);
  const src = k => CHARS[k];
  const ultSrc = src(def.ult);
  const GOD_R = ultSrc.GOD_R || SIZES[def.size] + 26;
  const involved = [...new Set([def.face, def.basic, def.special, def.ult, def.passive])];
  const sprCache = {};
  // handler dos orbes: roubo de vida so para o Destino original; o criado usa a passiva generica
  const spellKind = () => ({
    hit: (E, s, u, dd) => {
      const m = E.balls[s.team];
      if (!dd || !m || m.dead || !m.ch || m.ch.__bb || m.ch.NAME !== "DOUTOR DESTINO") return;
      const h_ = E.heal(m, dd * 0.16)  // roubo do Destino (revisao 20/12: 20%->16%); if (h_ > 0) { m.st.steal.push([u.x, u.y, 0, h_]); E.ev("steal", u.x); }
    },
  });
  const C = {
    NAME: def.name.toUpperCase(), SIZE: def.size, COLOR, BODY: bbShade(col, 0.85),
    BOOM_COLS: [bbTint(col, 0.55), [255, 255, 255], bbShade(col, 0.6)],
    SHARDS: [col, bbShade(col, 0.55), bbTint(col, 0.6), [255, 255, 255]],
    THEME: [COLOR, bbShade(col, 0.24), bbShade(col, 0.13), bbShade(col, 0.09)],
    FICHA: [src(def.basic).FICHA[0], src(def.special).FICHA[1], src(def.passive).FICHA[2], src(def.ult).FICHA[3]],
    ULT_NAME: ultSrc.ULT_NAME, ULT_COL: ultSrc.ULT_COL || COLOR, GOD_R,
    __bb: def,
    sprite(E, me, ang) {
      const god = me.god > 0 && BB_GOD_ULTS.includes(def.ult);
      const berserk = def.face === "wolverine" && !god && me.hp < 0.4 * me.maxhp;
      const r = god ? GOD_R : me.base_r, k = E.qa(ang), key = (god ? "g" : berserk ? "b" : "n") + "|" + r + "|" + k;
      return sprCache[key] || (sprCache[key] = bbMakeSprite(def, col, sec, dirAng(k), r, god, berserk));
    },
    setup(E, me) {
      const merged = {};
      for (const k of involved) { src(k).setup(E, me); Object.assign(merged, me.st); }
      me.st = merged;
      for (const k of ["thor", "capitao", "caveira", "superman", "darkseid"]) me.st["bb_passive_" + k] = def.passive === k;
      if (involved.includes("destino")) E.SHOT_KINDS.spell = spellKind();
    },
    basic(E, me, ox, oy, mult) { src(def.basic).basic(E, me, ox, oy, mult); },
    ult_start(E, me) { ultSrc.ult_start(E, me); },
    ult_end(E, me) { if (ultSrc.ult_end) ultSrc.ult_end(E, me); },
    ult_active(E, me) { return ultSrc.ult_active ? ultSrc.ult_active(E, me) : undefined; },
    busy(E, me) {
      for (const k of new Set([def.special, def.ult])) { const b = src(k).busy; if (b && b(E, me)) return true; }
      return false;
    },
    dodge(E, me, kind) { return (def.passive === "aranha" || def.passive === "loki") ? src(def.passive).dodge(E, me, kind) : false; },
    damage_out(E, me, dmg) {
      if (def.passive === "thor" && dmg > 0 && me.hp > 0 && !me.god && E.end_f === null) me.ult = min(100, me.ult + dmg * 0.12);  // Digno (era 0.22; carga global subiu)
      if (def.ult === "superman" && me.god) dmg = src("superman").damage_out(E, me, dmg);
      if (def.passive === "hulk" || def.passive === "wolverine") return src(def.passive).damage_out(E, me, dmg);
      if (def.passive === "destino" && dmg > 0 && me.hp > 0) {
        const h_ = E.heal(me, dmg * 0.16);
        if (h_ > 0) { const foe = E.foe_of(me); if (me.st.steal) me.st.steal.push([foe.x, foe.y, 0, h_]); E.ev("steal", me.x); }
      }
      return dmg;
    },
    damage_in(E, me, dmg) {
      let fct = 1;
      if (def.passive === "capitao") fct *= 0.9;
      if (BB_GOD_ULTS.includes(def.ult) && ultSrc.damage_in) fct *= ultSrc.damage_in(E, me, 1);
      return fct === 1 ? undefined : dmg * fct;
    },
    interrupt(E, me) { const f = src(def.special).interrupt; if (f) f(E, me); },
    on_wall(E, me, imp) { if (def.ult === "hulk") src("hulk").on_wall(E, me, imp); },
    contact(E, me, foe, nx, ny, mx, my) {
      const foeHp0 = foe.hp;
      if (def.special === "capitao" && def.basic !== "capitao" && E.f < (me.st.charge_until || 0)) { src("capitao").contact(E, me, foe, nx, ny, mx, my); return; }
      if (def.ult === "hulk") src("hulk").contact(E, me, foe, nx, ny, mx, my);
      const bc = src(def.basic).contact;
      if (bc && !(def.ult === "hulk" && def.basic === "hulk") && !(me.st.smash)) {
        const hp0 = me.hp;
        bc(E, me, foe, nx, ny, mx, my);
        // curinha da Simbiose so conta se ela for a passiva
        if (def.basic === "venom" && def.passive !== "venom" && me.hp > hp0) me.hp = hp0;
      } else if (!bc && def.passive === "venom" && def.ult !== "hulk" && !me.hitcd) {
        me.hitcd = 15;
        const dd = E.damage(foe, 5, mx, my, bbTint(col, 0.4), ["path", E.histOf(me), COLOR]);
        if (dd) E.float_text(foe, `-${round(dd)}`, bbTint(col, 0.5));
        E.rings.push([mx, my, 20, 12, 14, bbTint(col, 0.5)]); E.shake = max(E.shake, 5); E.ev("bite", mx);
      }
      if (def.passive === "venom" && def.basic !== "venom" && foe.hp < foeHp0) {
        if (E.heal(me, 2) > 0.5) for (let i = 0; i < 4; i++) E.parts.push([me.x + E.rng.uniform(-me.r * 0.6, me.r * 0.6), me.y + E.rng.uniform(-me.r * 0.3, me.r * 0.5), E.rng.uniform(-1, 1), -2.5, 14, bbTint(col, 0.5)]);
      }
    },
    update(E, me) {
      if (involved.includes("destino") && E.SHOT_KINDS.spell && !E.SHOT_KINDS.spell.__bb) {
        const k = spellKind(); k.__bb = true; E.SHOT_KINDS.spell = k;
      }
      // ordem: passiva, normal, especial e ULT por ultimo (quem manda na posicao/nomove)
      const order = [];
      for (const k of [def.passive, def.basic, def.special, def.ult]) {
        const i = order.indexOf(k); if (i >= 0) order.splice(i, 1); order.push(k);
      }
      for (const k of order) {
        const run =
          k === "ferro" ? (def.passive === "ferro" || def.special === "ferro") :
          k === "destino" ? (def.special === "destino" || def.ult === "destino") :
          k === "hulk" ? true :
          k === "wolverine" ? (def.special === "wolverine" || def.ult === "wolverine" || def.passive === "wolverine") :
          k === "aranha" ? (def.special === "aranha" || def.ult === "aranha") :
          k === "venom" ? (def.basic === "venom" || def.special === "venom" || def.ult === "venom") : true;
        if (!run) continue;
        const st = me.st;
        if (k === "ferro") { if (def.special !== "ferro") st.next_beam = Infinity; if (def.passive !== "ferro") st.nano_lvl = 99; }
        if (k === "destino" && def.special !== "destino") st.next_summon = Infinity;
        if (k === "hulk" && def.special !== "hulk") st.next_stomp = Infinity;
        if (k === "wolverine" && def.special !== "wolverine") st.next_x = Infinity;
        if (k === "aranha" && def.special !== "aranha") st.next_swing = Infinity;
        if (k === "venom" && def.special !== "venom") st.next_bite = Infinity;
        if (k === "thor" && def.special !== "thor") st.next_thunder = Infinity;
        if (k === "loki" && def.special !== "loki") st.next_ilus = Infinity;
        if (k === "capitao" && def.special !== "capitao") st.next_charge = Infinity;
        if (k === "caveira" && def.special !== "caveira") st.next_gre = Infinity;
        if (k === "superman" && def.special !== "superman") st.next_heat = Infinity;
        if (k === "darkseid" && def.special !== "darkseid") st.next_para = Infinity;
        const hideGod = BB_GOD_ULTS.includes(k) && def.ult !== k;
        const gateFuria = (k === "hulk" || k === "wolverine") && def.passive !== k;
        const god0 = me.god, maxhp0 = me.maxhp;
        if (hideGod) me.god = 0;
        if (gateFuria) me.maxhp = max(me.hp, 1); // sem regenerar nem entrar em furia
        try { src(k).update(E, me); } finally { me.god = god0; me.maxhp = maxhp0; }
      }
    },
    tick(E, me) {
      for (const k of involved) { const t = src(k).tick; if (t) t(E, me); }
      if (def.passive === "aranha" && def.special !== "aranha" && def.ult !== "aranha" && me.st.sense) me.st.sense = max(0, me.st.sense - 1);
    },
    end(E, me) { for (const k of involved) { const f = src(k).end; if (f) f(E, me); } },
    air(E, me) {
      let a = 0;
      for (const k of new Set([def.special, def.ult])) { const f = src(k).air; if (f) a = max(a, f(E, me) || 0); }
      return a;
    },
    on_top(E, me) {
      for (const k of new Set([def.special, def.ult])) { const f = src(k).on_top; if (f && f(E, me)) return true; }
      return false;
    },
    draw_under(E, me, ctx, dr) {
      const list = [];
      if (def.special === "ferro") list.push("ferro");
      if (def.basic === "hulk" || def.special === "hulk") list.push("hulk");
      if (def.special === "aranha" || def.ult === "aranha") list.push("aranha");
      if (def.basic === "venom" || def.ult === "venom") list.push("venom");
      if (def.special === "thor") list.push("thor");
      if (def.special === "caveira") list.push("caveira");
      if (def.basic === "superman" || def.special === "superman") list.push("superman");
      for (const k of list) src(k).draw_under(E, me, ctx, dr);
    },
    draw_top(E, me, ctx, dr) {
      if (def.passive === "ferro") src("ferro").draw_top(E, me, ctx, dr);
      if (def.passive === "destino") src("destino").draw_top(E, me, ctx, dr);
      if (def.special === "venom") src("venom").draw_top(E, me, ctx, dr);
      if (def.basic === "thor" || def.special === "thor" || def.ult === "thor") src("thor").draw_top(E, me, ctx, dr);
      if (def.basic === "capitao" || def.special === "capitao" || def.ult === "capitao") src("capitao").draw_top(E, me, ctx, dr);
      if (def.special === "caveira") src("caveira").draw_top(E, me, ctx, dr);
    },
    aura(E, me, ctx, dr, bx, by) { if (ultSrc.aura) ultSrc.aura(E, me, ctx, dr, bx, by); },
    overlay(E, me, ctx, dr, bx, by) {
      if (ultSrc.overlay) ultSrc.overlay(E, me, ctx, dr, bx, by);
      if (def.passive === "aranha") src("aranha").overlay(E, me, ctx, dr, bx, by);
    },
    celebrate(E, me, ph) { const f = src(def.face).celebrate; if (f) f(E, me, ph); },
    draw_win(E, me, ctx, dr, wx, wy, ph2) { const f = src(def.face).draw_win; if (f) f(E, me, ctx, dr, wx, wy, ph2); },
    draw_win_fx(E, me, ctx, dr) { const f = src(def.face).draw_win_fx; if (f) f(E, me, ctx, dr); },
    warm(E, me) { for (const k of involved) { const f = src(k).warm; if (f) f(E, me); } },
  };
  return C;
}

// ---------- registro + persistencia ----------
const BBCreator = {
  defs: [], onChange: null,
  ids() { return this.defs.map(d => "custom:" + d.id); },
  register(def) { CHARS["custom:" + def.id] = bbBuildChar(def); },
  load() {
    try {
      const raw = JSON.parse(localStorage.getItem("bb_custom_chars_v1") || "[]");
      this.defs = (Array.isArray(raw) ? raw : []).map(bbSanitizeDef).filter(Boolean);
    } catch (e) { this.defs = []; }
    const seen = new Set();
    for (const d of this.defs) { while (seen.has(d.id)) d.id += "x"; seen.add(d.id); this.register(d); }
  },
  persist() { try { localStorage.setItem("bb_custom_chars_v1", JSON.stringify(this.defs)); } catch (e) {} },
  save(def) {
    def = bbSanitizeDef(def);
    const i = this.defs.findIndex(d => d.id === def.id);
    if (i >= 0) this.defs[i] = def; else this.defs.push(def);
    this.register(def); this.persist(); try { if (this.onChange) this.onChange(); } catch (e) {}
    return def;
  },
  remove(id) {
    this.defs = this.defs.filter(d => d.id !== id);
    delete CHARS["custom:" + id];
    this.persist(); try { if (this.onChange) this.onChange(); } catch (e) {}
  },
  registerDraft(def) {
    def = bbSanitizeDef({ ...def, id: "rascunho" });
    CHARS["custom:rascunho"] = bbBuildChar(def);
    return "custom:rascunho";
  },
};
if (typeof localStorage !== "undefined") BBCreator.load();

// ---------- interface do criador ----------
if (typeof document !== "undefined" && document.getElementById("creator")) {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const PALETTE = ["#e63c3c", "#ff7a1a", "#ffcd28", "#3ecf5a", "#18b7a6", "#2f9df4", "#3b5bff", "#7c4dff", "#c44dff", "#ff4d9d", "#8d5a2b", "#ffffff", "#9aa0b4", "#000000"];
  let draft = bbSanitizeDef({ name: "Bolinha Nova", size: "medio", color: "#7c4dff", face: "aranha", basic: "ferro", special: "hulk", ult: "wolverine", passive: "aranha" });
  let editingId = null;

  const slotLabel = { basic: "Ataque normal (2s)", special: "Especial", ult: "ULT", passive: "Passiva" };
  function buildControls() {
    $("cr-face").innerHTML = BB_BASE.map(k =>
      `<button class="pick" type="button" data-face="${k}" style="--c:${css(CHARS[k].COLOR)}" aria-pressed="false"><canvas width="112" height="112"></canvas><span>${BB_SHORT[k]}</span></button>`).join("");
    $("cr-size").innerHTML = Object.keys(BB_SIZES).map(k =>
      `<button class="btn cr-seg" type="button" data-size="${k}" aria-pressed="false">${BB_SIZES[k]}</button>`).join("");
    $("cr-palette").innerHTML = PALETTE.map(c =>
      `<button class="cr-swatch" type="button" data-color="${c}" style="background:${c}" aria-label="Cor ${c}"></button>`).join("");
    $("cr-palette2").innerHTML = PALETTE.map(c =>
      `<button class="cr-swatch" type="button" data-color2="${c}" style="background:${c}" aria-label="Cor secundária ${c}"></button>`).join("") +
      `<button class="btn cr-seg" type="button" data-color2="" aria-pressed="false">Automática</button>`;
    for (const slot of ["basic", "special", "ult", "passive"]) {
      $("cr-" + slot).innerHTML = BB_BASE.map(k => {
        const [nm] = BB_ABILITIES[slot][k];
        return `<option value="${k}">${nm} — ${BB_SHORT[k]}</option>`;
      }).join("");
    }
    refreshOpponent();
  }
  function refreshOpponent() {
    const sel = $("cr-opp"), cur = sel.value || "venom";
    sel.innerHTML = BB_BASE.map(k => `<option value="${k}">${BB_SHORT[k]}</option>`).join("") +
      BBCreator.defs.map(d => `<option value="custom:${d.id}">${esc(d.name)} (criado)</option>`).join("");
    sel.value = [...sel.options].some(o => o.value === cur) ? cur : "venom";
  }
  function drawFaceIcons() {
    const fake = { qa: a => pmod(round(a / TAU * 24), 24) };
    for (const btn of $("cr-face").children) {
      const k = btn.dataset.face, c = btn.querySelector("canvas"), x = c.getContext("2d");
      const me = { base_r: SIZES[CHARS[k].SIZE], god: 0, hp: 200, maxhp: 200, r: SIZES[CHARS[k].SIZE] };
      const spr = CHARS[k].sprite(fake, me, 0);
      x.clearRect(0, 0, 112, 112); const sz = spr.lw * 100 / (2 * me.r);
      x.drawImage(spr, 56 - sz / 2, 56 - sz / 2, sz, sz);
    }
  }
  function drawPreview() {
    const ch = bbBuildChar(draft), fake = { qa: a => pmod(round(a / TAU * 24), 24) };
    const r = SIZES[draft.size], me = { base_r: r, god: 0, hp: 200, maxhp: 200, r };
    const spr = ch.sprite(fake, me, 0), cv = $("cr-preview"), x = cv.getContext("2d");
    x.clearRect(0, 0, cv.width, cv.height);
    const sz = spr.lw * (cv.width * 0.92) / (2 * 96); // escala fixa: tamanho escolhido aparece de verdade
    x.drawImage(spr, cv.width / 2 - sz / 2, cv.height / 2 - sz / 2, sz, sz);
    $("cr-ficha").innerHTML = ch.FICHA.map(ln => `<li>${esc(ln.replace("Passiva: ", "Passiva: "))}</li>`).join("");
  }
  function refreshDraft() {
    $("cr-name").value = draft.name;
    for (const b of $("cr-face").children) b.setAttribute("aria-pressed", String(b.dataset.face === draft.face));
    for (const b of $("cr-size").children) b.setAttribute("aria-pressed", String(b.dataset.size === draft.size));
    for (const b of $("cr-palette").children) b.classList.toggle("on", b.dataset.color === draft.color);
    $("cr-color").value = draft.color;
    for (const b of $("cr-palette2").children) {
      if (b.dataset.color2) b.classList.toggle("on", b.dataset.color2 === draft.color2);
      else b.setAttribute("aria-pressed", String(!draft.color2));
    }
    if (draft.color2) $("cr-color2").value = draft.color2;
    $("cr-color2-desc").textContent = `No rosto do ${BB_SHORT[draft.face]}, a cor secundária pinta ${BB_DETAIL[draft.face]}.` +
      (draft.color2 ? "" : " Agora está automática (contraste com a cor principal).");
    for (const slot of ["basic", "special", "ult", "passive"]) {
      $("cr-" + slot).value = draft[slot];
      const [nm, desc] = BB_ABILITIES[slot][draft[slot]];
      $("cr-" + slot + "-desc").textContent = desc;
    }
    $("cr-save").textContent = editingId ? "Salvar alterações" : "Salvar personagem";
    drawPreview();
  }
  function summary(d) {
    return `${BB_SIZES[d.size]} · ${BB_ABILITIES.basic[d.basic][0]} · ${BB_ABILITIES.special[d.special][0]} · ULT ${BB_ABILITIES.ult[d.ult][0]} · ${BB_ABILITIES.passive[d.passive][0]}`;
  }
  function refreshList() {
    const list = $("cr-list");
    if (!BBCreator.defs.length) {
      list.innerHTML = `<p class="note">Nenhum personagem criado ainda. Monte um acima e salve: ele entra nos seletores de lutador e fica guardado neste navegador.</p>`;
      return;
    }
    list.innerHTML = BBCreator.defs.map(d => `
      <div class="cr-item">
        <canvas width="96" height="96" data-mini="${d.id}"></canvas>
        <div class="cr-item-txt"><b>${esc(d.name)}</b><span>${esc(summary(d))}</span></div>
        <div class="cr-item-btns">
          <button class="btn" type="button" data-act="fight" data-id="${d.id}">Lutar</button>
          <button class="btn" type="button" data-act="edit" data-id="${d.id}">Editar</button>
          <button class="btn" type="button" data-act="del" data-id="${d.id}">Excluir</button>
        </div>
      </div>`).join("");
    const fake = { qa: a => pmod(round(a / TAU * 24), 24) };
    for (const cv of list.querySelectorAll("[data-mini]")) {
      const d = BBCreator.defs.find(x => x.id === cv.dataset.mini), ch = CHARS["custom:" + d.id];
      const r = SIZES[d.size], me = { base_r: r, god: 0, hp: 200, maxhp: 200, r };
      const spr = ch.sprite(fake, me, 0), x = cv.getContext("2d"), sz = spr.lw * 88 / (2 * 96);
      x.drawImage(spr, 48 - sz / 2, 48 - sz / 2, sz, sz);
    }
  }
  function refreshAll() { refreshDraft(); refreshList(); refreshOpponent(); }

  buildControls(); drawFaceIcons(); refreshAll();
  const prevOnChange = BBCreator.onChange;
  BBCreator.onChange = () => { if (prevOnChange) prevOnChange(); refreshList(); refreshOpponent(); };

  $("cr-name").addEventListener("input", () => { draft.name = $("cr-name").value.slice(0, 20); drawPreview(); });
  $("cr-face").addEventListener("click", e => { const b = e.target.closest("[data-face]"); if (b) { draft.face = b.dataset.face; refreshDraft(); } });
  $("cr-size").addEventListener("click", e => { const b = e.target.closest("[data-size]"); if (b) { draft.size = b.dataset.size; refreshDraft(); } });
  $("cr-palette").addEventListener("click", e => { const b = e.target.closest("[data-color]"); if (b) { draft.color = b.dataset.color; refreshDraft(); } });
  $("cr-color").addEventListener("input", () => { draft.color = $("cr-color").value; refreshDraft(); });
  $("cr-palette2").addEventListener("click", e => { const b = e.target.closest("[data-color2]"); if (b) { draft.color2 = b.dataset.color2 || null; refreshDraft(); } });
  $("cr-color2").addEventListener("input", () => { draft.color2 = $("cr-color2").value; refreshDraft(); });
  for (const slot of ["basic", "special", "ult", "passive"])
    $("cr-" + slot).addEventListener("change", () => { draft[slot] = $("cr-" + slot).value; refreshDraft(); });
  $("cr-random").addEventListener("click", () => {
    const pick = () => BB_BASE[Math.floor(Math.random() * BB_BASE.length)];
    draft = bbSanitizeDef({ ...draft, id: editingId || undefined, face: pick(), basic: pick(), special: pick(), ult: pick(), passive: pick(),
      size: Object.keys(BB_SIZES)[Math.floor(Math.random() * 3)], color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
      color2: PALETTE[Math.floor(Math.random() * PALETTE.length)] });
    refreshDraft();
  });
  $("cr-save").addEventListener("click", () => {
    const saved = BBCreator.save({ ...draft, id: editingId || undefined });
    editingId = saved.id; draft = { ...saved }; refreshAll();
    $("cr-msg").textContent = `${saved.name} salvo! Já dá pra escolher ele nos seletores de lutador.`;
  });
  $("cr-test").addEventListener("click", () => {
    const id = BBCreator.registerDraft(draft);
    if (window.BBApp) window.BBApp.fight(id, $("cr-opp").value);
  });
  $("cr-list").addEventListener("click", e => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    const d = BBCreator.defs.find(x => x.id === b.dataset.id); if (!d) return;
    if (b.dataset.act === "fight" && window.BBApp) window.BBApp.fight("custom:" + d.id, $("cr-opp").value);
    if (b.dataset.act === "edit") {
      editingId = d.id; draft = { ...d }; refreshDraft();
      $("creator").open = true; $("cr-name").focus();
      $("cr-msg").textContent = `Editando ${d.name}. Salve para aplicar.`;
    }
    if (b.dataset.act === "del") {
      BBCreator.remove(d.id);
      if (editingId === d.id) editingId = null;
      $("cr-msg").textContent = `${d.name} excluído.`;
    }
  });
  $("cr-export").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(BBCreator.defs, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "bolinha-bugada-personagens.json"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
  $("cr-import").addEventListener("change", async () => {
    const f = $("cr-import").files[0]; if (!f) return;
    try {
      const raw = JSON.parse(await f.text());
      const arr = (Array.isArray(raw) ? raw : [raw]).map(bbSanitizeDef).filter(Boolean);
      if (!arr.length) throw new Error("vazio");
      for (const d of arr) { d.id = d.id + "-" + Math.floor(Math.random() * 1e5).toString(36); BBCreator.save(d); }
      $("cr-msg").textContent = `${arr.length} personagem(ns) importado(s).`;
    } catch (err) { $("cr-msg").textContent = "Não consegui importar: arquivo JSON inválido."; }
    $("cr-import").value = "";
  });
}
