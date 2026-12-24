#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
temp_dir=$(mktemp -d)
trap 'rm -rf "$temp_dir"' EXIT
cc -std=c11 -Wall -Wextra studio/tests/make.c -o "$temp_dir/test"
"$temp_dir/test"
cc -std=c11 -Wall -Wextra studio/tests/bridge.c -o "$temp_dir/bridge"
"$temp_dir/bridge"
cc -std=c11 -Wall -Wextra studio/tests/maze.c -o "$temp_dir/maze"
"$temp_dir/maze"
cc -std=c11 -Wall -Wextra firmware/main/native.c firmware/test.c -o "$temp_dir/native"
"$temp_dir/native"
node playcard/verify.cjs
node playcard/build.cjs
if [ "${1:-}" = "--browser" ]; then
  bash sdk/test.sh
  node studio/tests/bridge.cjs
  node studio/tests/maker.cjs
  node studio/tests/cavern.cjs
  node studio/tests/studio.cjs
  node studio/tests/projects.cjs
  node studio/tests/hub.cjs
  node studio/tests/bank.cjs
  node studio/tests/gallery.cjs
  node playcard/browser.cjs
fi
