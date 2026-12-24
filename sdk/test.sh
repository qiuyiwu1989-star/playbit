#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
playbit(){ node sdk/cli.cjs "$@"; }
playbit new bridge "$d/a.json"
playbit set "$d/a.json" "$d/b.json" trigger=1 threshold=55 goal=5
playbit new quiz "$d/c.json"
playbit new star "$d/star.json"
playbit check "$d"/*.json playcard/*.json examples/*.json
playbit card "$d/b.json" "$d/card.pbc"
playbit extract "$d/card.pbc" "$d/from-card.json"
playbit build "$d/from-card.json" "$d/demo.gba"
mkdir -p "$d/sd/roms/gba"
playbit sd "$d/b.json" "$d/sd"
cmp "$d/demo.gba" "$d/sd/roms/gba/"*.gba
echo 'preserve' > "$d/sd/roms/gba/"*.gba
if playbit sd "$d/b.json" "$d/sd" 2>/dev/null; then exit 1; fi
grep -qx preserve "$d/sd/roms/gba/"*.gba
if playbit set "$d/a.json" "$d/invalid.json" threshold=42 2>/dev/null; then exit 1; fi
test ! -f "$d/invalid.json"
echo "SDK and simulated SD round trip passed."

playbit native examples/晶洞探险.playbit.json "$d/level.h"
cmp firmware/main/cavern_asset.h "$d/level.h"
