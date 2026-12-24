#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
node playcard/build.cjs
cd studio
bash compile.sh
python3 bundle.py
