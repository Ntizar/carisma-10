#!/usr/bin/env python3
"""Lanza tools/replica.py para todos los modelos de chat de nan.builders (menos qwen4-max).

Uso: python3 tools/replica_todos.py [--paralelo 3]
Salta los que ya tienen su JSON en fichas/cmp/ (para poder repetir sin gastar).
"""
import argparse, json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELOS = ["gemma4", "qwen4-35b-a3b", "deepseek-v4-flash", "glm5.3-flash", "mimo-v2.6-flash", "hy4-flash",
           "qwen3.8-flash", "hy4", "deepseek-v4-pro", "glm5.3", "glm5.4", "kimi-k3.1-pro", "qwen3.8-max",
           "claude-haiku-5-5", "claude-sonnet-5-5", "claude-opus-5-5",
           "gpt-6.1-sol", "gpt-6.1-terra", "gpt-6-astra"]


def uno(m):
    out = os.path.join(RAIZ, "fichas/cmp", f"{m}.json")
    if os.path.exists(out):
        return f"{m}: ya estaba"
    r = subprocess.run([sys.executable, os.path.join(RAIZ, "tools/replica.py"), "--modelo", m, "--salida", out],
                       capture_output=True, text=True, cwd=RAIZ, timeout=1800)
    return (r.stdout.strip().splitlines() or [r.stderr.strip()[-200:] or "sin salida"])[-1]


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--paralelo", type=int, default=3); ap.add_argument("--solo", nargs="*")
    a = ap.parse_args()
    modelos = a.solo or MODELOS
    with ThreadPoolExecutor(max_workers=a.paralelo) as ex:
        for res in ex.map(uno, modelos):
            print(res, flush=True)
