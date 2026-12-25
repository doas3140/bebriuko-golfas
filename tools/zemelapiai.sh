#!/usr/bin/env bash
# Pagamina src/course/data/<klubas>.json iš reference/duomenys. Klubai daromi po
# vieną: vienam reikia iki ~5 GB atminties. ZINGSNIS – aukščių tinklelis metrais.
set -euo pipefail
cd "$(dirname "$0")/.."
export ZINGSNIS=${ZINGSNIS:-0.7} PYTHON=${PYTHON:-python3}
for klubas in ${@:-vilkes europos vgolf klaipeda}; do
  echo "== $klubas, aukščiai kas $ZINGSNIS m"
  if [ "$klubas" = vilkes ]; then bash tools/zemelapis/generuoti.sh; else bash tools/klubai/visi.sh "$klubas"; fi
done
