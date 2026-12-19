#!/usr/bin/env python3
"""Genera public/video/intro.mp4 (+poster.jpg) con efecto Ken Burns.
Uso:  python3 scripts/make_intro.py
Pon tus fotos del club en public/img/club/ (jpg/png, cuantas más mejor; se usan por orden alfabético).
Requiere: ffmpeg y Pillow (pip install pillow)."""
import glob, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H, FPS, XF = 1280, 720, 30, 0.7
TMP = "/tmp/kyogo_intro"; os.makedirs(TMP, exist_ok=True)
FONTS = ["/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
         "C:/Windows/Fonts/arialbd.ttf", "/System/Library/Fonts/Supplemental/Arial Bold.ttf"]
def font(sz):
    for f in FONTS:
        if os.path.exists(f): return ImageFont.truetype(f, sz)
    return ImageFont.load_default()

def text_png(name, lines, bg=None, align="left", y0=None):
    """lines: [(texto, tamaño, color)]"""
    im = Image.new("RGBA", (W, H), bg or (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    heights = [font(s).getbbox(t)[3] + 14 for t, s, _ in lines]
    y = y0 if y0 is not None else (H - sum(heights)) // 2
    for (t, s, c), h in zip(lines, heights):
        f = font(s); w = d.textlength(t, font=f)
        x = (W - w) / 2 if align == "center" else 90
        d.text((x, y), t, font=f, fill=c); y += h
    p = f"{TMP}/{name}.png"; im.save(p); return p

def run(cmd): subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

RED, WHITE, GREY = (225, 29, 46, 255), (245, 245, 244, 255), (161, 161, 170, 255)
photos = sorted(sum([glob.glob(os.path.join(ROOT, "public/img/club", e)) for e in ("*.jpg", "*.jpeg", "*.png", "*.webp")], []))
entrance = os.path.join(ROOT, "public/img/entrada.jpg")
segs = []  # (ruta_mp4, duración)

def kenburns(src, out, dur, zin=True, fx=0.5, fy=0.5, overlay=None, ov_start=1.0):
    n = int(dur * FPS)
    z = f"min(1+{1.5/n}*on,2.5)" if zin else f"max(1.4-{0.4/n}*on,1.0)"
    zp = (f"scale=1920:-2,crop=1920:1080:0:(ih-1080)*{0.30 if zin else 0.4},zoompan=z='{z}':x='iw*{fx}-(iw/zoom/2)':y='ih*{fy}-(ih/zoom/2)':d={n}:s={W}x{H}:fps={FPS},"
          f"eq=brightness=-0.06:saturation=1.05,format=yuv420p")
    cmd = ["ffmpeg", "-y", "-loop", "1", "-t", str(dur), "-i", src]
    if overlay:
        cmd += ["-loop", "1", "-t", str(dur), "-i", overlay,
                "-filter_complex", f"[0:v]{zp}[b];[1:v]format=rgba,fade=t=in:st={ov_start}:d=0.8:alpha=1[o];[b][o]overlay,format=yuv420p"]
    else:
        cmd += ["-vf", zp]
    cmd += ["-r", str(FPS), "-c:v", "libx264", "-preset", "fast", "-crf", "20", out]; run(cmd)
    return out

# 1) Entrada de Es Dojo: zoom hacia la puerta + título
shade = Image.new("RGBA", (W, H), (0, 0, 0, 0)); g = ImageDraw.Draw(shade)
for i in range(H):  # degradado inferior
    a = int(190 * max(0, (i - H * 0.35) / (H * 0.65))); g.line([(0, i), (W, i)], fill=(0, 0, 0, a))
title = Image.alpha_composite(shade, Image.open(text_png("t1", [("BRAZILIAN JIU-JITSU", 26, RED), ("KYOGŌ", 120, WHITE), ("MALLORCA", 52, RED)], y0=400)))
title.save(f"{TMP}/title.png")
segs.append((kenburns(entrance, f"{TMP}/s0.mp4", 5.5, True, 0.44, 0.50, f"{TMP}/title.png", 1.2), 5.5))

# 2) Fotos del club
for i, p in enumerate(photos):
    segs.append((kenburns(p, f"{TMP}/p{i}.mp4", 3.2, i % 2 == 0, 0.5, 0.4 + 0.2 * (i % 2)), 3.2))

# 3) Cierre
outro = text_png("outro", [("", 150, WHITE), ("KYOGŌ BJJ MALLORCA", 54, WHITE), ("Gimnasio Es Dojo · Plaza Segovia, Palma", 28, GREY),
                           ("Lun y Mié GI  ·  Vie NO-GI", 30, WHITE), ("9:30 y 19:30  (Vie tarde 18:30)", 26, GREY), ("50 €/mes fijo  ·  PRUEBA GRATIS, gis de todas las tallas", 30, RED)],
                 bg=(11, 11, 13, 255), align="center")
logo = os.path.join(ROOT, "public/img/kyogo-logo.png")
if os.path.exists(logo):
    base = Image.open(outro); lg = Image.open(logo).convert("RGBA").resize((170, 170), Image.LANCZOS)
    base.alpha_composite(lg, ((W - 170) // 2, 70)); base.save(outro)
run(["ffmpeg", "-y", "-loop", "1", "-t", "4", "-i", outro, "-vf", "fade=t=in:st=0:d=0.6,format=yuv420p", "-r", str(FPS), "-c:v", "libx264", "-crf", "20", f"{TMP}/out.mp4"])
segs.append((f"{TMP}/out.mp4", 4.0))

# Concatenar con xfade
cmd = ["ffmpeg", "-y"]
for p, _ in segs: cmd += ["-i", p]
f, acc, off = "", "[0:v]", 0.0
for i in range(1, len(segs)):
    off += segs[i - 1][1] - XF
    f += f"{acc}[{i}:v]xfade=transition=fade:duration={XF}:offset={off:.2f}[v{i}];"; acc = f"[v{i}]"
f = f.rstrip(";") if len(segs) > 1 else "[0:v]null[v1]"
cmd += ["-filter_complex", f, "-map", acc if len(segs) > 1 else "[v1]", "-c:v", "libx264", "-preset", "medium", "-crf", "23",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", os.path.join(ROOT, "public/video/intro.mp4")]
run(cmd)
run(["ffmpeg", "-y", "-ss", "3", "-i", os.path.join(ROOT, "public/video/intro.mp4"), "-frames:v", "1", "-q:v", "3", os.path.join(ROOT, "public/video/poster.jpg")])
print("OK:", len(photos), "fotos de club usadas")
