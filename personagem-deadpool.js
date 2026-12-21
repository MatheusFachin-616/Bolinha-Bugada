// ===== DEADPOOL (medio) — criado usando SO a base (base-personagem.js) =====
// Pedido de 21/12/2026. Design simples e fiel: mascara vermelha com
// manchas pretas grandes nos olhos, olhos brancos angulares, sorrisinho.
// Golpes: Tiros Duplos | Teleporte + Katana | Passiva Fator de Cura |
// ULT Chuva de Balas.
"use strict";
registrarPersonagem({
  id: "deadpool",
  nome: "Deadpool",
  tamanho: "medio",
  cor: "#c81e2e",            // mascara vermelha
  corSecundaria: "#14141c",  // manchas pretas dos olhos
  corTime: "#e8323f",        // vermelho do HUD/tema
  corBorda: "#ffffff",
  rosto: {
    olhos: "brancos_angulares", boca: "sorriso_lado",
    detalhe: "mascara_deadpool",
  },
  // dois tiros rapidos a cada 2s
  normal: {
    tipo: "tiro", nome: "Tiros Duplos", dano: 3.4, quantidade: 2, abertura: 0.13,
    velocidade: 47, raio: 9, desenho: "bala", cor: "#ffd75a", brilho: "#ff9a3c",
  },
  // some e reaparece atras do inimigo com a katana
  especial: {
    tipo: "fumaca", nome: "Teleporte + Katana", dano: 11, duracao: 0.9,
    cooldown: 6, empurrao: 16,
  },
  // rajada de balas perseguidoras uma por uma
  ult: {
    tipo: "perseguidor", nome: "Chuva de Balas", dano: 4.4, quantidade: 7,
    sequencia: 0.22, velocidade: 45, raio: 9, curva: 0.055, desenho: "bala",
    cor: "#ffd75a", brilho: "#ff9a3c",
  },
  // regenera sem parar, identidade dele
  passiva: { tipo: "regeneracao", nome: "Fator de Cura", porSegundo: 0.55 },
  socoContato: 5,
  ficha: ["Tiros Duplos · 2s", "Teleporte + Katana · 6s", "Passiva: Fator de Cura", "ULT: Chuva de Balas"],
});
