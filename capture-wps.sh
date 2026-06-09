#!/usr/bin/env bash
# WPS capture launcher
# Usage:
#   ./capture-wps.sh              # default 50 states
#   ./capture-wps.sh 100          # custom max states
#   ./capture-wps.sh 100 0.5      # custom max states + faster settle

set -e

MAX_STATES="${1:-50}"
SETTLE="${2:-1.0}"

python3 /Users/mayankvashisht/Desktop/Scaler_Labs/rl-plugins/rl-discovery/scripts/autonomous_crawler.py \
    --app "WPS Office" \
    --out /Users/mayankvashisht/Desktop/Scaler_Labs/rl_wps/docs/reference \
    --max-states "$MAX_STATES" \
    --settle "$SETTLE" \
    --blacklist "writer,presentation,Buy Now"
