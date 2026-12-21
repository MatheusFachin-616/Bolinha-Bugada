// ===== EVENTOS RAROS (item 3) =====
// No maximo UM evento por luta, nos modos 1x1, todos-contra-todos e 2x2
// (o torneio usa 1x1, entao herda). O modo chefe fica fora dos eventos
// novos (ele ja e o evento); la so continua a quebra de arena que ja existia.
// Chances (fieis as da Ultronica):
//   Arena Quebrou .... batida forte na parede depois dos 15 s, chance por batida
//                      (calibrada p/ ~3% das lutas, 1 em 30-40, medido)
//   Joia da Realidade  1,5% por luta (arena vira circulo ou octogono)
//   Portal ajudante .. 1,5% por luta (surpresa ajuda um lado por 10 s)
//   Thanos invasor ... 1,5% por luta (ataca todos por 12 s e some;
//                      nao vira vencedor: se derrubar alguem, a luta segue)
// Os tres sorteados entram entre 12 s e 28 s, se a luta ainda estiver viva.
// Se a arena quebrar antes, o evento sorteado e cancelado (maximo 1).
//
// INTERFACE: seletor "Evento" na tela inicial (aleatorio raro = padrao,
// garantido = sorteia um dos quatro, ou um evento especifico). O forcado
// entra aos 5 s de luta. Tambem funciona pela URL, p/ teste:
//   ?evento=garantido | arena | joia | circulo | octogono | portal | thanos
"use strict";
const BB_EVENTOS = {
  chanceJoia: 0.015,
  chancePortal: 0.015,
  chanceThanos: 0.015,
  // elenco que pode sair do portal (sem duplicar quem ja esta lutando)
  elencoPortal: ["ferro", "destino", "hulk", "wolverine", "aranha", "venom",
    "thor", "loki", "capitao", "caveira", "superman", "darkseid", "gambit", "vampira",
    "batman", "lanterna", "godzilla", "kong", "mulhermaravilha", "deadpool"],
  portalSegundos: 10,
  thanosSegundos: 12,
};
const BB_EVENTO_FORCADO = (() => {
  try {
    const v = new URLSearchParams(location.search).get("evento");
    return ["garantido", "arena", "joia", "circulo", "octogono", "portal", "thanos"].includes(v) ? v : null;
  } catch (e) { return null; }
})();
if (typeof window !== "undefined") { window.BB_EVENTOS = BB_EVENTOS; window.BB_EVENTO_FORCADO = BB_EVENTO_FORCADO; }
