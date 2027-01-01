# Caso de éxito: Todo en Vending

**Estado: lista para revisión. No está publicada.** Datos consultados el 1 de enero de 2027.

Páginas: `/casos-de-exito/todo-en-vending/` y `/en/case-studies/todo-en-vending/`. Usa la plantilla de `../landing-nye-staffing/construir.py`.

## Qué respalda cada afirmación

| Afirmación | Respaldo | Etiqueta en la página |
|---|---|---|
| Sitio con 16 modelos, 93 refacciones y 32 estados | Visible en todoenvending.com | Comprobado |
| Gerardo Martínez, director general, ponente del Magno Evento Empresarial | Programa público en `/evento-13-noviembre/` | Comprobado |
| Cliente desde hace 9 años | Lo informa Black Ring Business | Informado |
| Crecimiento de 10x | Lo informa Black Ring Business. **Falta métrica, periodo y fuente** | Informado |
| Marketing, estructura comercial, seguimiento, video | Lo informa Black Ring Business | Informado |
| Provee a hoteles y a la Cruz Roja | Lo informa Black Ring Business. **No aparece en el sitio del cliente** | Informado |

No se incluyó, por falta de fuente: "marca líder a nivel nacional" y "conferencista internacional".

## Antes de publicar

- [ ] Permiso escrito de Todo en Vending para usar nombre, logo, imágenes, enlace y el dato de 10x.
- [ ] Carta o correo que diga qué creció 10 veces, desde cuándo y con qué fuente.
- [ ] Confirmar que se puede nombrar a la Cruz Roja como cliente (solo el nombre; nunca su emblema).

## La gráfica

Dibuja solo dos puntos: inicio (1x) y hoy (10x). No hay años intermedios porque no hay datos. Si llegan cifras anuales, se cambia por una serie por año.
Se ve completa sin JavaScript y respeta la opción de movimiento reducido.

## Regenerar

```bash
cd landing-nye-staffing
PYTHONPATH=../landing-todo-en-vending python3 construir.py caso_todo_en_vending casos-es.html casos-en.html ../landing-todo-en-vending/sitio
bash ../landing-todo-en-vending/empaquetar.sh
```

`casos-es.html` y `casos-en.html` son copias recientes de `/casos-de-exito/` y `/en/case-studies/`.

## Publicar (en el servidor)

| Paso | Comando |
|---|---|
| Revisar sin que Google la vea | `bash desplegar-todo-en-vending.sh revision` |
| Publicar con enlaces | `bash desplegar-todo-en-vending.sh publicar` |
| Deshacer | `bash desplegar-todo-en-vending.sh revertir` |

Enlaces que agrega: menú de todas las páginas que ya muestran NYE Staffing, tarjeta en `/` y `/en/`, lista de empresas en las páginas de casos, `/otros-servicios/`, `sitemap-landings.xml` y `llms.txt`.
Los enlaces a todoenvending.com son normales, sin `nofollow`.

## Bitácora

- 2027-01-01: primera versión ES/EN, gráfica animada e instalador. Probado en una copia local del sitio: revisión, publicación, segundo intento y reversa.
