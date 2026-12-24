#!/usr/bin/env python3
"""Comprobaciones técnicas de un video o imagen antes de entregarlo."""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path


def run(*cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def read_qr(path, duration):
    try:
        import cv2
    except ImportError:
        sys.exit("Falta OpenCV para leer el QR: pip install opencv-python-headless")
    detector = cv2.QRCodeDetector()

    def decode(img):
        for scale in (1, 2, 0.5):
            text = detector.detectAndDecode(cv2.resize(img, None, fx=scale, fy=scale))[0]
            if text:
                return text
        return ""

    if duration is None:
        img = cv2.imread(str(path))
        return decode(img) if img is not None else ""
    cap = cv2.VideoCapture(str(path))
    t = duration - 0.2  # el QR suele estar en el cierre: se busca de atrás hacia adelante
    while t > 0:
        cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000)
        ok, img = cap.read()
        text = decode(img) if ok else ""
        if text:
            return text
        t -= 0.5
    return ""


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("file", type=Path)
    p.add_argument("--qr", help="contenido exacto que debe tener el QR")
    p.add_argument("--hoja", help="PNG de salida con 12 cuadros del video")
    a = p.parse_args()

    failed = False

    def check(name, ok, detail):
        nonlocal failed
        failed |= not ok
        print(f"{'OK   ' if ok else 'FALLA'} {name}: {detail}")

    probe = run("ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(a.file))
    if probe.returncode:
        sys.exit(f"FALLA no se puede abrir {a.file}: {probe.stderr.strip()}")
    info = json.loads(probe.stdout)
    video = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    if not video:
        sys.exit("FALLA el archivo no tiene imagen")
    w, h = video["width"], video["height"]
    duration = None

    if a.file.suffix.lower() in {".mp4", ".mov", ".m4v"}:
        duration = float(info["format"]["duration"])
        size_mb = a.file.stat().st_size / 1e6
        check("medidas", w % 2 == 0 and h % 2 == 0, f"{w}x{h}, {duration:.1f} s, {size_mb:.1f} MB")
        codec = f"{video['codec_name']}/{video.get('pix_fmt')}"
        check("códec", codec == "h264/yuv420p", codec)
        num, den = map(int, video["r_frame_rate"].split("/"))
        check("cuadros por segundo", abs(num / den - 30) < 0.1, f"{num / den:.2f}")
        if "whatsapp" in a.file.name.lower():
            check("peso para WhatsApp", size_mb < 16, f"{size_mb:.1f} MB (máximo 16)")
        decode = run("ffmpeg", "-v", "error", "-i", str(a.file), "-f", "null", "-")
        errors = decode.stderr.strip()
        check("se reproduce completo", not decode.returncode and not errors, errors[:200] or "sin errores")
        if any(s["codec_type"] == "audio" for s in info["streams"]):
            log = run("ffmpeg", "-hide_banner", "-nostats", "-i", str(a.file),
                      "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-").stderr
            loud = float(re.findall(r"I:\s+(-?[\d.]+|-inf) LUFS", log)[-1])
            peak = float(re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS", log)[-1])
            check("volumen", abs(loud + 14) <= 1, f"{loud} LUFS (meta -14 ±1)")
            check("pico de audio", peak <= -1, f"{peak} dBTP (máximo -1)")
        else:
            check("audio", "sin-audio" in a.file.name or "pantalla" in a.file.name, "el video es mudo")
        if a.hoja:
            sheet = run("ffmpeg", "-y", "-v", "error", "-i", str(a.file), "-vf",
                        f"fps=12/{duration},scale=270:-2,tile=6x2", "-frames:v", "1", a.hoja)
            check("hoja de cuadros", not sheet.returncode, sheet.stderr.strip() or a.hoja)
    else:
        check("imagen", True, f"{w}x{h}")

    if a.qr:
        found = read_qr(a.file, duration)
        check("QR", found == a.qr, found or "no se pudo leer")

    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
