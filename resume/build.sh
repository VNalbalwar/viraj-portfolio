#!/usr/bin/env bash
# Builds the newest resume version (highest resume/vN) and publishes it to the
# website. Stops if it spills past one page.
set -euo pipefail
cd "$(dirname "$0")"

latest=$(ls -d v[0-9]* | sort -V | tail -1)
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT

pdflatex -interaction=nonstopmode -halt-on-error -output-directory="$out" "$latest/main.tex" >"$out/build.txt" ||
  { tail -20 "$out/build.txt"; exit 1; }

pages=$(pdfinfo "$out/main.pdf" | awk '/^Pages:/ {print $2}')
if [ "$pages" != "1" ]; then
  echo "$latest is $pages pages. The resume must fit on one." >&2
  exit 1
fi

cp "$out/main.pdf" "$latest/Viraj-Nalbalwar-Resume.pdf"
cp "$out/main.pdf" ../public/resumes/Viraj-Nalbalwar-Resume.pdf
echo "Published $latest to public/resumes/Viraj-Nalbalwar-Resume.pdf"
