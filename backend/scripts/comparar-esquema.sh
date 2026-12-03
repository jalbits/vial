#!/usr/bin/env bash
# Demuestra que el MODELO no cambió: compara el esquema (solo estructura) de la base contra la línea base
# guardada antes de empezar (../evidencias/esquema-ANTES.sql). Ignora las líneas \restrict/\unrestrict,
# un token aleatorio que pg_dump 18 escribe en cada volcado y que no es parte del esquema.
# Uso: ./scripts/comparar-esquema.sh [base]      (por defecto: vial_rtf6)
set -euo pipefail
BASE="${1:-vial_rtf6}"
PGBIN="${PGBIN:-/opt/homebrew/opt/postgresql@18/bin}"
AQUI="$(cd "$(dirname "$0")" && pwd)"
EVID="$AQUI/../../evidencias"
limpiar() { grep -v '^\\\(un\)\{0,1\}restrict '; }

"$PGBIN/pg_dump" -s --no-owner --no-privileges -d "$BASE" | limpiar > "$EVID/esquema-DESPUES.sql"
limpiar < "$EVID/esquema-ANTES.sql" > "$EVID/.antes-limpio.tmp"
if diff -u "$EVID/.antes-limpio.tmp" "$EVID/esquema-DESPUES.sql" > "$EVID/diferencias-esquema.txt"; then
  echo "OK: el esquema de '$BASE' es IDÉNTICO a la línea base (0 diferencias)."
  echo "(sin diferencias en el esquema de '$BASE')" > "$EVID/diferencias-esquema.txt"
else
  echo "DIFERENCIAS en el esquema de '$BASE' respecto de la línea base. Ver $EVID/diferencias-esquema.txt"; rm -f "$EVID/.antes-limpio.tmp"; exit 1
fi
rm -f "$EVID/.antes-limpio.tmp"
