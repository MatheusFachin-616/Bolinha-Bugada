// ===== BATMAN (medio) — criado usando SO a base (base-personagem.js) =====
// Ficha aprovada (19/12/2026): Batarangue ida e volta 2s | Bomba de Fumaca
// 7s (some invulneravel, reaparece atras com golpe de capa) | Passiva
// Preparo (esquiva o 1o golpe + escudo rapido a cada 25% de vida perdida) |
// ULT Batmovel (atravessa a arena; se errar, explode em morcegos).
// Design aprovado: mascara grafite padrao Wolverine recolorida, orelhas
// saindo de tras da cabeca, olhos brancos angulares, boca seria.
"use strict";
registrarPersonagem({
  id: "batman",
  nome: "Batman",
  tamanho: "medio",
  cor: "#eec39c",            // pele (queixo)
  corSecundaria: "#2e3448",  // mascara grafite
  corTime: "#5a6482",        // cinza-azulado do HUD/tema (Gotham azul-noite)
  corBorda: "#ffffff",
  rosto: {
    olhos: "brancos_angulares", boca: "seria", corBoca: "#784632",
    detalhe: "mascara_morcego", atras: "orelhas_morcego",
  },
  // batarangue que vai e volta, acertando nas duas passagens
  normal: {
    tipo: "bumerangue", nome: "Batarangue", dano: 6.5, velocidade: 31,
    desenho: "morcego", cor: "#2e3448", empurrao: 7,
  },
  // some na fumaca por 1,5s (invulneravel e invisivel) e bate por tras
  especial: {
    tipo: "fumaca", nome: "Bomba de Fumaça", dano: 14, duracao: 1.5,
    cooldown: 7, empurrao: 18,
  },
  // atravessa a arena atropelando; se errar, morcegos perseguem por 3s
  ult: {
    tipo: "veiculo", nome: "Batmóvel", dano: 25, velocidade: 36,
    empurrao: 30, cor: "#f0c83c", duracao: 4,
    morcegos: true, morcegosDanoPorSegundo: 3, morcegosDuracao: 3,
  },
  passiva: [
    { tipo: "esquiva_primeira", nome: "Preparo" },
    { tipo: "escudo_periodico", nome: "Cinto de Utilidades", aCadaVida: 0.25, golpes: 2, duracao: 3 },
  ],
  socoContato: 5,
  ficha: ["Batarangue · 2s", "Bomba de Fumaça · 7s", "Passiva: Preparo", "ULT: Batmóvel"],
});
