#!/usr/bin/env bash
# Europos centro, V Golf ir Klaipėdos aikštės iš pirminių duomenų -> src/course/data/<klubas>.json
# Reikia: python3 su numpy scipy pillow opencv-python-headless laspy lazrs ir ~5 GB laisvos
# atminties. Klubai daromi po vieną, nes keli iš karto užpildo visą kompiuterio atmintį.
set -euo pipefail
cd "$(dirname "$0")/../.."
python=${PYTHON:-python3}
lapai() { case $1 in
  klaipeda) echo 24_57_03 24_57_04 24_57_08 24_57_09 24_58_23 24_58_24;;
  vgolf) echo 74_35_03 74_35_04 74_35_08 74_35_09 74_35_13 74_35_14;;
  europos) echo 76_37_14 76_37_15 76_37_19 76_37_20 76_37_24 76_37_25;;
esac; }
for klubas in ${@:-europos vgolf klaipeda}; do
  darbas=reference/duomenys/darbas/$klubas
  for lapas in $(lapai "$klubas"); do
    [ -f "$darbas/r_$lapas.npz" ] || "$python" tools/klubai/rastras.py "$klubas" "$lapas"   # lazerio taškai -> 0,5 m rastras
  done
  [ -f "$darbas/rasta.json" ] || "$python" tools/klubai/rasti.py "$klubas"                  # greenai, startai, bunkeriai iš reljefo ir atspindžio
  "$python" tools/klubai/"$klubas"-kontur.py   # kontūrai -> tools/klubai/<klubas>.json
  "$python" tools/klubai/gamyba.py "$klubas"   # reljefas, vanduo, medžiai, keliai -> žaidimo failas
  "$python" tools/klubai/patikra.py "$klubas"  # pavieniai lazerio taškai testams -> tests/relief/<klubas>.json
done
