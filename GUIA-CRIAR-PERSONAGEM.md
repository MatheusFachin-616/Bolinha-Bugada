# Criar um personagem do Bolinha Bugada em 10 minutos

Existem dois jeitos de criar personagem, e eles se completam:

1. **Criador visual do site** — para montar na hora, misturando rosto, cor e
   habilidades de quem já existe. Não precisa programar.
2. **Base de personagem** (este guia) — para criar um personagem *novo de
   verdade*, com golpes próprios, escrevendo só uma descrição curta. A base
   monta todo o resto: desenho, ficha, tema da arena, golpe normal, especial,
   ULT e passiva.

A base existe nos dois motores, com os mesmos nomes de golpe:

- **Site jogável (JavaScript):** `base-personagem.js` + exemplo em
  `personagem-exemplo.js`.
- **Motor de vídeo (Python), no pacote próprio:** `chars/_base.py` + exemplo
  em `chars/exemplo_base.py`. O pacote da Ultronica não é alterado; quando um
  personagem ficar pronto, ele vai para ela aprovar e entrar no motor oficial.

---

## 1. O personagem inteiro em um bloco (site)

Abra `personagem-exemplo.js`: é isto aqui, e só isto.

```js
registrarPersonagem({
  id: "fagulha",                 // nome curto, sem espaços
  nome: "Fagulha",               // nome que aparece na tela
  tamanho: "medio",              // pequeno | medio | grande
  cor: "#ff7a1a",                // cor do corpo
  corSecundaria: "#ffe066",      // cor do detalhe do rosto
  rosto: { olhos: "bravos", boca: "sorriso", detalhe: "cabelo" },
  normal:   { tipo: "tiro",   nome: "Faísca",        dano: 8 },
  especial: { tipo: "rajada", nome: "Leque de Fogo", dano: 6, quantidade: 5, cooldown: 6 },
  ult:      { tipo: "transformacao", nome: "Supernova", danoExtra: 0.6,
              efeito: { tipo: "area", nome: "Onda de Fogo", dano: 6, raio: 250, alvo: "si", intervalo: 1.2 } },
  passiva:  { tipo: "regeneracao", nome: "Brasa Viva", porSegundo: 1.0 },
});
```

Linha a linha:

- `id` é a chave interna; `nome` é o que aparece no HUD e na ficha.
- `cor` pinta o corpo de verdade (preto é preto, branco é branco, igual ao
  criador visual). `corSecundaria` pinta o detalhe do rosto.
- `rosto` monta a cara com peças prontas (tabela abaixo). Se quiser desenhar
  livre, `rosto` também aceita uma função `(d, P, q, cores)`.
- `normal` é o golpe que o motor chama **a cada 2 segundos**.
- `especial` roda sozinho no `cooldown` (em segundos; o primeiro sai um pouco
  antes, igual ao elenco).
- `ult` dispara quando a barra enche. `transformacao` vira uma forma maior
  por `duracao` segundos (padrão 10), com `danoExtra` (0.6 = +60%) e um
  `efeito` opcional que se repete a cada `intervalo` segundos.
- `passiva` pode ser um objeto ou uma lista de objetos.
- A ficha (as 4 linhas embaixo da arena) é montada sozinha a partir dos
  nomes. Para escrever na mão: `ficha: ["...", "...", "Passiva: ...", "ULT: ..."]`.

Para testar o exemplo sem mexer no elenco oficial, abra o site com
`?exemplo=1` no fim do endereço: a Fagulha aparece nos seletores como
"Fagulha (exemplo)". Sem isso, ela não aparece. Para um personagem novo
entrar de verdade, registre do mesmo jeito num arquivo carregado pelo
`index.html` (ou direto no fim do `personagem-exemplo.js`, sem a condição).

## 2. Rosto: peças prontas

| Peça | Opções |
|---|---|
| `olhos` | `bravos` (padrão do elenco), `redondos`, `lentes`, `fechados`, `brilhantes`, `vermelhos` (fundo preto, pupila vermelha), `amendoados` (femininos, cílios curtos; íris em `rosto.corOlhos`), `brancos_angulares` (olho branco de máscara), `amarelos` (olho amarelo de raiva com sobrancelha pesada) |
| `boca` | `sorriso`, `sorriso_lado`, `reta`, `seria`, `dentes`, `aberta`, `presas`, `batom` (`rosto.corBoca` muda a cor de `reta`/`seria`) |
| `detalhe` (cor secundária) | `nenhum`, `cabelo`, `cabelo_longo` (volumoso, descendo dos lados), `faixa`, `mascara`, `capuz`, `chifres`, `orelhas`, `antenas`, `estrela`, `espinhos`, `mascara_morcego` (máscara grafite com queixo de pele), `mascara_domino` (domino menor, só nos olhos), `mascara_deadpool` (manchas pretas grandes nos olhos), `focinho_dentes` (focinho claro com dentes afiados), `focinho_presas` (testa de gorila + focinho com presas) |
| `detalhe2` + `corDetalhe2` | segunda peça por cima: `cabelo_espetado`, `cabelo_curto` (franja curta), `faixa_mecha` (faixa na `corDetalhe2` com mecha branca no meio), `tiara` (tiara dourada com estrela vermelha) |
| `atras` + `corAtras` | peça atrás do corpo, presa na curva: `chifres`, `orelhas`, `antenas`, `orelhas_morcego` (orelhas saindo de trás da cabeça), `placas_dorsais` (placas no lado oposto ao olhar, seguindo a curva) |

Chifres, orelhas, antenas, orelhas de morcego e placas dorsais nascem atrás
da bolinha, presos na curva do corpo. Exemplos completos: `personagem-batman.js`
(máscara grafite + orelhas atrás), `personagem-lanterna.js` (domino menor +
cabelo marrom), `personagem-godzilla.js` (focinho + placas dorsais) e
`personagem-kong.js` (testa/focinho de gorila, sem orelha nem cabelo).
Mantenha o desenho simples: uma ou duas marcas fortes reconhecem o personagem
de relance, igual ao resto do elenco.

## 3. Golpes prontos (normal, especial e ULT)

Todos aceitam `nome` e, quando faz sentido, `cor`, `som` e os parâmetros da
tabela. Sem parâmetro, vale o padrão equilibrado da escala do elenco
(normal ~6–8 de dano a cada 2s; especial ~14–18 a cada 6s).

| `tipo` | O que faz | Parâmetros principais |
|---|---|---|
| `tiro` | tiro reto mirado no inimigo | `dano` (7), `velocidade` (26), `quantidade`, `abertura`, `raio` do tiro, `areaRaio`+`areaDano` (explode ao acertar), `lentidao`, `roubo`, `empurrao` |
| `perseguidor` | tiro que faz curva atrás do alvo | igual ao `tiro`, mais `curva` (0.09) |
| `rajada` | leque de tiros | `dano` (5), `quantidade` (5), `abertura` (0.2), `velocidade` |
| `soco` | avanço rápido; o dano vem ao encostar | `dano` (12), `velocidade` (30), `empurrao` (16), `lentidao`, `roubo` |
| `area` | explosão em círculo | `dano` (14), `raio` (210), `alvo`: `"inimigo"` (padrão) ou `"si"`, `cratera: true`, `lentidao`, `empurrao` |
| `escudo` | ganha escudo que bloqueia golpes | `golpes` (3), `duracao` (8s) |
| `cura` | recupera vida na hora | `valor` (25) |
| `lentidao` | tiro gelado que deixa o alvo lento; com `raio` grande vira área | `dano` (4), `lentidao` (1.6s), `raio` |
| `aliado` | invoca ajudante(s) que perseguem e batem | `quantidade` (2), `vidaAliado` (45), `dano` do soco (6), `duracao` (10s), `tiroAliado` (dano do tiro dele), `maxAliados` (4) |
| `transformacao` | **só na ULT**: forma maior temporária | `duracao` (10s), `tamanhoExtra` (22), `danoExtra` (0.5), `resistencia`, `cor`, `efeito` (outro golpe repetido) + `intervalo` |
| `roubo_especial` | avança voando; ao encostar, causa dano, cura, **agarra** o inimigo e **rouba o especial dele** para usar uma vez | `dano` (10), `cura` (= dano), `cooldown`, `velocidade` (36), `agarrar` (0,8s), `fracaoDano` (0,7), `usarApos` (2s), `validade` (8s) |
| `absorcao` | agarra o inimigo drenando vida e arremessa na parede no fim (pensado para ULT) | `duracao` (3s), `drenoPorSegundo` (4), `arremessoDano` (10), `tamanhoExtra: 0` = não fica maior |
| `bumerangue` | projétil que vai e volta pro dono, acertando nas duas passagens | `dano` (7) por passagem, `velocidade`, `desenho: "morcego"` |
| `fumaca` | some invulnerável e invisível e reaparece atrás do inimigo batendo | `dano` (14), `duracao` do sumiço (1,5s), `empurrao` |
| `veiculo` | atravessa a arena em linha reta atropelando; se errar, explode em perseguidores | `dano` (25), `velocidade`, `empurrao`, `morcegos: true` + `morcegosDanoPorSegundo`/`morcegosDuracao` |
| `construto` | punho gigante cai sobre o inimigo, achata e deixa lento | `dano` (16), `raio` (155), `queda` (0,45s), `lentidao`, `cor` |
| `anel` | aura com anel gigante transparente em volta pulsando dano em área; não atira e é imune a empurrão (pensado para ULT) | `dano` por pulso (8), `duracao` (6s), `intervalo` (1s), `raio` (310), `empurrao`, `cor` |
| `raio_continuo` | raio mirado que gira devagar atrás do inimigo (pensado para ULT) | `danoPorSegundo` (10), `duracao` (3s), `empurrao` por tique, `cor` |
| `armadilha_explosiva` | voa em arco, explode em área e deixa uma casca no chão que atordoa quem passar | `dano` (14), `raio` (175), `voo` (0,55s), `cascaDuracao` (6s), `atordoa` (0,8s) |
| `laco` | laço dourado perseguidor: acerta, prende e **puxa o inimigo pra perto** de quem lançou; com `arremessar`, o laço **se enrola no inimigo**, segura um instante e **arremessa pra longe** (dano extra se bater na parede) | `dano` (8), `puxar` (26), `curva`, `velocidade`; ou `enrolar` (0,55s), `arremessar` (velocidade do arremesso), `danoParede` (6) |
| `machadadas` | golpes em arco em sequência; absorve projétil de energia (e raio contínuo) e a próxima machadada sai com dano dobrado (pensado para ULT) | `dano` (12), `quantidade` (3), `intervalo` (0,75s), `raio` (310), `ultimoAtordoa` (1s) |

Modificadores que combinam com qualquer golpe de dano:

- `lentidao: 1.5` — o alvo fica lento por 1,5s ao ser atingido.
- `roubo: 0.3` — 30% do dano causado vira vida sua.
- `empurrao: 14` — joga o alvo para longe ao acertar.
- `desenho: "carta"` — o tiro vira uma carta branca girando, com naipe na cor
  do golpe (dourada quando a passiva `sorte` acerta).
- `desenho: "bala"` — o tiro vira bala de verdade: traçante fino e luminoso
  na direção do voo, clarão na saída da arma e faíscas no impacto (é assim
  que funcionam os Tiros Duplos e a Chuva de Balas do Deadpool). Combine
  com `velocidade` alta (45+) e `raio` pequeno (9).
- O `laco` persegue o lutador principal (ajudante/clone não rouba o laço),
  antecipando o movimento dele, com a corda desenhada da mão até o laço; e
  enrola mesmo se o escudo do alvo bloquear o dano.
- `carrega: 0.45` — aviso antes de o golpe sair (placas acendendo, anel
  fechando); vale para qualquer golpe, ex. o Pulso Atômico do Godzilla.
- `veneno: { chance: 0.6, danoPorSegundo: 4, duracao: 3 }` — ao acertar,
  chance de deixar o inimigo irradiado/envenenado, perdendo vida no tempo.
- `sequencia: 0.33` — os tiros saem um por um, a cada 0,33s, mirando de novo
  a cada tiro; `ultimoDano`/`ultimoEmpurrao` deixam o último mais forte
  (é assim que funciona a ULT Royal Flush do Gambit, em `personagem-gambit.js`).

Sobre o `roubo_especial`: o especial roubado é o de verdade quando o inimigo
foi criado nesta base (a descrição dele é executada com a `fracaoDano`); para
o elenco feito à mão e personagens do criador visual, a base guarda a
representação de cada especial em `BB_ESPECIAIS_ROUBAVEIS` (dentro de
`base-personagem.js`) — personagem novo feito à mão entra com uma linha lá.
O uso é automático `usarApos` segundos depois do toque (dentro da
`validade`); enquanto agarra alguém, o personagem não usa golpe normal nem
especial. Exemplo completo: `personagem-vampira.js`, publicada no elenco
jogável do site.

Cuidado com golpe defensivo como **normal**: `cura`, `escudo` e `aliado`
rodam a cada 2s, então use valores pequenos (a base já reduz os padrões
nesse slot e limita ajudantes ativos a 4), senão a luta não acaba.

## 4. Passivas prontas

`passiva` aceita um objeto ou uma lista: `passiva: [ {...}, {...} ]`.

| `tipo` | O que faz | Parâmetros |
|---|---|---|
| `regeneracao` | recupera vida sem parar | `porSegundo` (0.8) |
| `furia` | causa mais dano com a vida baixa | `extra` (0.5 = até +50%) |
| `escudo_periodico` | ganha escudo de tempos em tempos | `intervalo` (10s) ou `aCadaVida` (0.25 = a cada 25% de vida perdida), `golpes` (2), `duracao` |
| `desvio` | chance de desviar de um golpe | `chance` (0.15) |
| `resistencia` | recebe menos dano | `reducao` (0.1 = −10%) |
| `roubo_de_vida` | parte do dano causado vira vida | `fracao` (0.15) |
| `carga_ult` | a ULT carrega mais rápido ao causar dano | `bonus` (0.12) |
| `sorte` | chance de o tiro virar crítico dourado | `chance` (0.15), `multiplicador` (2) |
| `velocidade` | anda um pouco mais rápido que o padrão | `extra` (0.08 = +8%) |
| `dreno_contato` | cura um valor fixo a cada golpe corpo a corpo que acerta (soco, contato, toque) | `valor` (1) |
| `esquiva_primeira` | o primeiro golpe da luta não causa dano ("ele já tinha planejado") | `limiar` (4 = dano mínimo pra gastar a esquiva) |
| `carga_tempo` | ganha dano conforme a luta dura | `aCada` (10s), `extra` (0,1 = +10% por nível), `maximo` (0,3) |
| `furia_limiar` | abaixo de X% de vida, ganha dano e velocidade (e bate no peito) | `limiar` (0,5), `extra` (0,25), `velocidade` (0,25) |

## 5. Testar e equilibrar

1. Abra o site, escolha o personagem novo contra 3–4 do elenco e jogue
   algumas seeds. A luta boa dura **35–55s**, as **duas ULTs aparecem** e
   ninguém ganha sempre.
2. O equilíbrio automático do site já ajusta o dano dos dois lados; para
   medir o personagem "puro", desligue o equilíbrio na tela inicial.
3. Forte demais? Baixe um número por vez: primeiro o dano do especial,
   depois o do normal. Fraco demais? Suba na mesma ordem. Não mexa em tudo
   de uma vez, senão não dá para saber o que funcionou.
4. Se um golpe não tem impacto na tela (sem partícula, empurrão ou número),
   ele parece fraco mesmo com dano alto. `empurrao` e `area` ajudam.
5. Erro de digitação não quebra o site em silêncio: a base para e diz o que
   corrigir (tipo desconhecido, `transformacao` fora da ULT, id repetido).

## 6. E o criador visual?

Personagens feitos na base **ainda não** entram como rosto/habilidade
misturável no criador visual — ele mistura os 12 do elenco feito à mão
(Homem de Ferro até Darkseid). Gambit, Vampira, Batman, Lanterna Verde,
Godzilla, Kong, Mulher-Maravilha e Deadpool lutam normal em todos os
seletores (1x1, todos contra todos, 2x2, chefe, torneio e infinito),
inclusive contra personagens criados no
criador, mas os golpes deles não aparecem nos slots do criador: o criador
reaproveita os hooks dos personagens de `chars.js`, e ligar a base nele é
um passo futuro (registrar a descrição da base também na lista de
habilidades do criador, com um adaptador próprio). O criador visual segue
intacto, sem mudança de comportamento.


## 7. A mesma base no motor de vídeo (Python)

No pacote próprio (`pacote-jocasta/motor/`), a base é `chars/_base.py` e o
exemplo é `chars/exemplo_base.py` — a mesma Fagulha, em 24 linhas. O motor
importa `chars/<id>.py` e lê o personagem do próprio arquivo, por isso a
primeira linha é `criar_personagem(globals(), ...)`:

```python
from _base import criar_personagem

criar_personagem(globals(),
    id="exemplo_base", nome="Fagulha", tamanho="medio",
    cor="#ff8a3c", cor_secundaria="#ffd23c",
    rosto={"olhos": "bravos", "boca": "dentes", "detalhe": "chifres"},
    normal={"tipo": "tiro", "nome": "Fagulha", "dano": 7},
    especial={"tipo": "rajada", "nome": "Chuva de Brasas",
              "dano": 5, "quantidade": 5, "cooldown": 6},
    ult={"tipo": "transformacao", "nome": "Estrela Viva", "dano_extra": 0.4,
         "efeito": {"tipo": "tiro", "dano": 4}, "intervalo": 1.2},
    passiva={"tipo": "regeneracao", "nome": "Brasa Viva", "por_segundo": 0.4})
```

Os nomes de golpe são os mesmos do site; muda só o jeito de escrever
(`cor_secundaria`, `dano_extra`, `por_segundo`, com `_`). Parâmetros comuns:
`nome`, `dano`, `cooldown` (só no especial), `velocidade`, `cor`,
`quantidade`, `raio`, `duracao`, `empurrao`, `roubo` (fração do dano que
vira cura) e `marca` (tiro/onda/corte/magia/teia/raio/explosao).

| Tipo | Extras no Python |
|---|---|
| `perseguidor` | `forca` = quanto ele curva (padrão 0,06) |
| `area` | `centro`: `"alvo"` ou `"eu"` |
| `escudo` | segura `quantidade` golpes por `duracao` s, com recarga interna mínima de 6 s |
| `cura` | `cura` = valor; com `roubo`, também atira e drena |
| `lentidao` | `modo`: `"tiro"` ou `"area"`, mais `centro` |
| `aliado` | `vida`, `modo`: `"soco"` ou `"tiro"`, `nome_aliado`; máximo 6 vivos |
| `transformacao` | só ULT: `dano_extra`, `resistencia`, `tamanho`, `efeito` + `intervalo` |
| `bumerangue` | vai e volta acertando nas duas passagens (ex.: Batarangue) |
| `fumaca` | some invulnerável por `duracao` s e bate por trás (ex.: Bomba de Fumaça) |
| `veiculo` | atravessa a arena atropelando; `morcegos` persegue se errar (ex.: Batmóvel) |
| `construto` | objeto gigante cai no alvo, com `lentidao` (ex.: Punho do Lanterna) |
| `anel` | anel em volta pulsando ondas por `duracao` s (ex.: Juramento) |
| `armadilha_explosiva` | explode em área e deixa casca que atordoa (ex.: Banana Explosiva) |
| `machadadas` | golpes em arco em sequência, último atordoa (ex.: Machado Ancestral) |
| `raio_continuo` | raio mirado por `duracao` s, `dano_por_segundo` (ex.: Bafo Atômico) |
| `laco` | enrola no inimigo, segura e arremessa (ex.: Laço da Verdade) |
| `roubo_especial` | agarra, drena e rouba o especial a 70% (ex.: Toque Absorvente) |
| `absorcao` | agarra drenando e arremessa na parede (ex.: Absorção Total) |
| `cone` | cone na frente, com lentidão (ex.: Sopro Congelante) |

Passivas: `regeneracao` (`por_segundo`), `furia` (`dano_extra` com vida
baixa), `furia_limiar` (bônus abaixo de um limiar de vida), `carga_tempo`
(dano sobe com o tempo), `carga_ult`, `dreno_contato` (cura por golpe corpo
a corpo), `esquiva_primeira`, `escudo_periodico` (`intervalo` em s **ou**
`a_cada_vida`, ex. 0,25), `desvio` (`chance`), `resistencia` (`reducao`),
`roubo_de_vida` (`fracao`), `sorte` (`chance`, `multiplicador`),
`velocidade` (`extra`), `aliado_periodico`, `coragem`, `firmeza`.
Tiros aceitam `desenho: "carta"`, `sequencia`, `dano_ultimo`,
`empurrao_ultimo`, `area_raio`/`area_dano`, `carrega` (aviso antes do
golpe) e `veneno`; personagem aceita `cor_time`, `cor_borda`,
`soco_contato` e `ficha`. Rosto: olhos bravos/redondos/lentes/fechados/
vermelhos/amendoados/brancos_angulares/amarelos, boca
sorriso/sorriso_lado/reta/dentes/aberta/seria/batom/presas, detalhe
nenhum/cabelo/cabelo_longo/chifres/orelhas/mascara/mascara_morcego/
mascara_domino/mascara_deadpool/mascara_capitao/focinho_dentes/
focinho_presas/cabelo_barba/caveira/capacete/faixa/capuz, `detalhe2`
(cabelo_espetado/cabelo_curto/cabelo_superman/tiara/faixa_mecha/faixa) e
`atras` (orelhas_morcego/placas_dorsais/asas), com cores próprias.
Exemplos completos: `chars/gambit.py`, `chars/batman.py`,
`chars/mulhermaravilha.py`. Erro de digitação para com mensagem em português dizendo o que
corrigir.

Para testar no motor, na pasta `pacote-jocasta/motor/`:

```bash
python3 verificar.py                 # desenha todo mundo e roda luta rápida
python3 balance.py exemplo_base hulk # vitórias e duração em várias seeds
STILLS=6,48,fim python3 batalha.py exemplo_base hulk   # fotos da luta
python3 batalha.py exemplo_base hulk # vídeo completo, já equilibrado
```

Meta igual à do site: 40–60% de vitórias e luta de 35–55 s depois do
equilíbrio do `batalha.py`.

**Estado da sincronização (21/12/2026):** site e motor Python (pacote
próprio, versão 1.3-jocasta) têm o mesmo elenco de 19 personagens (Darkseid
é chefe nos dois mundos; no Python ele ainda não tem arquivo próprio), os
mesmos power-ups — incluindo ímã, espelho, bomba-relógio e cogumelo — e os
mesmos eventos raros (Arena Quebrou, Joia da Realidade, Portal e Thanos
invasor; no Python, force com `EVENTO=portal` etc. e power-ups com
`FORCE_PU=ima,espelho,relogio,cogumelo`). Thor, Loki, Capitão América,
Caveira Vermelha e Superman, que no site vivem em `chars.js`, no Python
são arquivos curtos da base, com os mesmos números. Build muito defensiva (escudo + cura + lentidão
juntos) alonga a luta; se passar de 1 minuto sempre, troque um slot por dano.

## 8. Mandar para a Ultronica programar no motor dela

A base do Python vive no pacote próprio justamente para não mexer no pacote
oficial. Quando um personagem ficar pronto e aprovado:

1. Mande para a Ultronica o arquivo `chars/<id>.py` (a descrição curta) junto
   com a ficha e uma imagem do rosto — é o mesmo pacote de sempre.
2. Se ela quiser a base inteira no motor dela, mande também `chars/_base.py`
   e este guia: o arquivo começa com `_`, então o `verificar.py` dela não o
   confunde com personagem, e nenhum personagem existente muda.
3. Nada vai sem aprovação: personagem novo entra no elenco oficial só depois
   do OK dela e de quem aprova o calendário.

