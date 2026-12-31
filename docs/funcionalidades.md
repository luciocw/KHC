# Funcionalidades do site

Cada tela, com o endereço e o arquivo onde ela está. A Champions KHC tem página própria ([`copa.md`](copa.md)) e as Lendas também ([`lendas.md`](lendas.md)).

## Navegação

- **6 abas no menu:** Ligas, Top Scorers, Power Ranking, Lendas KHC, Temporadas e Regras. Fora do menu: Início (página principal, pelo logo), Também na KHC (ícone de grade). A Champions KHC é uma aba de Ligas.
- **Endereço por tela** (dá para compartilhar): `#/ligas/2026/a`, `#/top/2026`, `#/jogador/<usuario>`. Roteamento em `js/app.js` (`hashFor` / `parseHash`).
- **Landing** (`js/landing.js`): na 1ª visita pela raiz do site, abre uma apresentação curta da KHC. "Ver as ligas" leva ao hub e, dali em diante, a raiz abre o hub direto. Links com endereço (`#/ligas/…`, compartilhados ou do app instalado) nunca passam pela landing, e quem já usava o hub também não. `#/inicio` abre a landing a qualquer momento (link de divulgação e botão em Regras). O botão "Quero jogar" ainda não tem destino: entra quando houver link de inscrição.
- **App na tela inicial:** manifest e ícones em `assets/app/`. No Android, instala pelo Chrome; no iPhone, pelo Safari (Compartilhar → Adicionar à Tela de Início).

## Telas

- **Ligas** (`tabs/ligas.js`): uma série por vez, com zonas de acesso, playoffs e rebaixamento por temporada (na temporada fechada, quem caiu vem marcado no `data/<ano>.json`, campo `relegated`, porque a regra mudou: em 2025, mata-mata da queda; de 2026 em diante, os últimos da temporada regular), e medalhas (com o número dentro) na classificação final. Os botões Baixar e Compartilhar geram um PNG da tabela. O seletor **Tabela · Chances · Rodada · Playoffs** troca a visão.
  - **Chances** (`tabs/chances.js`, `simulateOdds`): Playoffs % e Queda %, por simulação do resto da temporada regular, calibrada com o histórico de ligas 10/6 do Sleeper. Atualiza quando a rodada fecha.
  - **Rodada** (`tabs/rodada.js`, rota `#/rodada/<ano>/<série>/<semana>`, que abre Ligas nessa visão): confrontos e placar da semana (‹ semana ›), rótulos de playoff (Final, 3º lugar, Semifinal…) e exportação em PNG. Destaques: maior pontuação, maior vitória e jogo mais apertado.
  - **Playoffs** (`tabs/chaveamento.js`, chave interna `chaveamento`): playoffs de cada série.
    - Elite: semis 1º×4º e 2º×3º (semana 15), final e 3º lugar (16).
    - Séries A–D: 1º e 2º folgam; quartas 4º×5º e 3º×6º (15), semis e 5º lugar (16), final e 3º lugar (17).
    - Na temporada regular mostra a projeção pela tabela de hoje, com a chance de playoffs de cada time; depois, o chaveamento do Sleeper com placares. Encerrada a semana, o placar final já define quem avança, mesmo antes de o Sleeper marcar o vencedor (`fillBracketWinners`). Nas semanas de playoff, Ligas abre direto em Playoffs. Exporta em imagem.
- **Champions KHC** (aba Champions em Ligas, `tabs/copa-ucl.js`): fase de liga, jogos por rodada e mata-mata; ver [`copa.md`](copa.md).
- **Top Scorers** (`tabs/top-scorers.js`): filtro por série e "Incluir Elite" (desligado por padrão, para não duplicar time). Baixar e Compartilhar geram PNG da lista com o filtro atual; em "Todas", só o Top 20.
- **Power Ranking** (`tabs/power-ranking.js`): tiers S Favoritos · A Candidatos · B Meio de tabela · C Pressionados · D Lanternas, por posição (10/20/40/20/10%). PWR = 50% força (all-play semana a semana contra as Séries A–D) + 30% aproveitamento + 20% fase (últimas 3 semanas). Sem Elite. Exporta PNG.
- **Lendas KHC** (`tabs/lendas.js`): ver [`lendas.md`](lendas.md).
- **Temporadas** (`tabs/temporadas.js`) e **Regras** (`tabs/regras.js`, que explica as contas para o público).
- **Perfil do jogador** (`ui/drawer.js`): lateral no desktop, bottom sheet no celular. No topo, **Situação em <ano>** (`ui/situacao.js`): posição, V–D e zona em cada divisão (com as chances de playoffs e queda), Elite, Guilhotina (vivo/cortado), Champions KHC (posição na fase de liga ou fase do mata-mata, adversário e placar) e o lugar no Hall da Fama. Em **Conquistas**: ouro, prata, bronze e **rebaixamentos** (de fato: a divisão do ano seguinte é mais baixa; sem ano seguinte, vale o rebaixamento gravado no fechamento); no histórico, a temporada em que caiu aparece como "7º · caiu". Conta em `seriesMovements` (`js/derivations.js`). O Voltar do navegador fecha o perfil sem sair da tela; usuário inexistente na URL mostra "Jogador não encontrado". Botão "Lembrar: este sou eu" guarda o usuário no aparelho (`localStorage` `khc_me`).
- **Busca "Como estou na KHC?"** (`ui/situacao.js`, topo de Ligas): usuário do Sleeper ou nome do time, sem diferenciar maiúsculas e acentos (inclui quem só está no histórico); Enter abre o primeiro resultado. Com usuário lembrado, aparece o atalho **Minha situação**.

## Liga encerrada com a temporada aberta

Quando o Sleeper encerra uma liga (`status: complete`), o site troca líder por campeão sem esperar o fechamento da temporada: Início, Ligas, Temporadas (pódio), situação e perfil (colocação final e medalha). A Elite termina na semana 16; as divisões, na 17. A ordem final sai de `finalOrderOf` (`js/derivations.js`). Os Pontos KHC e as Lendas esperam o `data/<ano>.json`.

## Início (`#/hub`, página principal)

`tabs/inicio.js`: a primeira página que abre (endereço vazio também cai nela). Não tem item no menu: volta-se a ela tocando no logo da KHC no topo, à esquerda.

- **Destaque principal:** fundo com textura nas cores da liga e o escudo grande, título condensado. Os slides passam sozinhos (resumo da semana, Elite, divisões A–F e Champions KHC), com contador, setas e barra de progresso. Pausa com o mouse em cima e para ao tocar numa seta ou num card; respeita "reduzir movimento".
- **Cards em carrossel**, um por slide, que levam à tela de cada um.
- **Minha KHC:** o usuário lembrado (`khc_me`) no centro e, em volta, as divisões, a Elite e a Champions KHC com a situação de cada uma. Sem usuário lembrado, a busca.
- **Outras ligas:** Guilhotina (com o status do usuário lembrado), Cocoricó Premier League e National Burgundy Association.

## Também na KHC

`tabs/tambem.js`: página fora do menu, com abas por liga, botão Voltar para a NFL e um atalho discreto (ícone de grade) no topo. Aparece em Regras e, na entressafra da NFL, como cartão na aba Ligas.

- **KHC Guilhotina** (`#/guilhotina`, `tabs/guilhotina.js`; o link antigo `#/ligas/<ano>/g` redireciona): vivos ordenados pela pontuação da semana, zona de corte quando todos já pontuaram (dois times a partir da rodada 14 em 2026), final na semana 17 entre os 4 que sobrarem, pela maior pontuação (`guillotine` em `js/config.js`), e os cortados com a rodada do corte. Fica fora de Rodada, Top, Power e Chances. Exporta PNG.
- **Premier League** (`#/premier`): tabela da Cocoricó Premier League (V–E–D, PF, PC, eficiência de escalação) com exportação.
- **NBA** (`#/nba`): KHC NBA League · National Burgundy Association, liga nova em 2026/27 (6 times). Mesma tabela, com V–D, e Rodada (`#/nba/rodada/<semana>`) com destaques e exportação, como a da NFL. Antes do draft, mostra só os times que já entraram.

## Qualidade

- **Números:** pontos com 1 casa decimal e vírgula (`fmtPts`), na tela e nas imagens exportadas.
- **Estados:** carregando (skeleton), erro com "Tentar de novo", cache, falha parcial e vazio.
- **Mobile-first:** navegação inferior fixa abaixo de 1024px, contraste AA e alvos de pelo menos 44px.
