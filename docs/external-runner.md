# External runner

The project does not depend on GitHub Actions. Any Linux machine with Git and Node.js 22+ can execute the same checks from a clean checkout of a reviewed commit:

```sh
git clone https://github.com/nomed/modelaka.git
cd modelaka
git checkout --detach <reviewed-commit>
node scripts/release-check.mjs
```

For offline development, use `node scripts/release-check.mjs --offline`. Offline success is not release qualification. The full command executes all checks, reports individual results, and exits nonzero on any failure. A successful full command establishes execution evidence, not human approval or publication authorization. Retain the output, exact commit SHA, Node version and UTC time.

## Hourly scanning

On a dedicated, read-only checkout, schedule the following command using cron or a systemd timer. Replace the paths with local deployment paths. The checkout must be updated separately from a trusted reviewed branch.

```sh
mkdir -p /var/lib/modelaka
flock -n /var/lib/modelaka/scan.lock sh -c 'cd /srv/modelaka && node scripts/check-releases.mjs > /var/lib/modelaka/scan.tmp && mv /var/lib/modelaka/scan.tmp /var/lib/modelaka/latest.json'
```

Example crontab: run the above command at minute 17 of each hour. A failed scan leaves the previous successful snapshot intact; its checkedAt timestamp must be treated as stale. Never publish failed checks as fresh evidence. No packages are installed, no inference calls are made and no tokens are required for registry reads.

This is a deployable recipe, not an activated schedule. Proposal generation and human review remain distinct from collection. Do not configure automatic merges. A deployment may use its own repository credentials for opening reviewed proposals, but never write credentials or deployment identifiers into this public project.

GitHub Actions is optional; the existing workflow may remain disabled or unavailable without preventing these commands from running. GitHub branch rules, if present, must still be respected.
