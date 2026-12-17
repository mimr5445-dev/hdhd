#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SRC="$ROOT/shaders/source"
OUT="$ROOT/shaders/compiled"
mkdir -p "$OUT"

if ! command -v glslangValidator >/dev/null 2>&1; then
  echo "ERROR: glslangValidator not installed." >&2
  exit 1
fi

count=0
for shader in "$SRC"/*.vert "$SRC"/*.frag; do
  [ -e "$shader" ] || continue
  base="$(basename "$shader")"
  spv="$OUT/${base}.spv"
  glslangValidator -V --target-env vulkan1.1 "$shader" -o "$spv"
  if command -v spirv-val >/dev/null 2>&1; then
    spirv-val --target-env vulkan1.1 "$spv"
  fi
  bytes=$(wc -c < "$spv")
  echo "[OK] $base -> compiled/${base}.spv (${bytes} bytes, SPIR-V valid)"
  count=$((count + 1))
done
echo "Compiled and validated $count shader(s)."
