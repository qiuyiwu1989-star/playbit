#!/bin/bash
set -eu
cd "$(dirname "$0")/src"
zig="${ZIG:-zig}"
t=$(mktemp -d)
trap 'rm -rf "$t"' EXIT
clang --target=arm-none-eabi -mcpu=arm7tdmi -c start.s -o "$t/start.o"
compile_game(){
 local source="$1" rom="$2" preview="$3" marker="$4" title="$5"
 shift 5
 clang --target=arm-none-eabi -mcpu=arm7tdmi -mthumb -O2 -ffreestanding -fno-builtin -Wall -Werror -c "$source" -o "$t/game.o"
 "$zig" ld.lld -T rom.ld --oformat=binary "$t/start.o" "$t/game.o" -o "$t/rom.bin"
 python3 - "$t/rom.bin" "$rom" "$marker" "$title" <<'PY'
from pathlib import Path
import sys
b=bytearray(Path(sys.argv[1]).read_bytes())
assert b[3]==0xea and len(b)<32768 and b.count(sys.argv[3].encode())==1
assert len(sys.argv[4])==18
b[0xa0:0xb3]=sys.argv[4].encode()+bytes([150])
b[0xbd]=(-sum(b[0xa0:0xbd])-25)&255
Path(sys.argv[2]).write_bytes(b.ljust(32768,b'\xff'))
PY
 clang --target=wasm32 -DPREVIEW -O3 -ffreestanding -fno-builtin -c "$source" -o "$t/preview.o"
 "$zig" wasm-ld --no-entry --export=begin --export=triggered --export=settings --export=frame --export=state --export-memory "$@" "$t/preview.o" -o "$preview"
}
compile_game game.c template.gba preview.wasm GBXSC002 'STAR CATCH  SC26HB' --export=points
compile_game bridge.c bridge.gba bridge.wasm PBXBR001 'LIGHT BRIDGEBR26HB' --export=preview_question --export=ambient --export=phase --export=match --export=crossings --export=illuminate
compile_game maze.c maze.gba maze.wasm PBXMA001 'CRYSTAL CAVEMZ26HB' --export=location --export=crystals --export=victory --export=gait
