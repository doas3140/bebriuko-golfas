#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export PYTHONDONTWRITEBYTECODE=1
for script in build verify preview; do
    /usr/bin/blender -b --factory-startup --python-exit-code 1 --python "blender/$script.py"
done
