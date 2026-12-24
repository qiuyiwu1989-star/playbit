#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
temp_dir=$(mktemp -d)
trap 'rm -rf "$temp_dir"' EXIT
cc -std=c11 -Wall -Wextra studio/tests/make.c -o "$temp_dir/test"
"$temp_dir/test"
cc -std=c11 -Wall -Wextra studio/tests/bridge.c -o "$temp_dir/bridge"
"$temp_dir/bridge"
node playcard/verify.cjs
node playcard/build.cjs
if [ "${1:-}" = "--browser" ]; then
  bash sdk/test.sh
  node studio/tests/bridge.cjs
  node studio/tests/maker.cjs
  node studio/tests/studio.cjs
  node studio/tests/projects.cjs
  node playcard/browser.cjs
fi
