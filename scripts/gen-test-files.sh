#!/usr/bin/env bash
# Generate mock .zip files for testing the SHA-256 checksum UI.
# Usage: ./scripts/gen-test-files.sh [output-dir]
#   default output-dir = ./test-files

set -euo pipefail

OUT_DIR="${1:-./test-files}"
mkdir -p "$OUT_DIR"

# name : count-in-MB
FILES=(
  "mock-128m.zip:128"
  "mock-500m.zip:500"
  "mock-2g.zip:2048"
)

for entry in "${FILES[@]}"; do
  name="${entry%%:*}"
  size_mb="${entry##*:}"
  path="$OUT_DIR/$name"

  if [[ -f "$path" ]]; then
    echo "skip: $path already exists"
    continue
  fi

  echo "==> generating $path (${size_mb} MiB)"
  dd if=/dev/urandom of="$path" bs=1M count="$size_mb" status=progress
done

echo
echo "Done. Files:"
ls -lh "$OUT_DIR"

echo
echo "Reference SHA-256:"
sha256sum "$OUT_DIR"/mock-*.zip
