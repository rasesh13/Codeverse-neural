#!/usr/bin/env bash
set -euo pipefail

# Regenerate SVG and PNG exports for all Mermaid diagrams in docs/diagrams/
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC_DIR="$ROOT_DIR/docs/diagrams"
OUT_DIR="$ROOT_DIR/docs/images/diagrams"

mkdir -p "$OUT_DIR"

for mmd in "$SRC_DIR"/*.mmd; do
  name="$(basename "$mmd" .mmd)"
  echo "Rendering $name.mmd -> SVG & PNG..."
  npx --yes @mermaid-js/mermaid-cli -i "$mmd" -o "$OUT_DIR/$name.svg" -b transparent
  npx --yes @mermaid-js/mermaid-cli -i "$mmd" -o "$OUT_DIR/$name.png" -b white -s 2
done

echo "All diagrams rendered to $OUT_DIR"
