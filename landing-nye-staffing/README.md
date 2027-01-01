# Landing NYE Staffing: caso 1 de la red

**Estado: para revisión. Nada está publicado.** Datos consultados el 31 de diciembre de 2026.

| Página | Archivo |
|---|---|
| `/casos-de-exito/nye-staffing/` | `sitio/casos-de-exito/nye-staffing/index.html` |
| `/en/case-studies/nye-staffing/` | `sitio/en/case-studies/nye-staffing/index.html` |
| Imágenes | `sitio/assets/img/casos/` y `sitio/assets/img/og/nye-staffing.jpg` |
| Cambios en páginas que ya existen | `enlaces-internos.patch` |

## Dónde quedan los enlaces

**Tu sitio → la landing** (`enlaces-internos.patch`)

| Página | Dónde | Lleva a |
|---|---|---|
| `/` y `/en/` | Nombre en la lista de firmas | Landing en su idioma |
| `/casos-de-exito/` y `/en/case-studies/` | Firma de la carta y lista de empresas | Landing en su idioma |
| `/recomendaciones/` | Título de la carta | Landing ES |
| `/otros-servicios/` | Ejemplo de sitio web | Landing ES |
| `sitemap-landings.xml`, `llms.txt` | Alta de las dos páginas | Ambas |

**La landing → NYE Staffing:** portada (texto y botón), nueve páginas de servicio, ciudades y tarifas en la tabla, calculadora y cotización.
Son enlaces normales, sin `nofollow`, porque son una referencia editorial. Si algún día hay pago por el enlace, debe llevar `rel="sponsored"`.

**NYE Staffing → Black Ring Business:** propuesta entregada aparte, para revisión de ambas partes. No se ha cambiado nada en su sitio.

## Qué búsqueda le toca a cada quien

| Búsqueda | Página que debe ganar |
|---|---|
| "event staffing agency", "New York event staffing" y las de otras ciudades | nyeventsny.com |
| "NYE Staffing", "NYE Staffing reviews / case study" | nyeventsny.com, con esta landing como segundo resultado |
| "caso de éxito página web Nueva York", empresa hispana que busca sitio web | Landing ES |
| "Black Ring Business Guadalajara", "páginas web Guadalajara" | `/` y `/otros-servicios/`, reforzadas por este caso |

Ninguna posición está garantizada.

## Publicar

El sitio es HTML estático servido por nginx. `desplegar-nye.sh` trae todo adentro (base64) y se ejecuta en el servidor:

| Paso | Comando | Qué hace |
|---|---|---|
| 1. Revisar | `bash desplegar-nye.sh revision` | Sube las dos páginas con `noindex` y sin enlazarlas |
| 2. Publicar | `bash desplegar-nye.sh publicar` | Quita `noindex`, respalda ocho archivos y agrega enlaces, sitemap y `llms.txt` |
| Deshacer | `bash desplegar-nye.sh revertir` | Retira las páginas y los enlaces |

Si no detecta la raíz web, se pasa como segundo argumento. Si una página cambió, se detiene sin tocar nada.
Tras cambiar textos: `construir.py` y luego `empaquetar.sh`.
Después de publicar: pedir indexación de ambas URL en Search Console y pasar la prueba de resultados enriquecidos.

## Medir

| Señal | Dónde | Evento o filtro |
|---|---|---|
| Clics hacia NYE Staffing | GA4 | `red_outbound_click` (parámetros `empresa`, `ubicacion`, `destino`) |
| Contactos para Black Ring | GA4 y WhatsApp | `whatsapp_click` con `location` = `nye-staffing-hero` o `nye-staffing-cierre`; el mensaje trae `[origen:web-v2:nye-staffing-…]` |
| Impresiones, clics y posición | Search Console | Página contiene `nye-staffing` |
| Visitas que recibe NYE | Analítica de NYE | Referencia `blackringbusiness.com` |
| Solicitudes que recibe NYE | Luis | "¿Cómo nos conociste?" en su formulario |

En GA4 hay que registrar `empresa`, `ubicacion` y `destino` como dimensiones personalizadas para verlas en informes.
Tomar la línea base el día de publicación y revisar a los 30, 60 y 90 días. **La señal que decide es la de contactos, no la de impresiones.**

## Sumar otra empresa

Requisitos para entrar:
- [ ] Permiso por escrito que mencione nombre, logo, fotos y enlace.
- [ ] Una prueba verificable: carta firmada, métrica con fuente o entregable visible.
- [ ] Trabajo real hecho por Black Ring Business, con año.
- [ ] Contenido propio: la guía y la tabla deben servir al cliente de esa empresa, no ser copia de otra ficha.

Pasos:
1. Copiar `caso_nye_staffing.py` como `caso_<empresa>.py` y cambiar los datos.
2. Guardar sus imágenes como `sitio/assets/img/casos/<slug>-{logo,principal,principal-sm,equipo,registro,banquete,sitio,sitio-720}.webp`
   (los tres nombres de la galería se cambian en la ficha).
3. `python3 construir.py caso_<empresa> casos-es.html casos-en.html`
   (para otra carpeta, agregar la ruta de salida al final; ejemplo completo en `../landing-todo-en-vending/`)
4. Agregar los mismos enlaces internos, sitemap y `llms.txt`.

Cada empresa enlaza a su propio caso. No enlazar a todas con todas: Google trata los intercambios masivos de enlaces como spam.
