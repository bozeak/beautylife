# Server setup (one time)

Source of truth for everything that runs on the VPS. Day-to-day deploys need none of
this: GitHub Actions builds the site and talks to `bin/deploy-gate` (see
[docs/DEPLOYMENT.md](../docs/DEPLOYMENT.md)). Do these steps once, **staging first**.

| File | Goes to | Purpose |
|---|---|---|
| `bin/deploy-gate` | `~/beautylife_md/bin/deploy-gate` | the only command the CI key may run |
| `nginx/default.conf` | `~/beautylife_md/nginx/default.conf` | serves `sites/<env>/current`, real 404s, headers, caching, www redirect, staging auth |
| `compose.yml` | `~/beautylife_md/compose.yml` | mounts `./sites` into the nginx container |
| `caddy/beautylife.caddy` | the beautylife block in `~/caddy_proxy/Caddyfile` | pass-through for the three hostnames |

Placeholders: `<server>` = the VPS address, `<user>` = the SSH user that owns `~/beautylife_md`.

> **Two single-file bind mounts** (`nginx/default.conf` and `Caddyfile`) are mounted into
> containers as *files*. Editors and `sed -i` replace the file with a new inode, and the
> container keeps seeing the old one. Always overwrite in place: `cat new-file > target`.

## 0. Back up what exists

```bash
cd ~/beautylife_md
d=$(date +%F)
cp nginx/default.conf nginx/default.conf.bak-$d
cp compose.yml compose.yml.bak-$d
cp ~/caddy_proxy/Caddyfile ~/caddy_proxy/Caddyfile.bak-$d
```

## 1. Release tree, seeded with what is live now (no downtime)

```bash
cd ~/beautylife_md
mkdir -p sites/uploads sites/production/releases sites/staging/releases bin
id="$(date -u +%Y%m%d%H%M%S)-$(git -C app rev-parse --short HEAD)"
cp -a app/.output/public "sites/production/releases/$id"
chmod -R a+rX sites
ln -s "releases/$id" sites/production/current      # relative link: resolves inside the container too
```

## 2. Install the gate

From your machine, in the repo:

```bash
scp deploy/bin/deploy-gate <user>@<server>:beautylife_md/bin/deploy-gate
ssh <user>@<server> chmod 755 beautylife_md/bin/deploy-gate
```

## 3. nginx + compose (one container re-create, ~2 s)

```bash
# from your machine
scp deploy/nginx/default.conf deploy/compose.yml <user>@<server>:/tmp/
# on the server
cd ~/beautylife_md
cat /tmp/default.conf > nginx/default.conf          # in place, see the note above
cat /tmp/compose.yml  > compose.yml
docker compose up -d                                 # re-creates beautylife_site with the ./sites mount
docker exec beautylife_site nginx -t
curl -sI https://beautylife.md/ | head -1            # 200
curl -sI https://beautylife.md/nope | head -1        # 404 (was 200 before)
```

nginx now serves `sites/production/current`. The old `app/` checkout is untouched and
stays as an instant fallback (restore the `.bak-*` files and `docker compose up -d`).

## 4. Staging

1. **DNS** (Cloudflare): add `A staging → <server IP>`, proxied (orange cloud), like the apex.
2. **Password** (kept out of shell history; the file sits next to, not inside, the web root):
   ```bash
   cd ~/beautylife_md
   read -rs PW && docker run --rm httpd:2.4-alpine htpasswd -nbB staging "$PW" > sites/staging.htpasswd
   chmod 644 sites/staging.htpasswd; unset PW
   ```
   Store the same password as the `STAGING_BASIC_AUTH` secret (`staging:<password>`).
3. **Caddy** (shared file, so validate first, overwrite in place, then *reload*, never restart):
   ```bash
   # prepare the new Caddyfile = the current one with the beautylife block replaced by
   # deploy/caddy/beautylife.caddy; check it before touching the live file
   docker run --rm -v ~/caddy_proxy/Caddyfile.new:/etc/caddy/Caddyfile:ro caddy:2.10-alpine \
     caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
   cat ~/caddy_proxy/Caddyfile.new > ~/caddy_proxy/Caddyfile
   docker exec caddy_proxy-caddy-1 caddy reload --config /etc/caddy/Caddyfile
   ```
   `reload` swaps the config without dropping connections. Other sites in that file are not
   touched. Rollback: `cat ~/caddy_proxy/Caddyfile.bak-<date> > ~/caddy_proxy/Caddyfile` and reload again.

## 5. CI key

On your machine (the private key goes only into GitHub, never into the repo):

```bash
ssh-keygen -t ed25519 -N '' -C github-actions-beautylife -f ./beautylife_deploy_key
```

On the server, append the **public** key with its restrictions to `~/.ssh/authorized_keys`:

```
restrict,command="/home/<user>/beautylife_md/bin/deploy-gate" ssh-ed25519 AAAA… github-actions-beautylife
```

`restrict` disables shell, pty, forwarding and agent; `command=` pins the only thing the
key can run. (`bash deploy/bin/test-ssh-gate.sh` proves this against a real sshd.) Check:

```bash
ssh -i ./beautylife_deploy_key <user>@<server> "list production"   # prints the seeded release id
ssh -i ./beautylife_deploy_key <user>@<server> "id"                # refused
```

Pin the server's host key (compare the fingerprints, then keep the scan output):

```bash
ssh-keyscan -t ed25519 <server>                                   # → DEPLOY_KNOWN_HOSTS
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub                  # on the server: must match
```

## 6. GitHub

```bash
# environments + secrets (repeat for --env production)
for env in staging production; do
  gh secret set DEPLOY_HOST        --env $env --body '<server>'
  gh secret set DEPLOY_USER        --env $env --body '<user>'
  gh secret set DEPLOY_SSH_KEY     --env $env < ./beautylife_deploy_key
  gh secret set DEPLOY_KNOWN_HOSTS --env $env --body "$(ssh-keyscan -t ed25519 <server> 2>/dev/null)"
done
gh secret set STAGING_BASIC_AUTH --env staging --body 'staging:<password>'
# optional, production only: purge Cloudflare after each deploy
gh secret set CF_ZONE_ID   --env production --body '<zone id>'
gh secret set CF_API_TOKEN --env production --body '<token with Zone → Cache Purge>'
# optional public IDs for the tracking code (repository variables, not secrets)
gh variable set GOOGLE_ADS_ID --body 'AW-…'
gh variable set META_PIXEL_ID --body '…'
```

Then push a commit to `staging` and watch Actions → **Deploy**. Delete the private key
file from your machine once it is stored in GitHub.

## 7. Clean up (after about a week of trouble-free deploys)

Stop deploying by hand and remove what the new flow replaced: `~/beautylife_md/app`
(a git checkout with 414 MB of `node_modules`), `~/beautylife_md/app.old`, and the stale
Bitbucket `.git` in `~/beautylife_md`. The server no longer needs Node for this site.
