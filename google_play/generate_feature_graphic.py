# -*- coding: utf-8 -*-
"""
TOPAÇ — Kutsal Ruhlar Arenası
Google Play Console Feature Graphic Generator (1024x500 RGBA PNG)
Pure Python stdlib (zlib, struct, math) — zero external dependencies.
1999 Bakuten Shoot Beyblade cel-shaded anime style with analytical SDF anti-aliasing.
"""
import math
import os
import struct
import zlib

W = 1024
H = 500
OUT_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "feature_graphic_1024x500.png")


def clamp(v, lo=0.0, hi=1.0):
    return lo if v < lo else (hi if v > hi else v)


def smoothstep(e0, e1, x):
    t = clamp((x - e0) / (e1 - e0))
    return t * t * (3.0 - 2.0 * t)


def lerp(a, b, t):
    return a + (b - a) * t


def blend_over(dst, src, alpha):
    """Alpha-composite RGB src over dst tuple (r,g,b) using alpha in [0,1]."""
    if alpha <= 0.0:
        return dst
    if alpha >= 1.0:
        return src
    ia = 1.0 - alpha
    return (
        dst[0] * ia + src[0] * alpha,
        dst[1] * ia + src[1] * alpha,
        dst[2] * ia + src[2] * alpha,
    )


def sd_segment(px, py, ax, ay, bx, by):
    pax, pay = px - ax, py - ay
    bax, bay = bx - ax, by - ay
    denom = bax * bax + bay * bay
    h = 0.0 if denom < 1e-9 else clamp((pax * bax + pay * bay) / denom)
    dx, dy = pax - bax * h, pay - bay * h
    return math.hypot(dx, dy)


def sd_polygon(px, py, pts):
    """Signed distance to closed 2D polygon (negative inside, positive outside)."""
    n = len(pts)
    inside = False
    min_d2 = 1e30
    j = n - 1
    for i in range(n):
        xi, yi = pts[i]
        xj, yj = pts[j]
        if ((yi > py) != (yj > py)) and (px < (xj - xi) * (py - yi) / ((yj - yi) + 1e-12) + xi):
            inside = not inside
        pax, pay = px - xi, py - yi
        bax, bay = xj - xi, yj - yi
        denom = bax * bax + bay * bay
        h = 0.0 if denom < 1e-9 else clamp((pax * bax + pay * bay) / denom)
        dx, dy = pax - bax * h, pay - bay * h
        d2 = dx * dx + dy * dy
        if d2 < min_d2:
            min_d2 = d2
        j = i
    d = math.sqrt(min_d2)
    return -d if inside else d


def sd_box(px, py, cx, cy, hw, hh, r=0.0):
    qx = abs(px - cx) - hw + r
    qy = abs(py - cy) - hh + r
    return math.hypot(max(qx, 0.0), max(qy, 0.0)) + min(max(qx, qy), 0.0) - r


def fill_stroke(col, sd, fill_col, stroke_col=None, stroke_w=0.0, aa=1.1, fill_alpha=1.0, stroke_alpha=1.0):
    if stroke_col and stroke_w > 0.0:
        sa = clamp(1.0 - smoothstep(-aa, aa, sd - stroke_w)) * stroke_alpha
        col = blend_over(col, stroke_col, sa)
    fa = clamp(1.0 - smoothstep(-aa, aa, sd)) * fill_alpha
    col = blend_over(col, fill_col, fa)
    return col


def build_letter_polygons(ox, oy, scale=1.0, skew=-0.16):
    """Bold 1999 geometric anime block letters for 'TOPAÇ'."""
    def tr(pts):
        out = []
        for x, y in pts:
            sx = x + (100.0 - y) * skew
            out.append((ox + sx * scale, oy + y * scale))
        return out

    letters = []
    # T
    letters.append([tr([(0, 0), (88, 0), (84, 24), (56, 24), (56, 100), (30, 100), (30, 24), (0, 24)])])
    # O (outer + hole)
    letters.append((
        tr([(104, 18), (122, 0), (178, 0), (194, 18), (194, 82), (178, 100), (122, 100), (104, 82)]),
        tr([(132, 24), (166, 24), (166, 76), (132, 76)]),
    ))
    # P (outer + hole)
    letters.append((
        tr([(214, 0), (288, 0), (304, 18), (304, 48), (286, 66), (242, 66), (242, 100), (214, 100)]),
        tr([(242, 22), (274, 22), (276, 44), (242, 44)]),
    ))
    # A (outer + hole)
    letters.append((
        tr([(310, 100), (344, 0), (378, 0), (412, 100), (382, 100), (375, 76), (347, 76), (340, 100)]),
        tr([(352, 54), (370, 54), (361, 24)]),
    ))
    # Ç (outer C + sharp cedilla diamond tail)
    letters.append([
        tr([(426, 18), (444, 0), (504, 0), (504, 25), (456, 25), (456, 75), (504, 75), (504, 100), (444, 100), (426, 82)]),
        tr([(464, 98), (484, 98), (480, 114), (492, 118), (480, 130), (458, 126), (464, 116)]),
    ])
    return letters


# Compact 5x7 crisp pixel font for sub-label banner "KUTSAL RUHLAR ARENASI"
FONT_5X7 = {
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
    "I": ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
    "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
    "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
    " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
}


def draw_pixel_text(buf, text, ox, oy, scale, color, shadow_col):
    x_cur = ox
    for ch in text:
        glyph = FONT_5X7.get(ch, FONT_5X7[" "])
        for gy, row in enumerate(glyph):
            for gx, bit in enumerate(row):
                if bit == "1":
                    for sy in range(scale):
                        for sx in range(scale):
                            # Shadow
                            px, py = x_cur + gx * scale + sx + 2, oy + gy * scale + sy + 2
                            if 0 <= px < W and 0 <= py < H:
                                i = (py * W + px) * 4
                                buf[i], buf[i + 1], buf[i + 2], buf[i + 3] = shadow_col[0], shadow_col[1], shadow_col[2], 255
                    for sy in range(scale):
                        for sx in range(scale):
                            px, py = x_cur + gx * scale + sx, oy + gy * scale + sy
                            if 0 <= px < W and 0 <= py < H:
                                i = (py * W + px) * 4
                                buf[i], buf[i + 1], buf[i + 2], buf[i + 3] = color[0], color[1], color[2], 255
        x_cur += (6 if ch != " " else 4) * scale


def write_png(path, width, height, rgba_bytes):
    def chunk(tag, data):
        return struct.pack("!I", len(data)) + tag + data + struct.pack("!I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    raw = bytearray()
    stride = width * 4
    for y in range(height):
        raw.append(0)
        raw.extend(rgba_bytes[y * stride:(y + 1) * stride])

    ihdr = struct.pack("!IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


def render():
    # Palette (1999 Bakuten Shoot cel-animated vivid tones)
    INK = (18, 15, 26)
    NAVY_TOP = (11, 20, 48)
    INDIGO_MID = (26, 52, 118)
    HORIZON_BLUE = (46, 128, 198)
    CYAN = (46, 230, 214)
    CYAN_DK = (15, 118, 110)
    CYAN_HI = (165, 250, 244)
    GOLD = (250, 204, 21)
    GOLD_HI = (254, 240, 138)
    GOLD_DK = (202, 138, 4)
    AMBER = (249, 115, 22)
    CRIMSON = (220, 38, 38)
    WHITE = (248, 250, 252)

    # Bit-Chip center & radius (safe margin inside left half)
    bcx, bcy = 250.0, 244.0
    r_bezel = 134.0
    r_field = 101.0

    # Prebuild 4 locking tab polygons (top, right, bottom, left)
    tabs = []
    for rot_deg, fill_c in [(0, CYAN_DK), (90, CYAN_DK), (180, CYAN_HI), (270, CYAN_HI)]:
        a = math.radians(rot_deg)
        ca, sa = math.cos(a), math.sin(a)

        def rt(lx, ly):
            return (bcx + lx * ca - ly * sa, bcy + lx * sa + ly * ca)

        tabs.append((
            [rt(124, -22), rt(150, -17), rt(156, -10), rt(156, 10), rt(150, 17), rt(124, 22)],
            [rt(132, -9), rt(148, -7), rt(148, 7), rt(132, 9)],
            fill_c,
        ))

    # Fierce stylized Bozkurt / Bit-Beast angular cel polygons centered in Bit-Chip
    def bp(x, y):
        # Convert from 512x512 reference coords into Bit-Chip field coords
        s = r_field / 172.0
        return (bcx + (x - 256.0) * s, bcy + (y - 256.0) * s)

    beast_polys = [
        ([bp(150, 218), bp(118, 112), bp(228, 164)], WHITE, INK, 4.5),
        ([bp(362, 218), bp(394, 112), bp(284, 164)], (210, 238, 255), INK, 4.5),
        ([bp(156, 194), bp(140, 138), bp(202, 168)], CYAN_DK, None, 0),
        ([bp(356, 194), bp(372, 138), bp(310, 168)], CYAN_DK, None, 0),
        ([bp(96, 252), bp(152, 202), bp(184, 306), bp(114, 322), bp(128, 284)], (20, 184, 166), INK, 4.0),
        ([bp(416, 252), bp(360, 202), bp(328, 306), bp(398, 322), bp(384, 284)], CYAN_DK, INK, 4.0),
        ([bp(124, 334), bp(186, 294), bp(214, 368), bp(156, 374)], WHITE, INK, 3.8),
        ([bp(388, 334), bp(326, 294), bp(298, 368), bp(356, 374)], (125, 211, 252), INK, 3.8),
        ([bp(256, 134), bp(348, 194), bp(338, 298), bp(288, 376), bp(256, 392), bp(224, 376), bp(174, 298), bp(164, 194)], (45, 212, 191), INK, 5.0),
        ([bp(256, 138), bp(344, 196), bp(334, 296), bp(286, 372), bp(256, 386)], CYAN_DK, None, 0),
        ([bp(256, 142), bp(308, 200), bp(288, 286), bp(256, 316), bp(224, 286), bp(204, 200)], WHITE, INK, 3.0),
        ([bp(256, 146), bp(304, 200), bp(286, 282), bp(256, 312)], (186, 230, 253), None, 0),
        ([bp(178, 220), bp(246, 244), bp(232, 272), bp(184, 256)], CRIMSON, INK, 3.5),
        ([bp(334, 220), bp(266, 244), bp(280, 272), bp(328, 256)], CRIMSON, INK, 3.5),
        ([bp(202, 236), bp(232, 248), bp(224, 262), bp(198, 252)], WHITE, None, 0),
        ([bp(310, 236), bp(280, 248), bp(288, 262), bp(314, 252)], WHITE, None, 0),
        ([bp(212, 294), bp(256, 282), bp(300, 294), bp(284, 362), bp(256, 376), bp(228, 362)], INK, None, 0),
        ([bp(222, 300), bp(256, 292), bp(290, 300), bp(280, 318), bp(256, 324), bp(232, 318)], (225, 29, 72), None, 0),
        ([bp(220, 302), bp(234, 334), bp(244, 304)], WHITE, INK, 1.8),
        ([bp(292, 302), bp(278, 334), bp(268, 304)], WHITE, INK, 1.8),
        ([bp(244, 352), bp(256, 332), bp(268, 352)], WHITE, INK, 1.8),
        ([bp(236, 274), bp(276, 274), bp(256, 294)], INK, None, 0),
    ]

    # Diagonal anime speed streaks across background
    streaks = [
        ((380, 38), (990, -10), 2.5, CYAN, 0.35),
        ((395, 118), (1040, 26), 5.0, (125, 211, 252), 0.28),
        ((40, 460), (620, 345), 4.0, GOLD, 0.32),
        ((420, 420), (1040, 315), 5.5, CYAN, 0.38),
        ((510, 470), (1040, 385), 3.0, GOLD_HI, 0.42),
        ((10, 92), (340, 32), 2.2, WHITE, 0.22),
        ((560, 74), (1010, 12), 2.0, GOLD_HI, 0.28),
    ]

    # Bold "TOPAÇ" geometric title (safe margins: x=465..925, y=155..295)
    title_x, title_y, title_sc = 468.0, 152.0, 0.90
    title_glyphs = build_letter_polygons(title_x, title_y, scale=title_sc, skew=-0.16)
    title_shadow_glyphs = build_letter_polygons(title_x + 9.0, title_y + 10.0, scale=title_sc, skew=-0.16)

    # Gold accent bar under title (clear breathing room below 'Ç' cedilla)
    bar_poly = [(452, 298), (938, 298), (924, 312), (438, 312)]
    bar_diamond = [(948, 305), (962, 294), (976, 305), (962, 316)]

    # Perspective directional triangles on the Beystadium floor
    floor_arrows = [
        [(250, 398), (222, 434), (278, 434)],
        [(62, 344), (112, 336), (96, 358)],
        [(438, 344), (388, 336), (404, 358)],
    ]

    # Subtle glowing sparks
    sparks = [
        (414, 152, 5.5, GOLD_HI),
        (398, 312, 4.5, CYAN_HI),
        (108, 126, 4.0, WHITE),
        (124, 378, 4.5, GOLD_HI),
        (952, 122, 5.0, GOLD_HI),
        (884, 368, 4.0, CYAN_HI),
        (680, 110, 3.5, CYAN_HI),
    ]

    buf = bytearray(W * H * 4)

    for y in range(H):
        yf = y / float(H - 1)
        # Stepped 1999 cel anime sky gradient
        sky_t = mix_t = yf
        if sky_t < 0.52:
            t = sky_t / 0.52
            sky = (
                lerp(NAVY_TOP[0], INDIGO_MID[0], t),
                lerp(NAVY_TOP[1], INDIGO_MID[1], t),
                lerp(NAVY_TOP[2], INDIGO_MID[2], t),
            )
        else:
            t = (sky_t - 0.52) / 0.48
            sky = (
                lerp(INDIGO_MID[0], HORIZON_BLUE[0], t * 0.72),
                lerp(INDIGO_MID[1], HORIZON_BLUE[1], t * 0.72),
                lerp(INDIGO_MID[2], HORIZON_BLUE[2], t * 0.72),
            )

        for x in range(W):
            col = sky
            # Soft radial energy sunburst centered on the Bit-Chip
            dx = x - bcx
            dy = y - bcy
            dist = math.hypot(dx, dy)
            ang = math.atan2(dy, dx)

            ray_wave = math.sin(ang * 14.0 + 0.35)
            if ray_wave > 0.42:
                ray_a = 0.085 * (1.0 - smoothstep(140.0, 920.0, dist))
                col = blend_over(col, (56, 189, 248), ray_a)

            # Luminous arena glow behind Bit-Chip
            halo = math.exp(-((dist - 140.0) / 145.0) ** 2) * 0.34
            col = blend_over(col, CYAN, halo)
            core_glow = math.exp(-(dist / 360.0) ** 2) * 0.22
            col = blend_over(col, (59, 130, 246), core_glow)

            # Perspective Beystadium floor + glowing golden tactical rings (lower half)
            if y >= 278:
                floor_t = smoothstep(278.0, 322.0, y)
                floor_col = (
                    lerp(18, 12, (y - 278.0) / 222.0),
                    lerp(28, 18, (y - 278.0) / 222.0),
                    lerp(56, 36, (y - 278.0) / 222.0),
                )
                col = blend_over(col, floor_col, floor_t * 0.80)

                # Perspective ellipse centered below Bit-Chip
                ex = (x - bcx) / 315.0
                ey = (y - 348.0) / 98.0
                er = math.hypot(ex, ey)
                # Outer tactical gold ring
                ring1 = 1.0 - smoothstep(0.015, 0.036, abs(er - 1.05))
                ring1_ink = 1.0 - smoothstep(0.025, 0.056, abs(er - 1.05))
                col = blend_over(col, INK, ring1_ink * 0.55)
                col = blend_over(col, GOLD, ring1 * 0.82)
                # Mid cyan attack zone ring
                ring2 = 1.0 - smoothstep(0.014, 0.034, abs(er - 0.72))
                col = blend_over(col, CYAN, ring2 * 0.72)
                # Inner launch circle
                ring3 = 1.0 - smoothstep(0.016, 0.038, abs(er - 0.42))
                col = blend_over(col, GOLD_HI, ring3 * 0.70)
                # Wide dramatic outer arena arc extending right
                ex2 = (x - 512.0) / 560.0
                ey2 = (y - 435.0) / 140.0
                er2 = math.hypot(ex2, ey2)
                arc_outer = 1.0 - smoothstep(0.010, 0.024, abs(er2 - 0.96))
                col = blend_over(col, AMBER, arc_outer * 0.45)

                # Tactical directional chevrons inside stadium basin
                for apoly in floor_arrows:
                    if 40 <= x <= 460 and 325 <= y <= 445:
                        sd_a = sd_polygon(x, y, apoly)
                        if sd_a < 5.0:
                            col = fill_stroke(col, sd_a, GOLD, INK, 2.5, aa=1.0, fill_alpha=0.88, stroke_alpha=0.85)

            # Diagonal anime speed streaks
            for (ax, ay), (bx, by), sw, scol, salpha in streaks:
                if abs(y - (ay + (by - ay) * clamp((x - ax) / ((bx - ax) + 1e-6)))) < sw + 4.0:
                    sd_s = sd_segment(x, y, ax, ay, bx, by) - sw * 0.5
                    if sd_s < 2.0:
                        col = blend_over(col, scol, clamp(1.0 - smoothstep(-1.0, 1.0, sd_s)) * salpha)

            # --- Circular Notched 1999 Bit-Chip Emblem (left-center) ---
            if dist <= 176.0:
                # Subtle bold outer energy aura ring
                aura_r = 1.0 - smoothstep(0.0, 12.0, abs(dist - 156.0))
                col = blend_over(col, GOLD, aura_r * 0.28)

                # 4 locking tabs behind outer circular bezel
                for tab_outer, tab_slot, tcol in tabs:
                    sd_t = sd_polygon(x, y, tab_outer)
                    if sd_t < 7.0:
                        col = fill_stroke(col, sd_t, tcol, INK, 5.5, aa=1.1)
                        sd_sl = sd_polygon(x, y, tab_slot)
                        if sd_sl < 2.0:
                            col = fill_stroke(col, sd_sl, INK, None, 0, aa=1.0)

                # Outer circular locking bezel (3-tone cel split)
                sd_bezel = dist - r_bezel
                if sd_bezel < 7.5:
                    bezel_col = (15, 118, 110)
                    if dx * 0.72 + dy * 0.69 < -18.0:
                        bezel_col = (45, 212, 191)
                    elif dx * 0.72 + dy * 0.69 > 26.0:
                        bezel_col = (11, 79, 77)
                    col = fill_stroke(col, sd_bezel, bezel_col, INK, 6.5, aa=1.1)

                # Dark decorative curved rim segment at bottom of bezel (echoing nameplate)
                if r_field + 1.0 < dist < r_bezel - 5.0 and dy > 32.0 and abs(math.atan2(dy, dx) - math.pi * 0.5) < 0.92:
                    col = blend_over(col, INK, 0.92)
                    if dist < r_field + 4.5 or dist > r_bezel - 8.5:
                        col = blend_over(col, GOLD_HI, 0.95)

                # Inner golden-yellow #facc15 circular field + sunburst + Bozkurt crest
                sd_field = dist - r_field
                if sd_field < 6.0:
                    if sd_field <= 1.2:
                        # Field base yellow
                        fcol = GOLD
                        f_ang = math.degrees(ang) % 45.0
                        if f_ang < 22.0:
                            fcol = GOLD_HI
                        # Bottom-right flat cel shadow crescent inside yellow field
                        if dx * 0.7 + dy * 0.7 > 38.0 and dist > 72.0:
                            fcol = (234, 179, 8)
                        # Draw crisp Bozkurt Bit-Beast inside clipped yellow field
                        for poly, pfill, pstroke, psw in beast_polys:
                            sd_p = sd_polygon(x, y, poly)
                            if sd_p < psw + 2.0:
                                fcol = fill_stroke(fcol, sd_p, pfill, pstroke, psw, aa=1.0)
                        # Clip cleanly to field circle
                        fa = clamp(1.0 - smoothstep(-1.0, 1.0, sd_field))
                        col = blend_over(col, fcol, fa)

                    # Heavy crisp inner ink rim + thin inner highlight ring
                    rim_ink = clamp(1.0 - smoothstep(-1.0, 1.0, abs(sd_field) - 4.8))
                    col = blend_over(col, INK, rim_ink)
                    rim_hi = clamp(1.0 - smoothstep(-1.0, 1.0, abs(dist - (r_field - 6.0)) - 1.3))
                    col = blend_over(col, WHITE, rim_hi * 0.78)

                # Sharp diagonal white anime gloss reflection across top-left of Bit-Chip
                if dist <= r_bezel - 2.0:
                    u_diag = (dx + dy) * 0.7071
                    if (-124.0 < u_diag < -86.0) or (-68.0 < u_diag < -54.0):
                        col = blend_over(col, WHITE, 0.28)

                # Crisp outer ink ring right on top
                outer_ink = clamp(1.0 - smoothstep(-1.0, 1.0, abs(sd_bezel) - 5.2))
                col = blend_over(col, INK, outer_ink)

            # --- Bold Geometric "TOPAÇ" Title (Right Half Safe Zone) ---
            if 425 <= x <= 990 and 138 <= y <= 326:
                # Hard offset cel drop shadow (#120f1a)
                for g in title_shadow_glyphs:
                    if isinstance(g, tuple):
                        sd_g = max(sd_polygon(x, y, g[0]), -sd_polygon(x, y, g[1]))
                    else:
                        sd_g = min(sd_polygon(x, y, p) for p in g)
                    if sd_g < 7.0:
                        col = blend_over(col, INK, clamp(1.0 - smoothstep(-1.0, 1.0, sd_g - 4.5)))

                # Main letter fill (hard cel gold -> amber -> white top sheen) + thick ink border
                for g in title_glyphs:
                    if isinstance(g, tuple):
                        sd_g = max(sd_polygon(x, y, g[0]), -sd_polygon(x, y, g[1]))
                    else:
                        sd_g = min(sd_polygon(x, y, p) for p in g)
                    if sd_g < 7.5:
                        if y < 186:
                            lcol = (255, 251, 214)
                        elif y < 224:
                            lcol = GOLD
                        else:
                            lcol = AMBER
                        col = fill_stroke(col, sd_g, lcol, INK, 5.2, aa=1.05)

                # Gold accent underline bar + diamond end cap
                sd_bar = sd_polygon(x, y, bar_poly)
                if sd_bar < 5.0:
                    col = fill_stroke(col, sd_bar, GOLD_HI if y < 296 else CYAN, INK, 3.0, aa=1.0)
                sd_dia = sd_polygon(x, y, bar_diamond)
                if sd_dia < 5.0:
                    col = fill_stroke(col, sd_dia, CYAN, INK, 3.0, aa=1.0)

            # Sub-banner dark pill backdrop ("KUTSAL RUHLAR ARENASI")
            if 436 <= x <= 934 and 324 <= y <= 368:
                sd_pill = sd_box(x, y, 685.0, 346.0, 240.0, 19.0, r=8.0)
                if sd_pill < 4.5:
                    col = fill_stroke(col, sd_pill, (12, 18, 38), CYAN, 2.2, aa=1.0, fill_alpha=0.88)

            # Small crisp anime sparkle stars
            for sx, sy, sr, scol in sparks:
                if abs(x - sx) < sr * 2.8 and abs(y - sy) < sr * 2.8:
                    sdx, sdy = abs(x - sx), abs(y - sy)
                    star_d = min(
                        sd_segment(x, y, sx - sr * 2.1, sy, sx + sr * 2.1, sy) - sr * 0.22,
                        sd_segment(x, y, sx, sy - sr * 2.1, sx, sy + sr * 2.1) - sr * 0.22,
                        math.hypot(sdx, sdy) - sr * 0.55,
                    )
                    if star_d < 1.5:
                        col = blend_over(col, scol, clamp(1.0 - smoothstep(-0.8, 1.0, star_d)))

            # Thin subtle cel border vignette framing the banner cleanly
            i = (y * W + x) * 4
            buf[i] = int(clamp(col[0] / 255.0) * 255.0 + 0.5)
            buf[i + 1] = int(clamp(col[1] / 255.0) * 255.0 + 0.5)
            buf[i + 2] = int(clamp(col[2] / 255.0) * 255.0 + 0.5)
            buf[i + 3] = 255

    # Crisp pixel-font sub-label inside banner pill
    sub_text = "KUTSAL RUHLAR ARENASI"
    sub_scale = 3
    sub_w = sum((6 if ch != " " else 4) * sub_scale for ch in sub_text) - sub_scale
    sub_ox = int(685 - sub_w // 2)
    sub_oy = 346 - (7 * sub_scale) // 2
    draw_pixel_text(buf, sub_text, sub_ox, sub_oy, sub_scale, (254, 240, 138), (9, 12, 20))

    write_png(OUT_PATH, W, H, buf)
    print(f"Generated {OUT_PATH} ({os.path.getsize(OUT_PATH)} bytes, {W}x{H} RGBA)")


if __name__ == "__main__":
    render()
