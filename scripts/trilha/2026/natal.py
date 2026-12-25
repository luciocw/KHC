#!/usr/bin/env python3
"""KHC Especial de Natal — ~38 s.

8-bit natalino original: sininhos (blips agudos) sobre plataforma/herói,
rivalidades em chefão leve, presentes dos rebaixados em triste com
trombone cômico nas letras B e C, fecho em herói. Sem pratos.
Tempos = timeline de video/2026/natal/index.html; R() soma as pausas.

Uso: python3 scripts/trilha/2026/natal.py SAIDA [--video VIDEO.mp4]
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from chiptune import Track, note, notes, remap, run

HOLDS = [(3.6, .8), (9.6, 1.2), (15.1, 1.0), (20.6, 1.0), (27.1, 1.2)]
R = remap(HOLDS)

t = Track(dur=R(32.5), bpm=156, grid=1.2, seed=1225, swing=0.12)

# abertura: guirlanda e sininhos
t.console_on(0.0)
t.hit(0.05, notes("C4 E4 G4 C5"), dur=1.2)
for i, n in enumerate(("E6", "G6", "C7", "G6", "E6", "G6")):
    t.blip(0.3 + i * 0.36, note(n), vel=0.55)
t.play(1.0, R(10), "plataforma")
t.duck(R(1.7), R(2.3))
t.stamp(R(1.7))          # especial de Natal
t.coins(R(4.6), R(5.4))  # enfeites desfilando
for i, n in enumerate(("C6", "E6", "G6", "E6", "A6", "G6", "E6", "C6")):
    t.blip(R(5.2) + i * 0.42, note(n), vel=0.4)

# rivalidades: faísca na neve
t.play(R(10), R(21), "chefao")
for a in (10, 15.5):
    t.blips(R(a + 1.2), R(a + 1.9), 5, base="C6", step=1, vel=0.45)
    t.duck(R(a + 2.5), R(a + 3.1))
    t.stamp(R(a + 2.5))  # rivalidade em alta

# presentes dos rebaixados: triste-cômico
t.play(R(21), R(27.5), "triste")
t.bubbles(R(21.9), R(23.0))       # lágrimas
t.coin(R(23.55))                  # caixa do Vigarista abre
t.sad_trombone(R(23.9))           # letra B
t.coin(R(24.0))                   # caixa do Ceará Dolphins abre
t.sad_trombone(R(24.35))          # letra C
t.duck(R(24.9), R(25.5))
t.stamp(R(24.9))                  # presente de grego

# fecho: boas festas
t.play(R(27.5), R(32.5), "heroi")
for i, n in enumerate(("G6", "E6", "C6", "E6", "G6", "C7")):
    t.blip(R(27.9) + i * 0.4, note(n), vel=0.5)
t.duck(R(29.6), R(30.2))
t.stamp(R(29.6))         # feliz Natal · KHC
t.save_beep(R(31.2))

for p in (4.0, 10.0, 15.5, 21.0, 27.5):
    t.warp(R(p))

run(t)
