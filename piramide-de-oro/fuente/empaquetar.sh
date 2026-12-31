#!/usr/bin/env bash
# Genera privado/desplegar-piramide.sh con todo el sitio dentro (base64). Usa privado/foto.jpg y privado/textos.json si existen.
set -euo pipefail
cd "$(dirname "$0")/.."; mkdir -p privado; t="$(mktemp -d)"; trap 'rm -rf "$t"' EXIT
cp sitio/* "$t/"; for f in foto.jpg textos.json; do [ -f "privado/$f" ] && cp "privado/$f" "$t/$f"; done
[ -f privado/foto.jpg ] || echo "AVISO: sin privado/foto.jpg; va el marco provisional."
python3 -m json.tool "$t/textos.json" >/dev/null; chmod 644 "$t"/*
{ cat fuente/instalador.sh; tar -C "$t" --owner=0 --group=0 -czf - . | base64; } > privado/desplegar-piramide.sh
ls -lh privado/desplegar-piramide.sh
