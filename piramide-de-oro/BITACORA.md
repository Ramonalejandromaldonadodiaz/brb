# Bitácora: pirámide de oro
**Qué es:** regalo personal de Ramón para su esposa. Recorrido 3D en el navegador: desierto al atardecer → gran pirámide de oro pulido → entrada con dos estatuas → pasillo de jeroglíficos → cámara donde la luz del vértice revela la foto de los dos.

## Pedido, en orden
1. Pirámide realista y profesional con la foto adentro. 2. Estilo egipcio. 3. De oro puro realista. 4. En `/vr/piramide`, con dos estatuas en la entrada. 5. Carpeta con bitácora para que ChatGPT también pueda trabajar.

## Estado
- [x] Exterior, interior, recorrido de 50 s y música sintetizada
- [x] Dos colosos sentados en la entrada: faraón (izquierda) y reina (derecha)
- [x] Revisión visual en escritorio, celular y con foto vertical
- [x] Instalador para el VPS (`fuente/empaquetar.sh` lo genera en `privado/`)
- [ ] **Foto real**: la entrega Ramón; va en `privado/foto.jpg`, nunca en git
- [ ] **Dedicatoria definitiva**: la actual es provisional
- [ ] Publicar en el VPS (lo corre Ramón) y confirmar que responde 200
- [ ] Probar en un celular real y, si hay, en visor

## Cómo está hecho
| Archivo | Qué es |
|---|---|
| `fuente/main.js` | Toda la escena. `exterior()`, `interior()`, `RUTA_A`/`RUTA_B` (cámara), `sonido()`, `iniciar()` |
| `fuente/esculpir.py` | Esculpe las estatuas y genera `sitio/faraon.bin` y `sitio/reina.bin` |
| `fuente/hornear.mjs` | Relieve de jeroglíficos y foto provisional (**sobrescribe `sitio/foto.jpg`**) |
| `fuente/instalador.sh`, `empaquetar.sh` | Instalador con modos probar, publicar y revertir |
| `sitio/` | Lo que se publica |

- Revisar un instante fijo: `?t=21.5` (segundos). Cámara libre: `?t=20&v=px,py,pz,lx,ly,lz`. Resolución: `?dpr=1`.
- Probar en local: `cd sitio && python3 -m http.server 8123`.
- El marco se adapta a la proporción de la foto.
- Los jeroglíficos son símbolos reales, pero decorativos: **no forman un texto**.

## Entradas
### 2026-12-31 · Claude
- Three.js 0.188 empaquetado en un solo `app.js`; sin servicios externos.
- El oro es un material procedural: cada placa tiene inclinación y pulido propios.
- Se bajaron luces y resplandor: el oro se iba a rosa y luego a cobre. Conviene no subir la saturación del entorno.
- Se abrió el vano en la cara frontal de la pirámide y se alejó la cámara en vertical para que quepan las estatuas.
- Probado en Chromium sin GPU: imagen, botones y reinicio. **Sin probar:** fluidez en equipo real, Safari, sonido escuchado y visor.
- `/vr/` respondía 403 al revisar desde fuera; se desconoce si hay algo dentro. El instalador lista lo que haya y no lo toca.
- `desplegar-piramide.sh` (raíz de esta carpeta) es el instalador **con marco provisional**, listo para el VPS. La versión con la foto real se genera en `privado/` y nunca se sube.
