#!/usr/bin/env bash
# Usage: scripts/set-issue-status.sh <issue-number> "<Todo|In Progress|Done>"
# Sets the Status of an issue on the CalculaNF project board (project 1 of vcasadei).
set -euo pipefail
issue=$1; status=$2; owner=vcasadei; project=1
pid=$(gh project view $project --owner $owner --format json --jq .id)
fid=$(gh project field-list $project --owner $owner --format json --jq '.fields[] | select(.name=="Status") | .id')
oid=$(gh project field-list $project --owner $owner --format json --jq ".fields[] | select(.name==\"Status\") | .options[] | select(.name==\"$status\") | .id")
iid=$(gh project item-list $project --owner $owner --format json --limit 200 --jq ".items[] | select(.content.number==$issue) | .id")
gh project item-edit --id "$iid" --project-id "$pid" --field-id "$fid" --single-select-option-id "$oid" >/dev/null
echo "#$issue -> $status"
