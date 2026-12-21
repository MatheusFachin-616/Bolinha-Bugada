// ===== MULHER-MARAVILHA (media) — criada usando SO a base (base-personagem.js) =====
// Pedido de 21/12/2026. Design simples e fiel: cabelo escuro ondulado dos
// lados, tiara dourada com estrela vermelha, olho amendoado azul, batom.
// Golpes: Espada de Themyscira | Laco da Verdade (enrola e arremessa) |
// Passiva Amazona (resistencia + braceletes) | ULT Furia de Themyscira.
"use strict";
registrarPersonagem({
  id: "mulhermaravilha",
  nome: "Mulher-Maravilha",
  tamanho: "medio",
  cor: "#f6cfa8",            // pele
  corSecundaria: "#2a1a12",  // cabelo escuro
  corTime: "#e8b13c",        // dourado do HUD/tema
  corBorda: "#ffffff",
  rosto: {
    olhos: "amendoados", corOlhos: "#2a6fd4", boca: "batom",
    detalhe: "cabelo_longo", detalhe2: "tiara", corDetalhe2: "#f0c040",
  },
  // avanca com a espada a cada 2s
  normal: {
    tipo: "soco", nome: "Espada de Themyscira", dano: 15, velocidade: 34, empurrao: 16,
  },
  // laco dourado perseguidor: enrola no inimigo, segura um instante e
  // arremessa pra longe (dano extra se ele bater na parede)
  especial: {
    tipo: "laco", nome: "Laço da Verdade", dano: 8.5, cooldown: 6.5,
    velocidade: 36, raio: 24, curva: 0.04,
    enrolar: 0.55, arremessar: 38, danoParede: 4,
  },
  // onda de braceletes: explosao dourada ao redor empurrando todo mundo
  ult: {
    tipo: "area", nome: "Fúria de Themyscira", dano: 30, raio: 350,
    alvo: "si", empurrao: 30, cor: "#ffd75a",
  },
  passiva: [
    { tipo: "resistencia", nome: "Amazona", reducao: 0.15 },
    { tipo: "escudo_periodico", nome: "Braceletes", aCadaVida: 0.25, golpes: 2, duracao: 3 },
  ],
  socoContato: 6,
  ficha: ["Espada de Themyscira · 2s", "Laço da Verdade · 6,5s", "Passiva: Amazona", "ULT: Fúria de Themyscira"],
});
