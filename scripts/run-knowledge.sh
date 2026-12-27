#!/bin/sh
# Run only on an operator-owned Linux filesystem with flock; do not bypass this wrapper.
set -eu
umask 077
if [ "$#" -lt 2 ] || [ "$#" -gt 3 ] || [ "$1" != --directory ]; then
  echo 'Usage: sh scripts/run-knowledge.sh --directory /operator-owned/directory [--backup]' >&2
  exit 2
fi
if [ "$#" -eq 3 ] && [ "$3" != --backup ]; then exit 2; fi
command -v flock >/dev/null || { echo 'BLOCKED: flock required' >&2; exit 1; }
dir=$(cd "$2" && pwd -P)
root=$(cd "$(dirname "$0")/.." && pwd -P)
case "$dir/" in "$root/"*) echo 'BLOCKED: directory must be outside repository' >&2; exit 2;; esac
[ "$(stat -c %u "$dir")" = "$(id -u)" ] && [ "$(stat -c %a "$dir")" = 700 ] || { echo 'BLOCKED: owner-only directory (0700) required' >&2; exit 2; }
[ ! -L "$dir/maintenance.lock" ] || { echo 'BLOCKED: lock symlink' >&2; exit 2; }
# All archive writers must use this lock; do not delete the lock file.
# Exit 75 means another cycle owns the lock; no stale PID cleanup or lock-file deletion.
exec flock -n -E 75 "$dir/maintenance.lock" node "$root/scripts/run-knowledge.mjs" --directory "$dir" ${3:+"$3"}
