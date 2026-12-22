#!/usr/bin/env python3
"""KHC Awards · Semana 13 (falta 1 rodada): ~117 s, plataforma 8-bit com swing.

Garantidos (fanfarra), rebaixados (terror), as tabelas das divisões e os jogos
da última rodada com o que acontece se vencer ou perder, já com o desempate por
pontos (fase tensa "final", pausas longas para leitura), Guilhotina em terror,
Burgundy/Cocoricó e o fim com o gancho da Prévia S14.
Tempos = os da timeline de video/2026/awards13/index.html; R() soma as pausas.

Uso: python3 scripts/trilha/2026/awards13.py SAIDA [--video VIDEO.mp4]
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from chiptune import Track, note, notes, remap, run

HOLDS = [(9.0, 1.8), (15.0, 1.8), (20.4, 2.6), (25.9, 2.6), (33.0, 4.0), (38.4, 2.6), (44.5, 4.0), (49.9, 2.6), (57.0, 4.0), (62.4, 2.6), (68.5, 4.0), (73.9, 1.0), (78.4, 1.0), (82.3, 0.6)]
R = remap(HOLDS)

t = Track(dur=R(83.0), bpm=168, grid=1.2, seed=1313, swing=0.12)

t.console_on(0.0)
t.hit(0.05, notes("C4 E4 G4 C5"), dur=1.15)
for i, x in enumerate((0.25, 0.41, 0.57, 0.73)):
    t.blip(x, note("C5") + 3 * i)
t.play(1.2, R(10.0), "plataforma")
for i in range(5):
    t.coin(R(3.5 + i * .35))
t.stage_clear(R(5.4))

# Rebaixados
t.play(R(10.0), R(16.0), "carrasco")
for i in range(6):
    t.chop(R(10.65 + i * .3))
t.toll(R(12.5), "E2")


def tabela(a, sfx):
    t.blips(R(a + .35), R(a + .8), 6, base="C5", step=1, vel=0.45)
    t.coins(R(a + .9), R(a + 1.6))
    t.blip(R(a + 1.8), note("A5"))
    sfx(R(a + 2.1))


t.play(R(16.0), R(69.5), "final")
tabela(16.0, t.stamp)
tabela(21.5, t.damage)
tabela(34.0, t.stamp)
tabela(45.5, t.damage)
tabela(58.0, t.stamp)
for a in (27.0, 39.5, 51.0, 63.5):
    t.blips(R(a + .5), R(a + 1.6), 5, base="E5", step=2, vel=0.45)
    t.alarm(R(a + .4), 0.3)

t.play(R(69.5), R(74.5), "carrasco")
t.chop(R(70.8))
t.stamp(R(72.0))

t.play(R(74.5), R(79.0), "plataforma")
t.power_up(R(74.9))
t.stamp(R(75.9))
t.sad_trombone(R(76.4))

t.play(R(79.0), R(83.0), "final")
t.countdown(R(79.2), R(79.6))
t.coin(R(80.5))
t.save_beep(R(81.2))

for p in (3.0, 10.0, 16.0, 21.5, 27.0, 34.0, 39.5, 45.5, 51.0, 58.0, 63.5, 69.5, 74.5, 79.0):
    t.warp(R(p))

run(t)
