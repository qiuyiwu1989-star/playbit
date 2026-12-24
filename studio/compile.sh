#!/bin/bash
set -eu
cd "$(dirname "$0")/src"
zig="${ZIG:-zig}"
t=$(mktemp -d)
trap 'rm -rf "$t"' EXIT
clang --target=arm-none-eabi -mcpu=arm7tdmi -c start.s -o "$t/start.o"
clang --target=arm-none-eabi -mcpu=arm7tdmi -mthumb -O2 -ffreestanding -fno-builtin -Wall -Werror -c game.c -o "$t/game.o"
"$zig" ld.lld -T rom.ld --oformat=binary "$t/start.o" "$t/game.o" -o "$t/rom.bin"
python3 - "$t/rom.bin" <<'PY'
from pathlib import Path
import sys
b=bytearray(Path(sys.argv[1]).read_bytes())
assert b[3]==0xea and len(b)<32768 and b.count(b'GBXSC002')==1
b[0xa0:0xb3]=b'STAR CATCH  SC26HB\x96'
b[0xbd]=(-sum(b[0xa0:0xbd])-25)&255
Path('template.gba').write_bytes(b.ljust(32768,b'\xff'))
PY
clang --target=wasm32 -DPREVIEW -O3 -ffreestanding -fno-builtin -c game.c -o "$t/preview.o"
"$zig" wasm-ld --no-entry --export=begin --export=settings --export=frame --export=state --export=points --export-memory "$t/preview.o" -o preview.wasm
