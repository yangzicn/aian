#!/usr/bin/env python3
"""生成埃安车控 App 图标与 PWA 图标（1024 / 512 / 192 / 180 / 32）。

设计：深色渐变底 + 极光青 "A" 单色标 + 光晕与轨道环 + 右上角信号点。
无需外部素材，运行：python tools/make-icons.py
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "web" / "assets"
IOS_ICON = ROOT / "ios" / "AionControl" / "Assets.xcassets" / "AppIcon.appiconset" / "AppIcon-1024.png"
SIZE = 1024


def lerp_color(stops, t):
    """stops: [(pos, (r,g,b)), ...], t in [0,1]"""
    for i in range(len(stops) - 1):
        p0, c0 = stops[i]
        p1, c1 = stops[i + 1]
        if p0 <= t <= p1:
            k = (t - p0) / max(1e-6, p1 - p0)
            return tuple(int(round(c0[j] + (c1[j] - c0[j]) * k)) for j in range(3))
    return stops[-1][1]


def make_icon():
    # 1) 背景：斜向深色渐变
    yy, xx = np.mgrid[0:SIZE, 0:SIZE].astype(np.float32)
    t = np.clip((xx * 0.38 + yy * 0.62) / SIZE, 0, 1)
    stops = [(0.0, (13, 40, 42)), (0.45, (8, 24, 28)), (0.78, (5, 13, 17)), (1.0, (3, 6, 9))]
    bg = np.zeros((SIZE, SIZE, 3), dtype=np.float32)
    for i in range(len(stops) - 1):
        p0, c0 = stops[i]
        p1, c1 = stops[i + 1]
        m = (t >= p0) & (t <= p1)
        k = np.clip((t - p0) / max(1e-6, p1 - p0), 0, 1)
        for j in range(3):
            bg[..., j] = np.where(m, c0[j] + (c1[j] - c0[j]) * k, bg[..., j])
    base = Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8), "RGB").convert("RGBA")

    # 2) 光晕
    glow = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((150, 30, 880, 760), fill=(26, 150, 132, 150))
    glow = glow.filter(ImageFilter.GaussianBlur(150))
    base = Image.alpha_composite(base, glow)

    glow2 = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    gd2 = ImageDraw.Draw(glow2)
    gd2.ellipse((560, 560, 1100, 1100), fill=(28, 54, 120, 110))
    glow2 = glow2.filter(ImageFilter.GaussianBlur(160))
    base = Image.alpha_composite(base, glow2)

    # 3) 轨道环
    rings = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rings)
    rd.ellipse((60, 60, 964, 964), outline=(69, 243, 206, 30), width=3)
    rd.ellipse((6, 6, 1018, 1018), outline=(69, 243, 206, 13), width=2)
    # 信号弧：右上角
    for radius, alpha, width in ((96, 96, 8), (150, 70, 7), (204, 48, 6)):
        rd.arc((748 - radius, 300 - radius, 748 + radius, 300 + radius), start=-78, end=18, fill=(120, 255, 232, alpha), width=width)
    base = Image.alpha_composite(base, rings)

    # 4) A 字标遮罩
    mask = Image.new("L", (SIZE, SIZE), 0)
    md = ImageDraw.Draw(mask)
    stroke = 84
    leg_l = ((322, 742), (512, 268))
    leg_r = ((512, 268), (702, 742))
    bar = ((404, 594), (620, 594))
    for a, b in (leg_l, leg_r, bar):
        md.line([a, b], fill=255, width=stroke)
    for pt in ((322, 742), (512, 268), (702, 742), (404, 594), (620, 594)):
        r = stroke // 2
        md.ellipse((pt[0] - r, pt[1] - r, pt[0] + r, pt[1] + r), fill=255)

    mask_blur = mask.filter(ImageFilter.GaussianBlur(26))

    # 5) A 的渐变填充
    col = np.zeros((SIZE, SIZE, 3), dtype=np.float32)
    tt = np.clip((yy * 0.86 + xx * 0.14) / SIZE, 0, 1)
    astops = [(0.18, (228, 255, 250)), (0.42, (139, 255, 233)), (0.68, (69, 243, 206)), (1.0, (20, 170, 150))]
    for i in range(len(astops) - 1):
        p0, c0 = astops[i]
        p1, c1 = astops[i + 1]
        m = (tt >= p0) & (tt <= p1)
        k = np.clip((tt - p0) / max(1e-6, p1 - p0), 0, 1)
        for j in range(3):
            col[..., j] = np.where(m, c0[j] + (c1[j] - c0[j]) * k, col[..., j])
    fill = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8), "RGB").convert("RGBA")
    fill.putalpha(mask)

    # 光晕层
    halo = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    halo_col = Image.new("RGBA", (SIZE, SIZE), (69, 243, 206, 0))
    halo_col.putalpha(mask_blur.point(lambda v: int(v * 0.62)))
    halo = Image.alpha_composite(halo, halo_col)
    base = Image.alpha_composite(base, halo)
    base = Image.alpha_composite(base, fill)

    # 6) 顶部高光 + 信号点
    deco = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    dd = ImageDraw.Draw(deco)
    # 顶点处一笔高光
    dd.line((498, 282, 526, 282), fill=(255, 255, 255, 175), width=10)
    # 右上信号点
    dd.ellipse((700, 244, 744, 288), fill=(215, 255, 247, 255))
    dd.ellipse((686, 230, 756, 300), outline=(120, 255, 232, 70), width=3)
    deco = deco.filter(ImageFilter.GaussianBlur(0.6))
    base = Image.alpha_composite(base, deco)

    # 7) 轻微暗角
    vignette = Image.new("L", (SIZE, SIZE), 0)
    vd = ImageDraw.Draw(vignette)
    vd.ellipse((-260, -260, SIZE + 260, SIZE + 260), fill=255)
    vignette = vignette.filter(ImageFilter.GaussianBlur(120))
    dark = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 120))
    dark.putalpha(Image.eval(vignette, lambda v: int((255 - v) * 0.46)))
    base = Image.alpha_composite(base, dark)

    return base.convert("RGB")


def save_all(icon):
    ASSETS.mkdir(parents=True, exist_ok=True)
    IOS_ICON.parent.mkdir(parents=True, exist_ok=True)
    icon.save(ASSETS / "app-icon-1024.png", "PNG", optimize=True)
    icon.save(IOS_ICON, "PNG", optimize=True)
    for name, size in (("icon-512.png", 512), ("icon-192.png", 192), ("apple-touch-icon.png", 180), ("favicon-32.png", 32)):
        icon.resize((size, size), Image.LANCZOS).save(ASSETS / name, "PNG", optimize=True)
    print("icons written to", ASSETS)


if __name__ == "__main__":
    save_all(make_icon())
