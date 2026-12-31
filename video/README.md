# Vídeos curtos da KHC (9:16)

Os vídeos são páginas HTML animadas, gravadas quadro a quadro pelo Chromium e codificadas com ffmpeg. A trilha vem de `scripts/trilha/`.

- `engine.js` / `engine.css`: timeline (`seek(t)`), HUD, cards de confronto, selos de zoeira, legendas, transições e fade. As cores e fontes são as da KHC.
- `fetch_rodada.py`: baixa da Sleeper os confrontos da semana de todas as ligas (`data.json`) e os avatares.
- `fetch_guilhotina.py`: baixa a KHC Guilhotina (`guilhotina.json`): vivos, cortados por rodada, quem escapou por pouco e os donos da KHC que não estão na liga.
- `fetch_tambem.py`: baixa a KHC NBA (Burgundy) e a Cocoricó Premier League (`tambem.json`).
- `decididos.py`, `cenarios.py`, `ultima.py`: contas da reta final (quem já está classificado ou rebaixado, o que cada time precisa, o que muda ao vencer ou perder na última rodada). Gravam o `.json` na pasta do vídeo.
- `<ano>/<pasta>/`: um vídeo por pasta, separado por temporada (`2026/awards15/`), porque os nomes se repetem todo ano.
- `render.cjs`: grava o vídeo (`--stills` gera PNGs para conferir quadros soltos).
- `fonts/`: fontes embutidas nos vídeos (Archivo, Press Start 2P, Space Mono, Vazirmatn).

## Estilo de som por temporada

Os MP4 finais não ficam guardados (decisão do dono). O que fica é o que permite refazer cada vídeo: as cenas, os dados, a trilha e o estilo de som da temporada.

| Temporada | Som |
|---|---|
| 2026 | 8-bit, estilo Super Mario: trilha de jogo de plataforma com swing (fase `plataforma` do `scripts/trilha/chiptune.py`, `Track(bpm=168, swing=0.12)`), música contínua, sem pratos e com efeitos sem chiado. Guilhotina com as fases de terror; dossiês e plantões com a fase `policial` |
| 2027 | A decidir. Registre aqui antes do primeiro vídeo da temporada |

## Vídeos da temporada 2026

As pastas abaixo ficam em `video/2026/`. Cada uma tem as cenas (`index.html`) e os dados daquela semana, guardados como estavam (`data.json` das ligas, `guilhotina.json`, `tambem.json` com NBA e Cocoricó). Alguns têm também o roteiro combinado com o dono (`BRIEFING.md`) e o script que fez as contas da semana (`.py`). A trilha de cada vídeo fica em `scripts/trilha/2026/<pasta>.py`. Os MP4 finais não ficam guardados. Para ter o arquivo de novo, grave a pasta (comandos abaixo). O vídeo sai igual porque os dados ficaram salvos; só os logos dos times são baixados de novo.

| Data | Pasta | Vídeo | Roteiro | Trilha |
|---|---|---|---|---|
| — | — | KHC Awards · Semana 4 (só a trilha ficou no repositório) | — | `awards4.py` |
| out. | `semana5/` | KHC Confrontos · Semana 5 (TNF) | — | `semana5.py` |
| 13/10 | `awards5/` | KHC Awards · Semana 5: o Vigarista no "Ladrão de Vitórias" | — | `awards5.py` |
| 15/10 | `previa6/` | KHC Prévia · Semana 6: duelo do Vigarista, denúncia "Complô da KHC?" | — | `previa6.py` |
| 16/10 | `guilhotina/` | Apresentação da KHC Guilhotina (cortes com a lâmina, trilha de terror) | — | `guilhotina.py` |
| 20/10 | `awards6/` | KHC Awards · Semana 6, com a Guilhotina | — | `awards6.py` |
| 21/10 | `imperius/` | Dossiê Imperius Rex FC: zoeira com o dono da liga ("Ditador Rique Infantinno") | — | `imperius.py` |
| 21/10 | `previa7/` | KHC Prévia · Semana 7: rivalidade máxima, Plantão KHC (dossiê CENSURADO), Guilhotina, NBA e Cocoricó | `BRIEFING.md` | `previa7.py` |
| 27/10 | `awards7/` | KHC Awards · Semana 7: o lag do ferpetucco, caçador de donos, Guilhotina, NBA e o Kane na Cocoricó | `BRIEFING.md` | `awards7.py` |
| 28/10 | `previa8/` | KHC Prévia · Semana 8: tabelas, Modo Furtivo do VoliBEARS, Guilhotina, NBA e Cocoricó | — | `previa8.py` |
| 03/11 | `awards8/` | KHC Awards · Semana 8: lag em dobro, o Vigarista derruba o Ditador, VoliBEARS abatido, a vaca do Cruise | — | `awards8.py` |
| 05/11 | `previa9/` | KHC Prévia · Semana 9: decreto do Ditador Henrique I, tabelas após a rodada 8 | — | `previa9.py` |
| — | — | KHC Awards · Semana 9 (não foi feito) | — | — |
| 13/11 | `previa10/` | KHC Prévia · Semana 10: o Vigarista decapitado, tabelas com o TNF, Guilhotina ao vivo | — | `previa10.py` |
| 17/11 | `awards10/` | KHC Awards · Semana 10: DENÚNCIA do Ditador, líder derrubado, folga das Gordinhas | `BRIEFING.md` | `awards10.py` |
| 18/11 | `previa11/` | KHC Prévia · Semana 11: contagem regressiva e zonas de queda das Séries A, B e C | — | `previa11.py` |
| 24/11 | `awards11/` | KHC Awards · Semana 11: quem já está decidido (100% de certeza, `decididos.py`), especial "Parabéns, Ditador!" | `BRIEFING.md` | `awards11.py` |
| 24/11 | `chances/` | Especiais "faltam 3": Corrida aos Playoffs (`playoffs.html`) e Luta contra a Queda (`rebaixamento.html`), com o que cada time precisa (`cenarios.py`) | — | `chances_playoffs.py`, `chances_queda.py` |
| 01/12 | `awards12/` | KHC Awards · Semana 12: garantidos, os primeiros rebaixados e as brigas de playoffs e queda (faltam 2) | `BRIEFING.md` | `awards12.py` |
| 04/12 | `previa13/` | KHC Prévia · Semana 13: os jogos que decidem playoffs e queda (placar pós-TNF), Vaquito × Satanás | `BRIEFING.md` | `previa13.py` |
| 08/12 | `awards13/` | KHC Awards · Semana 13: garantidos, rebaixados, tabelas de todas as ligas e os jogos da última rodada com a conta de PF (falta 1) | `BRIEFING.md` | `awards13.py` |
| 15/12 | `awards14/` | KHC Awards · Semana 14: zoeira com os rebaixados de A, B e C (especial Vigarista), classificados de Elite, A, B, C e D e o calendário dos playoffs | `BRIEFING.md` | `awards14.py` |
| 15/12 | `cataratas/` | Especial Cataratas do Rebaixamento: os 9 rebaixados de A, B e C despencando de barril pela cascata (clímax do Vigarista), fecho "Agora a disputa é pelo Toilet Bowl" | `BRIEFING.md` | `cataratas.py` |
| 16/12 | `previa15/` | KHC Prévia · Semana 15: playoffs (semis da Elite, quartas de A, B, C e D), pacto do Satanás em revisão, Guilhotina com dois eliminados por vez, aviso de logo, NBA e Cocoricó | `BRIEFING.md` | `previa15.py` |
| 22/12 | `awards15/` | KHC Awards · Semana 15: eliminados de A, B, C, D e Elite (favoritos caídos, Gordinhas 12-2 fora), semifinais das séries e o gancho da primeira final da Elite | `BRIEFING.md` | `awards15.py` |
| 23/12 | `previa16/` | KHC Prévia · Semana 16: semifinais de A, B, C e D (subida e Elite 2027 em jogo), campanha dos finalistas e card Rivais 5-5, primeira final da Elite, Guilhotina, NBA e Cocoricó | `BRIEFING.md` | `previa16.py` |
| 24/12 | `natal/` | Especial de Natal (37,7s): parabéns a todos e festas de família, rivalidades Fernando × Vaquito e Robson × Khrstxn, Vigarista e Ceará Dolphins chorando abrindo o presente com a letra da nova série (B e C) | `BRIEFING.md` | `natal.py` |
| 29/12 | `awards16/` | KHC Awards · Semana 16 (2min45): capa AWARDS 2026 com grade de logos, tabelas da Cocoricó e da NBA, título da Elite, final da Série A sob investigação (plantão policial), finalistas de B, C e D, Guilhotina com 4 finalistas e o mapa das finais da Semana 17; legenda em bloco a 20 cps | `BRIEFING.md` | `awards16.py` |
| 31/12 | `anonovo/` | Feliz Ano Novo (37,5s): contagem regressiva com fogos, campeão da Elite, as finais de A, B, C e D e os 4 finalistas da Guilhotina | `BRIEFING.md` | `anonovo.py` |

Os vídeos sem `BRIEFING.md` foram combinados direto na conversa. A ideia de cada cena está no `index.html` e nas mensagens de commit (`git log -- video/<pasta>`, sem o ano: até 22/12/2026 as pastas ficavam direto em `video/`). Daqui em diante, salve o roteiro em `video/<ano>/<pasta>/BRIEFING.md` junto com o vídeo e acrescente uma linha nesta tabela.

Para gravar um vídeo antigo de novo:

```bash
python3 video/fetch_rodada.py <semana> /tmp/logos                       # só para baixar os logos (não grave por cima da pasta: o data.json seria trocado pelo de hoje)
cp -r /tmp/logos/assets video/<ano>/<pasta>/
node video/render.cjs video/<ano>/<pasta>/index.html /tmp/v.mp4
python3 scripts/trilha/<ano>/<pasta>.py saida --video /tmp/v.mp4
```

## Fazer um vídeo novo

```bash
python3 video/fetch_rodada.py 16 video/2026/previa16                # dados + avatares
cp video/2026/previa15/index.html video/2026/previa16/              # e reescreva as cenas e os textos
node video/render.cjs video/2026/previa16/index.html /tmp/v.mp4     # ~1 min
python3 scripts/trilha/2026/previa16.py saida --video /tmp/v.mp4    # trilha + mux
```

## Regras de legibilidade (celular)

- Nomes de time com pelo menos 40 px, pontos com 54 px e legenda com 68 px, em 1080×1920.
- Nada de print de tabela: todo texto é renderizado.

Os avatares não vão para o git (`.gitignore`). O `fetch_rodada.py` baixa de novo.

## Elenco e regras da zoeira

- **Imperius Rex FC** e **Public Enemy #1** são os donos das ligas KHC. Todo vídeo deve zoar os dois de alguma forma (um selo, uma legenda, o fim…), mesmo quando eles não são o assunto da semana.
- O dono do **Imperius Rex FC** (RiqueSantos) tem o apelido de **"Ditador Rique Infantinno"**. Na Cocoricó Premier League, o time dele é o "North London Dictator" (torce pro Tottenham). É comissário da NBA (National Burgundy Association), mas não tem time lá nesta temporada. Isso já foi zoado: não precisa citar em todo vídeo.
- **Public Enemy #1** (Khrstxn), o outro dono da KHC, é **"o Satanás"**: o próprio Ditador o chama assim. Usar quando ele aparecer.
- **Rodolfo92** (Cruise Basketball, Cruise Sport Club e New England Patriotas) é **"o Vaquito"**, nunca "a vaca" (pedido do dono). A piada continua: "o Vaquito segue em cima da árvore" enquanto estiver invicto na NBA.
- **Elenco de apelidos:** o Ditador, o Satanás, o Vigarista e o Vaquito.
- **Caipiracicaba** tem o apelido de **"o Vigarista"** (inspirado no Dick Vigarista da Corrida Maluca). Use o apelido quando ele aparecer. **Menos ênfase nele:** só ganha cena ou prêmio próprio se houver algo marcante (derrota muito grande, vitória relevante). Fora isso, não citar sozinho.
- **Toda Prévia e todo Awards falam de todas as ligas**: Elite, A, B, C, D, Guilhotina e, quando houver assunto, KHC NBA (Burgundy) e Cocoricó Premier League (`video/fetch_tambem.py`).
- **Nos vídeos, cite sempre o nome do time, nunca o nome da pessoa** (os cards e prints trazem nomes; no vídeo vai o time: "Los Pollos Hermanos", não "Lucio").
- **Ganchos entre os vídeos:** toda Prévia termina com um gancho para o Awards (ex.: "Sábado tem Awards. Quem leva a Bola Murcha?", ou uma pergunta/aposta sobre um confronto da semana), e todo Awards termina com um gancho para a próxima Prévia (o confronto que vem aí, uma briga na zona, uma conta que ficou em aberto). Sempre que possível, o Awards responde ao gancho deixado pela Prévia ("Na Prévia, apostamos…") e vice-versa.
- A zoeira é liberada com todos os participantes, sempre com base nos números reais da rodada. Antes de afirmar "venceu/perdeu", confira quem enfrentou quem (`data.json`: cada item de `matchups` é um par de adversários).
- **KHC Guilhotina** (liga de 23 times, sem V–D): a cada rodada, a menor pontuação entre os vivos é cortada. Não tem juiz, imunidade, líder nem classificação: só vivos e cortados. O Vigarista corre o mesmo risco. Imperius Rex FC e Public Enemy #1 **não** estão na Guilhotina: zoar o "medo da lâmina". A partir da Semana 6, ela entra no Awards e na Prévia (`python3 video/fetch_guilhotina.py video/<ano>/<pasta>`).
- Trilha: o padrão é a fase `plataforma` (Mario). Na Guilhotina, use as fases de terror (`terror`, `carrasco`, `assombrada`) com os efeitos `chop` e `toll`. Em dossiê, plantão ou investigação, use a fase `policial`.
