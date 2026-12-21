#!/usr/bin/env bash
# claude-audit-template: on-stop v2 (canónica en ~/.claude/skills/claude-code-audit/templates/on-stop.sh; no editar a mano)
# Stop hook: si scripts/check.sh falla, exit 2 con el output para que Claude lo arregle; tope de 3 reintentos por sesión;
# no repite el check si el árbol no cambió desde el último OK. check.sh: 0 = OK, 3 = OK con checks salteados, otro = falla.
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
# Corridas sin humano que ya chequean por su cuenta lanzan Claude con CLAUDE_SKIP_STOP_CHECK=1.
[ -n "${CLAUDE_SKIP_STOP_CHECK:-}" ] && { echo "on-stop: salteado (CLAUDE_SKIP_STOP_CHECK)"; exit 0; }
session=$(sed -n 's/.*"session_id"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p')
state="/tmp/claude-stop-$(basename "$PWD")-${session:-$PPID}"
fingerprint=$( { git rev-parse HEAD; git diff HEAD
  git ls-files --others --exclude-standard -z | xargs -0 sh -c 'stat -f "%N %z %m" "$@" 2>/dev/null || stat -c "%n %s %Y" "$@"' _
} 2>/dev/null | shasum | cut -d' ' -f1)

[ "$(cat "$state.ok" 2>/dev/null)" = "$fingerprint" ] && { echo "on-stop: sin cambios desde el último check OK"; exit 0; }

n=$(( $(cat "$state" 2>/dev/null || echo 0) + 1 ))
if [ "$n" -gt 3 ]; then
  rm -f "$state"
  echo "on-stop: 3 reintentos agotados, dejo pasar" >&2
  exit 0
fi

out=$(perl -e 'alarm shift; exec @ARGV' 170 scripts/check.sh 2>&1)
rc=$?
if [ "$rc" -eq 0 ] || [ "$rc" -eq 3 ]; then
  rm -f "$state"
  [ "$rc" -eq 0 ] && echo "$fingerprint" > "$state.ok"
  echo "on-stop: $(printf '%s\n' "$out" | tail -1)"
  exit 0
fi

echo "$n" > "$state"
{
  echo "on-stop: scripts/check.sh falló (intento $n de 3). Arreglá y volvé a terminar:"
  printf '%s\n' "$out" | tail -60
  [ "$rc" -eq 142 ] && echo "(se cortó a los 170 s: achicá lo que corre o pasalo a CI)"
} >&2
exit 2
