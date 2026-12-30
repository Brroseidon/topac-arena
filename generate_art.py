# -*- coding: utf-8 -*-
"""
TOPAÇ — Kutsal Ruhlar Arenası
1999 Bakuten Shoot Beyblade Cel-Shaded SVG Art Üreticisi
Sıfır harici bağımlılık ile assets/art/ klasörüne:
  - 9 dairesel 4-tırnaklı otantik Bit-Chip amblemi (sarı alan, kalın #120f1a mürekkep, kavisli Türkçe isim bandı)
  - 4 hikaye karakter portresi (mevcut dosyalar varsa dokunmadan korur)
üretir.
"""
import math
import os

OUT_DIR = r"e:\Büyük projeler\Beyblade Game\assets\art"
os.makedirs(OUT_DIR, exist_ok=True)


def polar(cx, cy, r, deg):
    a = math.radians(deg)
    return cx + math.cos(a) * r, cy + math.sin(a) * r


def arc_band_path(cx, cy, r_in, r_out, start_deg, end_deg):
    """Bottom curved ribbon band sweeping CCW from start_deg (> end_deg) through 90 deg."""
    x1, y1 = polar(cx, cy, r_out, start_deg)
    x2, y2 = polar(cx, cy, r_out, end_deg)
    x3, y3 = polar(cx, cy, r_in, end_deg)
    x4, y4 = polar(cx, cy, r_in, start_deg)
    large = 1 if abs(start_deg - end_deg) > 180 else 0
    return (
        f"M{x1:.1f},{y1:.1f} "
        f"A{r_out},{r_out} 0 {large},0 {x2:.1f},{y2:.1f} "
        f"L{x3:.1f},{y3:.1f} "
        f"A{r_in},{r_in} 0 {large},1 {x4:.1f},{y4:.1f} Z"
    )


def sunburst_paths(cx, cy, r, count=16, col="#fde047", opacity=1.0, phase=0.0):
    out = []
    step = 360.0 / count
    for i in range(count):
        if i % 2 != 0:
            continue
        a1 = math.radians(i * step + phase)
        a2 = math.radians(i * step + phase + step * 0.52)
        x1, y1 = cx + math.cos(a1) * r, cy + math.sin(a1) * r
        x2, y2 = cx + math.cos(a2) * r, cy + math.sin(a2) * r
        op = f' opacity="{opacity}"' if opacity < 0.999 else ""
        out.append(f'<path d="M{cx},{cy} L{x1:.1f},{y1:.1f} L{x2:.1f},{y2:.1f} Z" fill="{col}"{op}/>')
    return "\n    ".join(out)


def locking_tabs_svg(bezel, bezel_hi, bezel_dk):
    """4 authentic 1999 Beyblade Bit-Chip locking tabs/notches (top, right, bottom, left).
    All corners remain inside inscribed circle r=256 (max dist ~247.4) so CircleGeometry never clips them.
    """
    tabs = []
    # (rotation_deg, fill_color) — top & left get highlight tint, bottom & right get shadow tint
    for rot, fill_col, groove_col in [
        (0, bezel_dk, "#120f1a"),
        (90, bezel_dk, "#120f1a"),
        (180, bezel_hi, "#120f1a"),
        (270, bezel_hi, "#120f1a"),
    ]:
        tabs.append(f'''
    <g transform="rotate({rot} 256 256)">
      <polygon points="462,222 496,230 502,240 502,272 496,282 462,290" fill="{fill_col}" stroke="#120f1a" stroke-width="9" stroke-linejoin="round"/>
      <polygon points="472,242 493,245 493,267 472,270" fill="{groove_col}"/>
      <line x1="470" y1="234" x2="491" y2="238" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.55"/>
    </g>''')
    return "\n".join(tabs)


def wrap_bitchip(
    spirit_id,
    label_text,
    bezel,
    bezel_hi,
    bezel_dk,
    accent,
    inner_svg,
    field_bg="#facc15",
    field_rays="#fde047",
    field_shade="#eab308",
    is_wood=False,
):
    uid = spirit_id
    font_size = 25 if len(label_text) >= 7 else 27
    tracking = 3.2 if len(label_text) >= 7 else 5.0
    # Curved bottom arc spanning left->bottom->right (CCW, upright legible text)
    tx1, ty1 = polar(256, 256, 203, 172)
    tx2, ty2 = polar(256, 256, 203, 8)
    nameplate_arc = arc_band_path(256, 256, 172, 217, 148, 32)
    nameplate_edge_in = arc_band_path(256, 256, 172, 176, 146, 34)
    nameplate_edge_out = arc_band_path(256, 256, 213, 217, 146, 34)

    # Diagonal 45° subtle molded bezel notches (Draciel S / Dranzer S feel)
    diag_ticks = []
    for deg in [45, 135, 225, 315]:
        diag_ticks.append(
            f'<line x1="428" y1="256" x2="480" y2="256" stroke="#120f1a" stroke-width="6" transform="rotate({deg} 256 256)"/>'
        )
    diag_svg = "\n  ".join(diag_ticks)

    # Exact concentric cel highlight/shadow arcs on bezel midpoint r=198 (between 172 and 224)
    h1x, h1y = polar(256, 256, 198, 152)
    h2x, h2y = polar(256, 256, 198, 298)
    s1x, s1y = polar(256, 256, 198, 332)
    s2x, s2y = polar(256, 256, 198, 118)

    if is_wood:
        field_layer = '''
    <circle cx="256" cy="256" r="174" fill="#c98a4b"/>
    <path d="M90,150 Q190,115 268,145 Q350,175 430,130" fill="none" stroke="#9c5f2b" stroke-width="18"/>
    <path d="M72,210 Q168,178 258,204 Q346,230 442,192" fill="none" stroke="#854b1f" stroke-width="14"/>
    <path d="M76,274 Q182,248 272,276 Q356,304 440,264" fill="none" stroke="#a66832" stroke-width="16"/>
    <path d="M94,344 Q196,312 282,340 Q356,362 426,324" fill="none" stroke="#7c461b" stroke-width="15"/>
    <path d="M126,120 Q232,90 360,110" fill="none" stroke="#e8be82" stroke-width="12" opacity="0.72"/>
    <path d="M110,238 Q194,218 266,234" fill="none" stroke="#e8be82" stroke-width="9" opacity="0.55"/>
    <circle cx="256" cy="256" r="158" fill="none" stroke="#7c461b" stroke-width="8" opacity="0.6"/>'''
    else:
        field_layer = f'''
    <circle cx="256" cy="256" r="174" fill="{field_bg}"/>
    {sunburst_paths(256, 256, 185, 16, field_rays, 1.0, phase=11.0)}
    <!-- Crisp flat cel inner shadow crescent (bottom-right) -->
    <path d="M398,148 A170,170 0 0,1 142,394 A170,170 0 0,0 398,148 Z" fill="{field_shade}"/>
    <!-- Concentric anime target speed ring -->
    <circle cx="256" cy="256" r="150" fill="none" stroke="#120f1a" stroke-width="4" opacity="0.22"/>'''

    # Top bezel emblem accents (left/right chevron dashes + center diamond rivet)
    top_accents = f'''
  <polygon points="256,42 269,56 256,70 243,56" fill="{accent}" stroke="#120f1a" stroke-width="5"/>
  <path d="M158,86 L186,74 L194,84 L166,96 Z" fill="{accent}" stroke="#120f1a" stroke-width="3.5"/>
  <path d="M354,86 L326,74 L318,84 L346,96 Z" fill="{accent}" stroke="#120f1a" stroke-width="3.5"/>'''

    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <clipPath id="field_{uid}">
      <circle cx="256" cy="256" r="172"/>
    </clipPath>
    <clipPath id="face_{uid}">
      <circle cx="256" cy="256" r="222"/>
    </clipPath>
    <path id="namearc_{uid}" d="M{tx1:.1f},{ty1:.1f} A203,203 0 0,0 {tx2:.1f},{ty2:.1f}"/>
  </defs>

  <!-- 4 authentic 1999 Bit-Chip locking tabs/notches -->
  {locking_tabs_svg(bezel, bezel_hi, bezel_dk)}

  <!-- Outer colored locking bezel (hard cel 3-tone ring) -->
  <circle cx="256" cy="256" r="224" fill="{bezel}" stroke="#120f1a" stroke-width="11"/>
  <g clip-path="url(#face_{uid})">
    <!-- Top-left cel highlight arc on bezel -->
    <path d="M{h1x:.1f},{h1y:.1f} A198,198 0 0,1 {h2x:.1f},{h2y:.1f}" fill="none" stroke="{bezel_hi}" stroke-width="52"/>
    <!-- Bottom-right cel shadow arc on bezel -->
    <path d="M{s1x:.1f},{s1y:.1f} A198,198 0 0,1 {s2x:.1f},{s2y:.1f}" fill="none" stroke="{bezel_dk}" stroke-width="52"/>
  </g>
  <!-- Crisp molded seam grooves & top crest markers -->
  {diag_svg}
  {top_accents}

  <!-- Dark curved Turkish nameplate arc at bottom inside bezel -->
  <path d="{nameplate_arc}" fill="#120f1a" stroke="#120f1a" stroke-width="4" stroke-linejoin="round"/>
  <path d="{nameplate_edge_in}" fill="{accent}"/>
  <path d="{nameplate_edge_out}" fill="{accent}"/>
  <text font-family="Arial Black, Impact, 'Trebuchet MS', sans-serif" font-weight="900" font-size="{font_size}" letter-spacing="{tracking}" fill="#fefce8">
    <textPath href="#namearc_{uid}" startOffset="50%" text-anchor="middle">{label_text}</textPath>
  </text>

  <!-- Circular inner Bit-Chip artwork field (golden-yellow #facc15 / carved wood) -->
  <g clip-path="url(#field_{uid})">
    {field_layer}
    {inner_svg}
  </g>

  <!-- Sharp diagonal white anime gloss reflection across top-left -->
  <g clip-path="url(#face_{uid})">
    <polygon points="18,176 176,18 232,18 18,232" fill="#ffffff" opacity="0.34"/>
    <polygon points="18,266 266,18 290,18 18,290" fill="#ffffff" opacity="0.18"/>
    <polygon points="94,18 134,18 18,134 18,94" fill="#ffffff" opacity="0.22"/>
  </g>

  <!-- Heavy crisp black #120f1a cel ink rims -->
  <circle cx="256" cy="256" r="172" fill="none" stroke="#120f1a" stroke-width="10"/>
  <circle cx="256" cy="256" r="165" fill="none" stroke="{accent}" stroke-width="3"/>
  <circle cx="256" cy="256" r="224" fill="none" stroke="#120f1a" stroke-width="11"/>
</svg>
'''


def save(name, content):
    p = os.path.join(OUT_DIR, name)
    with open(p, "w", encoding="utf-8", newline="\n") as f:
        f.write(content)
    print(f"  [ART] {name:24s} ({len(content):5d} B)")


def make_bit_chips():
    # 0. Wooden Starter Topaç (none) — carved warm wood grain ring
    save("spirit_none.svg", wrap_bitchip(
        "none", "AHŞAP",
        bezel="#8a5222", bezel_hi="#c98a4a", bezel_dk="#5c3312", accent="#f2cf94",
        is_wood=True,
        inner_svg='''
    <!-- Carved concentric brass & wood star crest -->
    <circle cx="256" cy="256" r="118" fill="#8f5728" stroke="#120f1a" stroke-width="10"/>
    <circle cx="256" cy="256" r="96" fill="#b37338" stroke="#120f1a" stroke-width="6"/>
    <circle cx="256" cy="256" r="76" fill="#6b3d17" stroke="#f2cf94" stroke-width="6"/>
    <polygon points="256,118 286,222 394,256 286,290 256,394 226,290 118,256 226,222" fill="#f2cf94" stroke="#120f1a" stroke-width="9" stroke-linejoin="round"/>
    <polygon points="256,118 286,222 256,256 226,222" fill="#fff7dd"/>
    <polygon points="256,256 394,256 286,290" fill="#c9934b"/>
    <polygon points="256,256 226,290 118,256" fill="#c9934b"/>
    <circle cx="256" cy="256" r="30" fill="#5c3312" stroke="#120f1a" stroke-width="8"/>
    <circle cx="256" cy="256" r="12" fill="#fde047"/>
    <circle cx="251" cy="251" r="4" fill="#ffffff"/>
        '''
    ))

    # 1. Bozkurt — Fierce turquoise/white roaring steppe wolf (Dragoon S energy)
    save("spirit_bozkurt.svg", wrap_bitchip(
        "bozkurt", "BOZKURT",
        bezel="#0f766e", bezel_hi="#2dd4bf", bezel_dk="#0b4f4d", accent="#e0f2fe",
        inner_svg='''
    <!-- Crisp comic lightning slashes -->
    <polygon points="88,162 154,190 124,216 178,244 102,222 126,196" fill="#e0f2fe" stroke="#120f1a" stroke-width="5" stroke-linejoin="round"/>
    <polygon points="424,162 358,190 388,216 334,244 410,222 386,196" fill="#e0f2fe" stroke="#120f1a" stroke-width="5" stroke-linejoin="round"/>
    <!-- Swept wolf ears -->
    <polygon points="150,218 118,108 228,164" fill="#f0f9ff" stroke="#120f1a" stroke-width="11" stroke-linejoin="round"/>
    <polygon points="156,194 138,136 202,168" fill="#0d9488"/>
    <polygon points="362,218 394,108 284,164" fill="#f0f9ff" stroke="#120f1a" stroke-width="11" stroke-linejoin="round"/>
    <polygon points="356,194 374,136 310,168" fill="#0d9488"/>
    <!-- Jagged roaring mane blades -->
    <polygon points="94,252 152,202 184,306 112,324 128,284" fill="#14b8a6" stroke="#120f1a" stroke-width="10" stroke-linejoin="round"/>
    <polygon points="418,252 360,202 328,306 400,324 384,284" fill="#0f766e" stroke="#120f1a" stroke-width="10" stroke-linejoin="round"/>
    <polygon points="122,334 186,294 214,368 156,374" fill="#e0f2fe" stroke="#120f1a" stroke-width="9" stroke-linejoin="round"/>
    <polygon points="390,334 326,294 298,368 356,374" fill="#7dd3fc" stroke="#120f1a" stroke-width="9" stroke-linejoin="round"/>
    <!-- Main wolf head (flat cel split light/shadow) -->
    <polygon points="256,132 348,194 338,298 288,376 256,392 224,376 174,298 164,194" fill="#2dd4bf" stroke="#120f1a" stroke-width="12" stroke-linejoin="round"/>
    <!-- Cel shadow half (right side) -->
    <polygon points="256,136 344,196 334,296 286,372 256,386" fill="#0d9488"/>
    <!-- Bold white muzzle/forehead blazer -->
    <polygon points="256,142 308,200 288,286 256,316 224,286 204,200" fill="#f0f9ff" stroke="#120f1a" stroke-width="7" stroke-linejoin="round"/>
    <polygon points="256,146 304,200 286,282 256,312" fill="#bae6fd"/>
    <!-- Fierce angular crimson-white anime eyes -->
    <polygon points="178,220 246,244 232,272 184,256" fill="#ef4444" stroke="#120f1a" stroke-width="8" stroke-linejoin="round"/>
    <polygon points="334,220 266,244 280,272 328,256" fill="#ef4444" stroke="#120f1a" stroke-width="8" stroke-linejoin="round"/>
    <polygon points="200,236 232,248 224,262 198,252" fill="#ffffff"/>
    <polygon points="312,236 280,248 288,262 314,252" fill="#ffffff"/>
    <circle cx="222" cy="252" r="5" fill="#120f1a"/>
    <circle cx="290" cy="252" r="5" fill="#120f1a"/>
    <!-- Snarling jaw & sharp fangs -->
    <polygon points="210,294 256,282 302,294 284,362 256,378 228,362" fill="#120f1a" stroke="#120f1a" stroke-width="6"/>
    <polygon points="222,300 256,292 290,300 280,318 256,324 232,318" fill="#e11d48"/>
    <polygon points="220,302 234,334 244,304" fill="#ffffff" stroke="#120f1a" stroke-width="4"/>
    <polygon points="292,302 278,334 268,304" fill="#ffffff" stroke="#120f1a" stroke-width="4"/>
    <polygon points="244,352 256,332 268,352" fill="#ffffff" stroke="#120f1a" stroke-width="4"/>
    <!-- Nose tip -->
    <polygon points="236,274 276,274 256,294" fill="#120f1a"/>
        '''
    ))

    # 2. Tulpar — Fierce winged sky-blue celestial horse
    save("spirit_tulpar.svg", wrap_bitchip(
        "tulpar", "TULPAR",
        bezel="#0284c7", bezel_hi="#38bdf8", bezel_dk="#075985", accent="#fef08a",
        inner_svg='''
    <!-- Sweeping layered cel wings -->
    <path d="M242,272 L94,166 L130,214 L84,224 L144,264 L104,284 L196,318 Z" fill="#f8fafc" stroke="#120f1a" stroke-width="10" stroke-linejoin="round"/>
    <path d="M236,282 L116,232 L152,268 L196,304 Z" fill="#7dd3fc"/>
    <path d="M270,272 L418,166 L382,214 L428,224 L368,264 L408,284 L316,318 Z" fill="#bae6fd" stroke="#120f1a" stroke-width="10" stroke-linejoin="round"/>
    <path d="M276,282 L396,232 L360,268 L316,304 Z" fill="#0284c7"/>
    <!-- Dynamic flowing wind mane -->
    <path d="M244,122 L176,136 L206,172 L162,196 L216,214 L256,162 Z" fill="#0ea5e9" stroke="#120f1a" stroke-width="9" stroke-linejoin="round"/>
    <path d="M268,122 L336,136 L306,172 L350,196 L296,214 L256,162 Z" fill="#0369a1" stroke="#120f1a" stroke-width="9" stroke-linejoin="round"/>
    <!-- Pointed ears & crest horn -->
    <polygon points="212,162 198,96 244,142" fill="#f8fafc" stroke="#120f1a" stroke-width="9" stroke-linejoin="round"/>
    <polygon points="300,162 314,96 268,142" fill="#bae6fd" stroke="#120f1a" stroke-width="9" stroke-linejoin="round"/>
    <!-- Fierce noble stallion head -->
    <polygon points="256,118 322,188 308,264 334,344 274,394 238,394 178,344 204,264 190,188" fill="#f8fafc" stroke="#120f1a" stroke-width="12" stroke-linejoin="round"/>
    <polygon points="256,122 318,188 304,264 330,342 272,390 256,390" fill="#bae6fd"/>
    <!-- Forehead golden diamond star & cheek armor -->
    <polygon points="256,154 278,196 256,232 234,196" fill="#0284c7" stroke="#120f1a" stroke-width="7"/>
    <polygon points="256,168 268,196 256,216 244,196" fill="#fef08a"/>
    <!-- Fierce cyan anime eyes -->
    <polygon points="198,224 248,244 232,272 204,256" fill="#0284c7" stroke="#120f1a" stroke-width="8" stroke-linejoin="round"/>
    <polygon points="314,224 264,244 280,272 308,256" fill="#0284c7" stroke="#120f1a" stroke-width="8" stroke-linejoin="round"/>
    <polygon points="214,238 238,248 228,260" fill="#ffffff"/>
    <polygon points="298,238 274,248 284,260" fill="#ffffff"/>
    <!-- Flared muzzle & bridle -->
    <polygon points="218,326 256,312 294,326 278,370 256,382 234,370" fill="#1e293b" stroke="#120f1a" stroke-width="7"/>
    <polygon points="232,334 246,352 226,356" fill="#0ea5e9"/>
    <polygon points="280,334 266,352 286,356" fill="#0ea5e9"/>
    <!-- Razor wind slash across bottom -->
    <path d="M108,358 Q256,418 404,352" fill="none" stroke="#ffffff" stroke-width="14" stroke-linecap="round"/>
    <path d="M108,358 Q256,418 404,352" fill="none" stroke="#120f1a" stroke-width="4" stroke-linecap="round"/>
        '''
    ))

    # 3. Umay — Radiant emerald & crimson lotus phoenix (Dranzer S energy)
    save("spirit_umay.svg", wrap_bitchip(
        "umay", "UMAY",
        bezel="#059669", bezel_hi="#34d399", bezel_dk="#065f46", accent="#fef08a",
        inner_svg='''
    <!-- Sweeping phoenix flame-wings -->
    <polygon points="256,268 92,158 122,226 84,246 154,296 118,334 218,338" fill="#10b981" stroke="#120f1a" stroke-width="10" stroke-linejoin="round"/>
    <polygon points="256,268 122,196 168,266 146,306 218,322" fill="#f97316"/>
    <polygon points="256,268 420,158 390,226 428,246 358,296 394,334 294,338" fill="#047857" stroke="#120f1a" stroke-width="10" stroke-linejoin="round"/>
    <polygon points="256,268 390,196 344,266 366,306 294,322" fill="#dc2626"/>
    <!-- Twin golden tail crests -->
    <polygon points="218,332 204,404 256,368 308,404 294,332" fill="#fef08a" stroke="#120f1a" stroke-width="9" stroke-linejoin="round"/>
    <!-- Radiant crowned phoenix head -->
    <polygon points="256,88 282,162 256,192 230,162" fill="#dc2626" stroke="#120f1a" stroke-width="9" stroke-linejoin="round"/>
    <polygon points="256,144 322,202 308,284 256,348 204,284 190,202" fill="#fef3c7" stroke="#120f1a" stroke-width="12" stroke-linejoin="round"/>
    <polygon points="256,148 318,204 304,282 256,342" fill="#fde047"/>
    <!-- Sharp emerald forehead plume -->
    <polygon points="256,162 292,216 256,258 220,216" fill="#059669" stroke="#120f1a" stroke-width="7"/>
    <polygon points="256,178 272,216 256,238 240,216" fill="#ffffff"/>
    <!-- Piercing avian eyes -->
    <polygon points="200,224 248,244 232,268 202,252" fill="#120f1a" stroke="#120f1a" stroke-width="5"/>
    <polygon points="214,236 240,248 228,258" fill="#fef08a"/>
    <polygon points="312,224 264,244 280,268 310,252" fill="#120f1a" stroke="#120f1a" stroke-width="5"/>
    <polygon points="298,236 272,248 284,258" fill="#fef08a"/>
    <!-- Fierce crimson hooked beak -->
    <polygon points="228,266 284,266 256,342" fill="#dc2626" stroke="#120f1a" stroke-width="9" stroke-linejoin="round"/>
    <polygon points="256,270 280,270 256,336" fill="#991b1b"/>
    <polygon points="236,272 254,272 248,302" fill="#fef08a"/>
        '''
    ))

    # 4. Şahmeran — Regal purple & emerald crowned serpent queen
    save("spirit_sahmeran.svg", wrap_bitchip(
        "sahmeran", "ŞAHMERAN",
        bezel="#7e22ce", bezel_hi="#c084fc", bezel_dk="#4c1d95", accent="#6ee7b7",
        inner_svg='''
    <!-- Fanned cobra hood -->
    <polygon points="256,144 374,196 392,294 316,374 256,390 196,374 120,294 138,196" fill="#6d28d9" stroke="#120f1a" stroke-width="12" stroke-linejoin="round"/>
    <polygon points="256,150 368,200 386,290 314,368 256,384" fill="#4c1d95"/>
    <!-- Emerald flared hood markings -->
    <polygon points="154,218 214,242 198,324 146,286" fill="#10b981" stroke="#120f1a" stroke-width="8" stroke-linejoin="round"/>
    <polygon points="358,218 298,242 314,324 366,286" fill="#059669" stroke="#120f1a" stroke-width="8" stroke-linejoin="round"/>
    <!-- Inner golden eyespots on hood -->
    <circle cx="176" cy="264" r="18" fill="#120f1a"/>
    <circle cx="176" cy="264" r="9" fill="#facc15"/>
    <circle cx="336" cy="264" r="18" fill="#120f1a"/>
    <circle cx="336" cy="264" r="9" fill="#facc15"/>
    <!-- Royal golden spiked crown -->
    <polygon points="196,178 212,102 242,148 256,88 270,148 300,102 316,178" fill="#fef08a" stroke="#120f1a" stroke-width="9" stroke-linejoin="round"/>
    <polygon points="256,94 268,148 298,106 312,174 256,174" fill="#f59e0b"/>
    <circle cx="256" cy="146" r="10" fill="#10b981" stroke="#120f1a" stroke-width="4"/>
    <!-- Serpent head -->
    <polygon points="256,162 318,214 294,300 256,334 218,300 194,214" fill="#10b981" stroke="#120f1a" stroke-width="11" stroke-linejoin="round"/>
    <polygon points="256,166 314,216 290,296 256,328" fill="#047857"/>
    <polygon points="256,184 282,226 256,274 230,226" fill="#c084fc" stroke="#120f1a" stroke-width="6"/>
    <!-- Glowing slit jade eyes -->
    <polygon points="204,226 250,242 234,264 206,248" fill="#fef08a" stroke="#120f1a" stroke-width="7"/>
    <polygon points="308,226 262,242 278,264 306,248" fill="#fef08a" stroke="#120f1a" stroke-width="7"/>
    <rect x="225" y="236" width="8" height="24" rx="2" fill="#120f1a"/>
    <rect x="279" y="236" width="8" height="24" rx="2" fill="#120f1a"/>
    <!-- Forked crimson tongue & fangs -->
    <polygon points="244,322 256,396 268,322" fill="#e11d48" stroke="#120f1a" stroke-width="6" stroke-linejoin="round"/>
    <polygon points="244,380 232,412 256,392 280,412 268,380" fill="#e11d48"/>
    <polygon points="224,296 236,330 246,302" fill="#ffffff" stroke="#120f1a" stroke-width="4"/>
    <polygon points="288,296 276,330 266,302" fill="#ffffff" stroke="#120f1a" stroke-width="4"/>
        '''
    ))

    # 5. Tepegöz — Massive armored one-eyed granite titan (Draciel S energy)
    save("spirit_tepegoz.svg", wrap_bitchip(
        "tepegoz", "TEPEGÖZ",
        bezel="#475569", bezel_hi="#94a3b8", bezel_dk="#1e293b", accent="#fbbf24",
        inner_svg='''
    <!-- Spiked fortress shoulder armor -->
    <polygon points="84,368 120,210 182,172 256,192 330,172 392,210 428,368 344,398 168,398" fill="#334155" stroke="#120f1a" stroke-width="12" stroke-linejoin="round"/>
    <polygon points="256,192 330,172 392,210 424,366 344,394 256,394" fill="#1e293b"/>
    <!-- Molten amber armor seams -->
    <path d="M126,268 L178,248 L194,296 M386,268 L334,248 L318,296" stroke="#f97316" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Center armored granite face plate -->
    <polygon points="256,120 342,176 358,312 310,378 202,378 154,312 170,176" fill="#64748b" stroke="#120f1a" stroke-width="12" stroke-linejoin="round"/>
    <polygon points="256,124 338,178 354,310 308,374 256,374" fill="#475569"/>
    <!-- Heavy angular titan brow ridge -->
    <polygon points="154,186 256,218 358,186 336,144 256,174 176,144" fill="#1e293b" stroke="#120f1a" stroke-width="10" stroke-linejoin="round"/>
    <polygon points="178,154 256,182 334,154 320,170 256,196 192,170" fill="#f97316"/>
    <!-- Iconic giant Cyclops eye -->
    <circle cx="256" cy="256" r="56" fill="#fef08a" stroke="#120f1a" stroke-width="12"/>
    <circle cx="256" cy="256" r="38" fill="#f97316" stroke="#120f1a" stroke-width="7"/>
    <circle cx="256" cy="256" r="22" fill="#dc2626"/>
    <circle cx="256" cy="256" r="14" fill="#120f1a"/>
    <polygon points="228,224 250,224 238,244 222,240" fill="#ffffff"/>
    <!-- Riveted steel war-jaw -->
    <polygon points="190,326 322,326 306,376 206,376" fill="#1e293b" stroke="#120f1a" stroke-width="10" stroke-linejoin="round"/>
    <line x1="224" y1="330" x2="224" y2="372" stroke="#94a3b8" stroke-width="8"/>
    <line x1="256" y1="330" x2="256" y2="372" stroke="#94a3b8" stroke-width="8"/>
    <line x1="288" y1="330" x2="288" y2="372" stroke="#94a3b8" stroke-width="8"/>
    <circle cx="176" cy="282" r="7" fill="#fbbf24" stroke="#120f1a" stroke-width="3"/>
    <circle cx="336" cy="282" r="7" fill="#fbbf24" stroke="#120f1a" stroke-width="3"/>
        '''
    ))

    # 6. Ülgen — Sovereign royal-blue & white thunder hawk deity
    save("spirit_ulgen.svg", wrap_bitchip(
        "ulgen", "ÜLGEN",
        bezel="#1d4ed8", bezel_hi="#60a5fa", bezel_dk="#1e3a8a", accent="#fef08a",
        inner_svg='''
    <!-- Twin razor lightning bolts behind wings -->
    <polygon points="104,122 196,204 162,226 244,320 154,244 184,224" fill="#ffffff" stroke="#120f1a" stroke-width="8" stroke-linejoin="round"/>
    <polygon points="408,122 316,204 350,226 268,320 358,244 328,224" fill="#38bdf8" stroke="#120f1a" stroke-width="8" stroke-linejoin="round"/>
    <!-- Swept solar thunder wings -->
    <polygon points="256,246 84,182 118,242 96,274 196,326" fill="#2563eb" stroke="#120f1a" stroke-width="10" stroke-linejoin="round"/>
    <polygon points="256,246 118,214 148,266 196,304" fill="#ffffff"/>
    <polygon points="256,246 428,182 394,242 416,274 316,326" fill="#1e3a8a" stroke="#120f1a" stroke-width="10" stroke-linejoin="round"/>
    <polygon points="256,246 394,214 364,266 316,304" fill="#7dd3fc"/>
    <!-- Sovereign hawk crown & head -->
    <polygon points="256,88 320,186 298,324 256,386 214,324 192,186" fill="#1d4ed8" stroke="#120f1a" stroke-width="12" stroke-linejoin="round"/>
    <polygon points="256,92 316,188 294,320 256,380" fill="#1e3a8a"/>
    <polygon points="256,122 296,198 256,272 216,198" fill="#ffffff" stroke="#120f1a" stroke-width="8" stroke-linejoin="round"/>
    <polygon points="256,128 292,198 256,266" fill="#38bdf8"/>
    <!-- Piercing white-gold eyes -->
    <polygon points="200,204 250,224 234,248 202,232" fill="#fef08a" stroke="#120f1a" stroke-width="7"/>
    <polygon points="312,204 262,224 278,248 310,232" fill="#fef08a" stroke="#120f1a" stroke-width="7"/>
    <circle cx="228" cy="228" r="5" fill="#120f1a"/>
    <circle cx="284" cy="228" r="5" fill="#120f1a"/>
    <!-- Sharp golden thunder beak -->
    <polygon points="222,254 290,254 256,356" fill="#f97316" stroke="#120f1a" stroke-width="10" stroke-linejoin="round"/>
    <polygon points="256,258 286,258 256,350" fill="#dc2626"/>
    <polygon points="232,262 254,262 246,304" fill="#fef08a"/>
        '''
    ))

    # 7. Erlik — Fierce crimson & obsidian horned underworld demon
    save("spirit_erlik.svg", wrap_bitchip(
        "erlik", "ERLİK",
        bezel="#b91c1c", bezel_hi="#f87171", bezel_dk="#7f1d1d", accent="#fde047",
        inner_svg='''
    <!-- Blazing flat cel flame spikes -->
    <polygon points="104,358 118,224 156,268 182,198 212,320" fill="#dc2626" stroke="#120f1a" stroke-width="8" stroke-linejoin="round"/>
    <polygon points="408,358 394,224 356,268 330,198 300,320" fill="#ef4444" stroke="#120f1a" stroke-width="8" stroke-linejoin="round"/>
    <!-- Sweeping obsidian iron horns -->
    <path d="M196,214 L112,172 L94,96 L158,144 L232,168 Z" fill="#1f1b24" stroke="#120f1a" stroke-width="11" stroke-linejoin="round"/>
    <path d="M126,154 L108,112 L152,146 Z" fill="#dc2626"/>
    <path d="M316,214 L400,172 L418,96 L354,144 L280,168 Z" fill="#0f0d14" stroke="#120f1a" stroke-width="11" stroke-linejoin="round"/>
    <path d="M386,154 L404,112 L360,146 Z" fill="#991b1b"/>
    <!-- Armored demon skull -->
    <polygon points="256,142 342,196 326,314 286,386 256,398 226,386 186,314 170,196" fill="#27202b" stroke="#120f1a" stroke-width="12" stroke-linejoin="round"/>
    <polygon points="256,146 338,198 322,312 284,382 256,394" fill="#120f1a"/>
    <!-- Crimson cel war-mask -->
    <polygon points="256,162 312,202 296,294 256,326 216,294 200,202" fill="#dc2626" stroke="#120f1a" stroke-width="8" stroke-linejoin="round"/>
    <polygon points="256,166 308,204 292,292 256,322" fill="#991b1b"/>
    <polygon points="256,174 274,218 256,246 238,218" fill="#fef08a"/>
    <!-- Blazing amber eyes -->
    <polygon points="184,224 246,244 232,272 188,256" fill="#fef08a" stroke="#120f1a" stroke-width="8" stroke-linejoin="round"/>
    <polygon points="328,224 266,244 280,272 324,256" fill="#fef08a" stroke="#120f1a" stroke-width="8" stroke-linejoin="round"/>
    <polygon points="214,244 232,250 224,264" fill="#dc2626"/>
    <polygon points="298,244 280,250 288,264" fill="#dc2626"/>
    <!-- Roaring jaw with sharp iron fangs -->
    <polygon points="204,322 308,322 292,374 220,374" fill="#09070d" stroke="#120f1a" stroke-width="7"/>
    <polygon points="216,324 230,358 242,324" fill="#fef08a" stroke="#120f1a" stroke-width="4"/>
    <polygon points="270,324 282,358 296,324" fill="#fef08a" stroke="#120f1a" stroke-width="4"/>
    <polygon points="244,370 256,342 268,370" fill="#ffffff"/>
        '''
    ))

    # 8. Kayra — Supreme celestial indigo/gold/turquoise sun-dragon
    save("spirit_kayra.svg", wrap_bitchip(
        "kayra", "KAYRA",
        bezel="#1e3a8a", bezel_hi="#38bdf8", bezel_dk="#172554", accent="#fef08a",
        inner_svg='''
    <!-- Crisp 8-point celestial sun crown -->
    <polygon points="256,82 288,162 256,192 224,162" fill="#dc2626" stroke="#120f1a" stroke-width="8" stroke-linejoin="round"/>
    <polygon points="88,256 168,224 198,256 168,288" fill="#0ea5e9" stroke="#120f1a" stroke-width="8" stroke-linejoin="round"/>
    <polygon points="424,256 344,224 314,256 344,288" fill="#0ea5e9" stroke="#120f1a" stroke-width="8" stroke-linejoin="round"/>
    <!-- Sweeping dragon antler horns -->
    <polygon points="204,194 128,118 164,178 134,196 196,218" fill="#f8fafc" stroke="#120f1a" stroke-width="9" stroke-linejoin="round"/>
    <polygon points="308,194 384,118 348,178 378,196 316,218" fill="#bae6fd" stroke="#120f1a" stroke-width="9" stroke-linejoin="round"/>
    <!-- Supreme dragon head & crest -->
    <polygon points="256,126 338,198 318,318 256,386 194,318 174,198" fill="#f8fafc" stroke="#120f1a" stroke-width="12" stroke-linejoin="round"/>
    <polygon points="256,130 334,200 314,314 256,380" fill="#cbd5e1"/>
    <!-- Royal turquoise/blue brow & dragon snout -->
    <polygon points="256,160 304,226 256,326 208,226" fill="#0284c7" stroke="#120f1a" stroke-width="8" stroke-linejoin="round"/>
    <polygon points="256,166 300,226 256,320" fill="#1e3a8a"/>
    <polygon points="256,192 280,236 256,284 232,236" fill="#2ee6d6" stroke="#120f1a" stroke-width="6"/>
    <circle cx="256" cy="238" r="14" fill="#ffffff"/>
    <!-- Blazing crimson-gold dragon eyes -->
    <polygon points="186,214 242,238 228,266 188,248" fill="#ef4444" stroke="#120f1a" stroke-width="8" stroke-linejoin="round"/>
    <polygon points="326,214 270,238 284,266 324,248" fill="#ef4444" stroke="#120f1a" stroke-width="8" stroke-linejoin="round"/>
    <polygon points="204,230 230,242 222,254" fill="#fef08a"/>
    <polygon points="308,230 282,242 290,254" fill="#fef08a"/>
    <!-- Dynamic curved dragon whiskers -->
    <path d="M222,318 Q154,330 116,372" fill="none" stroke="#120f1a" stroke-width="14" stroke-linecap="round"/>
    <path d="M222,318 Q154,330 116,372" fill="none" stroke="#fef08a" stroke-width="6" stroke-linecap="round"/>
    <path d="M290,318 Q358,330 396,372" fill="none" stroke="#120f1a" stroke-width="14" stroke-linecap="round"/>
    <path d="M290,318 Q358,330 396,372" fill="none" stroke="#fef08a" stroke-width="6" stroke-linecap="round"/>
    <!-- Fierce fang jaw -->
    <polygon points="218,322 294,322 256,372" fill="#120f1a"/>
    <polygon points="226,324 238,350 248,324" fill="#ffffff"/>
    <polygon points="264,324 274,350 286,324" fill="#ffffff"/>
        '''
    ))


def make_portrait(filename, bg1, bg2, skin, hair, eye, cloth, accent, expr="smirk", extra=""):
    mouth_svg = (
        '<path d="M214,328 Q264,344 302,316" fill="none" stroke="#120f1a" stroke-width="8" stroke-linecap="round"/>'
        if expr == "smirk" else
        '<path d="M218,326 Q256,352 294,326" fill="none" stroke="#120f1a" stroke-width="8" stroke-linecap="round"/>'
        if expr == "smile" else
        '<path d="M220,330 L292,326" fill="none" stroke="#120f1a" stroke-width="8" stroke-linecap="round"/>'
    )
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="pbg_{filename}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="{bg1}"/>
      <stop offset="100%" stop-color="{bg2}"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="34" fill="url(#pbg_{filename})"/>
  {sunburst_paths(256, 230, 380, 14, "#ffffff", 0.14)}
  <!-- Anime jacket shoulders -->
  <path d="M52,512 L116,386 L256,368 L396,386 L460,512 Z" fill="{cloth}" stroke="#120f1a" stroke-width="12" stroke-linejoin="round"/>
  <polygon points="198,376 256,488 314,376" fill="{accent}" stroke="#120f1a" stroke-width="9"/>
  <!-- Neck -->
  <rect x="220" y="328" width="72" height="66" rx="14" fill="{skin}" stroke="#120f1a" stroke-width="10"/>
  <!-- Pointed 1999-2005 shonen anime head -->
  <path d="M148,196 Q150,98 256,98 Q362,98 364,196 Q356,306 256,366 Q156,306 148,196 Z" fill="{skin}" stroke="#120f1a" stroke-width="12" stroke-linejoin="round"/>
  <!-- Expressive Anime Eyes -->
  <g>
    <ellipse cx="206" cy="236" rx="28" ry="22" fill="#ffffff" stroke="#120f1a" stroke-width="8"/>
    <ellipse cx="208" cy="238" rx="15" ry="18" fill="{eye}"/>
    <circle cx="208" cy="238" r="8" fill="#0d0b14"/>
    <circle cx="199" cy="228" r="6" fill="#ffffff"/>
    <path d="M172,216 Q206,192 238,214" fill="none" stroke="#120f1a" stroke-width="11" stroke-linecap="round"/>
    <ellipse cx="306" cy="236" rx="28" ry="22" fill="#ffffff" stroke="#120f1a" stroke-width="8"/>
    <ellipse cx="304" cy="238" rx="15" ry="18" fill="{eye}"/>
    <circle cx="304" cy="238" r="8" fill="#0d0b14"/>
    <circle cx="295" cy="228" r="6" fill="#ffffff"/>
    <path d="M274,214 Q306,192 340,216" fill="none" stroke="#120f1a" stroke-width="11" stroke-linecap="round"/>
  </g>
  <!-- Angular Nose -->
  <path d="M256,258 L248,292 L262,294" fill="none" stroke="#120f1a" stroke-width="6" stroke-linecap="round"/>
  {mouth_svg}
  <!-- Bold Anime Hair -->
  <path d="M128,224 Q112,110 218,74 L256,36 L292,76 Q396,102 384,224 Q354,148 318,162 Q296,120 264,158 Q232,112 198,168 Q160,144 128,224 Z" fill="{hair}" stroke="#120f1a" stroke-width="12" stroke-linejoin="round"/>
  <!-- Hair shine highlight band -->
  <path d="M176,124 Q256,96 336,124" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round" opacity="0.42"/>
  {extra}
  <rect x="6" y="6" width="500" height="500" rx="30" fill="none" stroke="{accent}" stroke-width="10"/>
</svg>
'''
    save(filename, svg)


def make_portraits(force=False):
    specs = [
        (
            "portrait_demir.svg", "#1e293b", "#472c18", "#d9a47f", "#cbd5e1", "#b45309", "#334155", "#f59e0b", "smile",
            '''
        <!-- Battle scar & veteran beard -->
        <path d="M294,188 L322,262" stroke="#7f1d1d" stroke-width="6" stroke-linecap="round" opacity="0.8"/>
        <path d="M188,332 Q256,386 324,332 L302,356 Q256,374 210,356 Z" fill="#94a3b8" stroke="#120f1a" stroke-width="7"/>
        '''
        ),
        (
            "portrait_kaya.svg", "#3b1018", "#0f172a", "#e8be9e", "#4a2511", "#1d4ed8", "#7f1d1d", "#f59e0b", "smirk",
            '''
        <!-- Extra tall spiky hair -->
        <polygon points="154,104 92,46 196,76" fill="#4a2511" stroke="#120f1a" stroke-width="10"/>
        <polygon points="358,104 420,46 316,76" fill="#4a2511" stroke="#120f1a" stroke-width="10"/>
        '''
        ),
        (
            "portrait_karahan.svg", "#2a0810", "#09070d", "#c4865a", "#14111a", "#ef4444", "#1a1622", "#e84855", "serious",
            '''
        <!-- Topknot & menacing red aura -->
        <circle cx="256" cy="46" r="30" fill="#14111a" stroke="#120f1a" stroke-width="10"/>
        <path d="M90,370 L160,330 M422,370 L352,330" stroke="#ff3b4a" stroke-width="8" stroke-linecap="round"/>
        '''
        ),
        (
            "portrait_kayra.svg", "#0f2942", "#2b2048", "#f6d5be", "#e2e8f0", "#2ee6d6", "#1e3a5f", "#fef08a", "smile",
            '''
        <!-- Luminous crown halo -->
        <circle cx="256" cy="68" r="22" fill="none" stroke="#fef08a" stroke-width="7"/>
        <path d="M126,200 L118,376 M386,200 L394,376" stroke="#e2e8f0" stroke-width="28" stroke-linecap="round"/>
        '''
        ),
    ]
    for spec in specs:
        target = os.path.join(OUT_DIR, spec[0])
        if not force and os.path.exists(target):
            print(f"  [KEEP] {spec[0]:24s} (preserved intact)")
            continue
        make_portrait(*spec)


if __name__ == "__main__":
    print(f"Generating 1999 Bakuten Shoot circular notched Bit-Chips -> {OUT_DIR}")
    make_bit_chips()
    make_portraits(force=False)
    print("Done! 9 Bit-Chips regenerated, 4 portraits preserved.")
