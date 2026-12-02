#!/usr/bin/env bash
# shot.sh <name> <WxH> <query> : screenshot the built page at a point in the score
cd "$(dirname "$0")"
timeout 90 chromium --headless=new --no-sandbox --hide-scrollbars --window-size="${2/x/,}" --virtual-time-budget="${4:-6000}" --enable-logging=stderr --v=0 --screenshot="$PWD/shots/$1.png" "file://$PWD/index.html?$3" 2>&1 | grep -E "CONSOLE|Uncaught|Error" | head -8
ls -la "shots/$1.png" | awk '{print $5}'
