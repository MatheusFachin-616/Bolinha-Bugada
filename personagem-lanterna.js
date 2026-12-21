// ===== LANTERNA VERDE (medio) — criado usando SO a base =====
// Ficha aprovada (19/12/2026): Rajada do Anel 2s | Construto Punho 6s
// (achata e deixa lento) | Passiva Forca de Vontade (ate +40% de dano com
// a vida baixa) | ULT Juramento (anel gigante transparente em volta por
// 6s pulsando ondas de energia, sem atirar, imune a empurrao).
// Design aprovado: mascara domino verde menor so nos olhos, cabelo marrom,
// boca reta, sem simbolo no peito.
"use strict";
registrarPersonagem({
  id: "lanterna",
  nome: "Lanterna Verde",
  tamanho: "medio",
  cor: "#f5cdaa",            // pele
  corSecundaria: "#0a8c46",  // domino verde
  corTime: "#3ce682",        // verde neon do HUD/tema
  corBorda: "#ffffff",
  rosto: {
    olhos: "brancos_angulares", boca: "reta", corBoca: "#784632",
    detalhe: "mascara_domino",
    detalhe2: "cabelo_curto", corDetalhe2: "#5f3a20",
  },
  normal: {
    tipo: "tiro", nome: "Rajada do Anel", dano: 10, velocidade: 30, raio: 13,
    cor: "#3ce682", brilho: "#50ffa0", tipoMarca: "magia",
  },
  // punho gigante de construto cai sobre o inimigo: dano, achata (lentidao)
  especial: {
    tipo: "construto", nome: "Construto: Punho", dano: 20, cooldown: 6,
    raio: 155, queda: 0.45, lentidao: 0.8, empurrao: 10, cor: "#1ec864",
  },
  // anel gigante transparente pulsando ondas de energia por 6s
  ult: {
    tipo: "anel", nome: "Juramento", dano: 10, duracao: 6, intervalo: 1,
    raio: 340, empurrao: 18, cor: "#50ffa0",
  },
  passiva: { tipo: "furia", nome: "Força de Vontade", extra: 0.4 },
  socoContato: 5,
  ficha: ["Rajada do Anel · 2s", "Construto: Punho · 6s", "Passiva: Força de Vontade", "ULT: Juramento"],
});
