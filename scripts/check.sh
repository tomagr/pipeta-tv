#!/bin/bash
# Sale 0 si todo pasó, 3 si pasó pero salteó checks (no cachear), otro si algo falló.
# Checks rápidos de la UI web lint + tests (la CI además exige cobertura con test:coverage). Android (gradle) no entra: baja dependencias y tarda.
set -u
cd "$(dirname "$0")/.." || exit 1
if [ ! -d node_modules ]; then
  echo "SALTEADO: falta node_modules, no corrí ningún check (npm ci)"
  exit 3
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
