#!/usr/bin/env bash
set -euo pipefail
alter=$(( ( $(date +%s) - $(git log -1 --format=%ct) ) / 86400 ))
if (( alter < 30 )); then echo "Letzter Commit vor $alter Tagen, nichts zu tun."; exit 0; fi
date -u +%F > .github/zuletzt-aktiv
git add .github/zuletzt-aktiv
git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' commit -m "Zeitplan der Erinnerungen wachhalten"
git push
