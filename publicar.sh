#!/usr/bin/env bash
# Copia lo publicable a _site/ y lo sube a Cloudflare Pages (proyecto carisma-10).
set -euo pipefail
cd "$(dirname "$0")"
set -a && . "$HOME/.config/mayimai/env" && set +a      # CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID
export PATH="$HOME/.local/bin:$PATH"
rm -rf _site && mkdir -p _site/src _site/vendor
cp index.html _site/
cp src/*.js _site/src/
cp vendor/three.module.js vendor/three.core.js _site/vendor/
mkdir -p _site/fichas/cmp && cp fichas/*.json _site/fichas/ && cp fichas/cmp/*.json _site/fichas/cmp/   # ?specs= y ?cmp=
printf '<!doctype html><meta charset="utf-8"><title>No existe — Los Diez</title><body style="font-family:system-ui;padding:40px"><h1>404</h1><p><a href="/">Volver a Los Diez</a></p>' > _site/404.html
npx -y wrangler@3 pages deploy _site --project-name=carisma-10 --branch=main --commit-dirty=true
