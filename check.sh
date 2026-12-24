#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
temp_dir=$(mktemp -d)
trap 'rm -rf "$temp_dir"' EXIT
cc -std=c11 -Wall -Wextra studio/tests/make.c -o "$temp_dir/test"
"$temp_dir/test"
node playcard/verify.cjs
node playcard/build.cjs
if [ "${1:-}" = "--browser" ]; then
  node studio/tests/studio.cjs
  node studio/tests/projects.cjs
  node playcard/browser.cjs
fi
