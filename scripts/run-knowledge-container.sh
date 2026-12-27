#!/bin/sh
# Immutable-image entrypoint. Persistent state must be mounted separately.
set -eu
umask 077
state=${MODELAKA_STATE_DIR:-/var/lib/modelaka/state}
backup_hour=${MODELAKA_BACKUP_HOUR_UTC:-03}
retention_days=${MODELAKA_BACKUP_RETENTION_DAYS:-30}
case "$backup_hour" in [01][0-9]|2[0-3]) ;; *) echo 'Invalid MODELAKA_BACKUP_HOUR_UTC' >&2; exit 2;; esac
case "$retention_days" in ""|*[!0-9]*) echo "Invalid MODELAKA_BACKUP_RETENTION_DAYS" >&2; exit 2;; esac
[ "$retention_days" -ge 7 ] && [ "$retention_days" -le 365 ] || { echo "Invalid MODELAKA_BACKUP_RETENTION_DAYS" >&2; exit 2; }
retention_minutes=$((retention_days * 1440))
case "$#" in
  0) force_backup=0 ;;
  1) [ "$1" = "--backup" ] || { echo 'Only --backup is supported' >&2; exit 2; }; force_backup=1 ;;
  *) echo 'Unexpected arguments' >&2; exit 2 ;;
esac
mkdir -p "$state"
chmod 0700 "$state"
[ "$(stat -c %u "$state")" = "$(id -u)" ] && [ "$(stat -c %a "$state")" = 700 ] || { echo 'BLOCKED: state directory must be owner-only (0700)' >&2; exit 2; }
if [ "$force_backup" -eq 1 ] || [ "$(date -u +%H)" = "$backup_hour" ]; then
  sh scripts/run-knowledge.sh --directory "$state" --backup
  # Prune only verified backup files, only after the new backup has passed reopen/integrity checks.
  find "$state" -maxdepth 1 -type f -name 'backup-*.db' -mmin "+$retention_minutes" -delete
else
  sh scripts/run-knowledge.sh --directory "$state"
fi
