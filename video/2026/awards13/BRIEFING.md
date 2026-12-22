# KHC Awards · Semana 13 (falta 1 rodada)

Pedido do dono: mostrar quem já está nos playoffs, quem já caiu e os confrontos da última rodada que decidem as vagas e a queda, levando em conta os pontos (PF). Mostrar as tabelas de Elite e das Séries A, B, C e D. Citar a Guilhotina, a Cocoricó e a NBA (Burgundy). Dar tempo de leitura para jogos e tabelas.

Este vídeo funciona também como prévia da rodada 14: os confrontos mostrados são os da última rodada.

## Dados

- Sleeper, após a rodada 13: `data.json`, `guilhotina.json` e `tambem.json`.
- `decididos.json` (`video/decididos.py`): classificados e rebaixados com 100% de certeza.
- `cenarios.json`: `video/cenarios.py 13 14 video/2026/awards13`.
- `ultima.json` (`video/ultima.py`): para cada time, o que acontece se VENCER ou PERDER na rodada 14 (playoffs e queda). Quando só sobra empate em vitórias, guarda a diferença de PF até a linha de corte. Em confronto direto, quem já está à frente no PF e vence fica à frente; por isso Santa Cruz × Caipiracicaba é "quem perder, cai" (100%).
- `standings.py`: posição e chances do site após a rodada 13 (prints do dono), aplicadas em `data.json`.

## Roteiro (83 s de cena, cerca de 117 s com as pausas de leitura)

1. Abertura: "Falta 1. Uns já comemoram. Outros já arrumam as malas."
2. Garantidos nos playoffs, por liga.
3. Rebaixados (6 times).
4. Elite: tabela; Public Enemy × Diogoashura vale a vaga.
5. Séries A, B, C e D: tabela e, em seguida, os jogos da rodada 14 com "se vencer / se perder" e a folga de PF.
6. Guilhotina: markinhosfc11 cortado.
7. Vaquito na Árvore: Cruise Basketball 7–0, venceu o Satanás; na Cocoricó, o Ditador caiu do vice para o 4º.
8. Fim: chamada para a Prévia da Semana 14 e o aviso da Copa KHC 2027.

## Trilha

`scripts/trilha/2026/awards13.py`, com as mesmas pausas (`HOLDS`) do `index.html`.
