# Instrucciones para cualquier asistente (ChatGPT, Codex, Claude)
1. Lee `BITACORA.md` antes de tocar nada y agrega una entrada al terminar: fecha, autor, qué cambiaste, qué probaste y qué falta.
2. **Repositorio público.** Nunca subas la foto real, nombres completos, claves ni datos del servidor. La foto real vive solo en `privado/` (ignorada por git). `sitio/foto.jpg` es un marco provisional.
3. El código se edita en `fuente/main.js`. `sitio/app.js` es generado: `cd fuente && npm install && npm run build`.
4. Los textos se cambian en `sitio/textos.json`, sin compilar.
5. Destino: `https://blackringbusiness.com/vr/piramide/`. No toques nada fuera de esa carpeta en el servidor.
6. Despliegue en el VPS: siempre en base64, con el instalador generado; nunca pegar código con `echo` o `cat`.
