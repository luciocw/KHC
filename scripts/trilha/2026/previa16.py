#!/usr/bin/env python3
"""KHC Prévia · Semana 16 — Semifinais e a primeira final da Elite: ~109 s.

Semifinais de A/B/C/D em plataforma (a reedição da final da A de 2025 em
chefão), campanha dos finalistas e card Rivais em plataforma/chefão, a
primeira final da Elite em chefão, Guilhotina em terror (carrasco), NBA e
Cocoricó em plataforma e o gancho pro Awards em herói.
Tempos = os da timeline de video/2026/previa16/index.html; R() soma as pausas.

Uso: python3 scripts/trilha/2026/previa16.py SAIDA [--video VIDEO.mp4]
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from chiptune import Track, note, notes, remap, run

HOLDS = [(12.4, 1.8), (19.9, 1.4), (27.4, 1.4), (34.9, 1.4), (39.9, 1.0),
         (47.9, 1.6), (55.9, 1.6), (60.9, 1.2), (67.4, 1.6), (73.9, 1.6),
         (78.9, 1.0), (84.4, 1.2), (89.4, 0.8)]
R = remap(HOLDS)

t = Track(dur=R(90), bpm=168, grid=1.2, seed=1616, swing=0.12)

# abertura
t.console_on(0.0)
t.hit(0.05, notes("C4 E4 G4 C5"), dur=1.15)
t.blip(0.25, note("E5"))
t.blip(0.43, note("G5"))
t.alarm(1.3, 0.4)  # 8 semifinais, 1ª final da Elite
t.play(1.2, R(40.5), "plataforma")

# Série A: reedição da final de 2025, pacto em teste, decreto em risco
t.play(R(6.5), R(13), "chefao")
t.low_life(R(6.5), R(7.5))
t.duck(R(5.5), R(6.1))
t.stamp(R(5.5))   # pacto em teste
t.duck(R(6.5), R(7.1))
t.stamp(R(6.5))   # decreto em risco
t.coin(R(8.1))    # selo de acesso

# B, C, D: selos de acesso
for a in (13, 20.5, 28):
    t.blips(R(a + .45), R(a + 1.2), 4, base="E5", step=1, vel=0.4)
    t.coin(R(a + 2.1))
    t.duck(R(a + 2.1), R(a + 2.6))

# de casa + aviso de logo
t.blips(R(35.95), R(36.7), 3, base="G5", step=1, vel=0.4)
t.duck(R(37.0), R(37.6))
t.stamp(R(37.0))  # assistindo de casa
t.alarm(R(37.9), 0.4)  # cria um logo, Regis Carrara

# campanha dos finalistas
t.play(R(40.5), R(56.5), "plataforma")
for a in (40.5, 48.5):
    t.blips(R(a + 1.0), R(a + 2.4), 4, base="C5", step=2, vel=0.4)
    t.coins(R(a + 2.5), R(a + 3.2))
    t.duck(R(a + 4.3), R(a + 4.9))
    t.stamp(R(a + 4.3))  # selo da campanha

# card Rivais: 5-5, a final desempata
t.play(R(56.5), R(61.5), "chefao")
t.countdown(R(57.6), R(58.2))
t.duck(R(58.7), R(59.3))
t.stamp(R(58.7))  # 5-5 · a final desempata

# a primeira final da Elite
t.play(R(61.5), R(68), "chefao")
t.hit(R(62.0), notes("C4 E4 G4 C5"), dur=1.0)
t.duck(R(64.2), R(64.8))
t.stamp(R(64.2))  # a primeira final
t.ba_dum_tss(R(65.2))

# Guilhotina: a lâmina segue dobrada
t.play(R(68), R(74.5), "carrasco")
t.toll(R(68.1), "E2")
t.chop(R(69.4))
t.duck(R(69.4), R(70.1))
t.chop(R(69.9))
t.low_life(R(70.8), R(71.6))

# NBA e Cocoricó
t.play(R(74.5), R(85), "plataforma")
t.coins(R(74.95), R(75.6))
t.duck(R(76.2), R(76.8))
t.stamp(R(76.2))  # 9-0
t.duck(R(76.65), R(77.25))
t.stamp(R(76.65))  # 0-9
t.blips(R(79.95), R(80.7), 4, base="E5", step=1, vel=0.4)
t.duck(R(81.4), R(82.0))
t.stamp(R(81.4))  # maior PF, quarto lugar
t.ba_dum_tss(R(82.3))

# gancho pro Awards
t.play(R(85), R(90), "heroi")
t.countdown(R(85.3), R(85.7))
t.save_beep(R(87.7))

for p in (4.0, 13.0, 20.5, 28.0, 35.5, 40.5, 48.5, 61.5, 68.0, 74.5, 79.5, 85.0):
    t.warp(R(p))

run(t)
