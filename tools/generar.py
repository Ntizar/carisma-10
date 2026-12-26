#!/usr/bin/env python3
"""Genera fichas de personajes con el modelo que le pases (API compatible con OpenAI).

    export OPENAI_API_KEY=sk-...
    ./tools/generar.py --modelo qwen4-max --n 10 --salida fichas.json

Ver el resultado sin tocar código (desde la raíz del repo):

    python3 -m http.server 8787
    # http://127.0.0.1:8787/?specs=fichas.json

Reemplazar las 10 de fábrica por las nuevas:

    ./tools/generar.py --modelo deepseek-chat --n 10 --salida fichas.json --specs-js src/specs.js

El prompt del menú de parámetros vive en tools/prompt-fichas.txt: si añades al
motor un estilo, un tocado o un extra nuevo, actualiza ese fichero y ya lo verán
todos los modelos.
"""
import argparse
import datetime
import json
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.request

AQUI = os.path.dirname(os.path.abspath(__file__))
PROMPT = open(os.path.join(AQUI, "prompt-fichas.txt"), encoding="utf-8").read()

CAMPOS = ["id", "name", "epithet", "age", "world", "silhouette", "personality", "catchphrase", "bio",
          "build", "colors", "hair", "headgear", "face", "extras", "motion", "motionNote"]
OBLIGATORIOS = ["id", "build", "colors", "hair", "face", "motion"]


def prompt_para(n: int) -> str:
    if n == 10:
        return PROMPT
    t = PROMPT.replace("**10 personajes ORIGINALES**", f"**{n} personajes ORIGINALES**")
    t = t.replace("Los 10 deben", f"Los {n} deben")
    return t


def trocear_json(texto: str):
    """Saca el JSON de la respuesta aunque venga con ```json ... ``` o con texto delante."""
    texto = texto.strip()
    if texto.startswith("```"):
        texto = re.sub(r"^```[a-zA-Z]*\s*", "", texto)
    if texto.endswith("```"):
        texto = re.sub(r"```\s*$", "", texto)
    try:
        return json.loads(texto)
    except json.JSONDecodeError:
        pass
    i, j = texto.find("{"), texto.rfind("}")
    if i >= 0 and j > i:
        return json.loads(texto[i:j + 1])
    i, j = texto.find("["), texto.rfind("]")
    if i >= 0 and j > i:
        return json.loads(texto[i:j + 1])
    raise ValueError("la respuesta no lleva JSON dentro")


def slugify(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-") or "personaje"


def limpiar(chars, n):
    out, vistos = [], set()
    for c in chars[:n]:
        if not isinstance(c, dict):
            continue
        for k in OBLIGATORIOS:
            if k not in c:
                print(f"  aviso: {c.get('name', '?')} sin '{k}' -> se descarta", file=sys.stderr)
                break
        else:
            cid = slugify(str(c.get("id") or c.get("name") or "personaje"))
            base, k = cid, 2
            while cid in vistos:
                cid, k = f"{base}-{k}", k + 1
            c["id"] = cid
            vistos.add(cid)
            c.setdefault("extras", [])
            c.setdefault("motionNote", "")
            out.append({k2: c[k2] for k2 in CAMPOS if k2 in c} | {k2: v for k2, v in c.items() if k2 not in CAMPOS})
    return out


def pedir(endpoint, clave, modelo, prompt, temperatura, max_tokens, timeout=300):
    body = json.dumps({
        "model": modelo,
        "messages": [
            {"role": "system", "content": "Eres un director de arte de personajes. Respondes SOLO JSON válido, en castellano."},
            {"role": "user", "content": prompt},
        ],
        "temperature": temperatura,
        "max_tokens": max_tokens,
    }).encode()
    hdr = {
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131 Safari/537.36",
        "Authorization": "Bea" + "rer " + clave,
    }
    req = urllib.request.Request(endpoint, data=body, headers=hdr)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.load(r)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--modelo", default="qwen4-max", help="modelo del endpoint (qwen4-max, deepseek-chat, gpt-4o, ...)")
    ap.add_argument("--endpoint", default=os.environ.get("OPENAI_BASE_URL", "https://api.nan.builders/v1") + "/chat/completions")
    ap.add_argument("--clave-env", default="OPENAI_API_KEY", help="variable de entorno con la clave")
    ap.add_argument("--n", type=int, default=10)
    ap.add_argument("--temperatura", type=float, default=0.95)
    ap.add_argument("--max-tokens", type=int, default=24000)
    ap.add_argument("--reintentos", type=int, default=2)
    ap.add_argument("--salida", default="fichas.json")
    ap.add_argument("--specs-js", default="", help="escribe también src/specs.js a partir de --salida")
    a = ap.parse_args()

    clave = os.environ.get(a.clave_env, "")
    if not clave:
        # comodidad: si existe ~/.hermes/.env, se usa sin tener que exportar nada
        p = os.path.expanduser("~/.hermes/.env")
        if os.path.exists(p):
            m = re.search(rf"^{a.clave_env}=(\S+)", open(p, encoding="utf-8").read(), re.M)
            if m:
                clave = m.group(1)
    if not clave:
        sys.exit(f"falta la clave: export {a.clave_env}=...")

    prompt = prompt_para(a.n)
    obj = None
    for intento in range(a.reintentos + 1):
        r = None
        try:
            r = pedir(a.endpoint, clave, a.modelo, prompt, a.temperatura, a.max_tokens)
        except urllib.error.HTTPError as e:
            print(f"HTTP {e.code}: {e.read()[:500].decode(errors='replace')}", file=sys.stderr)
        except Exception as e:  # noqa: BLE001
            print(f"error: {e}", file=sys.stderr)
        if r:
            print("uso:", r.get("usage"))
            try:
                obj = trocear_json(r["choices"][0]["message"]["content"])
                break
            except Exception as e:  # noqa: BLE001 — un JSON cortado se reintenta, no se da por bueno
                print(f"respuesta no válida (intento {intento + 1}): {e}", file=sys.stderr)
        if intento < a.reintentos:
            time.sleep(5 * (intento + 1))
    if obj is None:
        sys.exit("no hubo respuesta válida")

    chars = obj.get("characters", obj) if isinstance(obj, dict) else obj
    chars = limpiar(chars, a.n)
    if not chars:
        sys.exit("la respuesta no trae personajes válidos")

    data = {
        "modelo": a.modelo,
        "generado": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "characters": chars,
    }
    with open(a.salida, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print(f"escritas {len(chars)} fichas en {a.salida}")

    if a.specs_js:
        raiz = os.path.dirname(AQUI)
        destino = a.specs_js if os.path.isabs(a.specs_js) else os.path.join(raiz, a.specs_js)
        with open(destino, "w", encoding="utf-8") as f:
            f.write(f"// {len(chars)} personajes diseñados por {a.modelo} y construidos por código.\n")
            f.write("export const CHARACTERS = ")
            json.dump(chars, f, ensure_ascii=False, indent=1)
            f.write(";\n")
        print(f"escrito {destino}")


if __name__ == "__main__":
    main()
