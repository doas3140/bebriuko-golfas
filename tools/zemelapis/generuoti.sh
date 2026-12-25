#!/usr/bin/env bash
# Iš pirminių duomenų (reference/duomenys) sukuria src/course/data/*.json.
# Reikia: python3 su numpy scipy pillow opencv-python-headless laspy lazrs
set -euo pipefail
cd "$(dirname "$0")/../.."
python=${PYTHON:-python3}
mkdir -p reference/duomenys/darbas && cd reference/duomenys/darbas
ln -sf ../../../tools/zemelapis/* .
ln -sfn ../lidar lid
ln -sf ../ortofoto/ort10lt.png full.png
ln -sf ../ortofoto/ort10lt-pradzia.npy full_o.npy
ln -sf ../osm/map.json osm.json
pids=()
for t in 14 15 19 20; do [ -f r$t.npz ] || { "$python" raster.py $t & pids+=($!); }; done
for p in "${pids[@]}"; do wait "$p"; done
"$python" pits2.py   # bunkerių kontūrai iš nuotraukos ir duobės iš reljefo
"$python" final.py   # reljefas, vanduo, greenai
"$python" stage3.py  # medžiai, miškas, viržynai, keliai, pastatai
"$python" stage4.py  # startai, vėliavos, žaidimo linijos, eksportas
