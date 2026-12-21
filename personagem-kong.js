// ===== KONG (grande) — criado usando SO a base =====
// Ficha aprovada (19/12/2026): Soco da Selva 2s | Banana Explosiva 6s
// (explode em area e a casca faz escorregar/atordoar) | Passiva Furia
// Primitiva (abaixo de 50% de vida, +25% dano e velocidade) | ULT Machado
// Ancestral (3 machadadas em arco, a ultima atordoa; absorve projetil de
// energia/raio e a proxima machadada sai carregada, dano dobrado).
// Design aprovado: marrom-escuro de filme, testa e focinho de gorila com
// presas, sem orelha nem cabelo.
"use strict";
registrarPersonagem({
  id: "kong",
  nome: "Kong",
  tamanho: "grande",
  cor: "#4a382c",            // marrom-escuro de filme
  corSecundaria: "#2a201c",  // testa de gorila
  corTime: "#ffa046",        // laranja do HUD/tema
  corBorda: "#ffffff",
  rosto: {
    olhos: "redondos", corOlhos: "#3c2314", boca: "presas",
    detalhe: "focinho_presas",
  },
  normal: {
    tipo: "soco", nome: "Soco da Selva", dano: 18, velocidade: 31,
    empurrao: 20, som: "punch_s",
  },
  especial: {
    tipo: "armadilha_explosiva", nome: "Banana Explosiva", dano: 24,
    cooldown: 6, raio: 175, voo: 0.55, empurrao: 16,
    cascaDuracao: 6, atordoa: 0.8,
  },
  ult: {
    tipo: "machadadas", nome: "Machado Ancestral", dano: 18,
    quantidade: 3, intervalo: 0.75, raio: 310, empurrao: 18,
    ultimoAtordoa: 1, duracao: 3,
  },
  passiva: { tipo: "furia_limiar", nome: "Fúria Primitiva", limiar: 0.5, extra: 0.35, velocidade: 0.3 },
  socoContato: 8,
  ficha: ["Soco da Selva · 2s", "Banana Explosiva · 6s", "Passiva: Fúria Primitiva", "ULT: Machado Ancestral"],
});
