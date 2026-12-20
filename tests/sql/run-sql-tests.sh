#!/usr/bin/env bash
# Runs the schema and security tests against a local PostgreSQL server.
# Usage: bash tests/sql/run-sql-tests.sh   (needs psql; see README)
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
DB="${PGDATABASE:-stockease_test}"
PSQL="${PSQL:-psql}"
$PSQL -X -q -v ON_ERROR_STOP=1 -d postgres -c "drop database if exists $DB" >/dev/null 2>&1
$PSQL -X -q -v ON_ERROR_STOP=1 -d postgres -c "create database $DB" >/dev/null || exit 1
OUT=$($PSQL -X -v ON_ERROR_STOP=1 -d "$DB" \
   -f "$HERE/00-supabase-stub.sql" \
   -f "$HERE/../../supabase/schema.sql" \
   -f "$HERE/rls-tests.sql" 2>&1)
STATUS=$?
echo "$OUT" | grep -E 'NOTICE:  (PASS|FAIL)' | sed -E 's/.*NOTICE:  //'
echo "$OUT" | grep -q 'ERROR' && echo "$OUT" | grep 'ERROR' | head -5
PASS=$(echo "$OUT" | grep -c 'NOTICE:  PASS')
FAIL=$(echo "$OUT" | grep -c 'NOTICE:  FAIL')
echo "SQL tests: $PASS passed, $FAIL failed (psql exit $STATUS)"
[ "$STATUS" -eq 0 ] && [ "$FAIL" -eq 0 ]
