#!/usr/bin/env python3
"""KHC Awards · Semana 12: ~67 s, plataforma 8-bit com swing (168 BPM).

Garantidos (fanfarra), os primeiros rebaixados (terror), as brigas de
playoffs e queda (fase tensa "final", com pausas mais longas para leitura),
Guilhotina em terror, NBA/Cocoricó e o fim com o gancho da Prévia S13.
Tempos = os da timeline de video/2026/awards12/index.html; R() soma as pausas.

Uso: python3 scripts/trilha/2026/awards12.py SAIDA [--video VIDEO.mp4]
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from chiptune import Track, note, notes, remap, run

HOLDS = [(9.0, 1.6), (15.0, 1.4), (21.4, 2.0), (27.4, 2.0), (34.4, 2.2), (38.4, 0.6), (42.4, 0.6), (47.4, 0.6), (51.9, 0.6), (55.8, 0.6)]
R = remap(HOLDS)

t = Track(dur=R(56.5), bpm=168, grid=1.2, seed=1212, swing=0.12)

# Abertura
t.console_on(0.0)
t.hit(0.05, notes("C4 E4 G4 C5"), dur=1.15)
for i, x in enumerate((0.25, 0.41, 0.57, 0.73)):
    t.blip(x, note("C5") + 3 * i)
t.play(1.2, R(10.0), "plataforma")

# Garantidos: um "1-up" por liga
for i in range(5):
    t.coin(R(3.5 + i * .35))
t.stage_clear(R(5.4))

# Os primeiros rebaixados (terror)
t.play(R(10.0), R(16.0), "carrasco")
for i in range(3):
    t.chop(R(10.8 + i * .5))
t.toll(R(12.3), "E2")

# Brigas (tensa)
t.play(R(16.0), R(35.0), "final")
for a in (16.0, 22.0, 28.0):
    t.blips(R(a + .5), R(a + 1.4), 6, base="C5", step=1, vel=0.4)
t.low_life(R(29.0), R(29.8))


def premio(a, sfx):
    t.blips(R(a + .35), R(a + .5), 2, base="E5")
    t.coins(R(a + .4), R(a + 1.2))
    sfx(R(a + 1.4))


t.play(R(35.0), R(43.0), "chefao")
premio(35.0, t.damage)  # massacre do satanás
premio(39.0, t.power_up)  # duzentão

# Guilhotina
t.play(R(43.0), R(48.0), "carrasco")
t.chop(R(44.3))
t.stamp(R(45.5))

# NBA e Cocoricó
t.play(R(48.0), R(52.5), "plataforma")
t.power_up(R(48.4))
t.stamp(R(49.2))

# Fim
t.play(R(52.5), R(56.5), "final")
t.countdown(R(52.7), R(53.1))
t.coin(R(54.0))
t.save_beep(R(54.7))

for p in (3.0, 10.0, 16.0, 22.0, 28.0, 35.0, 39.0, 43.0, 48.0, 52.5):
    t.warp(R(p))

run(t)
