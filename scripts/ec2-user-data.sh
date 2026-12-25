#!/usr/bin/env bash
# À coller dans « User data » au lancement de l'instance (Ubuntu Server 24.04 LTS).
set -euxo pipefail
apt-get update
apt-get install -y docker.io curl
systemctl enable --now docker
usermod -aG docker ubuntu
