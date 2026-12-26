#!/usr/bin/env python3
"""Hoja de contacto de un JSON de fichas (para comparar modelos de un vistazo).

    ./tools/comparar.py fichas/qwen4-max-v2.json --salida hoja.png

Necesita el visor servido en http://127.0.0.1:8787 (python3 -m http.server 8787 en la raíz del
repo) y el verificador `~/.hermes/tools/carisma/cdp-shot.mjs` (Chromium por CDP). Cada personaje
se fotografía con `?specs=<json>&char=<id>` y se recorta por el bounding box del fondo.
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
SHOT = os.path.expanduser("~/.hermes/tools/carisma/cdp-shot.mjs")
NODE = os.path.expanduser("~/.local/bin/node")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("fichas")
    ap.add_argument("--salida", default="hoja.png")
    ap.add_argument("--puerto", type=int, default=8787)
    ap.add_argument("--cols", type=int, default=5)
    ap.add_argument("--w", type=int, default=440)
    ap.add_argument("--h", type=int, default=660)
    a = ap.parse_args()

    ruta = a.fichas if os.path.isabs(a.fichas) else os.path.join(RAIZ, a.fichas)
    rel = os.path.relpath(ruta, RAIZ)
    ids = [c["id"] for c in json.load(open(ruta, encoding="utf-8"))["characters"]]

    from PIL import Image, ImageChops
    tmp = tempfile.mkdtemp(prefix="hoja-")
    celdas = []
    for i, cid in enumerate(ids):
        png = os.path.join(tmp, f"{i:02d}.png")
        url = f"http://127.0.0.1:{a.puerto}/?ui=0&t=1.0&char={cid}&specs={rel}"
        r = subprocess.run([NODE, SHOT, url, "--w", str(a.w), "--h", str(a.h), "--wait", "5200", "--shot", png],
                           capture_output=True, text=True)
        if not os.path.exists(png):
            print(f"  fallo con {cid}: {r.stdout[-200:]}", file=sys.stderr)
            continue
        im = Image.open(png).convert("RGB")
        fondo = Image.new("RGB", im.size, im.getpixel((4, 4)))
        diff = ImageChops.difference(im, fondo).convert("L").point(lambda v: 255 if v > 14 else 0)
        im = im.crop(diff.getbbox() or (0, 0, *im.size))
        im.thumbnail((a.w - 50, a.h - 60))
        celda = Image.new("RGB", (a.w - 40, a.h - 60), fondo.getpixel((0, 0)))
        celda.paste(im, ((celda.width - im.width) // 2, (celda.height - im.height) // 2))
        celdas.append(celda)
        print(f"  {cid} ok")

    if not celdas:
        sys.exit("no salió ninguna captura")
    cw, ch = celdas[0].size
    filas = (len(celdas) + a.cols - 1) // a.cols
    hoja = Image.new("RGB", (cw * a.cols, ch * filas), (248, 244, 236))
    for k, c in enumerate(celdas):
        hoja.paste(c, ((k % a.cols) * cw, (k // a.cols) * ch))
    hoja.save(a.salida)
    print(f"{len(celdas)} personajes -> {a.salida} {hoja.size}")


if __name__ == "__main__":
    main()
