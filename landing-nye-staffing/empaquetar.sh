#!/usr/bin/env bash
# Genera desplegar-nye.sh: instalador único con las páginas, imágenes y el parche dentro (base64).
set -euo pipefail
cd "$(dirname "$0")"
cat > desplegar-nye.sh <<'FIN'
#!/usr/bin/env bash
# Landing NYE Staffing. Se ejecuta EN EL SERVIDOR de blackringbusiness.com.
#   bash desplegar-nye.sh revision [raíz]   sube las páginas con noindex y sin enlazarlas (para revisar)
#   bash desplegar-nye.sh publicar [raíz]   quita noindex y agrega enlaces internos, sitemap y llms.txt
#   bash desplegar-nye.sh revertir [raíz]   quita las páginas y deshace los enlaces
set -euo pipefail
modo="${1:-}"; raiz="${2:-}"
resp="${RESPALDO:-/root/respaldo-nye-staffing}"
toca="index.html en/index.html casos-de-exito/index.html en/case-studies/index.html recomendaciones/index.html otros-servicios/index.html sitemap-landings.xml llms.txt"
pags="casos-de-exito/nye-staffing/index.html en/case-studies/nye-staffing/index.html"
falla(){ echo "ALTO: $*" >&2; exit 1; }
case "$modo" in revision|publicar|revertir) ;; *) sed -n '2,6p' "$0"; exit 1;; esac
if [ -z "$raiz" ]; then
  mapfile -t c < <(nginx -T 2>/dev/null | awk '$1=="root"{gsub(";","",$2);print $2}' | sort -u |
    while read -r d; do [ -f "$d/casos-de-exito/index.html" ] && [ -f "$d/sitemap-landings.xml" ] && echo "$d"; done || true)
  [ "${#c[@]}" -eq 1 ] || falla "no pude identificar una sola raíz web (${c[*]:-ninguna}). Pásala como segundo argumento."
  raiz="${c[0]}"
fi
raiz="${raiz%/}"
grep -q 'blackringbusiness.com/casos-de-exito/' "$raiz/casos-de-exito/index.html" 2>/dev/null || falla "$raiz no parece la raíz de blackringbusiness.com"
echo "Raíz web: $raiz"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
sed '1,/^#__CARGA__$/d' "$0" | base64 -d | tar -xz -C "$tmp"
instalar(){ # copia sitio/ con el dueño y permisos del sitio
  (cd "$tmp/sitio" && find . -type f) | while read -r f; do
    d="$(dirname "$raiz/$f")"
    while [ ! -d "$d" ]; do nuevo="$d"; while [ ! -d "$(dirname "$nuevo")" ]; do nuevo="$(dirname "$nuevo")"; done
      mkdir "$nuevo"; chown --reference="$raiz/casos-de-exito" "$nuevo"; chmod --reference="$raiz/casos-de-exito" "$nuevo"; done
    cp "$tmp/sitio/$f" "$raiz/$f"
    chown --reference="$raiz/casos-de-exito/index.html" "$raiz/$f"; chmod --reference="$raiz/casos-de-exito/index.html" "$raiz/$f"
  done; }
case "$modo" in
revision)
  [ ! -d "$resp" ] || falla "la landing ya está publicada (existe $resp). Usa revertir primero."
  for p in $pags; do sed -i 's/<meta name="robots" content="[^"]*">/<meta name="robots" content="noindex,nofollow">/' "$tmp/sitio/$p"; grep -q 'noindex,nofollow' "$tmp/sitio/$p" || falla "no pude marcar noindex"; done
  instalar
  echo "LISTA PARA REVISIÓN (no indexable, sin enlaces desde el sitio):" ;;
publicar)
  command -v patch >/dev/null || falla "falta el programa patch (apt-get install patch)"
  [ ! -d "$resp" ] || falla "ya existe $resp; parece publicada."
  (cd "$raiz" && patch -p1 --dry-run -s < "$tmp/enlaces-internos.patch") || falla "alguna página cambió desde el 31-dic-2026; no se modificó nada. Hay que regenerar el parche."
  mkdir -p "$resp"; (cd "$raiz" && cp -p --parents $toca "$resp/")
  instalar
  (cd "$raiz" && patch -p1 -s --no-backup-if-mismatch < "$tmp/enlaces-internos.patch")
  for f in $toca; do chown --reference="$resp/$f" "$raiz/$f"; chmod --reference="$resp/$f" "$raiz/$f"; done
  echo "PUBLICADA. Respaldo en $resp" ;;
revertir)
  if [ -d "$resp" ]; then  # deshace solo estos cambios; conserva lo que se haya editado después
    (cd "$raiz" && patch -R -p1 --dry-run -s < "$tmp/enlaces-internos.patch") || falla "las páginas cambiaron después; no se modificó nada. El respaldo está en $resp"
    (cd "$raiz" && patch -R -p1 -s --no-backup-if-mismatch < "$tmp/enlaces-internos.patch")
    for f in $toca; do chown --reference="$resp/$f" "$raiz/$f"; chmod --reference="$resp/$f" "$raiz/$f"; done
    mv "$resp" "$resp-usado-$(date +%s)"; fi
  (cd "$tmp/sitio" && find . -type f) | while read -r f; do rm -f "$raiz/$f"; done
  rmdir "$raiz/casos-de-exito/nye-staffing" "$raiz/en/case-studies/nye-staffing" "$raiz/assets/img/casos" 2>/dev/null || true
  echo "REVERTIDA."; exit 0 ;;
esac
echo "  https://blackringbusiness.com/casos-de-exito/nye-staffing/"
echo "  https://blackringbusiness.com/en/case-studies/nye-staffing/"
exit 0
#__CARGA__
FIN
tar -czf - sitio enlaces-internos.patch | base64 >> desplegar-nye.sh
chmod +x desplegar-nye.sh; bash -n <(sed '/^#__CARGA__$/q' desplegar-nye.sh); ls -l desplegar-nye.sh
