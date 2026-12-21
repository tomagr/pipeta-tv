#!/bin/bash
# Stop hook: corre scripts/check.sh; exit 2 si falla (hasta 3 reintentos, al 4º deja pasar).
root="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "$0")/../.." && pwd)}"
counter="/tmp/claude-stop-pipeta-tv-$PPID"
n=$(cat "$counter" 2>/dev/null || echo 0)
if out=$(timeout 110 "$root/scripts/check.sh" 2>&1); then
  rm -f "$counter"
else
  if [ "$n" -ge 3 ]; then
    rm -f "$counter"
  else
    echo $((n + 1)) > "$counter"
    echo "$out" >&2
    echo "check.sh falló (intento $((n + 1))/3): arreglá antes de cerrar." >&2
    exit 2
  fi
fi
echo "on-stop: listo"
exit 0
