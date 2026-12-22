#!/usr/bin/env python3
"""KHC Prévia · Semana 15 — Playoffs: ~79 s.

Semis da Elite e quartas de A/B/C/D em plataforma, o pacto do Satanás em
chefão, Guilhotina em terror (a lâmina dobrou: dois eliminados por vez),
NBA e Cocoricó em plataforma/chefão e o gancho pro Awards.
Tempos = os da timeline de video/2026/previa15/index.html; R() soma as pausas.

Uso: python3 scripts/trilha/2026/previa15.py SAIDA [--video VIDEO.mp4]
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from chiptune import Track, note, notes, remap, run

HOLDS = [(10.9, 1.6), (19.9, 2.2), (25.9, 1.4), (31.9, 1.4), (37.9, 1.4),
         (49.7, 1.8), (55.9, 1.0), (61.9, 1.2), (65.9, 0.6)]
R = remap(HOLDS)

t = Track(dur=R(66.5), bpm=168, grid=1.2, seed=1515, swing=0.12)

# abertura
t.console_on(0.0)
t.hit(0.05, notes("C4 E4 G4 C5"), dur=1.15)
t.blip(0.25, note("E5"))
t.blip(0.43, note("G5"))
t.alarm(1.3, 0.4)  # 10 confrontos valendo vaga
t.play(1.2, R(42.5), "plataforma")  # inclui o aviso de logo (38,5–42,5)

# Elite: revanche por 1,52
t.blips(R(4.45), R(5.2), 4, base="C5", step=1, vel=0.4)
t.coin(R(6.3))
t.duck(R(6.3), R(6.9))

# Série A: o pacto do Satanás
t.play(R(13.6), R(20.5), "chefao")
t.low_life(R(13.6), R(14.6))
t.duck(R(16.1), R(16.8))
t.stamp(R(16.1))  # pacto em revisão?
t.ba_dum_tss(R(16.9))

# B, C, D: selos de nota
for a in (20.5, 26.5, 32.5):
    t.blips(R(a + .45), R(a + 1.2), 4, base="E5", step=1, vel=0.4)
    t.coin(R(a + 1.9))
    t.duck(R(a + 1.9), R(a + 2.4))

# aviso de logo
t.alarm(R(38.9), 0.4)
t.blips(R(39.65), R(40.4), 3, base="G5", step=1, vel=0.4)
t.coin(R(41.0))
t.duck(R(41.0), R(41.5))

# Guilhotina: a lâmina dobrou
t.play(R(42.5), R(50.5), "carrasco")
t.toll(R(42.6), "E2")
t.chop(R(44.2))
t.duck(R(44.2), R(44.9))
t.stamp(R(44.2))  # agora caem dois
t.chop(R(45.05))
t.low_life(R(46.0), R(46.8))

# NBA e Cocoricó
t.play(R(50.5), R(62.5), "plataforma")
t.coins(R(50.95), R(51.6))
t.duck(R(52.4), R(53.0))
t.stamp(R(52.4))  # 8-0
t.blips(R(56.95), R(57.7), 5, base="E5", step=1, vel=0.4)
t.duck(R(58.6), R(59.3))
t.stamp(R(58.6))  # maior PF, terceiro lugar
t.ba_dum_tss(R(59.4))

# gancho pro Awards
t.play(R(62.5), R(66.5), "heroi")
t.countdown(R(62.7), R(63.1))
t.save_beep(R(64.4))

for p in (4.0, 11.5, 20.5, 26.5, 32.5, 38.5, 42.5, 50.5, 56.5, 62.5):
    t.warp(R(p))

run(t)
