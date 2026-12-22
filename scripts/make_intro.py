#!/usr/bin/env python3
"""Genera public/video/intro.mp4 (1920x1080 Full HD) y public/video/poster.jpg
con un vuelo cinematográfico sobre mapa satélite de Google Maps desde Mallorca
hasta las coordenadas exactas de Gimnasio Es Dojo (Plaça de Segòvia, 4, Palma).

Uso:
    python3 scripts/make_intro.py

Requisitos:
    - ffmpeg
    - Pillow (pip install pillow)
    - numpy  (pip install numpy)
"""
from __future__ import annotations

import io
import math
import os
import subprocess
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

# ---------------------------------------------------------------------------
# Configuración principal
# ---------------------------------------------------------------------------
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LAT, LON = 39.5852146, 2.6710079  # Gimnasio Es Dojo · Plaça de Segòvia, 4, Palma

W, H = 1920, 1080
FPS = 30
DURATION = 12.6
TOTAL_FRAMES = int(round(DURATION * FPS))

Z_MIN, Z_MAX = 8, 20
TILE_PX = 512  # scale=2 -> 512x512 px por tile (calidad retina)
CACHE_DIR = "/tmp/kyogo_tiles"
FONT_DIR = "/tmp/kyogo_fonts"
OUT_VIDEO = os.path.join(ROOT, "public/video/intro.mp4")
OUT_POSTER = os.path.join(ROOT, "public/video/poster.jpg")
LOGO_PATH = os.path.join(ROOT, "public/img/kyogo-logo.png")

os.makedirs(CACHE_DIR, exist_ok=True)
os.makedirs(FONT_DIR, exist_ok=True)
os.makedirs(os.path.dirname(OUT_VIDEO), exist_ok=True)

# Paleta del club (coincide con app/globals.css)
INK = (11, 11, 13)
WHITE = (245, 245, 244)
MUTED = (176, 176, 186)
RED = (225, 29, 46)
RED_BRIGHT = (255, 59, 74)

# ---------------------------------------------------------------------------
# Fuentes (descarga automática de Google Fonts si no están en disco)
# ---------------------------------------------------------------------------
FONT_URLS = {
    "Poppins-Black.ttf": "https://github.com/google/fonts/raw/main/ofl/poppins/Poppins-Black.ttf",
    "Poppins-Bold.ttf": "https://github.com/google/fonts/raw/main/ofl/poppins/Poppins-Bold.ttf",
    "Poppins-SemiBold.ttf": "https://github.com/google/fonts/raw/main/ofl/poppins/Poppins-SemiBold.ttf",
    "Poppins-Medium.ttf": "https://github.com/google/fonts/raw/main/ofl/poppins/Poppins-Medium.ttf",
    "Poppins-Regular.ttf": "https://github.com/google/fonts/raw/main/ofl/poppins/Poppins-Regular.ttf",
    "JetBrainsMono.ttf": "https://github.com/google/fonts/raw/main/ofl/jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf",
}
FALLBACK_FONTS = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
]

_font_cache: dict[tuple[str, int], ImageFont.FreeTypeFont] = {}


def ensure_fonts() -> None:
    for name, url in FONT_URLS.items():
        path = os.path.join(FONT_DIR, name)
        if not os.path.exists(path) or os.path.getsize(path) < 10_000:
            try:
                req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
                with urllib.request.urlopen(req, timeout=15) as resp:
                    with open(path, "wb") as f:
                        f.write(resp.read())
            except Exception as e:
                print(f"[aviso] No se pudo descargar {name}: {e}")


def get_font(name: str, size: int) -> ImageFont.FreeTypeFont:
    key = (name, size)
    if key in _font_cache:
        return _font_cache[key]
    p = os.path.join(FONT_DIR, name)
    if os.path.exists(p):
        ft = ImageFont.truetype(p, size)
    else:
        ft = None
        for fb in FALLBACK_FONTS:
            if os.path.exists(fb):
                ft = ImageFont.truetype(fb, size)
                break
        if ft is None:
            ft = ImageFont.load_default()
    _font_cache[key] = ft
    return ft


def draw_tracked_text(
    draw: ImageDraw.ImageDraw,
    pos: tuple[float, float],
    text: str,
    font: ImageFont.FreeTypeFont,
    fill: tuple[int, int, int, int],
    tracking: float = 0.0,
    align: str = "left",
) -> float:
    """Dibuja texto con tracking (espaciado entre letras) y alineación."""
    if not text:
        return 0.0
    widths = [draw.textlength(ch, font=font) for ch in text]
    total_w = sum(widths) + tracking * max(0, len(text) - 1)
    x, y = pos
    if align == "center":
        x -= total_w / 2.0
    elif align == "right":
        x -= total_w
    for ch, cw in zip(text, widths):
        draw.text((x, y), ch, font=font, fill=fill)
        x += cw + tracking
    return total_w


# ---------------------------------------------------------------------------
# Utilidades Web Mercator y descarga de tiles satélite de Google Maps
# ---------------------------------------------------------------------------
def latlon_to_tile_float(lat: float, lon: float, z: int) -> tuple[float, float]:
    n = 2**z
    fx = (lon + 180.0) / 360.0 * n
    lat_r = math.radians(lat)
    fy = (1.0 - math.asinh(math.tan(lat_r)) / math.pi) / 2.0 * n
    return fx, fy


def fetch_tile(z: int, x: int, y: int) -> tuple[int, int, Image.Image]:
    n = 2**z
    wx = x % n
    path = os.path.join(CACHE_DIR, f"gs_{z}_{wx}_{y}.jpg")
    if os.path.exists(path) and os.path.getsize(path) > 500:
        return x, y, Image.open(path).convert("RGB")
    srv = (wx + y) % 4
    url = f"https://mt{srv}.google.com/vt/lyrs=s&x={wx}&y={y}&z={z}&scale=2"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = resp.read()
            with open(path, "wb") as f:
                f.write(data)
            return x, y, Image.open(io.BytesIO(data)).convert("RGB")
        except Exception:
            if attempt == 2:
                raise
    raise RuntimeError(f"Error descargando tile {z}/{x}/{y}")


class TileMosaic:
    """Mosaico satélite de un nivel zoom entero centrado en (LAT, LON)."""

    def __init__(self, z: int, img: Image.Image, origin_tx: int, origin_ty: int):
        self.z = z
        self.img = img
        self.origin_tx = origin_tx
        self.origin_ty = origin_ty
        fx, fy = latlon_to_tile_float(LAT, LON, z)
        self.center_px = (fx - origin_tx) * TILE_PX
        self.center_py = (fy - origin_ty) * TILE_PX

    def sample(
        self,
        scale_factor: float,
        angle_deg: float = 0.0,
        offset_px: tuple[float, float] = (0.0, 0.0),
        tilt_strength: float = 0.0,
    ) -> Image.Image:
        """Extrae un frame WxH centrado en Es Dojo con escala, rotación y leve perspectiva."""
        # Tamaño de muestreo en el mosaico para que resulte en WxH tras escalar
        rad = math.radians(angle_deg)
        ca, sa = math.cos(rad), math.sin(rad)
        inv_s = 1.0 / scale_factor

        cx = self.center_px + offset_px[0] * inv_s
        cy = self.center_py + offset_px[1] * inv_s

        # Matriz afín inversa (destino -> origen) para Image.transform
        # d_x' = dx - W/2, d_y' = dy - H/2
        hw, hh = W / 2.0, H / 2.0
        a = inv_s * ca
        b = inv_s * sa
        d = -inv_s * sa
        e = inv_s * ca
        c = cx - a * hw - b * hh
        f = cy - d * hw - e * hh

        frame = self.img.transform(
            (W, H),
            Image.Transform.AFFINE,
            (a, b, c, d, e, f),
            resample=Image.Resampling.BICUBIC,
        )

        # Sutil inclinación 3D tipo dron cuando llegamos a la plaza
        if tilt_strength > 0.001:
            dx = W * 0.055 * tilt_strength
            dy = H * 0.032 * tilt_strength
            # Cuadrilátero de origen que se estira suavemente a (0,0)-(W,H)
            coeffs = _find_perspective_coeffs(
                [(0, 0), (W, 0), (W, H), (0, H)],
                [(dx, dy), (W - dx, dy), (W + dx * 0.6, H - dy * 0.2), (-dx * 0.6, H - dy * 0.2)],
            )
            frame = frame.transform((W, H), Image.Transform.PERSPECTIVE, coeffs, resample=Image.Resampling.BICUBIC)
        return frame


def _find_perspective_coeffs(dst_pts, src_pts):
    matrix = []
    for (x, y), (X, Y) in zip(dst_pts, src_pts):
        matrix.append([x, y, 1, 0, 0, 0, -X * x, -X * y])
        matrix.append([0, 0, 0, x, y, 1, -Y * x, -Y * y])
    A = np.array(matrix, dtype=np.float64)
    B = np.array([c for pt in src_pts for c in pt], dtype=np.float64)
    return tuple(np.linalg.solve(A, B).tolist())


def build_pyramid() -> dict[int, TileMosaic]:
    print(f"Descargando y preparando tiles Google Maps satélite (z={Z_MIN}..{Z_MAX})...")
    # Necesitamos cobertura extra por la rotación y el factor de escala entre niveles (<2x)
    # Mosaico simétrico 7x5 de 512px = 3584x2560 px por nivel: cubre 1920x1080 + rotación + offset fraccionario sin bordes negros.
    pyramid: dict[int, TileMosaic] = {}
    with ThreadPoolExecutor(max_workers=10) as pool:
        for z in range(Z_MIN, Z_MAX + 1):
            fx, fy = latlon_to_tile_float(LAT, LON, z)
            cx, cy = int(fx), int(fy)
            coords = [(z, cx + dx, cy + dy) for dy in range(-2, 3) for dx in range(-3, 4)]
            results = list(pool.map(lambda t: fetch_tile(*t), coords))
            ox, oy = cx - 3, cy - 2
            canvas = Image.new("RGB", (7 * TILE_PX, 5 * TILE_PX))
            for tx, ty, im in results:
                canvas.paste(im, ((tx - ox) * TILE_PX, (ty - oy) * TILE_PX))
            pyramid[z] = TileMosaic(z, canvas, ox, oy)
            print(f"  ✓ z={z:02d} listo ({canvas.size[0]}x{canvas.size[1]})", flush=True)
    return pyramid


# ---------------------------------------------------------------------------
# Easing y utilidades de animación
# ---------------------------------------------------------------------------
def clamp01(x: float) -> float:
    return 0.0 if x < 0.0 else (1.0 if x > 1.0 else x)


def smoothstep(t: float) -> float:
    t = clamp01(t)
    return t * t * (3.0 - 2.0 * t)


def ease_in_out_cubic(t: float) -> float:
    t = clamp01(t)
    return 4.0 * t * t * t if t < 0.5 else 1.0 - ((-2.0 * t + 2.0) ** 3) / 2.0


def ease_out_quint(t: float) -> float:
    t = clamp01(t)
    return 1.0 - (1.0 - t) ** 5


def ease_out_back(t: float) -> float:
    t = clamp01(t)
    c1 = 1.70158
    c3 = c1 + 1.0
    return 1.0 + c3 * (t - 1.0) ** 3 + c1 * (t - 1.0) ** 2


def fade_window(t: float, t0: float, t1: float, fin: float = 0.45, fout: float = 0.45) -> float:
    if t < t0 or t > t1:
        return 0.0
    a = smoothstep((t - t0) / fin) if fin > 0 else 1.0
    b = smoothstep((t1 - t) / fout) if fout > 0 else 1.0
    return min(a, b)


# ---------------------------------------------------------------------------
# Máscara de viñeta y gradiente precalculados en NumPy (súper rápido)
# ---------------------------------------------------------------------------
def make_vignette_and_scrims() -> np.ndarray:
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    nx = (xx - W / 2.0) / (W / 2.0)
    ny = (yy - H / 2.0) / (H / 2.0)
    r2 = nx * nx * 0.92 + ny * ny * 1.15
    vig = np.clip(1.0 - 0.52 * np.maximum(0.0, r2 - 0.16), 0.34, 1.0)

    # Gradiente sutil superior e inferior para máxima legibilidad de tipografía
    top_scrim = np.clip((yy / (H * 0.22)), 0.0, 1.0)
    top_scrim = 0.62 + 0.38 * top_scrim
    bot_scrim = np.clip(((H - yy) / (H * 0.38)), 0.0, 1.0)
    bot_scrim = 0.38 + 0.62 * bot_scrim
    # Gradiente radial suave inferior izquierdo para que el titular siempre contraste limpio
    bl_dx = xx / (W * 0.50)
    bl_dy = (H - yy) / (H * 0.44)
    bl_scrim = 1.0 - 0.52 * np.exp(-(bl_dx * bl_dx * 1.15 + bl_dy * bl_dy * 1.35))
    mult = np.minimum(vig, np.minimum(top_scrim, np.minimum(bot_scrim, bl_scrim)))
    return mult[:, :, None]


VIGNETTE_MASK = make_vignette_and_scrims()


def grade_satellite(img: Image.Image, sat: float = 0.80, contrast: float = 1.13, cool_sea: float = 0.0) -> np.ndarray:
    """Color grading cinematográfico: sombras azul-grafito, contraste limpio y viñeta."""
    arr = np.asarray(img, dtype=np.float32) / 255.0
    luma = (0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2])[:, :, None]
    arr = luma + (arr - luma) * sat
    # Contraste con pivote suave
    arr = (arr - 0.44) * contrast + 0.42
    # Enfría ligeramente zonas oscuras (mar/sombras) en vistas amplias
    if cool_sea > 0.0:
        dark = np.clip(1.0 - luma * 2.1, 0.0, 1.0)
        arr[:, :, 0] -= dark[:, :, 0] * 0.03 * cool_sea
        arr[:, :, 1] -= dark[:, :, 0] * 0.01 * cool_sea
        arr[:, :, 2] += dark[:, :, 0] * 0.04 * cool_sea
    arr = np.clip(arr, 0.0, 1.0) * VIGNETTE_MASK
    return np.clip(arr * 255.0, 0.0, 255.0).astype(np.uint8)


# ---------------------------------------------------------------------------
# Logo limpio en círculo con borde nítido crimson
# ---------------------------------------------------------------------------
def prepare_logo(size: int) -> Image.Image:
    raw = Image.open(LOGO_PATH).convert("RGBA")
    rw, rh = raw.size
    pad = int(rw * 0.025)
    inner = raw.crop((pad, pad, rw - pad, rh - pad))
    ss = size * 2
    inner_size = int(ss * 0.88)
    inner = inner.resize((inner_size, inner_size), Image.Resampling.LANCZOS)
    mask = Image.new("L", (ss, ss), 0)
    ImageDraw.Draw(mask).ellipse((4, 4, ss - 4, ss - 4), fill=255)
    out = Image.new("RGBA", (ss, ss), (0, 0, 0, 0))
    bg = Image.new("RGBA", (ss, ss), (4, 4, 6, 255))
    out.paste(bg, (0, 0), mask)
    inset_im = Image.new("RGBA", (ss, ss), (0, 0, 0, 0))
    off = (ss - inner_size) // 2
    inset_im.paste(inner, (off, off), inner)
    out.paste(inset_im, (0, 0), mask)
    dr = ImageDraw.Draw(out)
    ring_w = max(4, ss // 44)
    dr.ellipse((ring_w // 2 + 2, ring_w // 2 + 2, ss - ring_w // 2 - 2, ss - ring_w // 2 - 2), outline=(*RED, 255), width=ring_w)
    return out.resize((size, size), Image.Resampling.LANCZOS)


# ---------------------------------------------------------------------------
# Funciones de cámara y HUD
# ---------------------------------------------------------------------------
def camera_zoom(t: float) -> float:
    """Curva de zoom continuo logarítmico desde z=8.0 (Mallorca) hasta z=19.85 (Es Dojo)."""
    if t <= 7.4:
        # Dive cinematográfico en 2 fases fluidas (rápido al principio, aterrizaje sedoso)
        u = t / 7.4
        # Combina curva S con aceleración moderada para no aburrir al principio
        e = 0.25 * u + 0.75 * ease_in_out_cubic(u)
        e = e ** 0.92
        return 8.1 + (19.45 - 8.1) * e
    else:
        # Deriva muy sutil mientras el pin se fija y respira
        u = clamp01((t - 7.4) / (DURATION - 7.4))
        return 19.45 + 0.42 * smoothstep(u)


def camera_angle(t: float) -> float:
    if t <= 7.6:
        return -7.0 * (1.0 - ease_in_out_cubic(t / 7.6))
    return 0.0


def camera_tilt(t: float) -> float:
    return 0.0  # Mantiene alineación perfecta con el marcador y la tarjeta de coordenadas


def meters_per_pixel(z: float) -> float:
    # Con tiles scale=2 (512 px), hay 2 px por unidad CSS de Web Mercator
    return 156543.03392 * math.cos(math.radians(LAT)) / (2.0 ** (z + 1.0))


def format_scale_bar(z: float) -> tuple[int, str]:
    mpp = meters_per_pixel(z)
    target_m = mpp * 150.0
    nice = [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000]
    best = min(nice, key=lambda v: abs(math.log(max(target_m, 1.0) / v)))
    px = int(round(best / mpp))
    px = max(70, min(220, px))
    label = f"{best // 1000} KM" if best >= 1000 else f"{best} M"
    return px, label


def format_altitude(z: float) -> str:
    # Aproximación realista de altitud de cámara para HUD
    alt_m = 156543.03392 * math.cos(math.radians(LAT)) * 540.0 / (2.0 ** (z + 1.0)) * 2.1
    if alt_m >= 10_000:
        return f"ALT {alt_m / 1000.0:.0f} KM"
    if alt_m >= 1_000:
        return f"ALT {alt_m / 1000.0:.1f} KM"
    return f"ALT {max(45, int(round(alt_m / 5) * 5))} M"


def draw_pin_and_rings(ov: Image.Image, t: float, cx: float, cy: float, z: float) -> None:
    dr = ImageDraw.Draw(ov)

    # Radar sutil constante durante el vuelo (se afina al acercarse)
    if t < 7.0:
        phase = (t * 0.72) % 1.0
        r = 16.0 + phase * (92.0 if z < 15.0 else 72.0)
        alpha = int(170 * (1.0 - phase) ** 1.6)
        dr.ellipse((cx - r, cy - r, cx + r, cy + r), outline=(*RED_BRIGHT, alpha), width=3)

        # Segunda onda desfasada
        phase2 = (t * 0.72 + 0.5) % 1.0
        r2 = 16.0 + phase2 * (92.0 if z < 15.0 else 72.0)
        alpha2 = int(120 * (1.0 - phase2) ** 1.6)
        dr.ellipse((cx - r2, cy - r2, cx + r2, cy + r2), outline=(*RED, alpha2), width=2)

        # Retícula fina minimalista centrada
        gap = 12
        arm = 28
        line_a = int(160 * (1.0 - smoothstep((t - 6.0) / 1.0)))
        for sx, sy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
            dr.line(
                [(cx + sx * gap, cy + sy * gap), (cx + sx * (gap + arm), cy + sy * (gap + arm))],
                fill=(*WHITE, line_a),
                width=2,
            )
        dr.ellipse((cx - 5, cy - 5, cx + 5, cy + 5), fill=(*RED_BRIGHT, 255), outline=(*WHITE, 230), width=2)

    # Aterrizaje del pin de ubicación + pulso sobre el edificio Es Dojo
    if t >= 6.4:
        drop_u = clamp01((t - 6.4) / 0.65)
        bounce = ease_out_back(drop_u)
        pin_alpha = int(255 * smoothstep((t - 6.4) / 0.25))

        # Dos ondas sonar expandiéndose desde el pie del pin
        for k in range(2):
            sp = ((t - 6.65) * 0.65 + k * 0.5) % 1.0
            if t >= 6.65:
                rr = 14.0 + sp * 110.0
                sa = int(190 * (1.0 - sp) ** 1.5 * smoothstep((t - 6.65) / 0.3))
                dr.ellipse((cx - rr, cy - rr * 0.82, cx + rr, cy + rr * 0.82), outline=(*RED_BRIGHT, sa), width=3)

        # Sombra suave en el suelo
        sh = Image.new("RGBA", (120, 60), (0, 0, 0, 0))
        ImageDraw.Draw(sh).ellipse((28, 18, 92, 42), fill=(0, 0, 0, int(145 * pin_alpha / 255)))
        sh = sh.filter(ImageFilter.GaussianBlur(7))
        ov.alpha_composite(sh, (int(cx - 60), int(cy - 28)))

        # Forma del pin (vector limpio dibujado a 2x y reducido)
        y_off = (1.0 - bounce) * 90.0
        ps = 2
        pw, ph = 84 * ps, 110 * ps
        pin_im = Image.new("RGBA", (pw, ph), (0, 0, 0, 0))
        pd = ImageDraw.Draw(pin_im)
        pcx, pcy = pw // 2, 42 * ps
        pr = 32 * ps
        # Cuerpo tipo gota
        tip_y = 98 * ps
        pd.polygon(
            [(pcx - int(pr * 0.88), pcy + int(pr * 0.42)), (pcx + int(pr * 0.88), pcy + int(pr * 0.42)), (pcx, tip_y)],
            fill=(*RED, pin_alpha),
        )
        pd.ellipse((pcx - pr, pcy - pr, pcx + pr, pcy + pr), fill=(*RED, pin_alpha), outline=(*WHITE, pin_alpha), width=4 * ps)
        # Limpia borde inferior del círculo sobre el triángulo
        ir = 12 * ps
        pd.ellipse((pcx - ir, pcy - ir, pcx + ir, pcy + ir), fill=(*WHITE, pin_alpha))
        pin_sm = pin_im.resize((pw // ps, ph // ps), Image.Resampling.LANCZOS)
        ov.alpha_composite(pin_sm, (int(cx - pw // (2 * ps)), int(cy - 98 - y_off)))

        # Punto exacto en la coordenada
        dr.ellipse((cx - 5, cy - 5, cx + 5, cy + 5), fill=(*WHITE, pin_alpha))


def _tracked_width(dr: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont, tracking: float) -> float:
    if not text:
        return 0.0
    return sum(dr.textlength(ch, font=font) for ch in text) + tracking * max(0, len(text) - 1)


def _draw_shadowed_tracked(
    dr: ImageDraw.ImageDraw,
    pos: tuple[float, float],
    text: str,
    font: ImageFont.FreeTypeFont,
    fill: tuple[int, int, int, int],
    tracking: float = 0.0,
    align: str = "left",
    shadow_alpha: int = 160,
) -> None:
    sa = int(shadow_alpha * (fill[3] / 255.0))
    if sa > 2:
        draw_tracked_text(dr, (pos[0] + 2, pos[1] + 3), text, font, (0, 0, 0, sa), tracking=tracking, align=align)
    draw_tracked_text(dr, pos, text, font, fill, tracking=tracking, align=align)


def draw_hud(ov: Image.Image, t: float, z: float, logo_sm: Image.Image, force_poster: bool = False) -> None:
    dr = ImageDraw.Draw(ov)

    f_mono_sm = get_font("JetBrainsMono.ttf", 19)
    f_mono_xs = get_font("JetBrainsMono.ttf", 16)
    f_semi = get_font("Poppins-SemiBold.ttf", 20)
    f_bold = get_font("Poppins-Bold.ttf", 28)
    f_black_lg = get_font("Poppins-Black.ttf", 92)
    f_black_md = get_font("Poppins-Black.ttf", 64)
    f_med = get_font("Poppins-Medium.ttf", 24)

    hud_a = 1.0 if force_poster else smoothstep(t / 0.6) * (1.0 - smoothstep((t - 9.2) / 0.5))
    if hud_a > 0.01:
        ia = int(238 * hud_a)
        # Superior izquierda: pill de estado calculada con ancho real
        left_txt = "PALMA · MALLORCA"
        left_tw = _tracked_width(dr, left_txt, f_semi, 1.8)
        lx0, ly0, ly1 = 64, 50, 96
        lx1 = int(lx0 + 48 + left_tw + 26)
        dr.rounded_rectangle((lx0, ly0, lx1, ly1), radius=23, fill=(11, 11, 13, int(192 * hud_a)), outline=(255, 255, 255, int(48 * hud_a)), width=1)
        dr.ellipse((lx0 + 22, ly0 + 17, lx0 + 34, ly0 + 29), fill=(*RED_BRIGHT, int(255 * hud_a)))
        draw_tracked_text(dr, (lx0 + 46, ly0 + 10), left_txt, f_semi, (*WHITE, ia), tracking=1.8)

        # Superior derecha: coordenadas + altitud con separación limpia y ancho dinámico
        alt_txt = format_altitude(z)
        coord_txt = f"{LAT:.6f}° N  {LON:.6f}° E"
        c_tw = _tracked_width(dr, coord_txt, f_mono_sm, 0.3)
        a_tw = _tracked_width(dr, alt_txt, f_mono_sm, 0.5)
        rx1 = W - 64
        alt_x = rx1 - 24
        div_x = int(alt_x - a_tw - 20)
        coord_x = int(div_x - 20 - c_tw)
        rx0 = coord_x - 26
        dr.rounded_rectangle((rx0, ly0, rx1, ly1), radius=23, fill=(11, 11, 13, int(192 * hud_a)), outline=(255, 255, 255, int(48 * hud_a)), width=1)
        draw_tracked_text(dr, (coord_x, ly0 + 11), coord_txt, f_mono_sm, (*WHITE, ia), tracking=0.3)
        dr.line([(div_x, ly0 + 12), (div_x, ly1 - 12)], fill=(255, 255, 255, int(72 * hud_a)), width=1)
        draw_tracked_text(dr, (alt_x, ly0 + 11), alt_txt, f_mono_sm, (*RED_BRIGHT, ia), tracking=0.5, align="right")

        # Barra de escala inferior derecha
        bar_px, bar_lbl = format_scale_bar(z)
        bx2 = W - 64
        bx1 = bx2 - bar_px
        by = H - 72
        dr.line([(bx1, by), (bx2, by)], fill=(*WHITE, int(220 * hud_a)), width=2)
        dr.line([(bx1, by - 7), (bx1, by + 2)], fill=(*WHITE, int(220 * hud_a)), width=2)
        dr.line([(bx2, by - 7), (bx2, by + 2)], fill=(*WHITE, int(220 * hud_a)), width=2)
        _draw_shadowed_tracked(dr, (bx2, by - 32), bar_lbl, f_mono_xs, (*WHITE, int(230 * hud_a)), tracking=1.0, align="right", shadow_alpha=150)
        _draw_shadowed_tracked(dr, (bx2, by + 12), "Imagery © Google", f_mono_xs, (220, 220, 228, int(160 * hud_a)), tracking=0.2, align="right", shadow_alpha=120)

    # Etiqueta discreta junto al punto rojo durante la vista amplia de Mallorca
    if not force_poster:
        m_a = fade_window(t, 0.35, 2.35, fin=0.4, fout=0.45)
        if m_a > 0.01:
            px, py = W / 2.0, H / 2.0
            dr.line([(px + 18, py - 14), (px + 68, py - 46), (px + 92, py - 46)], fill=(*WHITE, int(190 * m_a)), width=2)
            _draw_shadowed_tracked(dr, (px + 100, py - 58), "PALMA", f_semi, (*WHITE, int(245 * m_a)), tracking=2.6, shadow_alpha=190)

    # 2) Títulos editoriales de etapa (esquina inferior izquierda)
    if not force_poster:
        stages = [
            (0.25, 2.55, "ILLES BALEARS · ESPAÑA", "MALLORCA", "39.5852° N  ·  2.6710° E", f_black_lg),
            (2.65, 4.95, "UBICACIÓN DEL CLUB", "PALMA", "Districte de Llevant · 07005", f_black_lg),
            (5.05, 6.75, "SON FORTESA · LLEVANT", "PLAÇA DE SEGÒVIA", "Gimnasio Es Dojo · Número 4", f_black_md),
        ]
        for t0, t1, eyebrow, heading, sub, hfont in stages:
            a = fade_window(t, t0, t1, fin=0.45, fout=0.45)
            if a <= 0.01:
                continue
            slide = (1.0 - smoothstep((t - t0) / 0.55)) * 28.0
            x0, y_base = 76.0, H - 235.0 + slide
            dr.rectangle((x0 - 16, y_base + 10, x0 - 10, y_base + 150), fill=(*RED, int(255 * a)))
            _draw_shadowed_tracked(dr, (x0, y_base), eyebrow, f_semi, (*RED_BRIGHT, int(255 * a)), tracking=4.0, shadow_alpha=210)
            _draw_shadowed_tracked(dr, (x0, y_base + 28), heading, hfont, (*WHITE, int(255 * a)), tracking=1.0, shadow_alpha=210)
            sub_y = y_base + (132 if hfont is f_black_lg else 108)
            _draw_shadowed_tracked(dr, (x0, sub_y), sub, f_med, (234, 234, 240, int(245 * a)), tracking=0.5, shadow_alpha=190)

    # 3) Tarjeta flotante junto al pin al llegar a Plaça de Segòvia (6.8s -> 9.6s) + versión poster
    card_a = 1.0 if force_poster else fade_window(t, 6.75, 9.75, fin=0.5, fout=0.45)
    if card_a > 0.01:
        px, py = W / 2.0, H / 2.0
        lx1, ly1 = px + 26, py - 56
        lx2, ly2 = px + 115, py - 110
        dr.line([(lx1, ly1), (lx2, ly2), (lx2 + 26, ly2)], fill=(*RED_BRIGHT, int(235 * card_a)), width=2)
        dr.ellipse((lx1 - 4, ly1 - 4, lx1 + 4, ly1 + 4), fill=(*RED_BRIGHT, int(255 * card_a)))

        cw, ch = 528, 154
        cx0 = int(lx2 + 26)
        cy0 = int(ly2 - ch / 2)
        dr.rounded_rectangle(
            (cx0, cy0, cx0 + cw, cy0 + ch),
            radius=20,
            fill=(11, 11, 13, int(228 * card_a)),
            outline=(255, 255, 255, int(58 * card_a)),
            width=2,
        )
        dr.rectangle((cx0 + 26, cy0 + 22, cx0 + 70, cy0 + 26), fill=(*RED, int(255 * card_a)))
        if card_a >= 0.99:
            ov.alpha_composite(logo_sm, (cx0 + cw - 114, cy0 + 33))
        else:
            lg = logo_sm.copy()
            r, g, b, al = lg.split()
            al = al.point(lambda p: int(p * card_a))
            lg = Image.merge("RGBA", (r, g, b, al))
            ov.alpha_composite(lg, (cx0 + cw - 114, cy0 + 33))

        draw_tracked_text(dr, (cx0 + 26, cy0 + 38), "GIMNASIO ES DOJO", f_semi, (*RED_BRIGHT, int(255 * card_a)), tracking=2.4)
        draw_tracked_text(dr, (cx0 + 26, cy0 + 66), "KYOGŌ BJJ", f_bold, (*WHITE, int(255 * card_a)), tracking=1.0)
        draw_tracked_text(dr, (cx0 + 26, cy0 + 104), "Plaça de Segòvia, 4 · 07005 Palma", get_font("Poppins-Regular.ttf", 19), (222, 222, 230, int(245 * card_a)), tracking=0.2)

        x0, y_base = 76.0, H - 225.0
        dr.rectangle((x0 - 16, y_base + 8, x0 - 10, y_base + 148), fill=(*RED, int(255 * card_a)))
        _draw_shadowed_tracked(dr, (x0, y_base), "BRAZILIAN JIU-JITSU · PALMA", f_semi, (*RED_BRIGHT, int(255 * card_a)), tracking=3.5, shadow_alpha=210)
        _draw_shadowed_tracked(dr, (x0, y_base + 28), "KYOGŌ BJJ", f_black_lg, (*WHITE, int(255 * card_a)), tracking=1.0, shadow_alpha=210)
        _draw_shadowed_tracked(dr, (x0, y_base + 130), "39.585215° N, 2.671008° E  ·  PRUEBA GRATIS", f_med, (234, 234, 240, int(245 * card_a)), tracking=0.6, shadow_alpha=190)


def make_outro_overlay(logo_lg: Image.Image) -> Image.Image:
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dr = ImageDraw.Draw(ov)

    # Logo centrado arriba
    lw, lh = logo_lg.size
    ov.alpha_composite(logo_lg, ((W - lw) // 2, 165))

    # Tipografía limpia y con buen aire
    draw_tracked_text(
        dr, (W / 2, 415), "BRAZILIAN JIU-JITSU  ·  FILIAL AOC", get_font("Poppins-SemiBold.ttf", 22), (*RED_BRIGHT, 255), tracking=5.0, align="center"
    )
    draw_tracked_text(
        dr, (W / 2, 456), "KYOGŌ BJJ MALLORCA", get_font("Poppins-Black.ttf", 80), (*WHITE, 255), tracking=1.5, align="center"
    )
    draw_tracked_text(
        dr, (W / 2, 560), "Gimnasio Es Dojo  ·  Plaça de Segòvia, 4  ·  07005 Palma", get_font("Poppins-Medium.ttf", 28), (*MUTED, 255), tracking=0.4, align="center"
    )

    # Línea divisoria minimalista roja
    dr.line([(W / 2 - 120, 626), (W / 2 + 120, 626)], fill=(*RED, 230), width=3)

    # Horarios y cuota
    draw_tracked_text(
        dr, (W / 2, 662), "LUN Y MIÉ  GI   ·   VIE  NO-GI", get_font("Poppins-Bold.ttf", 31), (*WHITE, 255), tracking=2.0, align="center"
    )
    draw_tracked_text(
        dr, (W / 2, 712), "Mañanas 09:30   ·   Tardes 19:30 (Vie 18:30)", get_font("Poppins-Regular.ttf", 25), (210, 210, 218, 255), tracking=0.3, align="center"
    )

    # Botón visual CTA
    btn_w, btn_h = 560, 66
    bx0, by0 = (W - btn_w) // 2, 782
    dr.rounded_rectangle((bx0, by0, bx0 + btn_w, by0 + btn_h), radius=33, fill=(*RED, 255))
    draw_tracked_text(
        dr, (W / 2, by0 + 18), "50 €/MES  ·  CLASE DE PRUEBA GRATIS", get_font("Poppins-Bold.ttf", 23), (*WHITE, 255), tracking=1.2, align="center"
    )

    # Pie con coordenadas exactas
    draw_tracked_text(
        dr,
        (W / 2, 882),
        "Gis de préstamo de todas las tallas   ·   39.585215° N, 2.671008° E",
        get_font("JetBrainsMono.ttf", 18),
        (*MUTED, 215),
        tracking=0.6,
        align="center",
    )
    return ov


def make_crimson_ambient_bg() -> np.ndarray:
    """Resplandor radial crimson muy sutil para el cierre."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    dx = (xx - W / 2.0) / (W * 0.55)
    dy = (yy - H * 0.42) / (H * 0.62)
    glow = np.exp(-(dx * dx + dy * dy) * 2.1)
    bg = np.zeros((H, W, 3), dtype=np.float32)
    bg[:, :, 0] = INK[0] + glow * 46.0
    bg[:, :, 1] = INK[1] + glow * 6.0
    bg[:, :, 2] = INK[2] + glow * 10.0
    return bg


def sample_map_frame(pyramid: dict[int, TileMosaic], z_f: float, angle_deg: float) -> Image.Image:
    z0 = max(Z_MIN, min(Z_MAX, int(math.floor(z_f))))
    frac = z_f - z0
    s0 = 2.0 ** frac
    img0 = pyramid[z0].sample(s0, angle_deg=angle_deg)
    if z0 < Z_MAX and frac > 0.01:
        # Crossfade suave entre niveles enteros de zoom para cero saltos
        s1 = 2.0 ** (frac - 1.0)
        img1 = pyramid[z0 + 1].sample(s1, angle_deg=angle_deg)
        blend = smoothstep(frac)
        return Image.blend(img0, img1, blend)
    return img0


def main() -> None:
    ensure_fonts()
    pyramid = build_pyramid()
    logo_sm = prepare_logo(88)
    logo_lg = prepare_logo(210)
    outro_ov = make_outro_overlay(logo_lg)
    outro_glow = make_crimson_ambient_bg()

    # Pre-calcula un frame blurreado para el fondo ambiental del cierre
    outro_map_base = np.asarray(
        sample_map_frame(pyramid, 19.6, 0.0).filter(ImageFilter.GaussianBlur(14)), dtype=np.float32
    )
    outro_bg = np.clip(outro_glow + outro_map_base * 0.13, 0, 255).astype(np.uint8)

    # Tubería directa a ffmpeg (sin llenar disco con PNGs intermedios)
    cmd = [
        "ffmpeg", "-y",
        "-f", "rawvideo", "-vcodec", "rawvideo",
        "-s", f"{W}x{H}", "-pix_fmt", "rgb24", "-r", str(FPS),
        "-i", "-",
        "-c:v", "libx264", "-profile:v", "high", "-level", "4.1",
        "-preset", "medium", "-crf", "23", "-maxrate", "6500k", "-bufsize", "13000k",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an",
        OUT_VIDEO,
    ]
    print(f"Renderizando {TOTAL_FRAMES} frames ({W}x{H} @ {FPS}fps) -> {OUT_VIDEO}", flush=True)
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    assert proc.stdin is not None and proc.stderr is not None

    for i in range(TOTAL_FRAMES):
        t = i / FPS
        z = camera_zoom(t)
        ang = camera_angle(t)

        # Después de 9.6s hacemos fade hacia la escena de cierre con fondo ambiental
        outro_u = smoothstep((t - 9.45) / 0.70) if t >= 9.45 else 0.0

        if outro_u < 0.999:
            sat_img = sample_map_frame(pyramid, z, ang)
            cool = 1.0 - smoothstep((z - 11.5) / 3.5)
            sat_val = 0.78 + 0.10 * smoothstep((z - 14.0) / 4.0)
            arr = grade_satellite(sat_img, sat=sat_val, contrast=1.14, cool_sea=cool)
            frame = Image.fromarray(arr, mode="RGB").convert("RGBA")

            ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            draw_pin_and_rings(ov, t, W / 2.0, H / 2.0, z)
            draw_hud(ov, t, z, logo_sm)
            frame = Image.alpha_composite(frame, ov)
        else:
            frame = Image.fromarray(outro_bg, mode="RGB").convert("RGBA")

        if outro_u > 0.001:
            bg_out = Image.fromarray(outro_bg, mode="RGB").convert("RGBA")
            # Mezcla progresiva desde mapa a cierre
            frame = Image.blend(frame, bg_out, outro_u)
            # Aparece el texto/logo del cierre con un pelín de retardo
            txt_u = smoothstep((t - 9.75) / 0.55)
            if txt_u > 0.005:
                o_cur = outro_ov
                if txt_u < 0.999:
                    r, g, b, al = outro_ov.split()
                    al = al.point(lambda p: int(p * txt_u))
                    o_cur = Image.merge("RGBA", (r, g, b, al))
                frame = Image.alpha_composite(frame, o_cur)

        # Fade-in inicial y fade-out final para loop limpio
        fade_k = 1.0
        if t < 0.45:
            fade_k = smoothstep(t / 0.45)
        elif t > DURATION - 0.55:
            fade_k = smoothstep((DURATION - t) / 0.55)

        rgb = frame.convert("RGB")
        if fade_k < 0.999:
            arr_f = (np.asarray(rgb, dtype=np.float32) * fade_k + np.array(INK, dtype=np.float32) * (1.0 - fade_k))
            rgb = Image.fromarray(np.clip(arr_f, 0, 255).astype(np.uint8), mode="RGB")

        proc.stdin.write(rgb.tobytes())

        if (i + 1) % 60 == 0 or i == TOTAL_FRAMES - 1:
            print(f"  frame {i + 1}/{TOTAL_FRAMES} (t={t:.2f}s, z={z:.2f})", flush=True)

    proc.stdin.close()
    err = proc.stderr.read()
    proc.stderr.close()
    rc = proc.wait()
    if rc != 0:
        sys.stderr.write(err.decode("utf-8", errors="ignore"))
        raise RuntimeError(f"ffmpeg falló con código {rc}")

    # Póster dedicado nítido 1920x1080 en el punto exacto de llegada al dojo
    pz = 19.65
    p_sat = sample_map_frame(pyramid, pz, 0.0)
    p_arr = grade_satellite(p_sat, sat=0.88, contrast=1.14, cool_sea=0.0)
    poster = Image.fromarray(p_arr, mode="RGB").convert("RGBA")
    p_ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw_pin_and_rings(p_ov, 8.1, W / 2.0, H / 2.0, pz)
    draw_hud(p_ov, 8.1, pz, logo_sm, force_poster=True)
    poster = Image.alpha_composite(poster, p_ov).convert("RGB")
    poster.save(OUT_POSTER, quality=92, optimize=True)

    size_mb = os.path.getsize(OUT_VIDEO) / (1024 * 1024)
    p_kb = os.path.getsize(OUT_POSTER) / 1024
    print(f"OK! {OUT_VIDEO} ({size_mb:.2f} MB) | {OUT_POSTER} ({p_kb:.0f} KB)")


if __name__ == "__main__":
    main()
