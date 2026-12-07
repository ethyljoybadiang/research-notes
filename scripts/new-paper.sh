#!/usr/bin/env bash
# Create a new paper note from the template and add it to the reading log.
# Usage: ./scripts/new-paper.sh <citation-key> "<Paper title>" [year]
set -euo pipefail

if [ $# -lt 2 ]; then
  echo "Usage: $0 <citation-key> \"<Paper title>\" [year]" >&2
  exit 1
fi

key="$1"; title="$2"; year="${3:-}"
root="$(cd "$(dirname "$0")/.." && pwd)"
note="$root/papers/$key.md"
today="$(date +%F)"

if [ -e "$note" ]; then
  echo "Note already exists: papers/$key.md" >&2
  exit 1
fi

# Escape characters that are special in sed replacements.
esc() { printf '%s' "$1" | sed -e 's/[\/&|]/\\&/g'; }

sed -e "s|{{KEY}}|$(esc "$key")|g" \
    -e "s|{{TITLE}}|$(esc "$title")|g" \
    -e "s|{{DATE}}|$today|g" \
    "$root/templates/paper-note.md" > "$note"

if [ -n "$year" ]; then
  sed -i.bak -e "s|^year:.*|year: $year|" "$note" && rm -f "$note.bak"
fi

printf '| %s | %s | %s | reading |  | %s | [note](papers/%s.md) |\n' \
  "$key" "$title" "$year" "$today" "$key" >> "$root/reading-log.md"

echo "Created papers/$key.md and added it to reading-log.md"
