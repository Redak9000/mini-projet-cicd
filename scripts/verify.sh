#!/usr/bin/env bash
# Contrôle, depuis l'extérieur, l'état HTTP et la version réellement en service.
# Usage : verify.sh <url> <tag attendu>
set -euo pipefail

URL="${1:?Usage : verify.sh <url> <tag>}"
TAG="${2:?Usage : verify.sh <url> <tag>}"

STATUS=000
for _ in $(seq 1 10); do
  STATUS="$(curl -s -m 5 -o /dev/null -w '%{http_code}' "$URL/api/health" || true)"
  [ "$STATUS" = 200 ] && break
  sleep 2
done
echo "GET /api/health  -> HTTP $STATUS"
[ "$STATUS" = 200 ] || exit 1

BODY="$(curl -fsS -m 5 "$URL/api/version")"
echo "GET /api/version -> $BODY"
RUNNING="$(printf '%s' "$BODY" | sed -n 's/.*"tag":"\([^"]*\)".*/\1/p')"
if [ "$RUNNING" != "$TAG" ]; then
  echo "ERREUR : attendu $TAG, en service ${RUNNING:-inconnu}" >&2
  exit 1
fi
echo "OK : le tag en service est bien $TAG"
