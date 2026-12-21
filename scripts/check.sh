#!/bin/bash
# Checks rápidos de la UI web (los mismos de la CI): lint + tests. Android (gradle) no entra: baja dependencias y tarda.
set -u
cd "$(dirname "$0")/.." || exit 1
if [ ! -d node_modules ]; then
  echo "check.sh: falta node_modules; corré 'npm ci' (lo que usa la CI) y reintentá. No instalo a ciegas." >&2
  exit 1
fi
fails=()
npm run lint || fails+=("npm run lint")
npm test || fails+=("npm test")
if [ ${#fails[@]} -gt 0 ]; then
  echo "FALLARON:" >&2
  printf ' - %s\n' "${fails[@]}" >&2
  exit 1
fi
echo "check.sh: todo OK"
