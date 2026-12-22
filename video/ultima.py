#!/usr/bin/env python3
"""Última rodada: o que acontece com cada time se VENCER ou PERDER, com os pontos.

Usa a Sleeper (V–D e PF após a penúltima rodada e os jogos da última). Para
cada time e cada resultado dele, testa todos os resultados dos outros jogos e
classifica o objetivo (playoffs: top N; queda: entre os 3 últimos):

  - "sim": objetivo garantido em todos os cenários, mesmo com todo empate em
    vitórias decidido contra ele (100%). Na queda, "sim" = salvo;
  - "nao": impossível em todos os cenários, mesmo com os empates a favor;
  - "pf": nunca fica de fora pelo número de vitórias, mas pode empatar na linha
    de corte; aí decide o PF. Guarda, no pior cenário, a folga de PF dele em
    relação à última vaga do empate (positiva = hoje fica com a vaga; negativa =
    hoje fica de fora e precisa tirar essa diferença na rodada). Os pontos ainda mudam na última rodada,
    então "pf" NÃO é 100%: +200 é praticamente decisivo, +20 não;
  - "pf_e_outros" / "outros": também depende do resultado de outros jogos.

Uso: python3 video/ultima.py 13 14 video/2026/awards13  → gera ultima.json na pasta do vídeo.
Os IDs das ligas (LEAGUES) são os de 2026: trocar em temporada nova.
"""
import itertools
import json
import os
import sys
import urllib.request

LEAGUES = [("elite", "1370091532551487488", 4, 0), ("serie-a", "1370032392135274496", 6, 3),
           ("serie-b", "1370034537232355328", 6, 3), ("serie-c", "1370036025006505984", 6, 3),
           ("serie-d", "1370091129751474176", 6, 0)]
API = "https://api.sleeper.app/v1/league/"


def get(u):
    with urllib.request.urlopen(API + u, timeout=30) as r:
        return json.load(r)


def positions(t, w, ids):
    """Melhor e pior posição possível de t (empates em vitórias a favor / contra) e os empatados."""
    better = sum(1 for o in ids if o != t and w[o] > w[t])
    tied = [o for o in ids if o != t and w[o] == w[t]]
    return better + 1, better + len(tied) + 1, tied


def main():
    last, final = int(sys.argv[1]), int(sys.argv[2])
    assert final == last + 1, "feito para a última rodada"
    out = {}
    for tier, lid, po, rel in LEAGUES:
        users = {u["user_id"]: u for u in get(lid + "/users")}
        rosters = get(lid + "/rosters")
        name = {r["roster_id"]: ((users.get(r["owner_id"], {}).get("metadata") or {}).get("team_name")
                                 or users.get(r["owner_id"], {}).get("display_name") or "Time").strip() for r in rosters}
        wins = {r["roster_id"]: r["settings"].get("wins", 0) for r in rosters}
        pf = {r["roster_id"]: round(r["settings"].get("fpts", 0) + r["settings"].get("fpts_decimal", 0) / 100, 2) for r in rosters}
        pairs = {}
        for m in get(f"{lid}/matchups/{final}"):
            if m.get("matchup_id") is not None:
                pairs.setdefault(m["matchup_id"], []).append(m["roster_id"])
        games = [tuple(p) for p in pairs.values() if len(p) == 2]
        opp = {a: b for a, b in games} | {b: a for a, b in games}
        ids = list(wins)
        n = len(ids)
        goals = [("playoffs", lambda p: p <= po)]
        if rel:
            goals.append(("queda", lambda p: p > n - rel))  # "dentro" = rebaixado
        res = {}
        for t in ids:
            res[name[t]] = {"w": wins[t], "pf": pf[t], "vs": name[opp[t]]}
            for goal in (["playoffs"] + (["queda"] if rel else [])):
                for mine in ("V", "D"):
                    kinds, margins = set(), []
                    for r in itertools.product((0, 1), repeat=len(games)):
                        w = dict(wins); ok = True
                        for (a, b), x in zip(games, r):
                            win = a if x else b
                            if t in (a, b) and (win == t) != (mine == "V"):
                                ok = False; break
                            w[win] += 1
                        if not ok:
                            continue
                        best, worst, tied = positions(t, w, ids)
                        if goal == "playoffs":
                            k = "sim" if worst <= po else "nao" if best > po else "empate"
                        else:  # "sim" = salvo da queda
                            k = "sim" if worst <= n - rel else "nao" if best > n - rel else "empate"
                        if k != "empate":
                            kinds.add(k)
                        if k == "empate":
                            kinds.add(k)
                            # empate na linha: ordena o grupo pelo PF atual e mede a folga
                            spots = (po if goal == "playoffs" else n - rel) - (best - 1)
                            grp = sorted([t] + tied, key=lambda i: -pf[i])
                            i = grp.index(t)
                            d = grp[spots] if i < spots else grp[spots - 1]
                            # contra o próprio adversário da rodada a ordem pode ser certa:
                            # quem vence o confronto ganha PF sobre o outro, então quem já está
                            # à frente no PF e vence continua à frente (e o perdedor não o passa)
                            o = opp[t]
                            if d == o and ((mine == "V" and pf[t] >= pf[o]) or (mine == "D" and pf[t] <= pf[o])):
                                k = "sim" if mine == "V" else "nao"
                                kinds.discard("empate"); kinds.add(k)
                            else:
                                margins.append(round(pf[t] - pf[d], 2))
                    state = ("sim" if kinds == {"sim"} else "nao" if kinds == {"nao"} else
                             "pf" if "nao" not in kinds else "pf_e_outros" if "empate" in kinds else "outros")
                    key = f"{goal}_{mine}"
                    res[name[t]][key] = state
                    if margins:
                        res[name[t]][key + "_pf"] = min(margins)
        out[tier] = res
        print("==", tier)
        for k, v in sorted(res.items(), key=lambda kv: (-kv[1]["w"], -kv[1]["pf"])):
            print(f"  {k:24} {v['w']}V PF {v['pf']:8}  vs {v['vs']:24}", {x: y for x, y in v.items() if x not in ("w", "pf", "vs")})
    with open(os.path.join(sys.argv[3], "ultima.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
