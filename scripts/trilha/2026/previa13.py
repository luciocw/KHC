#!/usr/bin/env python3
"""KHC Prévia · Semana 13 (penúltima rodada, com o TNF já jogado): ~52 s.

Os jogos que decidem playoffs e queda (fase tensa "final", pausas longas
para leitura), Guilhotina ao vivo em terror, Vaquito × Satanás na NBA,
o Ditador vice de novo na Cocoricó e o gancho para o Awards.
Tempos = os da timeline de video/2026/previa13/index.html; R() soma as pausas.

Uso: python3 scripts/trilha/2026/previa13.py SAIDA [--video VIDEO.mp4]
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from chiptune import Track, note, notes, remap, run

HOLDS = [(8.4, 2.2), (14.4, 2.2), (20.4, 2.2), (26.4, 2.2), (31.4, 0.8), (35.4, 0.6), (39.4, 0.6), (42.8, 0.5)]
R = remap(HOLDS)

t = Track(dur=R(43.5), bpm=168, grid=1.2, seed=1313, swing=0.12)

t.console_on(0.0)
t.hit(0.05, notes("C4 E4 G4 C5"), dur=1.15)
t.blip(0.25, note("E5"))
t.blip(0.43, note("G5"))
t.alarm(1.2, 0.4)  # TNF já jogado
t.play(1.2, R(27.0), "final")

for a in (3.0, 9.0, 15.0, 21.0):
    t.blips(R(a + .5), R(a + 2.0), 8, base="C5", step=1, vel=0.4)
    t.stamp(R(a + .5))

t.play(R(27.0), R(32.0), "carrasco")
t.toll(R(27.1), "E2")
t.low_life(R(27.4), R(28.2))
t.stamp(R(28.3))

t.play(R(32.0), R(40.0), "chefao")
t.coins(R(32.4), R(33.0))
t.stamp(R(33.0))  # o Vaquito segue na árvore?
t.blips(R(36.35), R(36.65), 3, base="E5")
t.stamp(R(37.2))  # bicampeão de vice
t.ba_dum_tss(R(37.7))

t.play(R(40.0), R(43.5), "heroi")
t.countdown(R(40.2), R(40.6))
t.save_beep(R(41.7))

for p in (3.0, 9.0, 15.0, 21.0, 27.0, 32.0, 36.0, 40.0):
    t.warp(R(p))

run(t)
