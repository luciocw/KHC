#!/usr/bin/env python3
"""Junta ao data.json da Awards S13 a posição, a chance de playoffs e a de queda
após a rodada 13. Fonte: as imagens de classificação do site, enviadas pelo
usuário. Valores "<1%" viram 0 e ">99%" vira 100.

Uso: python3 video/2026/awards13/standings.py
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
# nome: (posição, playoffs %, queda % ou None)
TABLE = {
    "elite": {"GORDINHAS AJEITADAS": (1, 100, None), "Los Pollos Hermanos": (2, 100, None), "Poker do Neymar": (3, 100, None),
              "Public Enemy #1": (4, 59, None), "Diogoashura": (5, 41, None), "Fofura e Fé": (6, 0, None),
              "Quack Attack": (7, 0, None), "Timbatível": (8, 0, None)},
    "serie-a": {"Public Enemy #1": (1, 100, 0), "VoliBEARS": (2, 100, 0), "Fofura e Fé": (3, 100, 0),
                "Timbatível": (4, 100, 0), "Imperius Rex FC": (5, 100, 0), "Los Pollos Hermanos": (6, 72, 0),
                "سانتا کروز": (7, 28, 56), "Caipiracicaba": (8, 0, 44), "Diogoashura": (9, 0, 100),
                "Cruzeiro do Neymar SFC": (10, 0, 100)},
    "serie-b": {"RegisCarrara": (1, 100, 0), "GORDINHAS AJEITADAS": (2, 100, 0), "Quack Attack": (3, 100, 0),
                "Explosion Raiders": (4, 100, 0), "SiaraBigheads": (5, 82, 0), "BigFieldMS": (6, 68, 0),
                "alb2106": (7, 50, 0), "Ceará Dolphins": (8, 0, 100), "wladspfc": (9, 0, 100), "Gumagol971": (10, 0, 100)},
    "serie-c": {"San Andreas Chiefs": (1, 100, 0), "joaoW7": (2, 100, 0), "Mangue Chiefs 🦀": (3, 100, 0),
                "DMK Steel Curtain": (4, 94, 0), "Fogo na Bomba": (5, 94, 0), "086 Football": (6, 65, 0),
                "Pandemônio FC": (7, 48, 0), "WI Redentor": (8, 0, 100), "romanerinha": (9, 0, 100),
                "Kelce Gremista": (10, 0, 100)},
    "serie-d": {"New England Patriotas": (1, 100, None), "LeandroGaucho": (2, 100, None), "VitorM05": (3, 100, None),
                "Green N Gold": (4, 100, None), "Claudianosilva": (5, 72, None), "Elieser": (6, 50, None),
                "Just Maried": (7, 44, None), "polvorje": (8, 34, None), "DH8 Red&Gold": (9, 0, None),
                "Correia49 KHC": (10, 0, None)},
}

path = os.path.join(HERE, "data.json")
data = json.load(open(path, encoding="utf-8"))
for lg in data["leagues"]:
    for m in lg["matchups"]:
        for tm in m:
            pos, po, q = TABLE[lg["tier"]][tm["name"]]
            tm.update(pos=pos, playoffs=po, queda=q)
json.dump(data, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("ok")
