# Modelaka Knowledge Runtime — Kubernetes

Status: deployment candidate only. OCI image published and Cosign signature verified; no Five StorageClass has been qualified for this workload, and the CronJob defaults to `suspend: true`. Five's managed PostgreSQL service is also not yet qualified; see [Five #216](https://github.com/retex-iconic/five/issues/216).

## Published image candidate — 2026-12-27

- Source revision: `e887643700c9c71787d937249c1a54a6731937bb`
- Immutable image: `ghcr.io/nomed/modelaka@sha256:9fa3c7d8261801ffd531ff9a14767230d2a40c2e9d1ba497abff0a419d17b183`
- Platform: `linux/amd64`
- BuildKit SBOM and provenance: attached to the OCI image
- Signature: Cosign keyless signature; GitHub Actions OIDC identity and issuer verification passed.
- Publication run: https://github.com/nomed/modelaka/actions/runs/52138920382

Use this digest, not the source-SHA tag, in the deployment values. Package visibility was not changed; configure a read-only image pull secret if the package remains private.

## Runtime contract

- Node.js 22.23.2 image; immutable source revision stamped at build time. The image contains no Git history and has a read-only application tree.
- One hourly Kubernetes CronJob. `concurrencyPolicy: Forbid` plus the existing host-local `flock` protects the single SQLite writer.
- One persistent `ReadWriteOnce` PVC. The archive, journal and verified SQLite backups stay on this volume. These same-volume backups do not protect against loss of the PVC, node or cluster; external replication and restore qualification are required before production use. No service, ingress, ServiceAccount token, credentials or provider account is required for the two currently enabled public sources.
- Runs as UID/GID 10001, read-only root filesystem, dropped Linux capabilities, RuntimeDefault seccomp, memory-backed `/tmp`.
- Egress is limited to cluster DNS and public HTTPS; ingress is denied. Review the Five CNI's NetworkPolicy enforcement before activation.
- At 03:00 UTC, the same hourly run performs the existing verified backup path. Only after a successful backup are backup files older than 30 days pruned. Other hours run collection without backup.
- The CronJob is suspended by default. A qualified image digest and an explicitly selected Five StorageClass are mandatory; no default storage is assumed.

## Build and qualify locally

From a clean checkout:

```sh
REVISION="$(git rev-parse HEAD)"
docker build --build-arg SOURCE_REVISION="$REVISION" -t modelaka-knowledge:"$REVISION" .
```

The CI image gate runs the full native suite inside the image, then executes two real cycles against the same temporary persistent mount. The first cycle also creates and reopens a verified backup. This is a runner qualification, not a Five deployment.

## Five prerequisites — not yet observed

The current Five lab record says no storage component or database volume is installed. ADR-0009's local static provisioner remains a proposal and is not qualified for this workload. Before deployment:

1. Qualify and install the approved storage provisioner and StorageClass with a `Retain` reclaim policy. Ensure the volume filesystem can be mounted with group 10001 and permits an owner-only 0700 state subdirectory. Do not assume the default StorageClass.
2. Build and publish the image from a reviewed `main` commit to GHCR, record its immutable `sha256` digest and grant the cluster only read access through an externally managed `imagePullSecret`.
3. Verify Cilium/NetworkPolicy enforcement and outbound DNS/HTTPS from the namespace.
4. Create the namespace and PVC, render and inspect the chart, then install it suspended. Verify mount ownership, free space, archive integrity and backup restore before enabling the schedule.
5. Set `suspend=false` only after explicit operator approval. Observe at least one scheduled run and its receipt before declaring the service active.

## Render

```sh
helm lint . \
  --set image.digest=sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa \
  --set storage.storageClassName=FIVE_QUALIFIED_CLASS

helm template modelaka . --namespace modelaka \
  --set image.digest=sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa \
  --set storage.storageClassName=FIVE_QUALIFIED_CLASS
```

The sample digest and StorageClass are placeholders, not deployable values. Never commit credentials, kubeconfig, archive files or backups.

## Install only after Five storage and image gates

The chart intentionally refuses to render without a real immutable image digest and an explicitly qualified StorageClass. After those two prerequisites, first install it suspended:

```sh
helm upgrade --install modelaka deploy/kubernetes/modelaka \
  --namespace modelaka --create-namespace \
  --set image.digest=sha256:REAL_PUBLISHED_IMAGE_DIGEST \
  --set storage.storageClassName=REAL_FIVE_STORAGE_CLASS \
  --set-string imagePullSecrets[0].name=ghcr-readonly
```

Check the PVC is `Bound`, the pod identity can create the 0700 state directory, and the rendered NetworkPolicy is enforced. Keep `suspend=true` while checking mount ownership, free space, archive integrity, backup restore and outbound source access.

Only after those checks and explicit operational approval, repeat the same command with `--set suspend=false`. Confirm one actual scheduled receipt and the verified backup age before calling the service active. No installation or activation has been performed by this change.
