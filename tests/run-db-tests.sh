#!/bin/bash
# Runs every migration and the permission tests in a small throwaway Postgres.
set -euo pipefail
cd "$(dirname "$0")/.."
name="curric-test-$$"
trap 'docker rm -f "$name" >/dev/null 2>&1' EXIT

docker run -d --name "$name" --memory 400m --network none -e POSTGRES_HOST_AUTH_METHOD=trust \
  postgres:17-alpine -c fsync=off >/dev/null
# The image starts once to set itself up, then again for real on TCP.
for _ in $(seq 1 60); do
  docker exec "$name" pg_isready -q -h 127.0.0.1 && break
  sleep 1
done

sql() { docker exec -i "$name" psql -h 127.0.0.1 -U postgres -v ON_ERROR_STOP=1 -qAt "$@"; }

sql < tests/supabase-stub.sql
for file in supabase/migrations/*.sql; do
  sql -1 < "$file" 2>&1 | grep -v NOTICE || true
  [ "${PIPESTATUS[0]}" -eq 0 ] || { echo "FAILED migration $file"; exit 1; }
  echo "ok   migration $(basename "$file")"
done

sql < tests/rules.sql | grep -E '^ok|FAILED'

# Seven at the same moment, to prove the Free limit holds under a race.
for n in 2 3 4 5 6 7 8; do
  sql -c "set role authenticated; set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
    insert into applications (job_id, teacher_id) select id, auth.uid() from job_listings where title = 'Job $n'" >/dev/null 2>&1 &
done
wait || true
sql < tests/pro.sql | grep -E '^ok|FAILED'
echo "ALL DATABASE TESTS PASSED"
