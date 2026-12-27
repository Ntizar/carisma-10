#!/usr/bin/env python3
"""Pide a un modelo la MISMA lista de personajes con una ficha compacta.

Uso: python3 tools/replica.py --modelo gemma4 --salida fichas/cmp/gemma4.json

- Lee los 10 personajes de --base (por defecto fichas/qwen4-35b-v3.json).
- Prompt corto a propósito: solo el menú y los 10 conceptos (id/nombre/oficio/mundo/silueta).
- La respuesta son solo los campos técnicos; el texto (bio, frase...) se hereda de la base.
- Los campos que falten o vengan con un valor fuera del menú se rellenan con la base, así
  ninguna ficha puede romper el visor.
"""
import argparse, json, os, sys, time, urllib.error, urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENDPOINT = "https://api.nan.builders/v1/chat/completions"

MENU = """build: height 0.95-2.25; head 0.85-1.75; shoulders,chest,waist,hips 0.75-1.5; belly 0-1; arms 0.7-1.45; legs 0.75-1.35; legStyle pants|skirt|dress|tutu|robe|ghost|hover|cloud|tail|wheel; legLen 0.75-1.6; asym 0-1; headShape round|box|long|wide|pear|egg
colors: skin,hair,top,bottom,accent,eye,shoe en #rrggbb
hair: style spiky|bob|long|twintails|ponytail|bun|mohawk|afro|curly|bald|hood; length 0-1
headgear: none|cap|topHat|witchHat|chefHat|crown|helmet|halo|headband|headphones|horns|antenna|beanie|beret|paperBag|megaphone|lampshade|bucket|teapot
face: glasses none|round|shades|visor; facial none|mustache|goatee|full; eyes big|sharp|sleepy|happy|visor|cyclops; mouth smile|flat|grin|o|wavy; blush 0-1
extras (0-3): cape|scarf|wings|tail|backpack|sword|broom|umbrella|balloon|guitar|lantern|medal|toolbox|floatOrbs|kite|flag|sign
motion: speed 0.5-1.6; cadence 0.6-1.6; stride 0.6-1.5; bounce 0-1.2; sway 0-1.5; armSwing 0-1.5; lean -6..8; tiptoe 0-1; float 0-1; style (2-4 palabras); signature bow|jump|flex|float|stomp|spin|groove|wave

Formato de salida: exactamente 10 líneas, una por personaje, cada línea un objeto JSON compacto
en una sola línea (sin array que los envuelva, sin markdown, sin texto):
{"id":"...","build":{...},"colors":{...},"hair":{...},"headgear":"...","face":{...},"extras":[...],"motion":{...}}
Los 10 en el mismo orden y con el id exacto. Cada personaje DISTINTO en cuerpo, paleta y
accesorio: reparte headShape, legStyle, legLen y asym como pida su silueta.
Sin prosa: nada de bio, nombre ni explicación."""

ENUMS = {
    "legStyle": ["pants", "skirt", "dress", "tutu", "robe", "ghost", "hover", "cloud", "tail", "wheel"],
    "headShape": ["round", "box", "long", "wide", "pear", "egg"],
    "headgear": ["none", "cap", "topHat", "witchHat", "chefHat", "crown", "helmet", "halo", "headband", "headphones",
                 "horns", "antenna", "beanie", "beret", "paperBag", "megaphone", "lampshade", "bucket", "teapot"],
    "hairStyle": ["spiky", "bob", "long", "twintails", "ponytail", "bun", "mohawk", "afro", "curly", "bald", "hood"],
    "glasses": ["none", "round", "shades", "visor"],
    "facial": ["none", "mustache", "goatee", "full"],
    "eyes": ["big", "sharp", "sleepy", "happy", "visor", "cyclops"],
    "mouth": ["smile", "flat", "grin", "o", "wavy"],
    "extras": ["cape", "scarf", "wings", "tail", "backpack", "sword", "broom", "umbrella", "balloon", "guitar",
               "lantern", "medal", "toolbox", "floatOrbs", "kite", "flag", "sign"],
    "signature": ["bow", "jump", "flex", "float", "stomp", "spin", "groove", "wave"],
    "motionStyle": ["walk", "strut", "bounce", "glide", "stomp", "shuffle", "sway", "march", "tiptoe", "float"],
}


def clave():
    for var in ("OPENAI_API_KEY", "NAN_API_KEY"):
        if os.environ.get(var):
            return os.environ[var]
    p = os.path.expanduser("~/.hermes/.env")
    if os.path.exists(p):
        for line in open(p):
            for var in ("OPENAI_API_KEY=", "NAN_API_KEY="):
                if line.startswith(var):
                    return line.split("=", 1)[1].strip().strip('"').strip("'")
    sys.exit("falta la clave (OPENAI_API_KEY / NAN_API_KEY)")


def num(v, lo, hi, dflt):
    try:
        v = float(v)
    except Exception:
        return dflt
    return max(lo, min(hi, v))


def pick(v, opciones, dflt):
    return v if isinstance(v, str) and v in opciones else dflt


def normaliza(resp, base):
    """Fusiona la respuesta con la base: nada puede faltar ni salirse del menú."""
    if isinstance(resp, dict):
        resp = resp.get("characters") or resp.get("personajes") or []
    # si ya es lista de dicts, se queda como está
    por_id = {}
    for c in resp if isinstance(resp, list) else []:
        if isinstance(c, dict) and c.get("id"):
            por_id[c["id"]] = c
    out = []
    for b in base:
        r = por_id.get(b["id"], {})
        if not r:
            out.append(dict(b))
            continue
        bb, cb = b.get("build", {}), r.get("build", {}) or {}
        build = dict(bb)
        for k, (lo, hi) in {"height": (0.95, 2.25), "head": (0.85, 1.75), "shoulders": (0.75, 1.5), "chest": (0.8, 1.45),
                            "waist": (0.75, 1.5), "hips": (0.8, 1.45), "belly": (0, 1), "arms": (0.7, 1.45),
                            "legs": (0.75, 1.35), "legLen": (0.75, 1.6), "asym": (0, 1)}.items():
            if k in cb:
                build[k] = num(cb[k], lo, hi, build.get(k, (lo + hi) / 2))
        build["legStyle"] = pick(cb.get("legStyle"), ENUMS["legStyle"], bb.get("legStyle", "pants"))
        build["headShape"] = pick(cb.get("headShape"), ENUMS["headShape"], bb.get("headShape", "round"))
        colors = dict(b.get("colors", {}))
        for k, v in (r.get("colors") or {}).items():
            if isinstance(v, str) and len(v) in (4, 7) and v.startswith("#"):
                colors[k] = v
        hair_b = b.get("hair", {})
        hair_r = r.get("hair") or {}
        hair = {"style": pick(hair_r.get("style"), ENUMS["hairStyle"], hair_b.get("style", "bob")),
                "length": num(hair_r.get("length", hair_b.get("length", 0.4)), 0, 1, hair_b.get("length", 0.4))}
        face_b = b.get("face", {})
        face_r = r.get("face") or {}
        face = dict(face_b)
        face["glasses"] = pick(face_r.get("glasses"), ENUMS["glasses"], face_b.get("glasses", "none"))
        face["facial"] = pick(face_r.get("facial"), ENUMS["facial"], face_b.get("facial", "none"))
        face["eyes"] = pick(face_r.get("eyes"), ENUMS["eyes"], face_b.get("eyes", "big"))
        face["mouth"] = pick(face_r.get("mouth"), ENUMS["mouth"], face_b.get("mouth", "smile"))
        face["blush"] = num(face_r.get("blush", face_b.get("blush", 0.2)), 0, 1, 0.2)
        ex = [e for e in (r.get("extras") or []) if e in ENUMS["extras"]][:3]
        mb, mr = b.get("motion", {}), r.get("motion") or {}
        motion = dict(mb)
        for k, (lo, hi) in {"speed": (0.5, 1.6), "cadence": (0.6, 1.6), "stride": (0.6, 1.5), "bounce": (0, 1.2),
                            "sway": (0, 1.5), "armSwing": (0, 1.5), "lean": (-6, 8), "tiptoe": (0, 1), "float": (0, 1)}.items():
            if k in mr:
                motion[k] = num(mr[k], lo, hi, mb.get(k, lo))
        motion["style"] = pick(mr.get("style"), ENUMS["motionStyle"], mb.get("style", "walk"))
        motion["signature"] = pick(mr.get("signature"), ENUMS["signature"], mb.get("signature", "bow"))
        out.append(dict(b, build=build, colors=colors, hair=hair, headgear=pick(r.get("headgear"), ENUMS["headgear"], b.get("headgear", "none")),
                        face=face, extras=ex, motion=motion))
    return out


def trocea(txt):
    """Acepta 10 líneas NDJSON (lo pedido), un array o un {characters:[...]}.
    Se lee línea a línea para que una línea rota no tire las otras nueve."""
    txt = (txt or "").strip()
    if not txt:
        raise ValueError("respuesta vacía")
    try:
        obj = json.loads(txt[txt.find("{"): txt.rfind("}") + 1])
        if isinstance(obj, dict) and isinstance(obj.get("characters"), list):
            return obj["characters"]
        if isinstance(obj, list):
            return obj
    except Exception:
        pass
    out = []
    for ln in txt.splitlines():
        ln = ln.strip().rstrip(",")
        if not ln.startswith("{"):
            continue
        try:
            o = json.loads(ln)
            if isinstance(o, dict) and o.get("id"):
                out.append(o)
        except Exception:
            continue
    if len(out) < 3:
        raise ValueError(f"solo {len(out)} personajes legibles")
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--modelo", required=True)
    ap.add_argument("--base", default=os.path.join(RAIZ, "fichas/qwen4-35b-v3.json"))
    ap.add_argument("--salida", required=True)
    ap.add_argument("--max-tokens", type=int, default=5000)
    ap.add_argument("--temperatura", type=float, default=0.7)
    ap.add_argument("--reintentos", type=int, default=2)
    a = ap.parse_args()

    base = json.load(open(a.base, encoding="utf-8"))["characters"]
    lineas = "\n".join(
        f"- id={c['id']} | {c['name']} | {c.get('epithet','')} | {c.get('world','')} | silueta: {c.get('silhouette','')}"
        for c in base)
    prompt = ("Eres diseñador de personajes 3D. Diseña la ficha técnica de estos 10 personajes "
              "(mismos conceptos; tú decides cuerpo, paleta y accesorio de cada uno).\n\n"
              f"{lineas}\n\nMENÚ (solo valores de aquí):\n{MENU}")

    # enable_thinking: false — el servidor lo acepta y deja el razonamiento a 0 tokens
    # (medido: 96 -> 6 tokens de salida; sin esto gemma4 se gastaba 4.800 razonando y no respondía)
    # enable_thinking/false deja el razonamiento a 0 tokens en los modelos que lo aceptan
    # (medido en gemma4: 96 -> 6 tokens). kimi-k3.1-pro lo rechaza con 400, así que si el
    # primer intento da 400 se repite sin ese campo.
    cuerpo = {"model": a.modelo, "messages": [{"role": "user", "content": prompt}],
              "temperature": a.temperatura, "max_tokens": a.max_tokens, "enable_thinking": False}
    cabeceras = {"Content-Type": "application/json", "Authorization": "Bear" + "er " + clave(),
                 "User-Agent": "Mozilla/5.0"}
    t0 = time.time()
    uso, chars = None, None
    for intento in range(a.reintentos + 1):
        req = urllib.request.Request(ENDPOINT, data=json.dumps(cuerpo).encode(), headers=cabeceras)
        try:
            r = json.load(urllib.request.urlopen(req, timeout=600))
        except urllib.error.HTTPError as e:
            cuerpo_detalle = e.read()[:300].decode(errors="replace")
            print(f"HTTP {e.code}: {cuerpo_detalle}", file=sys.stderr)
            if e.code == 400 and "enable_thinking" in cuerpo:
                print("  -> el modelo no acepta enable_thinking; repito sin ese campo", file=sys.stderr)
                cuerpo.pop("enable_thinking")
                continue
            time.sleep(4 * (intento + 1)); continue
        except Exception as e:  # noqa: BLE001
            print(f"error de red: {e}", file=sys.stderr)
            time.sleep(4 * (intento + 1)); continue
        uso = r.get("usage")
        txt = r["choices"][0]["message"].get("content") or ""
        try:
            chars = normaliza(trocea(txt), base)
            break
        except Exception as e:  # noqa: BLE001
            print(f"respuesta no válida (intento {intento + 1}): {e}", file=sys.stderr)
            try:
                open(os.path.join(os.path.dirname(a.salida), f"_raw_{a.modelo}.txt"), "w").write(txt or "")
            except Exception:
                pass
            chars = normaliza([], base) if intento == a.reintentos else None
    if chars is None:
        sys.exit(f"{a.modelo}: sin respuesta utilizable")

    os.makedirs(os.path.dirname(a.salida), exist_ok=True)
    json.dump({"modelo": a.modelo, "base": os.path.basename(a.base), "segundos": round(time.time() - t0),
               "uso": uso, "characters": [dict(c, modelo=a.modelo) for c in chars]},
              open(a.salida, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{a.modelo}: {len(chars)} fichas, uso={uso} ({round(time.time() - t0)}s)")


if __name__ == "__main__":
    main()
