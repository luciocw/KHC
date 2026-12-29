#!/usr/bin/env python3
"""KHC Awards · Semana 16 — Finalistas definidos: v4, legenda em bloco a 20 cps (~165 s).

Capa KHC 2026 com grade de logos, tabela da Cocoricó, tabela da NBA, beat da
Elite, Série A em plantão policial (final sob investigação), B/C/D em
plataforma (B em chefão pela zebra), de casa, Guilhotina em terror
(carrasco), mapa da Semana 17 e gancho pro Awards da Semana 17 em herói.
v2 (29/12/2026): legendas desaceleradas para leitura no celular
(~12 caracteres/s), capa antes de tudo e Cocoricó antes da NBA.
v3 (29/12/2026): legenda palavra a palavra — reprovada pelo Lucio.
v4 (29/12/2026): legenda em bloco a 20 caracteres/s (definição dele) —
timeline autoral roda a 0,70x no vídeo; R() aplica a escala e soma as
pausas curtas entre cenas.

Uso: python3 scripts/trilha/2026/awards16.py SAIDA [--video VIDEO.mp4]
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from chiptune import Track, note, notes, remap, run

V3 = 0.70
HOLDS = [(at * V3, 0.35) for at in
         (7.25, 25.3, 42.0, 56.58, 88.37, 112.93, 136.07, 157.33, 177.36, 203.0, 220.71, 229.07)]
_remap = remap(HOLDS)
R = lambda t: _remap(t * V3)  # noqa: E731 — tempo autoral (v2) -> tempo do vídeo

t = Track(dur=R(229.67), bpm=168, grid=1.2, seed=1616, swing=0.12)

# capa: escudo KHC, grade de logos, Awards 2026 Semana 16
t.console_on(0.0)
t.hit(0.05, notes("C4 E4 G4 C5"), dur=1.15)
t.blip(0.25, note("E5"))
t.blip(0.43, note("G5"))
t.play(1.2 * V3, R(57.18), "plataforma")
t.coins(R(0.9), R(2.6))
t.duck(R(3.0), R(3.6))
t.stamp(R(3.0))    # finalistas definidos

# Cocoricó: maior PF, segundo lugar
t.blips(R(8.299999999999999), R(9.65), 5, base="E5", step=1, vel=0.4)
t.duck(R(10.05), R(10.649999999999999))
t.stamp(R(10.05))   # maior PF. segundo lugar
t.ba_dum_tss(R(10.95))

# NBA: Vaquito 10-0, rdomok 0-10
t.blips(R(26.349999999999998), R(27.099999999999998), 4, base="E5", step=1, vel=0.4)
t.duck(R(27.9), R(28.5))
t.stamp(R(27.9))    # 10-0
t.duck(R(28.349999999999998), R(28.95))
t.stamp(R(28.349999999999998))   # 0-10

# finalistas definidos + beat da Elite
t.blips(R(43.050000000000004), R(44.4), 6, base="C5", step=2, vel=0.4)
t.hit(R(44.5), notes("C4 E4 G4 C5"), dur=1.0)   # Los Pollos campeão
t.duck(R(45.300000000000004), R(45.9))
t.stamp(R(45.300000000000004))   # finalistas definidos
t.coin(R(46.300000000000004))

# Série A: plantão policial, final sob investigação
t.play(R(57.18), R(88.97), "policial")
t.alarm(R(57.28), 0.5)
t.low_life(R(58.88), R(59.88))
for a in (60.78, 61.28):   # sob investigação ×2
    t.duck(R(a), R(a + .6))
    t.stamp(R(a))
t.scribble(R(81.92), 0.48)  # a comissão apura
t.countdown(R(86.17), R(86.77))

# Série B: a zebra derruba o 12-2
t.play(R(88.97), R(113.53), "chefao")
t.blips(R(89.42), R(90.17), 4, base="E5", step=1, vel=0.4)
t.duck(R(92.37), R(92.97))
t.stamp(R(92.37))   # 12-2 fora
t.coin(R(94.17))

# Séries C e D
t.play(R(113.53), R(157.93), "plataforma")
for a in (113.53, 136.67):
    t.blips(R(a + .45), R(a + 1.2), 4, base="E5", step=1, vel=0.4)
    t.coin(R(a + 2.2))
    t.duck(R(a + 2.2), R(a + 2.7))

# de casa + aviso de logo
t.play(R(157.93), R(177.96), "plataforma")
t.blips(R(158.38), R(159.13), 3, base="G5", step=1, vel=0.4)
t.duck(R(159.53), R(160.13))
t.stamp(R(159.53))   # assistindo de casa
t.alarm(R(174.36), 0.4)  # cria um logo, Regis Carrara

# Guilhotina: a lâmina dobrada e os 4 finalistas
t.play(R(177.96), R(203.6), "carrasco")
t.toll(R(178.06), "E2")
t.chop(R(179.56))
t.duck(R(179.56), R(180.26000000000002))
t.chop(R(180.06))
t.low_life(R(180.96), R(181.76000000000002))
t.duck(R(182.16), R(182.76000000000002))
t.stamp(R(182.16))   # os 4 finalistas
t.toll(R(197.75), "E2")

# mapa da Semana 17
t.play(R(203.6), R(221.31), "plataforma")
t.blips(R(204.04999999999998), R(205.5), 6, base="C5", step=2, vel=0.4)
t.duck(R(206.5), R(207.1))
t.stamp(R(206.5))   # 9 decisões numa semana
t.coins(R(208.1), R(208.79999999999998))

# gancho pro Awards da Semana 17
t.play(R(221.31), R(229.67), "heroi")
t.countdown(R(221.61), R(222.01))
t.save_beep(R(227.36999999999998))

for p in (7.85, 25.9, 42.6, 57.18, 88.97, 113.53, 136.67, 157.93, 177.96, 203.6, 221.31):
    t.warp(R(p))

run(t)
