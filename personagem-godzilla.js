// ===== GODZILLA (grande) — criado usando SO a base =====
// Ficha aprovada (19/12/2026): Mordida Atomica 2s (chance de irradiar) |
// Pulso Atomico 6s (escala do site; ficha 7s) em area (placas acendem antes) | Passiva Rei dos
// Monstros (+10% de dano a cada 10s, ate +30%) | ULT Bafo Atomico (raio
// continuo mirado por 3s).
// Design aprovado: cinza de filme, focinho com dentes, olhos amarelos de
// raiva, placas dorsais azuis atras/oposto ao olhar seguindo a curva.
"use strict";
registrarPersonagem({
  id: "godzilla",
  nome: "Godzilla",
  tamanho: "grande",
  cor: "#828c92",            // cinza de filme
  corSecundaria: "#5ad2ff",  // azul atomico das placas
  corTime: "#5adcff",
  corBorda: "#ffffff",
  rosto: {
    olhos: "amarelos", boca: "dentes",
    detalhe: "focinho_dentes", atras: "placas_dorsais", corAtras: "#5ad2ff",
  },
  // avanca e morde; chance de deixar o inimigo irradiado (dano no tempo)
  normal: {
    tipo: "soco", nome: "Mordida Atômica", dano: 17.5, velocidade: 32,
    empurrao: 16, som: "bite",
    veneno: { chance: 0.6, danoPorSegundo: 4, duracao: 3, cor: "#5ad2ff" },
  },
  // onda de energia em area ao redor; placas acendem no aviso (carrega)
  especial: {
    tipo: "area", nome: "Pulso Atômico", dano: 24, cooldown: 6,
    raio: 300, alvo: "si", empurrao: 24, carrega: 0.45,
    cor: "#5ad2ff", som: "explode",
  },
  // raio azul continuo mirando no inimigo por 3s, com empurrao constante
  ult: {
    tipo: "raio_continuo", nome: "Bafo Atômico", danoPorSegundo: 17.5,
    duracao: 3, empurrao: 7, cor: "#5ad2ff",
  },
  passiva: { tipo: "carga_tempo", nome: "Rei dos Monstros", aCada: 10, extra: 0.1, maximo: 0.3 },
  socoContato: 8,
  ficha: ["Mordida Atômica · 2s", "Pulso Atômico · 6s", "Passiva: Rei dos Monstros", "ULT: Bafo Atômico"],
});
