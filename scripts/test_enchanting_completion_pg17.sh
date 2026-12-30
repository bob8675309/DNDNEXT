#!/usr/bin/env bash
set -euo pipefail
receipts=$(cat "$1")
[[ "$receipts" =~ ^[a-zA-Z0-9+/]+=*$ ]]
db=$(docker run -d --network none --rm -e POSTGRES_PASSWORD=disposable-only -e POSTGRES_DB=workshop_fixture postgres:17)
trap 'docker rm -f "$db" >/dev/null' EXIT
test "$(docker inspect -f '{{.HostConfig.NetworkMode}}' "$db")" = none
for i in {1..60}; do
  if docker exec "$db" pg_isready -h 127.0.0.1 -U postgres -d workshop_fixture >/dev/null; then break; fi
  sleep 1
done
{
  printf "SET workshop.receipts = '%s';\n" "$receipts"
  sed '/^-- INSTALL ORIGINAL$/r sql/20260617_01_enchanting_completion_v1.sql' scripts/fixtures/enchanting_completion_pg17.sql
} | docker exec -i "$db" psql -X -U postgres -d workshop_fixture -v ON_ERROR_STOP=1
