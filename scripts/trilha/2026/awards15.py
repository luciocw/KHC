#!/usr/bin/env python3
"""KHC Awards · Semana 15 — Playoffs: ~88 s.

Eliminados de A/B/C/D em plataforma, o clímax da Elite (Gordinhas 12-2 fora)
em chefão, semifinais em plataforma com a reedição da final de 2025 em chefão
e o gancho da primeira final da Elite em herói.
Tempos = os da timeline de video/2026/awards15/index.html; R() soma as pausas.

Uso: python3 scripts/trilha/2026/awards15.py SAIDA [--video VIDEO.mp4]
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from chiptune import Track, note, notes, remap, run

HOLDS = [(12.9, 1.2), (20.4, 1.0), (26.9, 1.0), (34.4, 1.2), (44.9, 1.6),
         (52.4, 1.2), (57.9, 0.9), (63.4, 0.9), (68.9, 0.9), (76.9, 0.8)]
R = remap(HOLDS)

t = Track(dur=R(77.5), bpm=168, grid=1.2, seed=1516, swing=0.12)

# abertura
t.console_on(0.0)
t.hit(0.05, notes("C4 E4 G4 C5"), dur=1.15)
t.blip(0.25, note("E5"))
t.blip(0.43, note("G5"))
t.alarm(1.3, 0.4)  # 10 eliminados, 1 final definida
t.play(1.2, R(35), "plataforma")

# Série A: favorito caiu, decreto cumprido
t.blips(R(4.95), R(5.7), 4, base="C5", step=1, vel=0.4)
t.duck(R(6.7), R(7.3))
t.stamp(R(6.7))  # favorito caiu
t.duck(R(8.1), R(8.7))
t.stamp(R(8.1))  # decreto cumprido
t.coin(R(8.9))
t.ba_dum_tss(R(10.1))  # o plano era perfeito

# Série B: segue lanterna
t.blips(R(13.95), R(14.7), 4, base="E5", step=1, vel=0.4)
t.duck(R(17.3), R(17.9))
t.stamp(R(17.3))  # segue lanterna
t.low_life(R(17.9), R(18.7))

# Série C: apagou o fogo
t.blips(R(21.45), R(22.2), 4, base="E5", step=1, vel=0.4)
t.duck(R(23.4), R(24.0))
t.stamp(R(23.4))  # apagou o fogo
t.coin(R(24.2))

# Série D: 191 no favorito
t.blips(R(27.95), R(28.7), 4, base="G5", step=1, vel=0.4)
t.duck(R(29.7), R(30.3))
t.stamp(R(29.7))  # 191!
t.coins(R(30.5), R(31.2))
t.duck(R(31.7), R(32.3))
t.stamp(R(31.7))  # favorito caiu

# Elite: caiu o favorito dos favoritos
t.play(R(35), R(45.5), "chefao")
t.low_life(R(35.4), R(36.4))
t.duck(R(37.6), R(38.2))
t.stamp(R(37.6))  # 12-2 e fora
t.duck(R(40.4), R(41.0))
t.stamp(R(40.4))  # caiu e foi pra final
t.ba_dum_tss(R(41.2))

# semifinais da A: reedição da final de 2025, pacto em teste
t.play(R(45.5), R(53), "chefao")
t.blips(R(45.95), R(46.7), 4, base="C5", step=1, vel=0.4)
t.duck(R(48.5), R(49.1))
t.stamp(R(48.5))  # pacto em teste
t.low_life(R(49.3), R(50.1))

# semifinais B, C e D
t.play(R(53), R(69.5), "plataforma")
for a in (53, 58.5, 64):
    t.blips(R(a + .45), R(a + 1.2), 4, base="E5", step=1, vel=0.4)
    t.coin(R(a + 2.4))
    t.duck(R(a + 2.4), R(a + 2.9))

# fecho: a primeira final da Elite
t.play(R(69.5), R(77.5), "heroi")
t.countdown(R(69.7), R(70.1))
t.duck(R(71.9), R(72.5))
t.stamp(R(71.9))  # a primeira final
t.save_beep(R(75.2))

for p in (4.5, 13.5, 21, 27.5, 35, 45.5, 53, 58.5, 64, 69.5):
    t.warp(R(p))

run(t)
