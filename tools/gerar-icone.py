#!/usr/bin/env python3
"""
Gera o novo icone da Luna em PNG para a PWA e o Android.

Sem dependencias externas: renderiza os pixels na mao e grava o PNG
com zlib+struct.

Uso:
    python3 tools/gerar-icone.py
"""
import math
import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ---------- paleta (mesma do avatar-luna.svg) ----------
BG_TOP = (0x17, 0x11, 0x2B)
BG_BOTTOM = (0x3A, 0x29, 0x68)
HALO = (0xA9, 0x8C, 0xFF)
MOON_TOP = (0xFF, 0xF2, 0xA8)
MOON_BOTTOM = (0xF5, 0xD7, 0x6E)
STAR = (0xFF, 0xF8, 0xCF)


def write_png(path, width, height, pixels):
    raw = bytearray()
    for y in range(height):
        raw.append(0)
        row = pixels[y]
        raw.extend(row)

    def chunk(tag, data):
        return (struct.pack(">I", len(data)) + tag + data
                + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF))

    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(bytes(raw), 9))
    png += chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


def lerp(a, b, t):
    return a + (b - a) * t


def mix(c1, c2, t):
    return tuple(lerp(c1[i], c2[i], t) for i in range(3))


def rounded_rect_coverage(x, y, size, radius):
    """Cobertura 0..1 de um quadrado arredondado (anti-alias suave)."""
    dx = abs(x - size / 2) - (size / 2 - radius)
    dy = abs(y - size / 2) - (size / 2 - radius)
    dx = max(dx, 0.0)
    dy = max(dy, 0.0)
    dist = math.hypot(dx, dy)
    if dist <= radius - 1.0:
        return 1.0
    if dist >= radius + 1.0:
        return 0.0
    return (radius + 1.0 - dist) / 2.0


def render(size, rounded=False, supersample=3):
    """Renderiza o icone. Retorna lista de linhas RGBA (bytes)."""
    ss = supersample
    big = size * ss
    radius = big * 0.22 if rounded else 0

    moon_cx, moon_cy = big * 0.47, big * 0.52
    moon_r = big * 0.30
    cut_cx, cut_cy = big * 0.60, big * 0.42
    cut_r = big * 0.285

    stars = [
        (0.20, 0.22, 0.052), (0.80, 0.24, 0.040), (0.74, 0.76, 0.030),
        (0.26, 0.80, 0.024), (0.86, 0.52, 0.022),
    ]

    # supersampling: renderiza em tamanho grande e reduz por media
    acc = [[[0.0, 0.0, 0.0, 0.0] for _ in range(size)] for _ in range(size)]

    for yy in range(big):
        y = yy + 0.5
        base_row = yy // ss
        for xx in range(big):
            x = xx + 0.5
            base_col = xx // ss

            # fundo: gradiente diagonal + halo radial atras da lua
            t = (x / big * 0.45) + (y / big * 0.55)
            t = max(0.0, min(1.0, t))
            color = mix(BG_TOP, BG_BOTTOM, t)

            hx, hy = x - big * 0.47, y - big * 0.47
            halo_d = math.hypot(hx, hy) / (big * 0.46)
            halo_a = max(0.0, 1.0 - halo_d) ** 2 * 0.55
            color = mix(color, HALO, halo_a * 0.55)

            # estrelas de 4 pontas (losango com pontas finas)
            for (sx, sy, sr) in stars:
                px, py = (x - big * sx) / (big * sr), (y - big * sy) / (big * sr)
                d = abs(px) + abs(py)
                sharp = abs(px) * 0.35 + abs(py)
                shape = max(0.0, 1.0 - max(d * 0.55, sharp * 1.15))
                if shape > 0:
                    color = mix(color, STAR, min(1.0, shape * 1.2))

            # lua crescente
            dm = math.hypot(x - moon_cx, y - moon_cy)
            dc = math.hypot(x - cut_cx, y - cut_cy)
            moon_a = 0.0
            if dm < moon_r and dc > cut_r:
                edge = min((moon_r - dm), (dc - cut_r))
                moon_a = max(0.0, min(1.0, edge / 2.0))
            if moon_a > 0:
                mt = max(0.0, min(1.0, (y - (moon_cy - moon_r)) / (moon_r * 2)))
                mcolor = mix(MOON_TOP, MOON_BOTTOM, mt)
                # brilho interno suave
                mcolor = mix(mcolor, (255, 255, 255), 0.12 * (1.0 - mt))
                color = mix(color, mcolor, moon_a)

            # mascara do quadrado arredondado
            alpha = 1.0
            if rounded:
                alpha = rounded_rect_coverage(x, y, big, radius)

            cell = acc[base_row][base_col]
            cell[0] += color[0] * alpha
            cell[1] += color[1] * alpha
            cell[2] += color[2] * alpha
            cell[3] += alpha

    total = float(ss * ss)
    rows = []
    for y in range(size):
        row = bytearray()
        for x in range(size):
            cell = acc[y][x]
            a = cell[3] / total
            if a <= 0.0005:
                row.extend((0, 0, 0, 0))
                continue
            r = int(max(0, min(255, cell[0] / cell[3])))
            g = int(max(0, min(255, cell[1] / cell[3])))
            b = int(max(0, min(255, cell[2] / cell[3])))
            row.extend((r, g, b, int(max(0, min(255, a * 255)))))
        rows.append(bytes(row))
    return rows


def main():
    targets = [
        ("icon-512.png", 512, False),
        ("icon-192.png", 192, False),
        ("luna-shell/res/mipmap-xxhdpi-v4/ic_launcher.png", 144, True),
        ("luna-shell/res/mipmap-xhdpi-v4/ic_launcher.png", 96, True),
        ("luna-shell/res/mipmap-hdpi-v4/ic_launcher.png", 72, True),
        ("luna-shell/res/mipmap-mdpi-v4/ic_launcher.png", 48, True),
    ]
    for (path, size, rounded) in targets:
        full = os.path.join(ROOT, path)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        rows = render(size, rounded=rounded)
        write_png(full, size, size, rows)
        print("gerado:", path, f"{size}x{size}")


if __name__ == "__main__":
    main()
