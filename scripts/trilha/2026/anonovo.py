#!/usr/bin/env python3
"""KHC Feliz Ano Novo · as finais — 37,5 s.

8-bit original no estilo da temporada 2026: contagem 3-2-1, virada com
fogos (assobio + arpejo), plataforma nas finais, terror curto na
Guilhotina e fecho em herói. Sem pratos.
Tempos = timeline de video/2026/anonovo/index.html (sem pausas).

Uso: python3 scripts/trilha/2026/anonovo.py SAIDA [--video VIDEO.mp4]
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from chiptune import Track, note, notes, run

t = Track(dur=37.5, bpm=168, grid=2.4, seed=2027, swing=0.12)


def fogo(at, base="C6", vel=0.5):
    """Foguete: assobio subindo, estouro grave e brilho caindo."""
    t.glide(at - 0.4, note(base) - 12, note(base) + 7, 0.38, duty=0.125, vel=vel * 0.5)
    t.bass_note(at, note("C2"), 0.2, vel)
    t.jingle(at + 0.03, [note(base) + x for x in (19, 16, 12, 7, 4)], 0.05, duty=0.125, vel=vel)


# contagem regressiva
for i in range(3):
    t.jingle(i * 0.8 + 0.02, notes("A5"), 0.3, vel=0.9)
    t.kick(i * 0.8 + 0.02)
    t.kick(i * 0.8 + 0.42, 0.6)
# virada
t.hit(2.4, notes("C4 E4 G4 C5"), dur=1.0)
t.play(2.4, 9.0, "heroi")
for at, b in ((2.75, "C6"), (3.3, "E6"), (3.9, "G5"), (4.35, "C6")):
    fogo(at, b)
t.one_up(5.45)                       # campeão da Elite
t.blips(6.4, 6.92, 5, base="C5")     # as cinco taças

# as quatro finais
t.play(9.0, 27.4, "plataforma")
for a in (9.0, 13.6, 18.2, 22.8):
    t.blip(a + 0.4, note("E5"))
    t.blip(a + 0.6, note("G5"))
    t.stamp(a + 0.85)                # o "×"
    t.duck(a + 1.55, a + 1.85)
    t.stamp(a + 1.55)                # selo

# Guilhotina
t.play(27.4, 32.2, "carrasco")
t.toll(27.7)
for i in range(4):
    t.blip(27.95 + i * 0.2, note("A4") + i)
t.chop(30.0)

# fecho
t.play(32.2, 37.5, "heroi")
for at, b in ((32.8, "C6"), (33.5, "E6"), (34.2, "G5"), (35.6, "E6"), (36.2, "C6")):
    fogo(at, b, 0.45)
t.duck(34.8, 35.1)
t.stamp(34.8)
t.stage_clear(35.0)

for p in (5.0, 9.0, 13.6, 18.2, 22.8, 27.4, 32.2):
    t.warp(p)

run(t)
