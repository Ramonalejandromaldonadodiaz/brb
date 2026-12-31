#!/usr/bin/env bash
# Pirámide de oro → <raíz web>/vr/piramide/   Se ejecuta EN EL SERVIDOR. No toca nada fuera de esa carpeta.
#   bash desplegar-piramide.sh probar|publicar|revertir [raíz]
set -euo pipefail
modo="${1:-}"; raiz="${2:-}"; resp="${RESPALDO_PIRAMIDE:-/root/respaldo-piramide}"
falla(){ echo "ALTO: $*" >&2; exit 1; }
case "$modo" in probar|publicar|revertir) ;; *) sed -n '2,3p' "$0"; exit 1;; esac
if [ -z "$raiz" ]; then
  mapfile -t c < <(nginx -T 2>/dev/null | awk '$1=="root"{gsub(";","",$2);print $2}' | sort -u |
    while read -r d; do [ -f "$d/casos-de-exito/index.html" ] && [ -f "$d/sitemap-landings.xml" ] && echo "$d"; done || true)
  [ "${#c[@]}" -eq 1 ] || falla "no pude identificar una sola raíz web (${c[*]:-ninguna}). Pásala como segundo argumento."
  raiz="${c[0]}"
fi
[ -f "$raiz/index.html" ] || falla "$raiz no parece la raíz del sitio."
d="$raiz/vr/piramide"; echo "Destino: $d"
if [ -d "$raiz/vr" ]; then echo "Ya existe /vr/ con:"; ls -A "$raiz/vr" | head -20; else echo "/vr/ no existe en esta raíz; se crea."; fi
if [ "$modo" = revertir ]; then
  [ -f "$d/.piramide" ] || falla "no hay una pirámide instalada por este script."
  rm -rf "$d"; [ -d "$resp/piramide" ] && mv "$resp/piramide" "$d"; echo "HECHO: revertir"; exit 0
fi
t="$(mktemp -d)"; trap 'rm -rf "$t"' EXIT; sed '1,/^#__CARGA__$/d' "$0" | base64 -d | tar -xzf - -C "$t"
for f in index.html app.js foto.jpg textos.json faraon.bin reina.bin; do [ -s "$t/$f" ] || falla "paquete incompleto: $f"; done
echo "Paquete íntegro: $(ls "$t" | wc -l) archivos."
[ "$modo" = probar ] && { echo "Prueba correcta; no se modificó nada."; exit 0; }
if [ -d "$d" ] && [ ! -f "$d/.piramide" ]; then
  [ -e "$resp/piramide" ] && falla "ya hay un respaldo en $resp/piramide; revísalo primero."
  mkdir -p "$resp"; mv "$d" "$resp/piramide"; echo "Lo anterior quedó en $resp/piramide"
fi
mkdir -p "$d"; cp "$t"/* "$d/"; touch "$d/.piramide"
chown -R --reference="$raiz/index.html" "$d"; chmod 755 "$raiz/vr" "$d"; chmod 644 "$d"/* "$d/.piramide"
echo "HECHO: publicar"
echo "Respuesta del sitio: $(curl -s -o /dev/null -w '%{http_code}' https://blackringbusiness.com/vr/piramide/ || true) (debe ser 200; si es 403, nginx bloquea /vr/)"
exit 0
#__CARGA__
