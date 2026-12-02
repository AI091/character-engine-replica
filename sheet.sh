#!/usr/bin/env bash
# sheet.sh <name> <WxH> <query> : screenshot the test sheet (every style, pose or character in one image)
cd "$(dirname "$0")"
timeout 90 chromium --headless=new --no-sandbox --disable-gpu --hide-scrollbars --allow-file-access-from-files --window-size="${2/x/,}" --virtual-time-budget=5000 --enable-logging=stderr --v=0 --screenshot="$PWD/shots/$1.png" "file://$PWD/test/sheet.html?$3" 2>&1 | grep -E "CONSOLE|Uncaught" | head -8
ls -la "shots/$1.png" | awk '{print $5}'
