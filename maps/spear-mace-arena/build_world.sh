#!/usr/bin/env bash
# Builds the playable world. usage: build_world.sh SERVER_JAR WORK_DIR   (starts a server, so you accept Mojang's EULA)
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); jar=$(realpath "$1"); W=$2
rm -rf "$W/Spear Mace Arena"; mkdir -p "$W/Spear Mace Arena/datapacks"; W=$(realpath "$W"); cd "$W"
python3 "$here/generate.py" "$W/Spear Mace Arena/datapacks"
mv "Spear Mace Arena/datapacks/build_calls.txt" .
rm -f run.log
echo eula=true > eula.txt
cat > server.properties <<P
level-name=Spear Mace Arena
level-type=minecraft\:flat
generator-settings={"layers"\:[],"biome"\:"minecraft\:plains","features"\:false,"structure_overrides"\:[]}
generate-structures=false
gamemode=adventure
online-mode=false
server-ip=127.0.0.1
server-port=25599
spawn-protection=0
view-distance=10
max-players=60
pause-when-empty-seconds=0
P
{ until grep -q 'Done (' run.log 2>/dev/null; do sleep .5; done
  for r in "-135 -270 135 -60" "-135 -48 135 175" "-135 176 135 200"; do echo "forceload add $r"; done; sleep 7
  cat build_calls.txt; echo "function sm:setup"; sleep 1
  echo "forceload remove all"; echo 'datapack disable "file/sm_build"'; echo "save-all flush"; echo stop
} | java -Xmx3G -jar "$jar" nogui > run.log 2>&1
rm -rf "Spear Mace Arena/datapacks/sm_build" "Spear Mace Arena/session.lock"
