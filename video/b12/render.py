#!/usr/bin/env python3
"""Peptid Centar / HELVERA B12 · „Preciznost se vidi“ — tihi premium video (bez glasa) + karusel 4:5.
Finalno pakovanje HELVERA v5 (poklopac + dno, tamnoplavo, srebrna folija, crni umetak) i naljepnice v4 (6 boja).
Usage: python3 render.py video | carousel | preview"""
import math, os, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
HERE = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(HERE, "assets"); B = os.path.join(HERE, "build"); O = os.path.join(HERE, "out")
HV = os.path.join(HERE, "..", "brand", "helvera")
FPS = 30
IT = "/usr/share/fonts/opentype/inter/Inter-"; ID = "/usr/share/fonts/opentype/inter/InterDisplay-"
NAVY = (0x15, 0x22, 0x3E); NAVY2 = (0x0E, 0x18, 0x2D); INKBG = (0x07, 0x0C, 0x16); GUIL = (0x2A, 0x3B, 0x64); RED = (0xCF, 0x3A, 0x2E)
SILVER = (0xC9, 0xCE, 0xD3); WHITE = (0xF6, 0xF6, 0xF3); GREY = (0x8E, 0x99, 0xA4)
_f = {}
def F(n, s):
    k = (n, int(s))
    if k not in _f: _f[k] = ImageFont.truetype((ID if n[0] == "D" else IT) + n[1:] + ".otf", max(4, int(s)))
    return _f[k]
def ease(t): t = max(0.0, min(1.0, t)); return 1 - (1 - t) ** 3
def smooth(t): t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)
def mix(a, b, k): return tuple(int(a[i] + (b[i] - a[i]) * k) for i in range(3))

def spaced(d, cx, y, s, f, col, sp, anchor_mid=True):
    w = sum(d.textlength(ch, font=f) + sp for ch in s) - sp; x = cx - w / 2 if anchor_mid else cx
    for ch in s: d.text((x, y), ch, font=f, fill=col); x += d.textlength(ch, font=f) + sp
    return w

# ---------------------------------------------------------------- lid texture (72 x 52 mm) with silver foil layer
TW, TH = 1440, 1040
_cache = {}
def lid_base():
    if "lid" in _cache: return _cache["lid"]
    im = Image.new("RGB", (TW, TH), NAVY); d = ImageDraw.Draw(im)
    # subtle vertical gradient
    for y in range(TH): d.line((0, y, TW, y), fill=mix((0x18, 0x27, 0x47), NAVY2, y / TH))
    cx, cy = TW / 2, TH * 0.40
    # guilloche rosette (thin lines)
    lay = Image.new("RGBA", (TW, TH), (0, 0, 0, 0)); ld = ImageDraw.Draw(lay)
    for ring in range(3):
        R0 = 230 + ring * 75; amp = 120 + ring * 40; k = 12 + ring * 2
        for ph in range(0, 360, 30):
            pts = []
            for i in range(721):
                th = i / 720 * 2 * math.pi
                r = R0 + amp * math.cos(k * th / 2 + math.radians(ph)) * 0.5
                pts.append((cx + r * math.cos(th) * 1.25, cy + r * math.sin(th) * 0.82))
            ld.line(pts, fill=GUIL + (110,), width=2)
    im.paste(lay, (0, 0), lay)
    d = ImageDraw.Draw(im)
    # red line + small caps
    d.line((cx - 140, TH * 0.745, cx + 140, TH * 0.745), fill=RED, width=5)
    spaced(d, cx, TH * 0.77, "PREMIUM RESEARCH PEPTIDES", F("TMedium", 34), (0xB4, 0xBC, 0xC8), 11)
    _cache["lid"] = im
    return im

def foil_mask():
    if "foil" in _cache: return _cache["foil"]
    m = Image.new("L", (TW, TH), 0); d = ImageDraw.Draw(m)
    cx, cy = TW / 2, TH * 0.40
    d.ellipse((cx - 190, cy - 125, cx + 190, cy + 125), outline=255, width=7)
    # H mark: two slanted bars
    for sx in (-1, 1):
        x = cx + sx * 78
        d.polygon([(x - 26, cy - 78), (x + 26, cy - 78), (x + 26 - 10, cy + 78), (x - 26 - 10, cy + 78)], fill=255)
    spaced(d, cx, TH * 0.585, "HELVERA", F("DSemiBold", 132), 255, 34)
    _cache["foil"] = m
    return m

def silver(w, h, phase):
    """brushed silver with a moving highlight band (phase 0..1)."""
    x = np.linspace(0, 1, w)[None, :]; y = np.linspace(0, 1, h)[:, None]
    base = 0.70 + 0.14 * np.sin((x * 3.0 + y * 1.4) * math.pi)
    band = np.exp(-((x * 0.8 + y * 0.5 - (phase * 2.2 - 0.5)) ** 2) / 0.006)
    v = np.clip(base + 0.32 * band, 0, 1)
    rgb = np.stack([v * 232, v * 236, v * 242], -1).astype(np.uint8)
    return Image.fromarray(rgb, "RGB")

def lid_texture(phase):
    im = lid_base().copy(); m = foil_mask()
    im.paste(silver(TW, TH, phase), (0, 0), m)
    d = ImageDraw.Draw(im); cx, cy = TW / 2, TH * 0.40
    d.rectangle((cx - 60, cy - 12, cx + 60, cy + 12), fill=RED)          # red crossbar of the H (print)
    return im

def side_texture(w, h, text):
    im = Image.new("RGB", (w, h), NAVY2); d = ImageDraw.Draw(im)
    if text: spaced(d, w / 2, h * 0.36, text, F("TMedium", int(h * 0.26)), (0xC4, 0xCA, 0xD2), int(h * 0.12))
    return im

# ---------------------------------------------------------------- perspective quad warp
def coeffs(dst, src):
    M = []; Bv = []
    for (x, y), (u, v) in zip(dst, src):
        M.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); Bv.append(u)
        M.append([0, 0, 0, x, y, 1, -v * x, -v * y]); Bv.append(v)
    return np.linalg.solve(np.array(M, float), np.array(Bv, float)).tolist()

def warp_onto(canvas, tex, quad, shade=1.0):
    xs = [p[0] for p in quad]; ys = [p[1] for p in quad]
    x0, y0, x1, y1 = int(min(xs)) - 2, int(min(ys)) - 2, int(max(xs)) + 3, int(max(ys)) + 3
    w, h = x1 - x0, y1 - y0
    if w <= 2 or h <= 2: return
    local = [(p[0] - x0, p[1] - y0) for p in quad]
    src = [(0, 0), (tex.width, 0), (tex.width, tex.height), (0, tex.height)]
    out = tex.transform((w, h), Image.PERSPECTIVE, coeffs(local, src), Image.BICUBIC)
    if shade != 1.0: out = Image.eval(out, lambda v: int(v * shade))
    m = Image.new("L", (w * 2, h * 2), 0); ImageDraw.Draw(m).polygon([(x * 2, y * 2) for x, y in local], fill=255)
    m = m.resize((w, h), Image.LANCZOS)
    canvas.paste(out, (x0, y0), m)

def project(p, yaw, pitch, cx, cy, scale, dist=420):
    x, y, z = p
    c, s = math.cos(yaw), math.sin(yaw); x, y = x * c - y * s, x * s + y * c
    cp, sp = math.cos(pitch), math.sin(pitch)
    yy = y * cp - z * sp; zz = y * sp + z * cp
    f = dist / (dist + yy)
    return (cx + x * scale * f, cy - zz * scale * f)

def draw_box(canvas, yaw, pitch, cx, cy, scale, phase, lift=0.0):
    """Closed box: lid 72x52x20 over base 68.5x49.5 (5 mm visible). Units mm, origin centre at z=0 base bottom."""
    L, Wd = 36, 26; bl, bw = 34.25, 24.75
    # shadow
    sh = Image.new("L", canvas.size, 0); sd = ImageDraw.Draw(sh)
    pts = [project((sx * L * 1.05, sy * Wd * 1.05, 0), yaw, pitch, cx, cy, scale) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    sd.polygon(pts, fill=150); sh = sh.filter(ImageFilter.GaussianBlur(40))
    canvas.paste(Image.new("RGB", canvas.size, (0, 0, 0)), (0, 0), sh.point(lambda v: int(v * 0.55)))
    faces = []
    def boxfaces(hx, hy, z0, z1, top_tex, front_tex, side_tex, shade_side):
        P = lambda x, y, z: project((x, y, z), yaw, pitch, cx, cy, scale)
        top = [P(-hx, hy, z1), P(hx, hy, z1), P(hx, -hy, z1), P(-hx, -hy, z1)]
        front = [P(-hx, -hy, z1), P(hx, -hy, z1), P(hx, -hy, z0), P(-hx, -hy, z0)]
        right = [P(hx, -hy, z1), P(hx, hy, z1), P(hx, hy, z0), P(hx, -hy, z0)]
        left = [P(-hx, hy, z1), P(-hx, -hy, z1), P(-hx, -hy, z0), P(-hx, hy, z0)]
        out = []
        side = right if math.sin(yaw) < 0 else left
        out.append((side, side_tex, shade_side)); out.append((front, front_tex, 0.86)); out.append((top, top_tex, 1.0))
        return out
    base_side = Image.new("RGB", (400, 60), (0xC9, 0xCE, 0xD3)); base_front = Image.new("RGB", (600, 60), (0xD8, 0xDC, 0xE0))
    for q, t, s in boxfaces(bl, bw, 0, 5, Image.new("RGB", (10, 10), (0x30, 0x30, 0x30)), base_front, base_side, 0.80):
        warp_onto(canvas, t, q, s)
    z0 = 5 + lift
    for q, t, s in boxfaces(L, Wd, z0, z0 + 20, lid_texture(phase), side_texture(1440, 400, "H E L V E R A"), side_texture(1040, 400, ""), 0.66):
        warp_onto(canvas, t, q, s)

# ---------------------------------------------------------------- vial
def vial(label_path, w, rot_mm=16.0, cap=(0x1B, 0x26, 0x3F)):
    """Vertical glass vial Ø16, label 45x20 wrapped (cylinder mapping). Returns RGBA, width w."""
    k = (label_path, w, rot_mm)
    if k in _cache: return _cache[k]
    r = w / 2; Hh = int(w * 2.55)
    im = Image.new("RGBA", (w, Hh), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    capH = int(w * 0.32); neckH = int(w * 0.16); bodyTop = capH + neckH; bodyH = Hh - bodyTop
    # glass body
    gl = Image.new("RGBA", (w, bodyH), (0, 0, 0, 0)); gd = ImageDraw.Draw(gl)
    gd.rounded_rectangle((0, 0, w - 1, bodyH - 1), radius=int(w * 0.14), fill=(214, 222, 230, 120), outline=(240, 244, 248, 200), width=3)
    im.alpha_composite(gl, (0, bodyTop))
    # powder cake
    d.rounded_rectangle((6, Hh - int(w * 0.34), w - 6, Hh - 8), radius=int(w * 0.08), fill=(246, 246, 243, 235))
    # neck + cap
    d.rectangle((int(w * 0.16), capH, int(w * 0.84), bodyTop + 4), fill=(200, 208, 216, 200))
    d.rounded_rectangle((int(w * 0.06), 0, int(w * 0.94), capH), radius=int(w * 0.08), fill=cap + (255,))
    d.rectangle((int(w * 0.06), int(capH * 0.66), int(w * 0.94), capH), fill=(0xB8, 0xBE, 0xC6, 255))
    # label (cylinder mapping)
    lab = Image.open(label_path).convert("RGB"); lw_mm, lh_mm = 45.0, 20.0
    labH = int(w * lh_mm / 16.0); ly = bodyTop + int(bodyH * 0.40) - labH // 2
    arr = np.array(lab); out = np.zeros((labH, w, 4), np.uint8)
    xs = (np.arange(w) + 0.5 - r) / r
    ang = np.arcsin(np.clip(xs, -0.999, 0.999))
    u_mm = rot_mm + ang * 8.0                      # arc length on Ø16 (radius 8 mm)
    valid = (u_mm >= 0) & (u_mm <= lw_mm)
    ui = np.clip((u_mm / lw_mm * (arr.shape[1] - 1)).astype(int), 0, arr.shape[1] - 1)
    vi = np.clip((np.arange(labH) / labH * (arr.shape[0] - 1)).astype(int), 0, arr.shape[0] - 1)
    shade = 0.62 + 0.38 * np.cos(ang) ** 0.6
    for j, uu in enumerate(ui):
        if not valid[j]: continue
        col = arr[vi, uu, :3].astype(float) * shade[j]
        out[:, j, :3] = np.clip(col, 0, 255); out[:, j, 3] = 255
    im.alpha_composite(Image.fromarray(out, "RGBA"), (0, ly))
    # glass highlights
    hl = Image.new("RGBA", (w, Hh), (0, 0, 0, 0)); hd = ImageDraw.Draw(hl)
    hd.rounded_rectangle((int(w * 0.18), bodyTop + 10, int(w * 0.27), Hh - 30), radius=8, fill=(255, 255, 255, 90))
    hd.rounded_rectangle((int(w * 0.78), bodyTop + 30, int(w * 0.82), Hh - 60), radius=6, fill=(255, 255, 255, 50))
    im.alpha_composite(hl)
    _cache[k] = im
    return im

LABELS = [("label_bpc.png", "BPC-157"), ("label_p2.png", "GHK-Cu"), ("label_p3.png", "Semaglutide"),
          ("label_p4.png", "HCG"), ("label_p5.png", "Tirzepatide"), ("label_p6.png", "NAD+")]

# ---------------------------------------------------------------- scenes  fn(W, H, t, T) -> Image
def bg_dark(W, H):
    im = Image.new("RGB", (W, H), INKBG); d = ImageDraw.Draw(im)
    for i in range(0, max(W, H), 6):
        k = max(0, 1 - i / (max(W, H) * 0.75))
        d.ellipse((W / 2 - i, H * 0.45 - i * 0.9, W / 2 + i, H * 0.45 + i * 0.9), outline=mix(INKBG, (0x1A, 0x26, 0x40), k * 0.9))
    return im

def headline(im, W, y, lines, k, col=WHITE, size=None, bg=INKBG, font="DLight"):
    d = ImageDraw.Draw(im); size = size or int(W * 0.068)
    for i, s in enumerate(lines):
        kk = ease((k - i * 0.25) / 0.75)
        if kk <= 0: continue
        d.text((W / 2, y + i * size * 1.22 + 26 * (1 - kk)), s, font=F(font, size), fill=mix(bg, col, kk), anchor="ma")

def sc_macro(W, H, t, T):
    """1 · makro: srebrni H na tamnoplavom, svjetlo prelazi."""
    if "padlid" not in _cache: _cache["padlid"] = None
    tex = lid_texture((t / T) * 0.9 + 0.05)
    pad = Image.new("RGB", (TW + 1200, TH + 1600), NAVY2); pad.paste(tex, (600, 800))
    cx, cy = TW / 2 + 600, TH * 0.40 + 800
    z = 2.1 - 0.7 * smooth(t / T)
    cw = TW / z; ch = cw * H / W
    crop = pad.crop((int(cx - cw / 2), int(cy - ch * 0.42), int(cx + cw / 2), int(cy + ch * 0.58))).resize((W, H), Image.BICUBIC)
    vign = Image.new("L", (W, H), 0); ImageDraw.Draw(vign).ellipse((-W * 0.25, -H * 0.05, W * 1.25, H * 0.95), fill=255)
    vign = vign.filter(ImageFilter.GaussianBlur(W * 0.14))
    out = Image.composite(crop, Image.new("RGB", (W, H), INKBG), vign)
    out = Image.blend(Image.new("RGB", (W, H), INKBG), out, ease(t / 0.9))
    headline(out, W, H * 0.83, ["Preciznost se vidi."], (t - 0.8) / 1.0, size=int(W * 0.075), font="DSemiBold", bg=INKBG)
    return out

def sc_lid(W, H, t, T):
    """2 · cijeli poklopac odozgo, sjaj prelazi preko folije."""
    out = bg_dark(W, H)
    tex = lid_texture(0.15 + 0.8 * smooth(t / T))
    s = W * 0.86 / TW * (1.0 + 0.04 * smooth(t / T)); tw, th = int(TW * s), int(TH * s)
    lid = tex.resize((tw, th), Image.BICUBIC)
    x, y = (W - tw) // 2, int(H * 0.43 - th / 2)
    sh = Image.new("L", (W, H), 0); ImageDraw.Draw(sh).rectangle((x + 20, y + 40, x + tw + 20, y + th + 50), fill=170)
    out.paste(Image.new("RGB", (W, H), (0, 0, 0)), (0, 0), sh.filter(ImageFilter.GaussianBlur(40)))
    out.paste(lid, (x, y))
    headline(out, W, y + th + int(H * 0.06), ["…i prije nego što", "otvoriš kutiju."], (t - 0.3) / 1.2, size=int(W * 0.064))
    return out

def sc_box3d(W, H, t, T):
    """3 · 3D kutija se polako okreće."""
    out = bg_dark(W, H)
    p = smooth(t / T)
    yaw = math.radians(-34 + 24 * p); pitch = math.radians(58 - 8 * p)
    draw_box(out, yaw, pitch, W / 2, H * (0.50 if H > W * 1.5 else 0.58), W * (0.0116 if H > W * 1.5 else 0.0096) * (1 + 0.05 * p), 0.2 + 0.7 * p)
    d = ImageDraw.Draw(out)
    k = ease((t - 0.6) / 0.8)
    spaced(d, W / 2, H * (0.14 if H > W * 1.5 else 0.07), "HELVERA", F("DSemiBold", W * 0.05), mix(INKBG, SILVER, k), int(W * 0.022))
    d.text((W / 2, H * (0.14 if H > W * 1.5 else 0.07) + W * 0.085), "Premium Research Peptides", font=F("TRegular", W * 0.032), fill=mix(INKBG, GREY, k), anchor="ma")
    return out

def sc_open(W, H, t, T):
    """4 · pogled odozgo: poklopac se podiže, crni umetak i bočica."""
    out = bg_dark(W, H); d = ImageDraw.Draw(out)
    s = W * 0.80 / 685; bw, bh = int(685 * s), int(495 * s)      # base 68.5 x 49.5
    x, y = (W - bw) // 2, int(H * 0.46 - bh / 2)
    sh = Image.new("L", (W, H), 0); ImageDraw.Draw(sh).rectangle((x + 10, y + 30, x + bw + 10, y + bh + 40), fill=180)
    out.paste(Image.new("RGB", (W, H), (0, 0, 0)), (0, 0), sh.filter(ImageFilter.GaussianBlur(36)))
    d.rectangle((x, y, x + bw, y + bh), fill=NAVY2); d.rectangle((x, y, x + bw, y + bh), outline=RED, width=3)
    m = int(bw * 0.035); d.rectangle((x + m, y + m, x + bw - m, y + bh - m), fill=(0x10, 0x10, 0x12))
    # slot + vial lying horizontally
    v = vial(os.path.join(A, LABELS[0][0]), int(bh * 0.40), rot_mm=17.5).rotate(90, expand=True, resample=Image.BICUBIC)
    vx, vy = x + (bw - v.width) // 2, y + (bh - v.height) // 2
    d.rounded_rectangle((vx - 12, vy - 10, vx + v.width + 12, vy + v.height + 10), radius=30, fill=(0x05, 0x05, 0x06))
    d.ellipse((x + bw / 2 - bh * 0.11, vy + v.height - 10, x + bw / 2 + bh * 0.11, vy + v.height + bh * 0.16), fill=(0x05, 0x05, 0x06))
    out.paste(v, (vx, vy), v)
    # lid sliding up and away (shows inside print)
    p = smooth((t - 0.5) / 1.6)
    if p < 1:
        lid = lid_texture(0.4).resize((int(bw * 1.05), int(bh * 1.05)), Image.BICUBIC)
        ly = int(y - bh * 0.025 - p * (bh + y + 200)); lx = int(x - bw * 0.025)
        shl = Image.new("L", (W, H), 0); ImageDraw.Draw(shl).rectangle((lx + 20, ly + 50, lx + lid.width + 20, ly + lid.height + 70), fill=int(200 * (1 - p)))
        out.paste(Image.new("RGB", (W, H), (0, 0, 0)), (0, 0), shl.filter(ImageFilter.GaussianBlur(40)))
        out.paste(lid, (lx, ly))
    headline(out, W, y + bh + int(H * 0.06), ["Jedna bočica.", "Jedno mjesto za nju."], (t - 1.6) / 1.2, size=int(W * 0.062))
    return out

def callout(im, x0, y0, x1, y1, text, k, side="r"):
    d = ImageDraw.Draw(im)
    if k <= 0: return
    xm = x0 + (x1 - x0) * min(1, k * 1.4)
    d.ellipse((x0 - 8, y0 - 8, x0 + 8, y0 + 8), fill=WHITE); d.line((x0, y0, xm, y1 if k > 0.7 else y0 + (y1 - y0) * k), fill=(0xB4, 0xBC, 0xC8), width=3)
    kk = ease((k - 0.5) / 0.5)
    if kk > 0:
        f = F("TMedium", int(im.width * 0.034))
        d.text((x1 + (14 if side == "r" else -14), y1), text, font=f, fill=mix(INKBG, WHITE, kk), anchor="lm" if side == "r" else "rm")

def sc_label(W, H, t, T):
    """5 · makro bočice + oznake."""
    out = bg_dark(W, H)
    vw = int(W * 0.30); v = vial(os.path.join(A, LABELS[0][0]), vw, rot_mm=17.5)
    sc = 1.0 + 0.08 * smooth(t / T); v2 = v.resize((int(v.width * sc), int(v.height * sc)), Image.BICUBIC)
    x, y = int(W * 0.24 - v2.width / 2), int(H * 0.47 - v2.height / 2)
    sh = Image.new("L", (W, H), 0); ImageDraw.Draw(sh).ellipse((x - 20, y + v2.height - 30, x + v2.width + 20, y + v2.height + 30), fill=200)
    out.paste(Image.new("RGB", (W, H), (0, 0, 0)), (0, 0), sh.filter(ImageFilter.GaussianBlur(22)))
    out.paste(v2, (x, y), v2)
    lab_y = y + int(v2.height * 0.63)
    items = [("LOT i rok na svakoj bočici", lab_y - v2.height * 0.08), ("Čuvanje na 2–8 °C", lab_y + v2.height * 0.02), ("Proizvedeno u Švicarskoj", y + v2.height * 0.08)]
    for i, (s, yy) in enumerate(items):
        callout(out, x + v2.width * 0.80, yy, W * 0.50, H * (0.34 + i * 0.12), s, (t - 0.4 - i * 0.6) / 0.9)
    return out

def sc_lineup(W, H, t, T):
    """6 · šest bočica, šest boja."""
    out = bg_dark(W, H); d = ImageDraw.Draw(out)
    n = 6; vw = int(W * 0.135); gap = int(W * 0.016); tot = n * vw + (n - 1) * gap; x0 = (W - tot) // 2
    yb = int(H * 0.60)
    for i, (lab, nm) in enumerate(LABELS):
        k = ease((t - i * 0.18) / 0.55)
        if k <= 0: continue
        v = vial(os.path.join(A, lab), vw, rot_mm=14.5)
        x = x0 + i * (vw + gap); y = int(yb - v.height + 60 * (1 - k))
        sh = Image.new("L", (W, H), 0); ImageDraw.Draw(sh).ellipse((x - 8, yb - 14, x + vw + 8, yb + 16), fill=int(190 * k))
        out.paste(Image.new("RGB", (W, H), (0, 0, 0)), (0, 0), sh.filter(ImageFilter.GaussianBlur(12)))
        va = v.copy(); va.putalpha(va.split()[3].point(lambda a: int(a * k)))
        out.paste(va, (x, y), va)
        # reflection
        rf = v.transpose(Image.FLIP_TOP_BOTTOM).crop((0, 0, v.width, int(v.height * 0.35)))
        ra = Image.linear_gradient("L").resize(rf.size).point(lambda a: int(a * 0.22 * k))
        ra = ImageChops.multiply(ra, rf.split()[3]); out.paste(rf.convert("RGB"), (x, yb + 6), ra)
    headline(out, W, H * 0.70, ["Šest molekula.", "Jedan standard."], (t - 1.8) / 1.0, size=int(W * 0.07), font="DSemiBold")
    return out

def sc_end(W, H, t, T):
    out = Image.new("RGB", (W, H), WHITE); d = ImageDraw.Draw(out); k = ease(t / 0.9)
    lg = Image.open(os.path.join(HV, "helvera_logo.png")).convert("RGBA"); lw = int(W * 0.62)
    lg = lg.resize((lw, int(lg.height * lw / lg.width)), Image.LANCZOS); lg.putalpha(lg.split()[3].point(lambda a: int(a * k)))
    out.paste(lg, ((W - lw) // 2, int(H * 0.40)), lg)
    kk = ease((t - 0.6) / 0.8)
    d.text((W / 2, H * 0.40 + lg.height + W * 0.07), "Proizvedeno u Švicarskoj.", font=F("TRegular", W * 0.042), fill=mix(WHITE, (0x4B, 0x58, 0x69), kk), anchor="ma")
    spaced(d, W / 2, H * 0.40 + lg.height + W * 0.15, "PREMIUM RESEARCH PEPTIDES", F("TMedium", W * 0.026), mix(WHITE, GREY, kk), int(W * 0.01))
    return out

SCENES = [(sc_macro, 3.2), (sc_lid, 3.6), (sc_box3d, 4.2), (sc_open, 4.2), (sc_label, 3.8), (sc_lineup, 4.2), (sc_end, 3.0)]

def music(total, path, sr=48000):
    n = int(total * sr); t = np.arange(n) / sr; out = np.zeros(n, np.float32)
    chords = [(146.83, 220.0, 293.66), (130.81, 196.0, 261.63), (110.0, 164.81, 220.0), (123.47, 185.0, 246.94)]
    bar = 3.6
    for i in range(int(total / bar) + 1):
        a = int(i * bar * sr); b = min(n, int((i + 1) * bar * sr) + int(0.9 * sr))
        if a >= n: break
        tt = t[a:b] - i * bar; env = np.clip(tt / 1.4, 0, 1) * np.clip((bar + 0.9 - tt) / 1.4, 0, 1)
        for fq in chords[i % 4]:
            out[a:b] += (0.09 * np.sin(2 * np.pi * fq * tt) + 0.04 * np.sin(2 * np.pi * fq * 2.001 * tt)) * env
        for j, fq in enumerate(chords[i % 4]):
            s0 = a + int((0.2 + j * 0.9) * sr)
            if s0 >= n: break
            m = min(n - s0, int(2.2 * sr)); pt = np.arange(m) / sr
            out[s0:s0 + m] += 0.08 * np.sin(2 * np.pi * fq * 4 * pt) * np.exp(-pt * 2.2)
    # soft "shimmer" at scene changes
    tc = 0.0
    for _, dur in SCENES[:-1]:
        tc += dur; s0 = int((tc - 0.25) * sr)
        if 0 <= s0 < n:
            m = min(n - s0, int(1.2 * sr)); pt = np.arange(m) / sr
            out[s0:s0 + m] += 0.05 * np.random.default_rng(int(tc * 10)).standard_normal(m) * np.exp(-pt * 4) * np.sin(np.pi * np.clip(pt / 0.3, 0, 1))
    fade = np.clip(t / 1.2, 0, 1) * np.clip((total - t) / 2.0, 0, 1)
    out = np.tanh(out * 1.5) * 0.6 * fade
    st = np.stack([out, np.roll(out, 300)], 1)
    w = wave.open(path, "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((st * 32767).astype(np.int16).tobytes()); w.close()

def render_video():
    W, H = 1080, 1920; os.makedirs(B, exist_ok=True); os.makedirs(O, exist_ok=True)
    total = sum(d for _, d in SCENES); XF = 0.45
    ff = subprocess.Popen(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
                           "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p", os.path.join(B, "video_only.mp4")], stdin=subprocess.PIPE)
    starts = []; acc = 0.0
    for fn, d in SCENES: starts.append((acc, fn, d)); acc += d
    for fi in range(int(round(total * FPS))):
        t = fi / FPS
        i = max(j for j, (a, _, _) in enumerate(starts) if t >= a)
        a, fn, d = starts[i]; frame = fn(W, H, t - a, d)
        if i + 1 < len(starts) and t > a + d - XF:
            a2, fn2, d2 = starts[i + 1]; nxt = fn2(W, H, 0.0, d2)
            frame = Image.blend(frame, nxt, smooth((t - (a + d - XF)) / XF))
        ff.stdin.write(frame.tobytes())
    ff.stdin.close(); ff.wait()
    music(total, os.path.join(B, "music.wav"))
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", os.path.join(B, "video_only.mp4"), "-i", os.path.join(B, "music.wav"),
                    "-af", "loudnorm=I=-16:TP=-1.5", "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "19", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", os.path.join(O, "HELVERA_B12_PRECIZNOST_SE_VIDI_reels.mp4")], check=True)
    print("video", round(total, 1), "s")

def render_carousel():
    W, H = 1080, 1350; os.makedirs(O, exist_ok=True)
    plan = [(sc_macro, 2.6, 3.2), (sc_box3d, 3.4, 4.2), (sc_open, 3.6, 4.2), (sc_label, 3.6, 3.8), (sc_lineup, 3.9, 4.2), (sc_end, 2.5, 3.0)]
    for i, (fn, t, T) in enumerate(plan, 1):
        fn(W, H, t, T).save(os.path.join(O, f"HELVERA_B12_karusel_{i}.jpg"), quality=94)
    print("carousel", len(plan))

if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "video"
    if mode == "preview":
        S = Image.new("RGB", (7 * 270, 480))
        for i, (fn, d) in enumerate(SCENES): S.paste(fn(1080, 1920, d * 0.85, d).resize((270, 480)), (i * 270, 0))
        S.save(sys.argv[2])
    elif mode == "carousel": render_carousel()
    else: render_video()
