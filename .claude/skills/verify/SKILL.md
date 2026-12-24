---
name: verify
description: Comprobar un entregable de Black Ring Business (video, imagen, página web, QR) antes de darlo por terminado o mandarlo a un cliente. Úsalo siempre al final de un trabajo entregable y cuando pidan "verifica", "revisa" o "¿ya está listo?".
---

# Verificar antes de entregar

"Terminado" significa probado, no que el archivo exista. Reporta qué corriste y qué salió; lo que no pudiste probar se dice.

## 1. Comprobaciones automáticas
```bash
pip install -q opencv-python-headless   # solo la primera vez; lee los QR
python3 .claude/skills/verify/check.py <archivo.mp4|png|jpg> [--qr URL_ESPERADA] [--hoja hoja.png]
```
Sale con código 1 si algo falla. En video revisa códec, 30 fps, medidas pares, volumen (-14 ±1 LUFS, pico ≤ -1 dBTP) y, si el nombre dice `whatsapp`, que pese menos de 16 MB. `--qr` exige que el código se lea y lleve a esa dirección exacta. `--hoja` arma una hoja con 12 cuadros.

## 2. Con los ojos
- **Video/imagen:** abre la hoja de contacto y luego, a tamaño completo, el primer cuadro, el cierre y cualquier cuadro dudoso. Busca texto cortado o encimado, caras tapadas, logos deformados y faltas de ortografía.
- **Web:** ábrela con Playwright a 390 px y 1440 px. Sin errores en consola, sin desplazamiento horizontal, cada enlace y botón de WhatsApp probado. En formularios, prueba vacío y datos inválidos; no mandes un envío real a un sitio en producción sin permiso.

## 3. Contenido
- Copy para cliente: "tecnología inteligente" o "Inteligencia Aplicada". Nunca "IA" ni "AI", tampoco dentro de imágenes.
- Teléfonos, fechas, precios, nombres y títulos se cotejan letra por letra con lo que mandó Ramón. Lo que no tenga fuente se marca como pendiente.
- Hay un llamado a la acción con canal concreto.

## 4. Reporte (corto)
Listo / No listo, qué se probó con su resultado, y qué debe confirmar Ramón. El sonido no se puede escuchar aquí: solo se mide, así que pide que lo oiga.
