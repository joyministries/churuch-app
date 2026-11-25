#!/usr/bin/env bash
# Print the current public URL of the member app + API (single origin).
journalctl --user -u joy-api-tunnel --no-pager -n 400 \
  | sed -e 's/\x1b\[[0-9;]*m//g' \
  | grep -oE 'https://[a-z0-9]+\.app\.lhr\.life' | tail -1
