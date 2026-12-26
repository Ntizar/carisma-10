#!/usr/bin/env python3
"""Junta fichas/cmp/<modelo>.json en un solo fichas/cmp.json para el visor (?cmp=<id>)."""
import glob, json, os

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CMP = os.path.join(RAIZ, "fichas/cmp")
BASE = os.path.join(RAIZ, "fichas/qwen4-35b-v3.json")

base = json.load(open(BASE, encoding="utf-8"))["characters"]
orden = [c["id"] for c in base]
nombres = {c["id"]: c["name"] for c in base}

por = {cid: {"id": cid, "name": nombres[cid], "epithet": "", "world": "", "variants": []} for cid in orden}
for c in base:
    por[c["id"]]["epithet"] = c.get("epithet", "")
    por[c["id"]]["world"] = c.get("world", "")
    por[c["id"]]["variants"].append(dict(c, modelo="original (35b, motor nuevo)"))

modelos = []
for p in sorted(glob.glob(os.path.join(CMP, "*.json"))):
    if os.path.basename(p) == "cmp.json" or os.path.basename(p).startswith("_"):
        continue
    d = json.load(open(p, encoding="utf-8"))
    m = d["modelo"]
    chars = {c["id"]: c for c in d.get("characters", [])}
    modelos.append({"modelo": m, "uso": (d.get("uso") or {}).get("total_tokens"), "segundos": d.get("segundos")})
    for cid in orden:
        if cid in chars:
            por[cid]["variants"].append(dict(chars[cid], modelo=m, id=f"{m}::{cid}"))

json.dump({"base": os.path.basename(BASE), "orden": orden, "nombres": nombres, "modelos": modelos, "porPersonaje": por},
          open(os.path.join(CMP, "cmp.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"{len(modelos)} modelos x {len(orden)} personajes -> fichas/cmp/cmp.json "
      f"({sum(len(v['variants']) for v in por.values())} variantes)")
for m in modelos:
    print(f"  {m['modelo']:22s} {m['uso'] or '?':>6} tok  {m['segundos']}s")
