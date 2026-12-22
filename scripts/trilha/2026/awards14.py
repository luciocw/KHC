#!/usr/bin/env python3
"""KHC Awards · Semana 14 (fim da temporada regular): ~92 s, plataforma 8-bit.

Três focos do dono: zoeira com os rebaixados de A/B/C (fase carrasco, tags
REBAIXADO com chop), especial do Vigarista (Guilhotina em terror, massacre do
Satanás em chefão, a final "quem perder, cai" na fase final tensa),
classificados de Elite/A/B/C/D (plataforma) e o calendário dos playoffs
(herói/final). Música contínua, duck nos selos, sem pratos, efeitos tonais.
Tempos = os da timeline de video/2026/awards14/index.html; R() soma as pausas.

Uso: python3 scripts/trilha/2026/awards14.py SAIDA [--video VIDEO.mp4]
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from chiptune import Track, note, notes, remap, run

HOLDS = [(9.2, 1.6), (15.2, 1.6), (21.2, 1.6), (25.2, 1.0), (29.2, 1.0), (34.2, 2.0),
         (38.4, 1.2), (42.4, 1.2), (46.4, 1.2), (50.4, 1.2), (54.4, 1.2),
         (58.8, 1.6), (63.3, 1.6), (67.8, 1.6), (71.4, 0.6)]
R = remap(HOLDS)

t = Track(dur=R(72.0), bpm=168, grid=1.2, seed=1414, swing=0.12)

# Abertura
t.console_on(0.0)
t.hit(0.05, notes("C4 E4 G4 C5"), dur=1.15)
for i, x in enumerate((0.25, 0.41, 0.57, 0.73)):
    t.blip(x, note("C5") + 3 * i)
t.play(1.2, R(4.0), "plataforma")
t.coin(R(1.7))


def rebaixados(a):
    """Linhas entram, placares contam, tags REBAIXADO carimbam, selo com duck."""
    t.blips(R(a + .4), R(a + 1.0), 3, base="E5", step=-2, vel=0.45)
    t.coins(R(a + .5), R(a + 1.9))
    for i in range(3):
        t.chop(R(a + 1.5 + i * .3))
    t.duck(R(a + 2.7), R(a + 3.4))
    t.stamp(R(a + 2.7))
    t.sad_trombone(R(a + 3.2))


# Rebaixados B, C e A (o Diogoashura também classifica na Elite)
t.play(R(4.0), R(22.0), "carrasco")
for a in (4.0, 10.0, 16.0):
    rebaixados(a)
t.power_up(R(19.2))

# Especial Vigarista, ato 1: Guilhotina da Semana 9
t.play(R(22.0), R(26.0), "terror")
t.chop(R(23.4))
t.toll(R(23.9), "E2")
t.defeat(R(24.3))

# Ato 2: massacre do Satanás (Semana 12)
t.play(R(26.0), R(30.0), "chefao")
t.coins(R(26.4), R(27.2))
t.duck(R(27.4), R(28.1))
t.stamp(R(27.4))
t.damage(R(27.8))

# Ato 3: quem perder, cai (Semana 14)
t.play(R(30.0), R(35.0), "final")
t.coins(R(30.4), R(31.2))
t.chop(R(31.4))
t.duck(R(32.0), R(32.9))
t.stamp(R(32.0))
t.game_over(R(32.5))

# Classificados: uma tela por divisão
t.play(R(35.0), R(55.0), "plataforma")
for a in (35.0, 39.0, 43.0, 47.0, 51.0):
    t.blips(R(a + .4), R(a + 1.2), 6, base="C5", step=1, vel=0.45)
    t.coin(R(a + 1.9))
t.stage_clear(R(52.2))

# Calendário dos playoffs
t.play(R(55.0), R(64.0), "heroi")
for a in (55.0, 59.5):
    t.blips(R(a + .45), R(a + 1.4), 4, base="E5", step=2, vel=0.45)
    t.alarm(R(a + .4), 0.3)
t.play(R(64.0), R(72.0), "final")
t.blips(R(64.45), R(65.4), 3, base="C5", step=2, vel=0.45)
t.coin(R(65.9))
t.countdown(R(68.8), R(69.4))
t.save_beep(R(70.1))

for p in (4.0, 10.0, 16.0, 22.0, 26.0, 30.0, 35.0, 39.0, 43.0, 47.0, 51.0,
          55.0, 59.5, 64.0, 68.5):
    t.warp(R(p))

run(t)
