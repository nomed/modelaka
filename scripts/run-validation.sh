#!/bin/sh
# Read-only external runner entry point. No GitHub Actions, credentials or model calls.
set -eu
cd "$(dirname "$0")/.."
exec node scripts/release-check.mjs "$@"
