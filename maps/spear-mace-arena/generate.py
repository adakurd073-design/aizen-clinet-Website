#!/usr/bin/env python3
"""Generates the Spear & Mace canyon map: game datapack + one-shot build datapack.

usage: generate.py OUT_DIR   -> OUT_DIR/spear_mace (game logic), OUT_DIR/sm_build (builds blocks)
Run `function sm_build:all` once in an empty void world, then remove sm_build.
"""
import json, math, random, shutil, sys
from pathlib import Path

random.seed(7)
B = {}                                   # (x,y,z) -> block state
def put(x, y, z, b): B[(x, y, z)] = b
def pick(*w):                            # weighted choice: (block, weight)...
    return random.choices([a for a, _ in w], [n for _, n in w])[0]

FLOOR = 64
STONE = (("deepslate_tiles", 6), ("cracked_deepslate_tiles", 1), ("deepslate_bricks", 3))
LIGHT = (("tuff_bricks", 6), ("polished_tuff", 3), ("chiseled_tuff_bricks", 1))
PAD = "pearlescent_froglight"            # launch pads: this block is used for nothing else

def launch_pad(cx, y, cz, r=1):
    for x in range(cx-r-1, cx+r+2):
        for z in range(cz-r-1, cz+r+2):
            inner = max(abs(x-cx), abs(z-cz)) <= r
            put(x, y, z, PAD if inner else "waxed_oxidized_cut_copper")

# ------------------------------------------------------------------ arena
# ------------------------------------------------------------------ canyon arena, centred on (0, 0)
HX, HZ = 160, 280                        # half size of the floor: 321 x 561 blocks
DEPTH = 56                               # how far the mountains reach out from the floor
CAGE_D, CAGE_TOP = 16, 150               # invisible wall this far up the slopes, and its ceiling

_lat = {}
def noise(x, z, size, seed):             # smooth value noise, -1..1
    x, z = x/size, z/size; ix, iz = math.floor(x), math.floor(z); fx, fz = x-ix, z-iz
    def L(a, b):
        k = (a, b, seed)
        if k not in _lat: _lat[k] = random.Random(a*73856093 ^ b*19349663 ^ seed*83492791).uniform(-1, 1)
        return _lat[k]
    fx, fz = fx*fx*(3-2*fx), fz*fz*(3-2*fz)
    return (L(ix, iz)*(1-fx) + L(ix+1, iz)*fx)*(1-fz) + (L(ix, iz+1)*(1-fx) + L(ix+1, iz+1)*fx)*fz

def outside(x, z): return math.hypot(max(abs(x)-HX, 0), max(abs(z)-HZ, 0))
PAD_XZ = [(x, z) for x in (-104, 0, 104) for z in range(-252, 253, 42)] + [(x, z) for x in (-52, 52) for z in range(-231, 232, 42)]
NEAR_PAD = {(x+a, z+b): (x, z) for x, z in PAD_XZ for a in range(-10, 11) for b in range(-10, 11)}
def rolling(x, z):                       # almost flat: a few broad one-block steps, level at the edges
    fade = min(1, (HX-abs(x))/14, (HZ-abs(z))/14)
    return max(-1, min(1, noise(x, z, 55, 21)*1.15 + noise(x, z, 14, 22)*.12)) * max(0, fade)
def floor_h(x, z):                       # hills, levelled around each launch pad
    if (x, z) not in NEAR_PAD: return round(rolling(x, z))
    px, pz = NEAR_PAD[(x, z)]
    w = min(1, max(0, (max(abs(x-px), abs(z-pz)) - 3)/7))
    return round(rolling(px, pz)*(1-w) + rolling(x, z)*w)
MURAL_Z = (177, 69, -39, -147); EAST_SHIFT = 18    # centres of the wall pictures along the long sides
def mural_cap(x, z, d):                  # slope is carved low in front of a picture so nothing hides it
    if d > 26: return 999
    if abs(x) > HX and any(abs(z - c - (EAST_SHIFT if x > 0 else 0)) <= 33 for c in MURAL_Z): return 17
    if d > 20: return 999
    if z > HZ and abs(x) <= 109: return 17
    if z < -HZ and abs(x) <= 74: return 15
    return 999
def height(x, z):                        # terrain height above the floor
    d = outside(x, z)
    if d <= 0: return floor_h(x, z)
    if d <= 3: return 0
    if d > DEPTH: return None
    h = (d-3)**1.12*.95 + noise(x, z, 14, 1)*min(d*.35, 7) + noise(x, z, 5, 2)*min(d*.15, 2)
    if d > 40: h -= (d-40)**1.45
    return max(1, min(round(h), mural_cap(x, z, d))) if d < 48 else round(h)
def ground(x, z, d):
    c1, c2 = noise(x, z, 17, 3) + noise(x, z, 6, 4)*.35, noise(x+400, z, 26, 5) + noise(x, z, 5, 6)*.3
    if abs(c2) < .012: return "gray_terracotta"                     # a few thin dark cracks
    if d: return "packed_mud"
    if abs(c1) < .07 or c1 > .5 or c2 < -.6: return "light_gray_terracotta"   # mauve veins and patches
    return "packed_mud"
def rock(x, y, z):
    n = noise(x, z + y*.6, 9, 7) + noise(x+y, z, 4, 8)*.4
    if y < FLOOR + 16 and noise(x, z, 12, 9) > .25: return "coarse_dirt" if n > .3 else "packed_mud" if n > -.2 else "dripstone_block"
    return "andesite" if n > .35 else "stone" if n > -.25 else "cobblestone" if n > -.5 else "tuff"

H = {}
for x in range(-HX-DEPTH, HX+DEPTH+1):
    for z in range(-HZ-DEPTH, HZ+DEPTH+1):
        h = height(x, z)
        if h is not None: H[(x, z)] = h
for (x, z), h in H.items():
    d = outside(x, z)
    if d <= 3:
        for y in range(1, 5): put(x, FLOOR+h-y, z, "stone")
        put(x, FLOOR+h, z, ground(x, z, 0) if d == 0 else pick(("stone_bricks", 6), ("cracked_stone_bricks", 1), ("andesite", 1)))
    else:
        low = min(H.get((x+a, z+b), h-6) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        for y in range(min(low, h) - 2, h+1): put(x, FLOOR+y, z, rock(x, FLOOR+y, z))
    if CAGE_D < d <= CAGE_D + 1.5:
        for y in range(FLOOR+h+1, CAGE_TOP): put(x, y, z, "barrier")
    if d <= CAGE_D + 1.5: put(x, CAGE_TOP, z, "barrier")

def leaf(x, y, z, b): B.setdefault((x, y, z), b)
def strand(x, y, z, n, b="oak_leaves[persistent=true]"):            # hanging vines
    for k in range(n): leaf(x, y-k, z, b)

def spire(cx, cz, r, tall, lean=(0, 0), crown=False):
    """Twisted stone tower: flared foot, thin waist, bulge near the top, then a spike."""
    base = FLOOR - 2
    for y in range(base, FLOOR+tall):
        t = (y-FLOOR)/tall
        w = .55 + .75*max(0, 1-t*3)**1.6 if t < .62 else .55 + (.32 if crown else .12)*math.sin((t-.62)/.16*math.pi) if t < .78 else .55*(1-t)/.22
        R = r*w; ox, oz = cx + lean[0]*t*t, cz + lean[1]*t*t; n = math.ceil(R*1.25)+1
        for x in range(round(ox)-n, round(ox)+n+1):
            for z in range(round(oz)-n, round(oz)+n+1):
                a = math.atan2(z-oz, x-ox)
                q = R*(1 + .16*math.sin(a*5 + y*.07) + .1*noise(a*9, y*.5, 3, 11))
                d = math.hypot(x-ox, z-oz)
                if d <= q and (d > q-2.6 or t > .74 or y == base) and outside(x, z) > 3:
                    B[(x, y, z)] = "stone_bricks" if crown and .6 < t < .64 else rock(x, y+40, z)
    if crown or tall > 60:                                          # wooden balcony with vines and lamps
        y, t = FLOOR+int(tall*.7), .7; ox, oz = round(cx+lean[0]*t*t), round(cz+lean[1]*t*t); R = r*(.95 if crown else .8)+3
        for x in range(-math.ceil(R), math.ceil(R)+1):
            for z in range(-math.ceil(R), math.ceil(R)+1):
                d = math.hypot(x, z)
                if d <= R:
                    leaf(ox+x, y, oz+z, "stripped_oak_log" if d > R-1 else "spruce_planks")
                    if d > R-1 and random.random() < .3: strand(ox+x, y-1, oz+z, random.randint(3, 13))
        for i in range(8): put(ox+round((R-1)*math.cos(i*math.pi/4)), y+1, oz+round((R-1)*math.sin(i*math.pi/4)), "ochre_froglight")

spire(0, HZ+27, 21, 125, (0, 6), True)                              # the great tower at the far end
spire(-126, HZ+27, 15, 88, (-5, 4)); spire(128, HZ+26, 14, 84, (5, 4)); spire(-78, HZ+26, 12, 70, (-4, 4)); spire(80, HZ+27, 13, 76, (4, 4)); spire(-40, HZ+24, 13, 82, (-5, 5)); spire(42, HZ+26, 14, 92, (7, 4)); spire(-20, HZ+36, 9, 58); spire(24, HZ+38, 9, 66)
for sx in (-1, 1):
    for z, dd, r, tall, lean in ((240, 27, 17, 96, -9), (132, 26, 17, 108, -8), (24, 26, 16, 100, -7),
                                 (-84, 27, 17, 104, -8), (-192, 26, 16, 98, -7), (-240, 31, 12, 66, 5)):
        spire(sx*(HX+dd), z + sx*9, r, tall + sx*5, (sx*lean, sx*3))
    spire(sx*125, -HZ-28, 13, 64, (sx*5, -3))

def beam(p, q, sag, r, block, moss):                                # huge mossy trunk arching over the canyon
    n = int(math.dist(p, q)*1.3)
    for i in range(n+1):
        t = i/n; c = [p[k]+(q[k]-p[k])*t for k in range(3)]; c[1] += sag*4*t*(1-t)
        for x in range(-r, r+1):
            for y in range(-r, r+1):
                for z in range(-r, r+1):
                    if x*x+y*y+z*z <= r*r+.5: B.setdefault((round(c[0])+x, round(c[1])+y, round(c[2])+z), moss if y == r else block)
        if random.random() < .22: strand(round(c[0]), round(c[1])-r-1, round(c[2])+random.randint(-1, 1), random.randint(4, 18))
for z0, z1, y0, y1 in ((231, 249, 118, 126), (123, 141, 126, 118), (15, 33, 116, 122), (-93, -75, 124, 116), (-201, -183, 118, 122)):
    beam((-HX-26, y0, z0), (HX+26, y1, z1), 14, 2, "spruce_wood", "moss_block")

# launch pads, flush with the floor so spear charges stay clean
for x, z in PAD_XZ: launch_pad(x, FLOOR+H[(x, z)], z)

# scaffolds with cloth awnings along both long sides: ladder up, dive off
def scaffold(sx, z0, h, cloth):
    X = lambda k: sx*(HX-3+k)            # k = 0 is over the floor, growing outwards
    for k in range(0, 9):
        for z in range(z0-6, z0+7):
            edge = k in (0, 8) or abs(z-z0) == 6
            put(X(k), FLOOR+h, z, "stripped_oak_log" if edge else "spruce_planks")
            if abs(z-z0) <= 5:                                      # sloped awning
                put(X(k), FLOOR+h+4+k//2, z, cloth if (z-z0) % 4 < 2 else "white_wool" if k % 9 else cloth)
    for k in (0, 8):
        for z in (z0-6, z0+6):
            for y in range(-3, h+4+k//2): put(X(k), FLOOR+y, z, "oak_log")
    for k in range(0, 9):                                           # diagonal brace
        if k < h: put(X(k), FLOOR+h-1-k if h-1-k > 0 else FLOOR+h-1, z0-6, "oak_log"); put(X(k), FLOOR+h-1-k if h-1-k > 0 else FLOOR+h-1, z0+6, "oak_log")
    put(X(4), FLOOR+h, z0, "ochre_froglight")
    for y in range(min(1, H[(X(0), z0)]+1), h+1):
        put(X(1), FLOOR+y, z0, "oak_log" if y < h else "spruce_planks"); put(X(0), FLOOR+y, z0, f"ladder[facing={'west' if sx > 0 else 'east'}]")
for i, z in enumerate(range(-256, 257, 42)):
    scaffold(1, z, 7 + i % 3*2, "red_wool" if i % 2 else "blue_wool"); scaffold(-1, z+4, 9 + (i+1) % 3*2, "blue_wool" if i % 2 else "red_wool")

def tree(x, y, z, cols):                                            # autumn trees on the slopes
    for k in range(6): put(x, y+k, z, "dark_oak_log")
    for a in range(-3, 4):
        for b in range(-2, 4):
            for c in range(-3, 4):
                if a*a+b*b*1.4+c*c < 9.5 + random.random()*3 and random.random() < .85: leaf(x+a, y+6+b, z+c, random.choice(cols))
def flag(x, y, z, col):
    for k in range(13): put(x, y+k, z, "oak_log")
    for a in range(1, 7):
        for b in range(5): 
            if b >= a//3 and b < 5 - a//4: leaf(x, y+12-b, z+a, col)
RED, GOLD, GREEN = ["red_wool", "red_terracotta", "nether_wart_block"], ["orange_terracotta", "orange_wool", "yellow_terracotta"], ["oak_leaves[persistent=true]", "azalea_leaves[persistent=true]"]
spots, tries = [], 0
while len(spots) < 260 and tries < 14000:
    tries += 1; x, z = random.randint(-HX-34, HX+34), random.randint(-HZ-34, HZ+34); d = outside(x, z)
    if not 9 < d < 34 or any(math.hypot(x-a, z-b) < 8 for a, b in spots): continue
    y = FLOOR + H[(x, z)]
    if any((x+a, y+k, z+b) in B and B[(x+a, y+k, z+b)] != "barrier" for a in (-1, 0, 1) for b in (-1, 0, 1) for k in (5, 9)): continue
    spots.append((x, z)); r = len(spots) % 8
    flag(x, y, z, random.choice(["blue_wool", "red_wool"])) if r == 0 else tree(x, y, z, RED if r < 4 else GOLD if r < 6 else GREEN)
# ------------------------------------------------------------------ murals: flat pictures standing just behind the barrier
ART = json.loads((Path(__file__).parent/"murals.json").read_text())
FONT = {"S": "01111 10000 10000 01110 00001 00001 11110", "P": "11110 10001 10001 11110 10000 10000 10000",
        "E": "11111 10000 10000 11110 10000 10000 11111", "A": "01110 10001 10001 11111 10001 10001 10001",
        "R": "11110 10001 10001 11110 10100 10010 10001", "+": "00000 00100 00100 11111 00100 00100 00000",
        "M": "10001 11011 10101 10101 10001 10001 10001", "C": "01111 10000 10000 10000 10000 10000 01111",
        "N": "10001 11001 10101 10011 10001 10001 10001", " ": "000 000 000 000 000 000 000"}
def words(lines, k):                     # lines of [(text, block), ...] -> pixel grid, k blocks per font pixel
    grids = []
    for line in lines:
        rows = [[] for _ in range(7)]
        for txt, b in line:
            for ch in txt:
                for r, bits in enumerate(FONT[ch].split()): rows[r] += [b if c == "1" else None for c in bits] + [None]
        grids.append([r[:-1] for r in rows])
    w = max(len(g[0]) for g in grids); out = []
    for n, g in enumerate(grids):
        if n: out += [[None]*w]*2
        for r in g: pad = (w-len(r))//2; out.append([None]*pad + r + [None]*(w-pad-len(r)))
    return [[c for c in r for _ in range(k)] for r in out for _ in range(k)]
def mural(side, centre, art, back, w, h, base=20):
    """side: E/W = long walls, S = far end, N = lobby end. Drawn to read correctly from inside."""
    for i in range(-2, w+2):
        for j in range(-2, h+2):
            aw, ah = len(art[0]), len(art); u, v = i-(w-aw)//2, (h-1-j)-(h-ah)//2
            frame = i < 0 or j < 0 or i >= w or j >= h
            b = ("sea_lantern" if (i+j) % 6 == 0 else "polished_blackstone_bricks") if frame else (art[v][u] if 0 <= u < aw and 0 <= v < ah else None) or back
            o, y = i - w//2, FLOOR+base+j
            for k in range(-15, 7):      # clear decoration in front, then the picture, then a stone back
                if side in "EW": x, z = (HX+20+k)*(1 if side == "E" else -1), centre + (o if side == "E" else -o)
                else: x, z = centre + (-o if side == "S" else o), (HZ+20+k)*(1 if side == "S" else -1)
                if k < 0 or k > 3 or b is None:             # b is None: open background, nothing behind the picture
                    if y > FLOOR + H.get((x, z), 0): B.pop((x, y, z), None)
                else: put(x, y, z, b if k == 0 or back is None else "polished_blackstone_bricks")
items = dict(spear=(ART["netherite_spear"], None), mace=(ART["mace"], None),
             crawford=(ART["crawford"], "black_concrete"), aizen=(ART["aizen"], "black_concrete"))
for side, off, order in (("W", 0, ("spear", "crawford", "mace", "aizen")), ("E", EAST_SHIFT, ("mace", "aizen", "spear", "crawford"))):
    for z, n in zip(MURAL_Z, order): mural(side, z+off, *items[n], 60, 50)
TITLE = [[("SPEAR ", "yellow_concrete"), ("+ ", "red_concrete"), ("MACE", "white_concrete")], [("ARENA", "magenta_concrete")]]
mural("S", 0, words(TITLE, 3), "black_concrete", 212, 54); mural("N", 0, words(TITLE, 2), "black_concrete", 142, 34, 18)

# keep the cage solid where decoration was drawn through it, and keep the floor itself clear
for (x, z), h in H.items():
    if CAGE_D < outside(x, z) <= CAGE_D + 1.5:
        for y in range(FLOOR+h+1, CAGE_TOP): B.setdefault((x, y, z), "barrier")

# ------------------------------------------------------------------ islands
def island(cx, cy, cz, r):
    for x in range(-r, r+1):                                        # clear any mountain poking through
        for z in range(-r, r+1):
            for y in range(1, 8): B.pop((cx+x, cy+y, cz+z), None)
    for x in range(-r, r+1):
        for z in range(-r, r+1):
            d = math.hypot(x, z)
            if d > r + .3: continue
            depth = int((r - d) * .75 + 2 + random.random()*1.5)
            for k in range(1, depth+1): put(cx+x, cy-k, cz+z, "deepslate" if k > 2 else "tuff")
            put(cx+x, cy, cz+z, "waxed_cut_copper" if d > r-1 else "polished_blackstone_bricks" if abs(d-r*.62) < .5 else pick(*LIGHT))
            if d > r-1:
                put(cx+x, cy+1, cz+z, "light_blue_stained_glass")
                for y in range(2, 7): put(cx+x, cy+y, cz+z, "barrier")
            elif d <= r-1: put(cx+x, cy+7, cz+z, "barrier")
    for i in range(8):
        a = math.radians(i*45+22.5); x, z = round((r-1.6)*math.cos(a)), round((r-1.6)*math.sin(a))
        for y in (1, 2): put(cx+x, cy+y, cz+z, "polished_blackstone_wall")
        put(cx+x, cy+3, cz+z, "sea_lantern")

def flat_pad(cx, y, cz, block):
    for x in range(-2, 3):
        for z in range(-2, 3):
            m = max(abs(x), abs(z))
            put(cx+x, y, cz+z, block if m <= 1 else "polished_deepslate")

LOB = (0, 122, -328); island(*LOB, 20)
PRA = (0, 122, -390); island(*PRA, 17)
# pads: name -> (x, z, block, label, colour, sub-label)
PADS = {
 "ffa":     (0,    -314, "gold_block",      "FREE FOR ALL", "yellow", "Canyon arena, up to 50 players"),
 "classic": (-9,   -318, "netherite_block", "CLASSIC KIT", "gold",   "Lunge spear + 2 maces + wind charges"),
 "sky":     (-14,  -326, "purpur_block",    "SKYLANCER KIT", "light_purple", "Elytra + rockets + spear + mace"),
 "raw":     (9,    -318, "iron_block",      "RAW KIT", "white",      "Diamond gear, no totems"),
 "practice":(14,   -326, "emerald_block",   "PRACTICE", "green",     "Damage-meter dummies"),
}
for x, z, b, *_ in PADS.values(): flat_pad(x, LOB[1], z, b)
flat_pad(0, PRA[1], PRA[2]+14, "redstone_block")
launch_pad(-7, PRA[1], PRA[2]+6); launch_pad(7, PRA[1], PRA[2]+6)
# practice needs headroom: raise its cage
for (x, y, z) in [k for k, v in B.items() if v == "barrier" and k[2] < PRA[2]+18]:
    if y == PRA[1]+7: del B[(x, y, z)]; put(x, PRA[1]+44, z, "barrier")
for (x, y, z) in [k for k, v in B.items() if v == "barrier" and k[2] < PRA[2]+18 and k[1] == PRA[1]+6]:
    for yy in range(PRA[1]+7, PRA[1]+44): put(x, yy, z, "barrier")
DUMMIES = [(-6, PRA[2]-7, "Unarmoured", None), (0, PRA[2]-10, "Diamond Prot IV", "diamond"), (6, PRA[2]-7, "Netherite Prot IV", "netherite")]
for x, z, *_ in DUMMIES: put(x, PRA[1], z, "target")

# ------------------------------------------------------------------ output helpers
out = Path(sys.argv[1]); files = {}
def fn(name, text): files[name] = "\n".join(l.strip() for l in text.strip().splitlines()) + "\n"
def pack(root, ns, desc, fns, tags=None):
    root = out/root
    if root.exists(): shutil.rmtree(root)
    root.mkdir(parents=True)
    (root/"pack.mcmeta").write_text(json.dumps({"pack": {"description": desc, "min_format": [94, 1], "max_format": 9999}}, indent=1))
    for n, t in fns.items():
        p = root/"data"/ns/"function"/f"{n}.mcfunction"; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(t)
    for n, v in (tags or {}).items():
        p = root/"data/minecraft/tags/function"/f"{n}.json"; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(json.dumps({"values": v}))

# build pack: merge x-runs into fills
runs, seen = [], set()
for (x, y, z), b in sorted(B.items(), key=lambda k: (k[0][1], k[0][2], k[0][0])):
    if (x, y, z) in seen: continue
    e = x
    while B.get((e+1, y, z)) == b: e += 1; seen.add((e, y, z))
    runs.append((b.startswith("ladder"), f"fill {x} {y} {z} {e} {y} {z} {b}" if e > x else f"setblock {x} {y} {z} {b}"))
cmds = [c for _, c in sorted(runs, key=lambda r: r[0])]            # attachables last
bf = {}
for i in range(0, len(cmds), 9000): bf[f"p{i//9000}"] = "\n".join(cmds[i:i+9000]) + "\n"
bf["all"] = "\n".join(f"function sm_build:{k}" for k in bf) + "\n"
pack("sm_build", "sm_build", "Builds the arena once", bf)
(out/"build_calls.txt").write_text("\n".join(f"function sm_build:{k}" for k in bf if k != "all") + "\n")

# ------------------------------------------------------------------ game logic
def armour(mat, prot, elytra=False):
    e = lambda *x: "[enchantments={" + ",".join(x) + "},unbreakable={}]"
    p = f"protection:{prot}"
    chest = "elytra[unbreakable={}]" if elytra else f"{mat}_chestplate" + e(p)
    return f"""item replace entity @s armor.head with {mat}_helmet{e(p)}
    item replace entity @s armor.chest with {chest}
    item replace entity @s armor.legs with {mat}_leggings{e(p)}
    item replace entity @s armor.feet with {mat}_boots{e(p, 'feather_falling:4')}"""
def slots(*items):
    return "\n".join(f"item replace entity @s hotbar.{i} with {x}" for i, x in enumerate(items) if x)
spear = lambda mat, sh: f"{mat}_spear[enchantments={{lunge:3,sharpness:{sh}}},unbreakable={{}}]"
density = lambda n, wb: f"mace[enchantments={{density:{n}{',wind_burst:'+str(wb) if wb else ''}}},unbreakable={{}},custom_name={{text:'Density Mace',italic:false,color:'gold'}}]"
breach = "mace[enchantments={breach:4},unbreakable={},custom_name={text:'Breach Mace',italic:false,color:'aqua'}]"
fn("kit/1", armour("netherite", 4) + "\n" + slots(spear("netherite", 5), density(5, 1), breach, "wind_charge 64", "ender_pearl 16", "golden_apple 16", "wind_charge 64", "totem_of_undying", "golden_carrot 64") + "\nitem replace entity @s weapon.offhand with totem_of_undying")
fn("kit/2", armour("netherite", 4, True) + "\n" + slots(spear("netherite", 5), density(4, 1), "firework_rocket[fireworks={flight_duration:1b}] 64", "wind_charge 32", "golden_apple 12", "netherite_chestplate[enchantments={protection:4},unbreakable={}]", None, "totem_of_undying", "golden_carrot 64") + "\nitem replace entity @s weapon.offhand with totem_of_undying")
fn("kit/3", armour("diamond", 3) + "\n" + slots(spear("diamond", 3), density(3, 0), "wind_charge 32", "golden_apple 6", None, None, None, None, "golden_carrot 64"))
fn("kit/give", """clear @s
effect clear @s
execute if score @s sm.kit matches 1 run function sm:kit/1
execute if score @s sm.kit matches 2 run function sm:kit/2
execute if score @s sm.kit matches 3 run function sm:kit/3
effect give @s instant_health 1 10 true
effect give @s saturation 1 20 true""")

KITS = [(1, "netherite_block", "Classic", "gold"), (2, "purpur_block", "Skylancer", "light_purple"), (3, "iron_block", "Raw", "white")]
lx, ly, lz = LOB
fn("load", """
scoreboard objectives add sm.kills dummy {text:"SPEAR & MACE  kills",color:"gold",bold:true}
scoreboard objectives add sm.deaths deathCount {text:"Deaths"}
scoreboard objectives add sm.streak dummy
scoreboard objectives add sm.kit dummy
scoreboard objectives add sm.cd dummy
scoreboard objectives add sm.v dummy
scoreboard objectives add sm.hp dummy
scoreboard objectives add sm.k playerKillCount
scoreboard objectives add sm.died deathCount
scoreboard objectives add sm.left minecraft.custom:minecraft.leave_game
scoreboard objectives add sm.health health {text:"HP",color:"red"}
scoreboard objectives add sm.sneak minecraft.custom:minecraft.sneak_time
scoreboard objectives add lobby trigger
scoreboard objectives setdisplay sidebar sm.kills
scoreboard objectives setdisplay list sm.deaths
scoreboard objectives setdisplay below_name sm.health
""")
fn("setup", f"""
gamerule advance_time false
gamerule advance_weather false
gamerule spawn_mobs false
gamerule spawn_phantoms false
gamerule spawn_wandering_traders false
gamerule spawn_patrols false
gamerule raids false
gamerule keep_inventory true
gamerule immediate_respawn true
gamerule show_advancement_messages false
gamerule random_tick_speed 0
gamerule mob_griefing false
gamerule block_drops false
gamerule locator_bar false
gamerule respawn_radius 0
gamerule command_block_output false
time set 1000
weather clear
difficulty normal
defaultgamemode adventure
setworldspawn {lx} {ly+1} {lz} 0 0
function sm:entities
""")
ents = ["kill @e[type=text_display,tag=sm.text]", "kill @e[type=mannequin,tag=sm.dummy]"]
def text(x, y, z, lines, scale=1.0):
    comp = json.dumps([""] + lines, ensure_ascii=False)
    ents.append(f"summon text_display {x} {y} {z} {{Tags:['sm.text'],billboard:'vertical',see_through:0b,line_width:260,text:{comp},transformation:{{translation:[0f,0f,0f],left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],scale:[{scale}f,{scale}f,{scale}f]}}}}")
for x, z, b, label, col, sub in PADS.values():
    text(x+.5, ly+2.7, z+.5, [{"text": label, "color": col, "bold": True}, {"text": "\n"+sub, "color": "gray"}], 1.1)
text(.5, ly+5.5, -308.5, [{"text": "SPEAR & MACE ARENA", "color": "gold", "bold": True}], 2.6)
text(.5, PRA[1]+2.7, PRA[2]+14.5, [{"text": "BACK TO LOBBY", "color": "red", "bold": True}])
for x in (-6.5, 7.5): text(x, PRA[1]+2.4, PRA[2]+6.5, [{"text": "LAUNCH PAD", "color": "aqua", "bold": True}, {"text": "\nsneak to stay down", "color": "gray"}], .8)
for x, z, name, mat in DUMMIES:
    eq = ""
    if mat:
        slot = lambda s, i: f"{s}:{{id:'{mat}_{i}',components:{{enchantments:{{protection:4}}}}}}"
        eq = ",equipment:{" + ",".join([slot("head", "helmet"), slot("chest", "chestplate"), slot("legs", "leggings"), slot("feet", "boots")]) + "}"
    ents.append(f"summon mannequin {x+.5} {PRA[1]+1} {z+.5} {{Tags:['sm.dummy'],Rotation:[0f,0f],immovable:1b,hide_description:1b,CustomName:{{text:'{name}',color:'yellow'}},CustomNameVisible:1b,attributes:[{{id:'max_health',base:1000d}},{{id:'knockback_resistance',base:1d}},{{id:'explosion_knockback_resistance',base:1d}}],Health:1000f{eq}}}")
fn("entities", "\n".join(ents))

fn("tick", f"""
execute as @a[tag=!sm.init] run function sm:player/init
execute as @a[scores={{sm.left=1..}}] run function sm:player/rejoin
execute as @a[scores={{sm.k=1..}}] run function sm:player/kill
execute as @a[scores={{sm.died=1..}}] run function sm:player/died
execute as @e[type=player,tag=sm.dead] run function sm:player/to_lobby
execute as @a[scores={{lobby=1..}}] run function sm:player/leave
scoreboard players enable @a lobby
scoreboard players remove @a[scores={{sm.cd=1..}}] sm.cd 1
execute as @a[gamemode=adventure,tag=sm.lobby] at @s run function sm:player/lobby_tick
execute as @a[gamemode=adventure,tag=sm.practice] at @s run function sm:player/practice_tick
execute as @a[gamemode=adventure,tag=!sm.lobby,scores={{sm.cd=0,sm.sneak=0}}] at @s if block ~ ~-0.2 ~ {PAD} run function sm:player/launch
scoreboard players set @a sm.sneak 0
execute as @e[type=player,gamemode=adventure,tag=!sm.lobby,tag=!sm.practice,x=-500,dx=1000,y=-200,dy=240,z=-500,dz=1000] run kill @s
execute as @e[type=mannequin,tag=sm.dummy] run function sm:dummy
""")
fn("player/init", """
tag @s add sm.init
scoreboard players set @s sm.kit 1
scoreboard players set @s sm.cd 0
scoreboard players set @s sm.sneak 0
scoreboard players add @s sm.kills 0
gamemode adventure @s
function sm:player/to_lobby
title @s times 10 60 20
title @s subtitle {text:"Pick a kit, then step on a pad",color:"gray"}
title @s title {text:"SPEAR & MACE",color:"gold",bold:true}
tellraw @s [{text:"Welcome! ",color:"gold"},{text:"Step on a kit pad, then FREE FOR ALL or PRACTICE. Type ",color:"gray"},{text:"/trigger lobby",color:"yellow",click_event:{action:"suggest_command",command:"/trigger lobby"}},{text:" to come back any time.",color:"gray"}]
""")
fn("player/rejoin", "scoreboard players set @s sm.left 0\nscoreboard players set @s sm.died 0\nexecute if entity @s[gamemode=adventure] run function sm:player/to_lobby")
fn("player/leave", "scoreboard players set @s lobby 0\nexecute if entity @s[gamemode=adventure] run function sm:player/to_lobby")
fn("player/died", """
scoreboard players set @s sm.died 0
scoreboard players set @s sm.streak 0
tag @s remove sm.ffa
tag @s remove sm.practice
execute if entity @s[gamemode=adventure] run tag @s add sm.dead
""")
fn("player/kill", """
scoreboard players operation @s sm.kills += @s sm.k
scoreboard players operation @s sm.streak += @s sm.k
scoreboard players set @s sm.k 0
execute at @s run playsound entity.player.levelup player @s ~ ~ ~ 1 1.4
execute if entity @s[tag=sm.ffa] run function sm:player/reward
""")
fn("player/reward", """
effect give @s regeneration 4 3 true
give @s wind_charge 16
give @s golden_apple 2
title @s actionbar [{text:"Kill! ",color:"gold"},{text:"streak ",color:"gray"},{score:{name:"@s",objective:"sm.streak"},color:"yellow"}]
execute if score @s sm.streak matches 3 run tellraw @a [{selector:"@s",color:"gold"},{text:" is on a 3 kill streak!",color:"yellow"}]
execute if score @s sm.streak matches 5 run tellraw @a [{selector:"@s",color:"gold"},{text:" is on a 5 kill streak!",color:"yellow"}]
execute if score @s sm.streak matches 10 run tellraw @a [{selector:"@s",color:"gold"},{text:" is UNSTOPPABLE with 10 kills!",color:"red",bold:true}]
""")
fn("player/clear_tags", "\n".join(f"tag @s remove sm.{t}" for t in ("dead", "ffa", "practice", "lobby")))
fn("player/to_lobby", f"""
function sm:player/clear_tags
tag @s add sm.lobby
scoreboard players set @s sm.streak 0
clear @s
effect clear @s
effect give @s instant_health 1 10 true
effect give @s resistance infinite 4 true
effect give @s weakness infinite 200 true
effect give @s saturation infinite 0 true
spawnpoint @s {lx} {ly+1} {lz} 0 0
tp @s {lx}.5 {ly+1} {lz}.5 0 0
""")
fn("player/lobby_tick", f"""
execute unless entity @s[x={lx},y={ly},z={lz},distance=..34] run tp @s {lx}.5 {ly+1} {lz}.5 0 0
""" + "\n".join(f"execute unless score @s sm.kit matches {n} if block ~ ~-0.2 ~ {b} run function sm:kit/pick{n}" for n, b, *_ in KITS) + """
execute if block ~ ~-0.2 ~ emerald_block run return run function sm:player/practice
execute if block ~ ~-0.2 ~ gold_block run return run function sm:player/ffa
""")
for n, _, name, col in KITS:
    fn(f"kit/pick{n}", f"""scoreboard players set @s sm.kit {n}
    title @s actionbar [{{text:"Kit selected: ",color:"gray"}},{{text:"{name}",color:"{col}",bold:true}}]
    playsound item.armor.equip_netherite player @s ~ ~ ~ 1 1""")
spots = []
for x in (-140, -120, -84, -68, -34, -16, 16, 34, 68, 84, 120, 140):
    for iz in range(13):
        z = -260 + iz*43
        z += next(o for o in (0, 4, -4, 7, -7) if all(max(abs(x-a), abs(z+o-b)) > 3 for a, b in PAD_XZ))
        y = FLOOR + H[(x, z)] + 1
        assert all((x, y+k, z) not in B for k in (0, 1, 2)), (x, z)
        spots.append(f"execute if score #r sm.v matches {len(spots)} run tp @s {x}.5 {y} {z}.5 {math.degrees(math.atan2(x, -z)):.1f} 0")
steps = max(abs(h - H[(x+a, z+b)]) for (x, z), h in H.items() if outside(x, z) == 0 for a, b in ((1, 0), (0, 1)))
flat = [h for (x, z), h in H.items() if outside(x, z) == 0]
print(f"floor heights {min(flat)}..{max(flat)}, biggest step {steps}")
(out/"terrain.json").write_text(json.dumps({"pads": [[x, FLOOR+H[(x, z)]+1, z] for x, z in PAD_XZ], "h10_0": FLOOR+H[(10, 0)]+1}))
fn("player/ffa_spawn", "scoreboard players remove #tries sm.v 1\nexecute store result score #r sm.v run random value 0..155\n" + "\n".join(spots) + """
execute if score #tries sm.v matches 1.. at @s if entity @a[tag=sm.ffa,tag=!sm.self,distance=..11] run function sm:player/ffa_spawn""")
fn("player/ffa", "function sm:player/clear_tags\ntag @s add sm.ffa\nfunction sm:kit/give\neffect give @s resistance 2 4 true\nscoreboard players set #tries sm.v 30\ntag @s add sm.self\nfunction sm:player/ffa_spawn\ntag @s remove sm.self" + """
title @s times 5 20 5
title @s title {text:"FIGHT!",color:"red",bold:true}
execute at @s run playsound entity.ender_dragon.growl player @s ~ ~ ~ 0.4 1.5""")
fn("player/practice", f"""function sm:player/clear_tags
tag @s add sm.practice
function sm:kit/give
effect give @s resistance infinite 4 true
effect give @s saturation infinite 0 true
tp @s 0.5 {PRA[1]+1} {PRA[2]+10}.5 180 0
title @s actionbar {{text:"Hit a dummy to see your damage",color:"green"}}""")
fn("player/practice_tick", f"""
execute unless entity @s[x=0,y={PRA[1]},z={PRA[2]},distance=..60] run tp @s 0.5 {PRA[1]+1} {PRA[2]+10}.5 180 0
execute unless items entity @s container.* wind_charge run give @s wind_charge 16
execute if block ~ ~-0.2 ~ redstone_block run function sm:player/to_lobby
""")
fn("player/launch", """
scoreboard players set @s sm.cd 30
effect give @s levitation 1 19 true
playsound entity.breeze.shoot player @a ~ ~ ~ 1 1
particle gust_emitter_small ~ ~0.3 ~ 0 0 0 0 1
""")
fn("dummy", """
execute store result score @s sm.hp run data get entity @s Health 10
execute if score @s sm.hp matches 10000 run return 0
scoreboard players set #dmg sm.v 10000
scoreboard players operation #dmg sm.v -= @s sm.hp
scoreboard players set #ten sm.v 10
scoreboard players operation #frac sm.v = #dmg sm.v
scoreboard players operation #frac sm.v %= #ten sm.v
scoreboard players operation #dmg sm.v /= #ten sm.v
data modify entity @s Health set value 1000f
execute at @s run title @a[tag=sm.practice,distance=..60] actionbar [{selector:"@s"},{text:"  took  ",color:"gray"},{score:{name:"#dmg",objective:"sm.v"},color:"red",bold:true},{text:".",color:"red",bold:true},{score:{name:"#frac",objective:"sm.v"},color:"red",bold:true},{text:" damage",color:"gray"}]
""")
pack("spear_mace", "sm", "Spear & Mace Arena game logic", files, {"load": ["sm:load"], "tick": ["sm:tick"]})
print(len(B), "blocks,", len(cmds), "build commands,", len(files), "functions")
