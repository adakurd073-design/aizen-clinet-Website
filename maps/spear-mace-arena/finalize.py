#!/usr/bin/env python3
"""Turns the server-built world into a distributable zip. usage: finalize.py WORLD_DIR OUT_ZIP  (needs: pip install nbtlib)"""
import sys, zipfile
from pathlib import Path
import nbtlib
w, out = Path(sys.argv[1]), sys.argv[2]
f = nbtlib.load(w/"level.dat"); d = f["Data"]
d["allowCommands"] = nbtlib.Byte(1)          # so the host can use commands in singleplayer
d["GameType"] = nbtlib.Int(2)
d["LevelName"] = nbtlib.String("Spear & Mace Arena")
f.save()
SKIP = {"playerdata", "stats", "advancements", "session.lock", "level.dat_old", "sm_build", "DIM1", "DIM-1"}
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for p in sorted(w.rglob("*")):
        rel = p.relative_to(w)
        if p.is_file() and p.stat().st_size and not SKIP & set(rel.parts): z.write(p, Path("Spear Mace Arena")/rel)
