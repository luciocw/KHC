#!/usr/bin/env python3
"""Especial KHC · Cataratas do Rebaixamento: ~59 s, plataforma 8-bit.

Os 9 rebaixados da Semana 14 despencando pela cascata em barris: Série C
em plataforma, Série B na fase rápida, Série A no carrasco e o especial do
Vigarista com pausa de terror, queda em câmera lenta e selo final. Música
contínua, duck nos selos, sem pratos, efeitos tonais: glissando descendente
em cada despenco e splash (stamp + bolhas) no carimbo. Tempos = os da
timeline de video/2026/cataratas/index.html; R() soma as pausas de leitura.

Uso: python3 scripts/trilha/2026/cataratas.py SAIDA [--video VIDEO.mp4]
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from chiptune import Track, note, notes, remap, run

HOLDS = [(3.9, 0.6),
         (7.65, 0.5), (11.65, 0.5), (15.65, 0.5),
         (19.65, 0.5), (23.65, 0.5), (27.65, 0.5),
         (31.65, 0.5), (35.65, 0.5),
         (45.2, 1.0), (51.7, 0.8)]
R = remap(HOLDS)

t = Track(dur=R(52.5), bpm=168, grid=1.2, seed=1409, swing=0.12)


def queda(a, fast=False):
    """Despenco: glissando descendente na queda, splash e selo no impacto."""
    fall_at = a + (0.95 if fast else 1.55)
    splash = a + (1.80 if fast else 2.40)
    t.glide(R(fall_at), note("C6"), note("C4"), 0.8, duty=0.125, vel=0.85, wobble=2.0)
    t.duck(R(splash + 0.12), R(splash + 0.85))
    t.stamp(R(splash))
    t.bubbles(R(splash), R(splash + 0.55))
    t.bass_note(R(splash), note("C2"), 0.3, 1.0)


# Abertura: o Ditador e a placa "proibido cair"
t.console_on(0.0)
t.hit(0.05, notes("C4 E4 G4 C5"), dur=1.1)
for i, x in enumerate((0.3, 0.48, 0.66, 0.84)):
    t.blip(x, note("C5") + 3 * i)
t.play(1.2, R(4.5), "plataforma")
t.coin(R(1.7))
t.stamp(R(1.05))

# Série C: Kelce afundando, romanerinha furado, WI Redentor remando
t.play(R(4.5), R(16.5), "plataforma")
for a in (4.7, 8.7, 12.7):
    queda(a)
t.deflate(R(5.9), dur=0.6)                 # Kelce já chegou afundando
t.bubbles(R(9.9), R(10.6))                 # o vazamento do romanerinha
t.scribble(R(13.9), dur=0.7)               # o WI Redentor remando contra
t.sad_trombone(R(15.4))

# Série B: despedida vitoriosa dos dois primeiros, lanterna virado
t.play(R(16.5), R(28.5), "rapida")
for a in (16.7, 20.7, 24.7):
    queda(a)
t.coin(R(18.0))
t.coin(R(22.0))
t.deflate(R(26.0), dur=0.7)                # Ceará Dolphins de cabeça pra baixo
t.sad_trombone(R(27.4))

# Série A: Cruzeiro sem hesitar, Diogoashura quicando pros playoffs
t.play(R(28.5), R(36.5), "carrasco")
queda(28.7, fast=True)
queda(32.7)
t.power_up(R(35.35))                       # o quique pra margem da Elite
t.one_up(R(35.9))

# Especial Vigarista: terror na beirinha, empurrão do Satanás, câmera lenta
t.play(R(36.5), R(39.6), "terror")
t.toll(R(38.1), "E2")
t.low_life(R(38.6), R(39.6))
t.damage(R(39.6))                          # o empurrão
t.play(R(39.6), R(42.55), "final")
t.glide(R(40.05), note("C6"), note("C3"), 2.45, duty=0.125, vel=0.9, wobble=3.0)
t.duck(R(42.7), R(43.7))
t.stamp(R(42.55))
t.bubbles(R(42.55), R(43.3))
t.bass_note(R(42.55), note("A1"), 0.45, 1.0)
t.sad_trombone(R(43.15))
t.play(R(43.0), R(47.5), "triste")
t.game_over(R(44.2))

# Fecho: os 9 na espuma e o gancho da Semana 15
t.play(R(47.5), R(52.5), "heroi")
t.blips(R(47.95), R(48.9), 3, base="C5", step=4, vel=0.5)
t.stage_clear(R(49.6))
t.countdown(R(49.9), R(50.5))
t.save_beep(R(51.0))

for p in (4.5, 16.5, 28.5, 36.5, 47.5):
    t.warp(R(p))

run(t)
