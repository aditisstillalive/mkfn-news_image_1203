#!/usr/bin/env bash
# build.sh — render poster/ to entry.png at 1024x1024 with the local judge-check (fails on any console error,
# page error, failed load or external request), then write a 300 px preview to check legibility at judge size.
# usage: tools/build.sh [shots-dir]
set -euo pipefail
cd "$(dirname "$0")/.."
shots=${1:-out/shots}
mkdir -p "$shots"
node ~/.makefun/judge-check.mjs poster / --shots "$shots" --size 1024x1024 --wait 800
shot=$(ls -t "$shots"/*.png | head -1)
cp "$shot" entry.png
python3 -I - "$shots" <<'PY'
import sys
from PIL import Image
im = Image.open('entry.png')
print('entry.png', im.size, im.mode)
im.convert('RGB').resize((300, 300), Image.LANCZOS).save(sys.argv[1] + '/preview300.png')
PY
ls -l entry.png
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
