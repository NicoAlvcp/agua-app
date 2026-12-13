"""Genera el icono de GOTA DE AGUA (2 PNG) para la app.
Salida:
  assets/icon.png     -> icono completo con fondo (1024x1024)
  assets/icon_fg.png  -> solo la gota, transparente (para icono adaptativo)
"""
import math
import os
from PIL import Image, ImageDraw

SIZE = 1024
SS = 4  # supersampling para bordes suaves
os.makedirs("assets", exist_ok=True)


def vertical_gradient(size, top, bottom):
    img = Image.new("RGB", (size, size), top)
    d = ImageDraw.Draw(img)
    for y in range(size):
        t = y / (size - 1)
        r = int(top[0] + (bottom[0] - top[0]) * t)
        g = int(top[1] + (bottom[1] - top[1]) * t)
        b = int(top[2] + (bottom[2] - top[2]) * t)
        d.line([(0, y), (size, y)], fill=(r, g, b))
    return img


def draw_droplet(size, fill, highlight=True):
    """Devuelve una imagen RGBA (size x size) con una gota centrada."""
    big = size * SS
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    cx = big // 2
    cy = int(big * 0.585)          # centro del bulbo
    R = int(big * 0.225)           # radio del bulbo
    apex_y = int(big * 0.175)      # punta superior
    H = cy - apex_y
    L = math.sqrt(H * H - R * R)
    a = math.asin(R / H)

    A = (cx, apex_y)
    TL = (cx + L * (-math.sin(a)), apex_y + L * math.cos(a))
    TR = (cx + L * (math.sin(a)), apex_y + L * math.cos(a))

    # Bulbo (circulo) + triangulo hacia la punta => gota
    d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=fill)
    d.polygon([A, TL, TR], fill=fill)

    if highlight:
        # Brillo suave tipo agua, arriba-izquierda del bulbo
        hl = Image.new("RGBA", (big, big), (0, 0, 0, 0))
        dh = ImageDraw.Draw(hl)
        hx, hy = cx - int(R * 0.38), cy - int(R * 0.30)
        rw, rh = int(R * 0.30), int(R * 0.52)
        dh.ellipse([hx - rw, hy - rh, hx + rw, hy + rh],
                   fill=(255, 255, 255, 90))
        img.alpha_composite(hl)

    return img.resize((size, size), Image.LANCZOS)


# ---- 1) Icono completo con fondo azul + gota blanca ----
full = vertical_gradient(SIZE, (79, 195, 247), (2, 136, 209)).convert("RGBA")
drop = draw_droplet(SIZE, (255, 255, 255, 255), highlight=True)
full.alpha_composite(drop)
full.convert("RGB").save("assets/icon.png")
print("assets/icon.png creado")

# ---- 2) Foreground transparente (gota blanca, zona segura) ----
fg = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
drop_small = draw_droplet(int(SIZE * 0.70), (255, 255, 255, 255), highlight=True)
off = (SIZE - drop_small.width) // 2
fg.alpha_composite(drop_small, (off, off))
fg.save("assets/icon_fg.png")
print("assets/icon_fg.png creado")
