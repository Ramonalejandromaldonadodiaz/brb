#!/usr/bin/env bash
# Genera desplegar-todo-en-vending.sh: instalador único con páginas, imágenes y enlaces dentro (base64).
set -euo pipefail
cd "$(dirname "$0")"; O=desplegar-todo-en-vending.sh
cat > $O <<'FIN'
#!/usr/bin/env bash
# Caso Todo en Vending. Se ejecuta EN EL SERVIDOR de blackringbusiness.com.
#   bash desplegar-todo-en-vending.sh revision [raíz]   sube las páginas con noindex y sin enlazarlas
#   bash desplegar-todo-en-vending.sh publicar [raíz]   quita noindex y agrega menú, enlaces, sitemap y llms.txt
#   bash desplegar-todo-en-vending.sh revertir [raíz]   quita las páginas y los enlaces
set -euo pipefail
modo="${1:-}"; raiz="${2:-}"; resp="${RESPALDO:-/root/respaldo-todo-en-vending}"
pags="casos-de-exito/todo-en-vending/index.html en/case-studies/todo-en-vending/index.html"
falla(){ echo "ALTO: $*" >&2; exit 1; }
case "$modo" in revision|publicar|revertir) ;; *) sed -n '2,5p' "$0"; exit 1;; esac
command -v python3 >/dev/null || falla "falta python3"
if [ -z "$raiz" ]; then
  mapfile -t c < <(nginx -T 2>/dev/null | awk '$1=="root"{gsub(";","",$2);print $2}' | sort -u |
    while read -r d; do [ -f "$d/casos-de-exito/index.html" ] && [ -f "$d/sitemap-landings.xml" ] && echo "$d"; done || true)
  [ "${#c[@]}" -eq 1 ] || falla "no pude identificar una sola raíz web (${c[*]:-ninguna}). Pásala como segundo argumento."
  raiz="${c[0]}"
fi
[ -d "$raiz" ] || falla "no existe $raiz"
raiz="$(cd "$raiz" && pwd -P)"
grep -q 'blackringbusiness.com/casos-de-exito/' "$raiz/casos-de-exito/index.html" 2>/dev/null || falla "$raiz no parece la raíz de blackringbusiness.com"
echo "Raíz web: $raiz"
tmp="$(mktemp -d /tmp/tev.XXXXXX)"; trap 'rm -rf "/tmp/${tmp#/tmp/}"' EXIT
sed '1,/^#__CARGA__$/d' "$0" | base64 -d | tar -xz -C "$tmp"
instalar(){ (cd "$tmp/sitio" && find . -type f) | while read -r f; do
    d="$(dirname "$raiz/$f")"
    while [ ! -d "$d" ]; do n="$d"; while [ ! -d "$(dirname "$n")" ]; do n="$(dirname "$n")"; done
      mkdir "$n"; chown --reference="$raiz/casos-de-exito" "$n"; chmod --reference="$raiz/casos-de-exito" "$n"; done
    cp "$tmp/sitio/$f" "$raiz/$f"
    chown --reference="$raiz/casos-de-exito/index.html" "$raiz/$f"; chmod --reference="$raiz/casos-de-exito/index.html" "$raiz/$f"; done; }
case "$modo" in
revision)
  [ ! -d "$resp" ] || falla "ya está publicada (existe $resp). Usa revertir primero."
  for p in $pags; do sed -i 's/<meta name="robots" content="[^"]*">/<meta name="robots" content="noindex,nofollow">/' "$tmp/sitio/$p"; grep -q 'noindex,nofollow' "$tmp/sitio/$p" || falla "no pude marcar noindex"; done
  python3 "$tmp/enlazar.py" ver "$raiz" "$resp" || echo "AVISO: el sitio cambió; los enlaces deben ajustarse antes de publicar."
  instalar; echo "LISTA PARA REVISIÓN (no indexable, sin enlaces desde el sitio):" ;;
publicar)
  [ ! -d "$resp" ] || falla "ya existe $resp; parece publicada."
  python3 "$tmp/enlazar.py" ver "$raiz" "$resp" || falla "los enlaces no entran; no se modificó nada."
  mkdir -p "$resp"; instalar; python3 "$tmp/enlazar.py" poner "$raiz" "$resp"
  echo "PUBLICADA. Respaldo en $resp" ;;
revertir)
  python3 "$tmp/enlazar.py" quitar "$raiz" "$resp"
  (cd "$tmp/sitio" && find . -type f) | while read -r f; do rm -f "${raiz:?}/${f:?}"; done
  rmdir "$raiz/casos-de-exito/todo-en-vending" "$raiz/en/case-studies/todo-en-vending" 2>/dev/null || true
  [ ! -d "$resp" ] || mv "$resp" "$resp-usado-$(date +%s)"
  echo "REVERTIDA."; exit 0 ;;
esac
echo "  https://blackringbusiness.com/casos-de-exito/todo-en-vending/"
echo "  https://blackringbusiness.com/en/case-studies/todo-en-vending/"
exit 0
#__CARGA__
FIN
tar -czf - sitio enlazar.py | base64 >> $O
chmod +x $O; bash -n <(sed '/^#__CARGA__$/q' $O); ls -l $O
