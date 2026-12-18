# Deployment

Merging to a branch deploys it. Nothing is built or edited on the server.

| Branch | Environment | URL | Extra |
|---|---|---|---|
| `staging` | staging | https://staging.beautylife.md | password-protected, `noindex`, no analytics |
| `main` | production | https://beautylife.md | version tag + GitHub Release |

```
feature branch ─PR─► staging ──(verify on staging)──PR──► main
                       │                                    │
                       ▼                                    ▼
            CI: lint, build, verify          CI: lint, build, verify
            Deploy: build → upload → swap → smoke test → (auto-rollback on failure)
```

## Everyday workflow

1. Branch off `staging`, make the change, open a PR into `staging`. **CI** must pass
   (lint, `nuxt generate`, `scripts/verify-build.mjs`, server-config tests).
2. Merge → **Deploy** builds and publishes to staging. Check it at staging.beautylife.md.
3. Open a PR `staging` → `main`, merge → **Deploy** publishes to production, then tags
   the release (`v2026.12.17.1`) and creates a GitHub Release with notes generated from
   the merged PRs.

Hotfix: branch off `main`, PR into `main`, then merge `main` back into `staging`.

## What a deploy does

1. **Plan:** environment from the branch; release id `YYYYMMDDHHMMSS-<sha7>`; for
   production, the next tag of the day.
2. **Build** (Node from `.nvmrc`): `npm ci`, lint, `nuxt generate` with
   `BASE_URL` of the target (staging also disables analytics and gets `Disallow: /`),
   writes `version.json`, runs `npm run verify`.
3. **Deploy:** `tar | ssh gate "upload …"`, then `ssh gate "activate …"` which repoints
   `sites/<env>/current` with one atomic rename. nginx follows the symlink, so there is no
   reload and no downtime (tested: 12 swaps under load, 0 failed requests).
4. **Smoke test** (`scripts/smoke-test.sh`): key pages answer 200, an unknown URL answers
   404, `/version.json` carries the release that was just deployed. On failure the previous
   release is re-activated automatically and the run fails.
5. Production only: prune old releases (the last 5 are kept), optionally purge the
   Cloudflare cache, create the tag and release.

Concurrent deploys to one environment queue; they never overlap.

## What is live? / versions

* `https://beautylife.md/version.json` → `sha`, `env`, `releaseId`, `tag`, `builtAt`, link to the run.
* Releases: <https://github.com/bozeak/beautylife/releases> (production deploys only).
* Every release also exists on the server as `sites/<env>/releases/<releaseId>` and, for 14
  days, as the `site-<releaseId>` artifact of its workflow run.

## Rollback

Actions → **Rollback** → *Run workflow* → environment + `previous` (or a release id).
It swaps the symlink back (seconds) and smoke-tests the result. To make the rollback
permanent, revert the bad change on the branch; the next deploy would otherwise
publish it again.

## GitHub configuration

Environments `staging` and `production` (Settings → Environments). Add *required
reviewers* to `production` if you want a manual approval before each live deploy.

| Name | Where | Used for |
|---|---|---|
| `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS` | environment secrets (both) | SSH to the gate. Without them the run builds and verifies, then skips the deploy with a notice |
| `DEPLOY_PORT` | environment secret (optional) | non-default SSH port |
| `STAGING_BASIC_AUTH` | staging secret, `user:password` | smoke test through the basic auth |
| `CF_ZONE_ID`, `CF_API_TOKEN` | production secrets (optional) | cache purge after each deploy |
| `GOOGLE_ADS_ID`, `GOOGLE_ADS_LEAD_LABEL`, `META_PIXEL_ID` | repository variables (optional) | tracking IDs baked into the production build |

Recommended branch protection (Settings → Branches): `main` and `staging` require the
**CI / Lint, build, verify** check and a pull request.

## Server side

Status: server setup (runbook steps 0–6) and GitHub secrets were completed on 2026-12-18;
this document's first PR was the first deploy through the pipeline.

nginx (`deploy/nginx/default.conf`) owns all site behaviour: real 404s, `www` → apex
redirect, security headers, `Cache-Control` per path (HTML `no-cache`, `/_nuxt/*` immutable,
images one day), staging basic auth. Caddy only terminates TLS. The CI key can run **only**
`deploy/bin/deploy-gate` (upload / activate / current / previous / list / prune); it has
no shell and cannot reach Docker. One-time setup: [deploy/README.md](../deploy/README.md).

## Running the checks locally

```bash
npm run lint && npm run generate && npm run verify     # what CI runs first
bash deploy/bin/test-deploy-gate.sh                    # gate logic + hostile archives
bash deploy/bin/test-nginx.sh                          # nginx config + gate + smoke test (Docker)
bash deploy/bin/test-ssh-gate.sh                       # restricted key vs a real sshd (Docker)
bash scripts/smoke-test.sh https://beautylife.md       # against a live site
```

## Troubleshooting

* **Deploy ran but "nothing was deployed" notice:** the environment has no deploy secrets yet.
* **Smoke test failed and rolled back:** open the run log; the failing check is named. The
  bad release stays on the server under its id for inspection.
* **`ssh gate` fails with "Host key verification failed":** `DEPLOY_KNOWN_HOSTS` is stale
  (server re-installed?). Re-run `ssh-keyscan -t ed25519 <host>`, compare the fingerprint
  on the server, update the secret.
* **Tag number off:** the tag counter is the number of existing `vYYYY.MM.DD.*` tags + 1;
  deleting tags can reuse a number.
