"""Rebuilds every World Cup score goal by goal and ranks scorers by decisive goals.
Usage: goles.py SOURCE_DIR OUT_JSON   (SOURCE_DIR has goals.csv, matches.csv and of_worldcup.json)"""
import collections, csv, json, re, sys, unicodedata
from pathlib import Path
src, out = Path(sys.argv[1]), Path(sys.argv[2])
STAGE = {"group stage": 1, "second group stage": 2, "round of 32": 2, "round of 16": 2, "quarter-finals": 3, "quarter-final": 3, "semi-finals": 4,
         "semi-final": 4, "final round": 4, "final": 5, "third-place match": 1, "match for third place": 1}
fold = lambda s: "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c)).lower()
goals, problems, ties = [], [], []       # goals: who, name, match, date, stage, pts, scored-for, own, decisive, score after, minute

def play(match, date, stage, home, away, final, events):
    h = a = 0; key = [(e["min"], e["add"]) for e in events]
    for i, e in enumerate(events):
        if key.count(key[i]) > 1 and len({x["home"] for x, k in zip(events, key) if k == key[i]}) > 1: ties.append((match, date, key[i], e["name"]))
        before = (h - a) if e["home"] else (a - h)
        h, a = (h + 1, a) if e["home"] else (h, a + 1)
        dec = before in (-1, 0) and not e["own"]
        goals.append(dict(id=e["id"], name=e["name"], match=match, date=date, stage=stage, own=e["own"], dec=dec, pts=STAGE[stage] if dec else 0, score=f"{h}-{a}", home=e["home"], minute=e["min"] + e["add"] / 100, pen=e["pen"], shirt=e.get("shirt"), team=e["team"]))
    if (h, a) != final: problems.append((match, date, "rebuilt", (h, a), "official", final))

M = {m["match_id"]: m for m in csv.DictReader(open(src / "matches.csv")) if "Women" not in m["tournament_name"]}
by = collections.defaultdict(list)
for g in csv.DictReader(open(src / "goals.csv")):
    if g["match_id"] in M: by[g["match_id"]].append(g)
for mid, m in M.items():
    ev = [dict(id=g["player_id"], name=(g["given_name"].replace("not applicable", "") + " " + g["family_name"]).strip(), min=int(g["minute_regulation"]), add=int(g["minute_stoppage"]), home=g["home_team"] == "1", own=g["own_goal"] == "1", pen=g["penalty"] == "1", shirt=g["shirt_number"], team=g["player_team_code"], k=int(g["key_id"])) for g in by[mid]]
    ev.sort(key=lambda e: e["k"])
    if [(e["min"], e["add"]) for e in ev] != sorted((e["min"], e["add"]) for e in ev): ties.append((m["match_name"], m["match_date"], "source order is not by minute")); ev.sort(key=lambda e: (e["min"], e["add"], e["k"]))
    play(m["match_name"], m["match_date"], m["stage_name"], m["home_team_name"], m["away_team_name"], (int(m["home_team_score"]), int(m["away_team_score"])), ev)
old = len(goals); names = collections.defaultdict(set)
for g in goals: names[fold(g["name"])].add(g["id"]); names[fold(g["name"]).split(" ")[-1]].add(g["id"])

D = json.loads((src / "of_worldcup.json").read_text())["matches"]; unscored = []; new = collections.Counter()
last_team = collections.defaultdict(set)
for g in goals: last_team[g["id"]].add(g["team"])
CODE = {"Argentina": "ARG", "France": "FRA", "Portugal": "PRT"}
for m in D:
    if "score" not in m: unscored.append((m.get("date"), m["team1"], m["team2"])); continue
    r = m["round"].lower(); stage = "group stage" if r.startswith("matchday") else r
    ev = []
    for home, k in ((True, "goals1"), (False, "goals2")):
        for i, g in enumerate(m.get(k, [])):
            mm = re.match(r"(\d+)(?:\+(\d+))?", str(g["minute"])); own = bool(g.get("owngoal") or g.get("own_goal"))
            f = fold(g["name"]); hit = names.get(f) or set(); pid = next(iter(hit)) if len(hit) == 1 else "26:" + f
            new[(g["name"], pid)] += 1
            ev.append(dict(id=pid, name=g["name"], min=int(mm[1]), add=int(mm[2] or g.get("offset") or 0), home=home, own=own, pen=bool(g.get("penalty")), team=m["team1"] if home != own else m["team2"], k=i))
    ev.sort(key=lambda e: (e["min"], e["add"]))
    sc = m["score"]; play(f'{m["team1"]} vs {m["team2"]}', m["date"], stage, m["team1"], m["team2"], tuple(sc.get("et") or sc["ft"]), ev)

P = {}
for g in goals:
    if g["own"]: continue
    p = P.setdefault(g["id"], dict(id=g["id"], name=g["name"], goals=0, dec=0, pts=0, by=collections.Counter(), list=[]))
    p["goals"] += 1; p["dec"] += g["dec"]; p["pts"] += g["pts"]; p["list"].append(g)
    if g["dec"]: p["by"][g["pts"]] += 1
rank = sorted(P.values(), key=lambda p: (-p["pts"], -p["goals"], p["name"]))
print("goals", len(goals), "until 2022", old, "2026", len(goals) - old, "own", sum(g["own"] for g in goals), "without own", sum(not g["own"] for g in goals), "decisive", sum(g["dec"] for g in goals))
print("matches", len(M), len(D), "unscored", unscored, "problems", problems)
print("doubtful order", len(ties)); [print("  ", x) for x in ties]
for i, p in enumerate(rank[:45], 1):
    place = 1 + sum((q["pts"], q["goals"]) > (p["pts"], p["goals"]) for q in rank); pp = 1 + sum(q["pts"] > p["pts"] for q in rank)
    print(place, pp, p["name"], p["goals"], p["dec"], p["pts"], dict(sorted(p["by"].items())))
out.write_text(json.dumps([dict(name=p["name"], goals=p["goals"], dec=p["dec"], pts=p["pts"], list=[[g["date"], g["match"], g["stage"], g["minute"], g["score"], g["pts"]] for g in p["list"]]) for p in rank[:60]], ensure_ascii=False, indent=0))
