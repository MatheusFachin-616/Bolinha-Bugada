// ===== personagem de EXEMPLO da base (base-personagem.js) =====
// Ele NAO entra no elenco oficial sozinho: so aparece nos seletores se a
// pagina for aberta com ?exemplo=1 no endereco (ou se alguem ligar a chave
// bb_exemplo_base=1 no navegador). Para apagar de vez, delete este arquivo
// e a linha dele no index.html. Para virar personagem de verdade, copie a
// descricao abaixo, troque os valores e registre sem a condicao.
//
// Repare como e curto: nenhuma linha de motor, so a descricao.
"use strict";
const BB_EXEMPLO_BASE = {
  id: "fagulha",                 // nome curto, sem espacos (vai nos seletores)
  nome: "Fagulha",               // nome que aparece na tela
  tamanho: "medio",              // pequeno | medio | grande
  cor: "#ff7a1a",                // cor do corpo
  corSecundaria: "#ffe066",      // cor do detalhe do rosto (o cabelo)
  rosto: { olhos: "bravos", boca: "sorriso", detalhe: "cabelo" },
  // golpe normal: o motor chama a cada 2s
  normal: { tipo: "tiro", nome: "Faísca", dano: 8, velocidade: 27 },
  // especial: leque de 5 tiros a cada 6s
  especial: { tipo: "rajada", nome: "Leque de Fogo", dano: 6, quantidade: 5, abertura: 0.2, cooldown: 6 },
  // ULT: vira uma forma maior e dourada por 10s, +50% de dano, e solta uma
  // onda de fogo ao redor a cada 1,2s
  ult: {
    tipo: "transformacao", nome: "Supernova", duracao: 10, danoExtra: 0.6, cor: "#ffd23e",
    efeito: { tipo: "area", nome: "Onda de Fogo", dano: 6, raio: 250, alvo: "si", intervalo: 1.2 },
  },
  // passiva: regenera vida sem parar
  passiva: { tipo: "regeneracao", nome: "Brasa Viva", porSegundo: 1.0 },
};
window.BB_EXEMPLO_BASE = BB_EXEMPLO_BASE;
if (new URLSearchParams(location.search).get("exemplo") === "1" ||
    (() => { try { return localStorage.getItem("bb_exemplo_base") === "1"; } catch (e) { return false; } })()) {
  registrarPersonagem({ ...BB_EXEMPLO_BASE, nome: "Fagulha (exemplo)" });
}
