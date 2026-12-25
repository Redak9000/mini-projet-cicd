#!/usr/bin/env bash
# Exécuté sur l'instance EC2 : remplace le conteneur en service par l'image demandée.
# Usage : deploy.sh <image:tag>
# Si GHCR_USER est défini, le jeton GHCR est lu sur l'entrée standard.
set -euo pipefail

IMAGE="${1:?Usage : deploy.sh <image:tag>}"
NAME="${APP_NAME:-mini-projet-cicd}"
HOST_PORT="${HOST_PORT:-80}"
URL="http://127.0.0.1:${HOST_PORT}"
EXPECTED="${IMAGE##*:}"

if [ -n "${GHCR_USER:-}" ]; then
  # Identifiants gardés dans un dossier temporaire, effacé à la fin.
  DOCKER_CONFIG="$(mktemp -d)"
  export DOCKER_CONFIG
  trap 'rm -rf "$DOCKER_CONFIG"' EXIT
  docker login ghcr.io -u "$GHCR_USER" --password-stdin >/dev/null 2>&1
fi

start() {
  docker rm -f "$NAME" >/dev/null 2>&1 || true
  docker run -d --name "$NAME" --restart unless-stopped \
    -p "${HOST_PORT}:3000" "$1" >/dev/null
}

healthy() {
  local body
  for _ in $(seq 1 20); do
    if curl -fsS -m 3 "$URL/api/health" >/dev/null 2>&1 &&
       body="$(curl -fsS -m 3 "$URL/api/version" 2>/dev/null)" &&
       [[ "$body" == *"\"tag\":\"$1\""* ]]; then
      return 0
    fi
    sleep 1
  done
  return 1
}

PREVIOUS="$(docker inspect -f '{{.Config.Image}}' "$NAME" 2>/dev/null || true)"
echo "Version précédente : ${PREVIOUS:-aucune}"

# Le téléchargement précède l'arrêt : si le tag n'existe pas, rien n'est interrompu.
echo "Téléchargement : $IMAGE"
docker pull -q "$IMAGE" >/dev/null

if start "$IMAGE" && healthy "$EXPECTED"; then
  echo "Version en service : $IMAGE"
  exit 0
fi

echo "ÉCHEC : $IMAGE ne répond pas correctement" >&2
docker logs --tail 20 "$NAME" >&2 || true
if [ -n "$PREVIOUS" ]; then
  echo "Retour à $PREVIOUS" >&2
  start "$PREVIOUS"
  healthy "${PREVIOUS##*:}" && echo "Version précédente rétablie" >&2
fi
exit 1
