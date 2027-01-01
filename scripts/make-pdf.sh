#!/usr/bin/env bash
# ملف PDF لكل درس: bash scripts/make-pdf.sh math-9   (يحتاج الموقع شغال على المنفذ 8123 و Chrome)
set -e
cd "$(dirname "$0")/.."
C="${CHROME:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
n=$(node -p "JSON.parse(require('fs').readFileSync('solutions/$1.json')).lessons.length")
T=$(mktemp -d -p .); trap 'rm -rf "$T"' EXIT
D=$(pwd -W 2>/dev/null || pwd)
for l in $(seq 1 "$n"); do
  "$C" --headless=new --disable-gpu --user-data-dir="$D/$T/$l" --no-pdf-header-footer --virtual-time-budget=8000 \
    --print-to-pdf="$D/solutions/$1-$l.pdf" "http://localhost:8123/solutions.html?b=$1&l=$l" 2>/dev/null &
  (( l % 4 )) || wait
done
wait
