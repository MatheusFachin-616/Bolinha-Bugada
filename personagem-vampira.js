// ===== VAMPIRA (media) — recriada usando SO a base (base-personagem.js) =====
// Publicada no elenco jogavel do site (aprovado em 20/12/2026), no mesmo
// padrao do Gambit. O video Gambit vs Vampira segue segurado, sem agendar.
//
// Ficha (19/12/2026, ajustes da noite): Soco Supersônico 2s | Toque
// Absorvente 6s (agarra, rouba o especial, uso unico em ate 8s a 70% do
// dano) | Passiva Dreno Constante (1 de vida por golpe corpo a corpo) |
// ULT Absorção Total (drena pela metade, arremessa na parede 10, sem
// ficar maior). Design aprovado: pele, cabelo castanho volumoso dos lados,
// faixa verde com mecha branca no meio, olho feminino amendoado verde com
// cilios curtos, batom vermelho.
"use strict";
registrarPersonagem({
  id: "vampira",
  nome: "Vampira",
  tamanho: "medio",
  cor: "#f8d4b4",            // pele
  corSecundaria: "#693a1e",  // cabelo castanho
  corTime: "#3ce678",        // verde do HUD/tema
  corBorda: "#ffffff",
  rosto: {
    olhos: "amendoados", corOlhos: "#149646", boca: "batom",
    detalhe: "cabelo_longo", detalhe2: "faixa_mecha", corDetalhe2: "#0abe5a",
  },
  // avanca voando e soca ao encostar, a cada 2s (dano na escala atual do
  // site: ficha 8, manual 13)
  normal: {
    tipo: "soco", nome: "Soco Supersônico", dano: 13.5, velocidade: 34, empurrao: 20,
  },
  // encosta, agarra por 0,8s, drena e rouba o especial do inimigo:
  // usa uma vez ~2s depois (validade 8s), com 70% do dano original
  especial: {
    tipo: "roubo_especial", nome: "Toque Absorvente", dano: 15.5, cura: 15,
    cooldown: 6, velocidade: 36, agarrar: 0.8,
    fracaoDano: 0.7, usarApos: 2, validade: 8,
  },
  // agarra por 3s drenando 4 de vida/s (cura o mesmo tanto) e arremessa
  // na parede com 10; tamanhoExtra 0 = nao fica maior na ULT
  ult: {
    tipo: "absorcao", nome: "Absorção Total", duracao: 3,
    drenoPorSegundo: 4, arremessoDano: 10, tamanhoExtra: 0, cor: "#3cff8c",
  },
  // vida de volta a cada golpe corpo a corpo que acerta (ficha: 1, com
  // "talvez buffar depois dos testes" — nos testes do site ficou 2)
  passiva: { tipo: "dreno_contato", nome: "Dreno Constante", valor: 2 },
  socoContato: 6,
  ficha: ["Soco Supersônico · 2s", "Toque Absorvente · 6s", "Passiva: Dreno Constante", "ULT: Absorção Total"],
});
