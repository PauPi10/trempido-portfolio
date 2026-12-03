#!/usr/bin/env python3
"""Sync the Pick website's data from the iOS app (~/Desktop/Pick).

Writes lib/pick/data/<catalog>.json (one per market catalog),
prices-<catalog>.json (the app's shelf table of each market: pack sizes and
typical prices, what the shopping ticket is computed from), stores.json
(the supermarket grid of each market, in the app's own order) and the store
logos as WebP. Recipe photos are converted separately (they rarely change):
see the cwebp loop in the session notes / README.

Run from the web repo root:  python3 scripts/pick-sync.py
With --prices-only the recipe books and the stores are left as they are and
only the price tables are copied (use it while the app's books are mid-edit:
the site must describe the released app, not a working copy).
"""
import json, os, re, subprocess, sys, unicodedata

APP = os.path.expanduser("~/Desktop/Pick")
RES = f"{APP}/Resources"
OUT = "lib/pick/data"
LOGOS = "public/images/pick/stores"

CATALOGS = {  # web catalog key -> app resource
    "us": "recipes", "uk": "recipes_en_gb", "au": "recipes_en_au", "es": "recipes_es",
    "de": "recipes_de", "it": "recipes_it", "nl": "recipes_nl",
    "be-nl": "recipes_be_nl", "be-fr": "recipes_be_fr",
}
PRICES = {  # web catalog key -> app price table (Resources/<name>.json)
    "us": "prices_us", "uk": "prices_gb", "au": "prices_au", "es": "prices_es",
    "de": "prices_de", "it": "prices_it", "nl": "prices_nl",
    "be-nl": "prices_be_nl", "be-fr": "prices_be_fr",
}
MARKETS = ["us", "es", "uk", "au", "de", "it", "nl", "be"]  # published in 1.2
KEEP = ["id", "name", "emoji", "meal", "format", "cuisine", "star", "vibe", "minutes", "totalMinutes",
        "price", "kcal", "carbs", "protein", "fats", "dietary", "allergens", "proteins", "appliances",
        "ingredients", "instructions"]

def slug(s):
    s = s.replace("'", "").replace("’", "").replace("&", " and ")
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")

os.makedirs(OUT, exist_ok=True); os.makedirs(LOGOS, exist_ok=True)
photos = {f[7:-4] for f in os.listdir(f"{RES}/Photos") if f.startswith("recipe-")}
PRICES_ONLY = "--prices-only" in sys.argv
for key, res in ({} if PRICES_ONLY else CATALOGS).items():
    rows = json.load(open(f"{RES}/{res}.json"))
    out = []
    for r in rows:
        if r["id"] not in photos:
            print("no photo, skipped:", key, r["id"]); continue
        out.append({k: r[k] for k in KEEP if k in r})
    json.dump(out, open(f"{OUT}/{key}.json", "w"), ensure_ascii=False, separators=(",", ":"))
    print(key, len(out))

# Price tables: copied whole (same keys as the app's ShelfProduct), plus the
# month each one was last touched in the app, which the method pages quote.
revised = {}
for key, res in PRICES.items():
    path = f"{RES}/{res}.json"
    table = json.load(open(path))
    names = {i["name"] for r in json.load(open(f"{OUT}/{key}.json")) for i in r["ingredients"]}
    missing = sorted(names - set(table))
    json.dump(table, open(f"{OUT}/prices-{key}.json", "w"), ensure_ascii=False, separators=(",", ":"))
    revised[key] = __import__("time").strftime("%Y-%m", __import__("time").localtime(os.path.getmtime(path)))
    print("prices", key, len(table), "products;", len(missing), "ingredients without a price", missing[:5])
json.dump(revised, open(f"{OUT}/prices-revised.json", "w"), indent=1)
if PRICES_ONLY: sys.exit(0)

src = open(f"{APP}/Sources/Models.swift").read()
enum = src[src.index("enum Supermarket"):]
raw = dict(re.findall(r'case (\w+) = "([^"]+)"', enum[:enum.index("var name: String")]))
logo = dict(re.findall(r"case \.(\w+): return \"(logo-[\w-]+)\"", enum))
avail = enum[enum.index("static func available(for market"):]
avail = avail[:avail.index("var logoAsset")]
avail = re.sub(r"//[^\n]*", "", avail)
stores = {}
for m in MARKETS:
    block = re.search(r"case \.%s:\s*return \[([^\]]+)\]" % m, avail).group(1)
    rows = []
    for case in re.findall(r"\.(\w+)", block):
        name = raw[case]
        if case in ("coopNL", "coopCH"): name = "Coop"
        asset = logo.get(case)
        if case == "aldi":
            asset = "logo-aldi-nord" if m in ("nl", "be") else "logo-aldi"
            if m == "de": name = "ALDI Süd"
        if not asset: sys.exit(f"no logo for {case}")
        png = f"{RES}/Assets.xcassets/{asset}.imageset"
        files = [f for f in os.listdir(png) if f.lower().endswith((".png", ".jpg", ".jpeg"))]
        dst = f"{LOGOS}/{asset[5:]}.webp"
        if not os.path.exists(dst):
            subprocess.run(["cwebp", "-quiet", "-q", "90", "-resize", "0", "128", f"{png}/{files[0]}", "-o", dst], check=True)
        rows.append({"slug": slug(name), "name": name, "logo": asset[5:]})
    stores[m] = rows
    print(m, [r["slug"] for r in rows])
json.dump(stores, open(f"{OUT}/stores.json", "w"), ensure_ascii=False, indent=1)
