#!/usr/bin/env bash
# Expo dev server for the Joy Ministries app, run under systemd so the tunnel
# survives shell exits and network changes.
set -euo pipefail
cd /home/unknwn/church-app/app
export EXPO_NO_TELEMETRY=1
exec /home/unknwn/.local/bin/npx expo start --tunnel --port 8081 --clear
