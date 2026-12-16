"""Rebuild img/, font/, video/ and data.js from the game repo.

Usage: python tools/build_assets.py <game repo> <folder with AlegreyaSans ttf> [scenes|cast|fonts|video ...]
Needs Pillow, fonttools, brotli and ffmpeg on PATH.
"""
import csv, json, re, subprocess, sys
from pathlib import Path
from PIL import Image, ImageChops, ImageFilter

GAME, FONTS = Path(sys.argv[1]), Path(sys.argv[2])
SITE = Path(__file__).resolve().parent.parent
UI = GAME / "SourceArt/UI"
CELL = 320          # idle strip cell, shown at 280 px
FRAMES = 18


def webp(im, out, q=82):
    out = SITE / out
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, "WEBP", quality=q, method=6)


def scenes():
    for name in ("hero_duong_gian", "scene_that_trung", "scene_buu_dien", "scene_co_trach", "scene_quy_ho"):
        webp(Image.open(UI / f"Loading/{name}/{name}.png").convert("RGB"), f"img/scene/{name}.webp", 84)
    webp(Image.open(UI / "Intro/ui/s_plate.png").convert("RGB"), "img/scene/red_moon.webp", 80)
    logo = Image.open(UI / "Intro/ui/logo.png").convert("RGBA")
    logo = logo.crop(logo.getbbox())
    webp(logo.resize((1000, round(1000 * logo.height / logo.width)), Image.LANCZOS), "img/logo.webp", 88)
    icon = Image.open(UI / "AppIcon/ui/app_icon.png").convert("RGBA").resize((192, 192), Image.LANCZOS)
    icon.save(SITE / "img/icon.png")
    # paper texture: the clean cream corner of the hero art, flattened and mirrored so it tiles
    art = Image.open(UI / "Loading/hero_duong_gian/hero_duong_gian.png").convert("RGB")
    p = art.crop((1150, 790, 1470, 930))
    wide = Image.new("RGB", (p.width + 80, p.height + 80), p.resize((1, 1), Image.BOX).getpixel((0, 0)))
    wide.paste(art.crop((1110, 750, 1510, 940)), (0, 0))
    blur = wide.filter(ImageFilter.GaussianBlur(9)).crop((40, 40, 40 + p.width, 40 + p.height))   # drop blotches: they show as stripes once tiled
    mean = p.resize((1, 1), Image.BOX).getpixel((0, 0))
    p = ImageChops.add(ImageChops.subtract(p, blur, offset=128), Image.new("RGB", p.size, mean), offset=-128)
    w, h = p.size
    tile = Image.new("RGB", (w * 2, h * 2))
    for x, a in ((0, p), (w, p.transpose(Image.FLIP_LEFT_RIGHT))):
        tile.paste(a, (x, 0))
        tile.paste(a.transpose(Image.FLIP_TOP_BOTTOM), (x, h))
    webp(tile, "img/paper.webp", 70)
    print("paper #%02x%02x%02x" % mean)
    edge(art)


def edge(art):
    """Alpha mask of the hero art's own ink bleed: solid on top, ragged at the bottom. Used for every ink/paper seam."""
    g = art.crop((760, 672, 1672, 762)).convert("L").filter(ImageFilter.GaussianBlur(.8))
    w, h = g.size
    px = g.load()
    out = Image.new("L", (w, h))
    for x in range(w):
        for y in range(h):
            ink = min(1, max(0, (196 - px[x, y]) / 90))
            ramp = max(0, 1 - y / 34)              # the top rows are always solid
            out.putpixel((x, y), round(255 * max(ink, min(1, ramp * 2))))
    im = Image.new("RGBA", (w, h), "black")
    im.putalpha(out)
    webp(im, "img/edge.webp", 90)
    webp(im.transpose(Image.FLIP_TOP_BOTTOM), "img/edge_top.webp", 90)


def portrait(hero):
    """Divide out the sheet colour so the ink multiplies onto the page paper without a square edge."""
    im = Image.open(UI / f"Portraits/{hero}.png").convert("RGB")
    w, h = im.size
    edge = sorted((im.getpixel((x, y)) for x in range(0, w, 8) for y in range(0, h // 2, 8)), key=sum)
    bg = edge[int(len(edge) * .80)]
    bands = [b.point([min(255, round(v * 262 / c)) for v in range(256)]) for b, c in zip(im.split(), bg)]
    im = Image.merge("RGB", bands)
    fade = Image.new("L", im.size, 0)
    fade.paste(255, (26, 26, w - 26, h - 26))
    fade = fade.filter(ImageFilter.GaussianBlur(13))
    webp(Image.composite(im, Image.new("RGB", im.size, "white"), fade), f"img/hero/{hero}.webp", 80)


def frames(hero, clip="idle"):
    d = GAME / f"SourceArt/Characters/{hero}/{clip}"
    if (d / "sheet.png").exists():
        a = json.loads((d / "atlas.json").read_text("utf-8"))
        s = Image.open(d / "sheet.png").convert("RGBA")
        cw, ch = s.width // a["columns"], s.height // a["rows"]
        fs = [s.crop((i % a["columns"] * cw, i // a["columns"] * ch, (i % a["columns"] + 1) * cw, (i // a["columns"] + 1) * ch))
              for i in range(a["frameCount"])]
    else:
        fs = [Image.open(f).convert("RGBA") for f in sorted(d.glob("[0-9]*.png"))]
    return [fs[round(i * len(fs) / FRAMES) % len(fs)] for i in range(FRAMES)]


def strip(hero, clip="idle"):
    fs = frames(hero, clip)
    box = fs[0].getbbox()
    for f in fs:
        b = f.getbbox()
        box = (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    side = max(box[2] - box[0], box[3] - box[1])
    x = (box[0] + box[2] - side) // 2          # centred, feet on the bottom edge
    out = Image.new("RGBA", (CELL * FRAMES, CELL))
    for i, f in enumerate(fs):
        out.paste(f.crop((x, box[3] - side, x + side, box[3])).resize((CELL, CELL), Image.LANCZOS), (i * CELL, 0))
    webp(out, f"img/{clip}/{hero}.webp", 78)


def cast():
    cpp = (GAME / "Source/TbptCombat/Private/Views/TbptUiText.cpp").read_text("utf-8")
    words = re.findall(r'\{TEXT\("([^"]+)"\), TEXT\("(role_\w+)"\)\}', cpp)
    with open(GAME / "Content/UI/StringTables/ST_UiText.csv", encoding="utf-8-sig") as f:
        text = {r[0]: r[1] for r in csv.reader(f) if len(r) > 1}
    heroes = json.loads((GAME / "Content/Data/kit.json").read_text("utf-8-sig"))["heroes"]
    out = []
    for hid, h in heroes.items():
        role = h["role"]
        for en, key in words:
            role = role.replace(en, text[key])
        out.append({"id": hid, "name": h["name"], "rarity": h["rarity"], "role": role.split(" / "),
                    "skills": [[s["name"], s["short"]] for s in h["skills"].values()]})
        portrait(hid)
        strip(hid)
    out.sort(key=lambda h: ("UR", "SSR", "SR", "R").index(h["rarity"]))
    assert len(out) == 21 and all(h["name"] and h["skills"] for h in out)
    strip("duong_gian", "run")
    story = json.loads((GAME / "Content/Data/meta/story.json").read_text("utf-8-sig"))["modes"][0]["chapters"]
    chapters = [c["name"].split(" · ", 1)[1] for c in story]
    assert len(chapters) == 36 and sum(len(c["stages"]) for c in story) == 365   # the page states both numbers
    (SITE / "data.js").write_text(f"const CAST = {json.dumps(out, ensure_ascii=False, indent=1)};\n"
                                  f"const CHAPTERS = {json.dumps(chapters, ensure_ascii=False)};\n", "utf-8")


def fonts():
    uni = "U+0020-007E,U+00A0-00FF,U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0309,U+0323,U+1EA0-1EF9,U+2013-2014,U+2018-201D,U+2026,U+20AB,U+00B7"
    jobs = {GAME / "SourceArt/Fonts/Grenze-VF.ttf": "grenze"}
    jobs |= {FONTS / f"AlegreyaSans-{w}.ttf": f"alegreya-sans-{w.lower()}" for w in ("Regular", "Bold")}
    for src, name in jobs.items():
        subprocess.run([sys.executable, "-m", "fontTools.subset", str(src), f"--unicodes={uni}", "--flavor=woff2",
                        "--layout-features=*", f"--output-file={SITE / 'font' / name}.woff2"], check=True)


def video():
    src = GAME / "Saved/Showcase/TBPT_Gameplay_Trailer_60s_1080p60.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-vf", "scale=1280:-2,fps=30", "-c:v", "libx264", "-preset",
                    "slow", "-crf", "25", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart",
                    str(SITE / "video/trailer.mp4")], check=True)
    webp(Image.open(GAME / "Docs/Screenshots/i888/after_painting_10s.jpg").convert("RGB"), "video/poster.webp", 80)


if __name__ == "__main__":
    steps = {f.__name__: f for f in (scenes, cast, fonts, video)}
    for name in sys.argv[3:] or steps:
        steps[name]()
