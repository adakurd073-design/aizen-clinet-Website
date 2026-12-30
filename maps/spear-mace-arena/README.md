# Spear & Mace Arena (Minecraft Java 1.21.11+)

A canyon free-for-all map for 50 players. Floor: 321 x 561 blocks, almost flat, sealed in by invisible barriers.

![Arena](preview-arena.jpg)

Free-standing 3D murals along the walls: spear, mace, Crawford, Aizen Client, and "SPEAR + MACE ARENA" at both ends (block grids in `murals.json`).

## Install
**Singleplayer / LAN:** unzip `spear-mace-arena-1.21.11.zip` into `.minecraft/saves/`.

**Server:** stop it, unzip next to the server jar, then in `server.properties` set
`level-name=Spear Mace Arena`, `max-players=50` (the default is 20), `gamemode=adventure`, `spawn-protection=0`, and `view-distance=12` or more to see across the canyon.

## Play
- Stand on a coloured pad in the lobby: pick a kit, then **FREE FOR ALL** (gold) or **PRACTICE** (green, dummies show your damage).
- Kits: Classic (Lunge spear, Density + Breach maces, wind charges, pearls, totems), Skylancer (elytra), Raw (diamond, no totems).
- White glowing pads launch you up for mace smashes. Sneak to stay down.
- `/trigger lobby` returns to the lobby. To edit the map, use `/gamemode creative`.

## Rebuild
`./build_world.sh server.jar WORK_DIR` then `python3 finalize.py "WORK_DIR/Spear Mace Arena" out.zip` (needs `nbtlib`).
Running the script starts a Minecraft server, which means you accept Mojang's EULA.
