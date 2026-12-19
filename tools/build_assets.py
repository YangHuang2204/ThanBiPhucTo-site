"""Rebuild img/, font/, video/ and data.js from the game repo.

Usage: python tools/build_assets.py <game repo> <folder with AlegreyaSans ttf> [scenes|world|cast|fonts|video ...]
Needs Pillow, fonttools, brotli and ffmpeg on PATH.
"""
import csv, json, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image, ImageChops, ImageFilter

GAME, FONTS = Path(sys.argv[1]), Path(sys.argv[2])
SITE = Path(__file__).resolve().parent.parent
UI = GAME / "SourceArt/UI"
CELL, ACTION = 320, 256   # strip cells: idle clips, skill clips
FRAMES = 18
# skill slot -> clip folder, and the ink flipbook that belongs to the skill when it is not named <prefix>_<Slot>
CLIP = {"basic": "attack", "ability1": "ability1", "ability2": "ability2", "ultimate": "ultimate"}
VFX = {
    "DG": ("Slash", "Shade", "BigSlash", "QuiVuc"), "DT": ("Impact", "Shade", "Sweep", "Stasis"),
    "DC": ("Attack", "Ability1", "Ability2", "Ult_ShadowDouble"), "LTH": ("Basic_Soil", "A1_SoilSurge", "A2_Burial", "Ult_DarkGraveyard"),
    "TBH": ("Attack", "Ability1", "Ability2", "Ult_HerbCloud"), "MTD": ("TimeCrack", "Lockdown", "A2_Crack", "AgesRepeat"),
    "PT": ("MudClaw", "A1_MudPool", None, "Ult_MudField"), "DTH": ("MaskWave", "A1_SoundRibbon", None, "Ult_TearFlood"),
    "NL": ("UltHit", None, None, "BloodSpike"), "VTC": ("BuckshotBloom", None, None, "UltHit"), "CCH": ("InfantClaw", None, None, "BellyBurst"),
    "QS": ("ColdStrike", "GhostSuppression"), "QD": ("PoisonClaw", "BlackMist"), "TVC": ("DauChanDen", "TuongVongHon"), "TN": ("ClawRake", "CorpseGrip"),
    "HAQ": ("ShadowBlade", "TendonCut"), "KPQ": ("WailClaw", "FuneralDirge"), "QHN": ("HollowCall", "RollCall"), "NTQ": ("CorpseJet", "DrownPool"),
    "HVTB": ("GoldenBullet", "GhostFireRound"), "NQGTS": ("GhostArmPunch", "ShockPush"), "THTC": ("BoneStaff", "BurialShroud"),
}
MAPS = {"school": "ch1", "village": "ch2", "hotel": "ch3", "hungry": "ch4", "bus": "ch5", "oldmansion": "ch6"}   # story.json location -> map_<x>.png


def webp(im, out, q=82):
    out = SITE / out
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, "WEBP", quality=q, method=4)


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


def frames(d):
    if (d / "sheet.png").exists():
        a = json.loads((d / "atlas.json").read_text("utf-8"))
        s = Image.open(d / "sheet.png").convert("RGBA")
        cw, ch = s.width // a["columns"], s.height // a["rows"]
        fs = [s.crop((i % a["columns"] * cw, i // a["columns"] * ch, (i % a["columns"] + 1) * cw, (i // a["columns"] + 1) * ch))
              for i in range(a["frameCount"])]
        dur = a.get("duration") or len(fs) / a["fps"]
    else:
        fs = [Image.open(f).convert("RGBA") for f in sorted(d.glob("[0-9]*.png"))]
        dur = 1.5
    return [fs[round(i * len(fs) / FRAMES) % len(fs)] for i in range(FRAMES)], dur


BASE = {(c["hero"], c["clip"]): c["baseline"] for c in json.loads((GAME / "Content/Data/clip_table.json").read_text("utf-8-sig"))["clips"]
        if c.get("kind") == "model" and "baseline" in c}


def strip(unit, clip="idle", cell=CELL, kind="Characters"):
    """One row of 18 cropped frames. Returns [side, centre x, drop below the feet, seconds], the first three in units of 512 source pixels,
    so the page can swap clips without the character jumping or changing size."""
    fs, dur = frames(GAME / f"SourceArt/{kind}/{unit}/{clip}")
    boxes = [f.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox() or (256, 256, 257, 257) for f in fs]
    box = [f(b[i] for b in boxes) for i, f in enumerate((min, min, max, max))]
    side = max(box[2] - box[0], box[3] - box[1])
    x = (box[0] + box[2] - side) // 2          # centred, feet on the bottom edge
    out = Image.new("RGBA", (cell * FRAMES, cell))
    for i, f in enumerate(fs):
        out.paste(f.crop((x, box[3] - side, x + side, box[3])).resize((cell, cell), Image.LANCZOS), (i * cell, 0))
    webp(out, f"img/{clip}/{unit}.webp", 78 if cell == CELL else 72)
    # wide canvases grow around the same centre; clip_table knows the pixel row of the feet
    return [round(side / 512, 3), round((x + side / 2 - fs[0].width / 2) / 512, 3), round((box[3] - (BASE.get((unit, clip), 442) if kind == "Characters" else 442)) / 512, 3), round(dur, 2)]


def flipbook(prefix, slot):
    name = VFX.get(prefix, ("Attack", "Ability1", "Ability2", "Ultimate"))[list(CLIP).index(slot)]
    im = Image.open(GAME / f"SourceArt/VFX/Textures/T_VFX_{prefix}_{name}_Ink.png").convert("RGBA")
    assert im.width == im.height, name          # 4x4 sheets only
    webp(im.resize((1024, 1024), Image.LANCZOS), f"img/vfx/{prefix}_{name}.webp", 72)
    return f"{prefix}_{name}"


GHOSTS = ("quy_sai", "quy_doi", "trang_vien_chu", "hac_anh_quy", "khoc_phan_quy", "nich_thi_quy", "quy_ham_nhan", "thi_no",
          "ngu_quy_gia_tap_su", "ho_ve_tong_bo", "thu_ha_tieu_cuong")


def ghost(e):
    d = json.loads((GAME / f"Content/Data/Defs/enemy/{e}.json").read_text("utf-8-sig"))
    k = d["kit"]["skills"]
    return {"id": e, "name": d["kit"]["name"], "rarity": d["kit"]["rarity"], "range": d["kit"]["range"],
            "skills": [[k[s]["name"], "", s if s != "basic" else "attack", flipbook(d["vfxPrefix"], s), int(k[s]["tag"] != "shield")] for s in ("basic", "ability1")],
            "clips": {c: strip(e, c, ACTION if c != "idle" else CELL, "Enemies") for c in ("idle", "attack", "ability1", "hit")}}


def world():
    adv, stage, street = UI / "Adventure", GAME / "SourceArt/Stages", UI / "Lobby/street"
    for f in sorted(adv.glob("map_*.png")):
        if f.stem != "map_frame":
            webp(Image.open(f).convert("RGB").resize((1200, 800), Image.LANCZOS), f"img/map/{f.stem[4:]}.webp", 74)
    for i, f in enumerate(sorted((UI / "Story/scenes").glob("arc01_s*.png")), 1):
        webp(Image.open(f).convert("RGB"), f"img/night/{i}.webp", 80)
    webp(Image.open(UI / "Loading/hero_duong_tien/hero_duong_tien.png").convert("RGB"), "img/scene/hero_duong_tien.webp", 84)
    for out, f in {"school": "arena_ch1_school_2400x1080", "village": "arena_ch2_village_2400x1080", "temple": "arena_pvp_temple_2400x1080"}.items():
        webp(Image.open(stage / f"{f}.png").convert("RGB").resize((1920, 864), Image.LANCZOS), f"img/arena/{out}.webp", 78)
    layout = json.loads((street / "street_layout.json").read_text("utf-8"))
    webp(Image.open(street / "street_bg.png").convert("RGB"), "img/street/bg.webp", 78)
    webp(Image.open(street / "street_clouds.png").convert("RGBA").resize((1620, 540), Image.LANCZOS), "img/street/clouds.webp", 70)
    for side in "lr":
        im = Image.open(street / f"fg_branch_{side}.png").convert("RGBA")
        webp(im.resize((im.width // 2, im.height // 2), Image.LANCZOS), f"img/street/branch_{side}.webp", 78)
    zones = {}
    for z in next(v for v in layout.values() if isinstance(v, list) and isinstance(v[0], dict)):
        webp(Image.open(street / f"{z['tex']}.png").convert("RGBA"), f"img/street/{z['zone']}.webp", 86)
        zones[z["zone"]] = z["rect"]
    sheet = Image.open(UI / "Relic/icons/relic_icons.png").convert("RGB")
    for i in range(6):                          # magenta key: alpha from how far green sits under red and blue
        im = sheet.crop((i % 3 * 512, i // 3 * 512, (i % 3 + 1) * 512, (i // 3 + 1) * 512)).resize((256, 256), Image.LANCZOS)
        r, g, b = im.split()
        key = ImageChops.subtract(ImageChops.darker(r, b), g)
        cap = ImageChops.add(g, Image.new("L", g.size, 34))
        im = Image.merge("RGBA", (ImageChops.darker(r, ImageChops.lighter(cap, ImageChops.subtract(r, b))), g, ImageChops.darker(b, cap), key.point(lambda v: 255 - min(255, max(0, v - 40) * 2))))
        webp(im, f"img/relic/{i}.webp", 84)
    for name, w in (("fog", 1024), ("embers", 384), ("ash", 384)):
        im = Image.open(stage / f"props/{name}.png").convert("RGBA")
        webp(im.resize((w, round(w * im.height / im.width)), Image.LANCZOS), f"img/prop/{name}.webp", 78)
    webp(Image.open(stage / "unit_shadow.png").convert("RGBA").resize((256, 128), Image.LANCZOS), "img/prop/shadow.webp", 70)
    webp(Image.open(stage / "oldhouse/scene.png").convert("RGB"), "img/arena/oldhouse.webp", 78)
    bleed()
    (SITE / "img/street/zones.json").write_text(json.dumps(zones), "utf-8")


def bleed():
    """24-frame alpha mask of ink soaking outwards from the middle. The grain is the game's own glow brush and fog."""
    W, H, N = 320, 180, 24
    glow = Image.open(GAME / "SourceArt/Stages/props/glow.png").convert("RGBA").getchannel("A").resize((W * 5 // 4, H * 2), Image.LANCZOS)
    fog = Image.open(GAME / "SourceArt/Stages/props/fog.png").convert("RGBA").getchannel("A").crop((0, 60, 1024, 400)).resize((W, H), Image.LANCZOS)
    g, f = glow.load(), fog.load()
    order = sorted(((((x / W - .5) ** 2 * 1.5 + (y / H - .5) ** 2) ** .5
                     - g[x + W // 8, y + H // 2] / 255 * .22 - f[x, y] / 255 * .3 + f[(x * 3 + 70) % W, (y * 3 + 40) % H] / 255 * .16), x, y)
                   for x in range(W) for y in range(H))
    rank = Image.new("F", (W, H))
    for i, (_, x, y) in enumerate(order):
        rank.putpixel((x, y), i / (W * H))
    r = rank.load()
    out = Image.new("L", (W * N, H))
    for n in range(N):
        t = n / (N - 1) * 1.12
        cell = Image.new("L", (W, H))
        cell.putdata([max(0, min(255, round((t - r[x, y]) / .08 * 255))) for y in range(H) for x in range(W)])
        out.paste(cell.filter(ImageFilter.GaussianBlur(.7)) if 0 < n < N - 1 else Image.new("L", (W, H), 255 if n else 0), (n * W, 0))
    im = Image.new("RGBA", out.size, "black")
    im.putalpha(out)
    webp(im, "img/bleed.webp", 60)


def hero(item):
    hid, h = item
    prefix = json.loads((GAME / f"Content/Data/Defs/hero/{hid}.json").read_text("utf-8-sig"))["vfxPrefix"]
    portrait(hid)
    slots = [s for s in CLIP if s in h["skills"]]
    return {"id": hid, "name": h["name"], "rarity": h["rarity"], "role": h["role"].split(" / "), "range": h["range"],
            "skills": [[h["skills"][s]["name"], h["skills"][s]["short"], CLIP[s], flipbook(prefix, s), int(h["skills"][s]["tag"] != "support")] for s in slots],
            "clips": {"idle": strip(hid)} | {CLIP[s]: strip(hid, CLIP[s], ACTION) for s in slots}}


def cast():
    cpp = (GAME / "Source/TbptCombat/Private/Views/TbptUiText.cpp").read_text("utf-8")
    words = re.findall(r'\{TEXT\("([^"]+)"\), TEXT\("(role_\w+)"\)\}', cpp)
    with open(GAME / "Content/UI/StringTables/ST_UiText.csv", encoding="utf-8-sig") as f:
        text = {r[0]: r[1] for r in csv.reader(f) if len(r) > 1}
    heroes = json.loads((GAME / "Content/Data/kit.json").read_text("utf-8-sig"))["heroes"]
    for h in heroes.values():
        for en, key in words:
            h["role"] = h["role"].replace(en, text[key])
    with ProcessPoolExecutor(6) as pool:
        out = list(pool.map(hero, heroes.items()))
        ghosts = list(pool.map(ghost, GHOSTS))
    out.sort(key=lambda h: ("UR", "SSR", "SR", "R").index(h["rarity"]))
    assert len(out) == 21 and all(h["name"] and h["skills"] for h in out)
    strip("duong_gian", "run")
    story = json.loads((GAME / "Content/Data/meta/story.json").read_text("utf-8-sig"))["modes"][0]["chapters"]
    chapters = [[c["name"].split(" · ", 1)[1], MAPS.get(c["location"], c["location"]), len(c["stages"]),
                 c["stages"][-1]["name"].rpartition("Trùm: ")[2]] for c in story]
    assert len(chapters) == 36 and sum(len(c["stages"]) for c in story) == 365   # the page states both numbers
    (SITE / "data.js").write_text(f"const CAST = {json.dumps(out, ensure_ascii=False, indent=1)};\n"
                                  f"const CHAPTERS = {json.dumps(chapters, ensure_ascii=False)};\n"
                                  f"const GHOSTS = {json.dumps(ghosts, ensure_ascii=False)};\n"
                                  f"const ZONES = {(SITE / 'img/street/zones.json').read_text('utf-8')};\n", "utf-8")


def fonts():
    uni = "U+0020-007E,U+00A0-00FF,U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0309,U+0323,U+1EA0-1EF9,U+2013-2014,U+2018-201D,U+2026,U+20AB,U+00B7"
    jobs = {GAME / "SourceArt/Fonts/Grenze-VF.ttf": "grenze"}
    jobs |= {FONTS / f"AlegreyaSans-{w}.ttf": f"alegreya-sans-{w.lower()}" for w in ("Regular", "Bold")}
    for src, name in jobs.items():
        subprocess.run([sys.executable, "-m", "fontTools.subset", str(src), f"--unicodes={uni}", "--flavor=woff2",
                        "--layout-features=*", f"--output-file={SITE / 'font' / name}.woff2"], check=True)


def video():
    clips = (
        ("intro", GAME / "Content/Movies/Intro_Opening.mp4", "5"),
        ("combat", GAME / "Saved/Showcase/raw/S05_combat_core.mp4", "12"),
    )
    for name, src, poster_at in clips:
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-vf", "scale=1280:-2,fps=30", "-c:v", "libx264", "-preset",
                        "slow", "-crf", "25", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart",
                        str(SITE / f"video/{name}.mp4")], check=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", poster_at, "-i", str(src), "-frames:v", "1", "-vf", "scale=1280:-2",
                        "-c:v", "libwebp", "-quality", "82", str(SITE / f"video/poster_{name}.webp")], check=True)


if __name__ == "__main__":
    steps = {f.__name__: f for f in (scenes, world, cast, fonts, video)}
    for name in sys.argv[3:] or steps:
        steps[name]()
