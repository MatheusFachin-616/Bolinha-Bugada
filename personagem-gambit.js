// ===== GAMBIT (medio) — recriado usando SO a base (base-personagem.js) =====
// Ficha (19/12/2026): Carta Carregada 2s | Leque de Cartas 6s |
// Passiva Sorte do Cajun | ULT Royal Flush.
// Design aprovado: capuz preto fino ate a linha do cabelo, cabelo castanho
// espetado por cima, olhos pretos com pupila vermelha, sorrisinho de lado,
// cartas desenhadas girando (branca, naipe magenta, brilho rosa; dourada
// quando e carta da sorte).
"use strict";
registrarPersonagem({
  id: "gambit",
  nome: "Gambit",
  tamanho: "medio",
  cor: "#f5cdaa",            // pele
  corSecundaria: "#16141e",  // capuz preto
  corTime: "#ff3caa",        // magenta do HUD/tema (cassino roxo-noite)
  corBorda: "#ffffff",
  rosto: {
    olhos: "vermelhos", boca: "sorriso_lado", detalhe: "capuz",
    detalhe2: "cabelo_espetado", corDetalhe2: "#6e3e22",
  },
  // carta rosa explosiva em area pequena a cada 2s
  normal: {
    tipo: "tiro", nome: "Carta Carregada", dano: 9.5, velocidade: 30, raio: 14,
    desenho: "carta", som: "card", cor: "#c81e82", brilho: "#ff3caa",
    areaRaio: 80, areaDano: 6.5, tipoMarca: "magia",
  },
  // 5 cartas em leque a cada 6s
  especial: {
    tipo: "rajada", nome: "Leque de Cartas", dano: 7.5, quantidade: 5,
    abertura: 0.88, cooldown: 6, velocidade: 30, raio: 14,
    desenho: "carta", som: "card", cor: "#c81e82", brilho: "#ff3caa",
    areaRaio: 70, areaDano: 5, tipoMarca: "magia",
  },
  // 5 cartas perseguidoras uma por uma; a ultima (As) bate 16 e empurra forte
  ult: {
    tipo: "perseguidor", nome: "Royal Flush", dano: 11.5, quantidade: 5,
    sequencia: 0.33, ultimoDano: 20, ultimoEmpurrao: 26,
    velocidade: 30, raio: 15, curva: 0.08,
    desenho: "carta", som: "card", cor: "#c81e82", brilho: "#ff5ac8",
    areaRaio: 90, areaDano: 7, tipoMarca: "magia",
  },
  // 15% de carta da sorte (dano dobrado, dourada) + anda um pouco mais rapido
  passiva: [
    { tipo: "sorte", nome: "Sorte do Cajun", chance: 0.15, multiplicador: 2 },
    { tipo: "velocidade", nome: "Passo Leve", extra: 0.08 },
  ],
  socoContato: 6,
  ficha: ["Carta Carregada · 2s", "Leque de Cartas · 6s", "Passiva: Sorte do Cajun", "ULT: Royal Flush"],
});
