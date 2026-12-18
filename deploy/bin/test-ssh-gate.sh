#!/usr/bin/env bash
# Tests the real security boundary: a restricted CI key against a real sshd.
#   bash deploy/bin/test-ssh-gate.sh      (needs Docker; ~1 minute the first time)
#
# Starts a Debian container with openssh-server + python3 and installs the key
# exactly as deploy/README.md describes:
#     restrict,command="/home/deploy/beautylife_md/bin/deploy-gate" ssh-ed25519 …
# then checks that the key can deploy, and can do nothing else.
set -uo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="$(mktemp -d)"
NAME="bl-sshd-test-$$"
IMAGE="bl-sshd-test"
PORT="${PORT:-22222}"
cleanup() { docker rm -f "$NAME" >/dev/null 2>&1; rm -rf "$WORK"; }
trap cleanup EXIT

pass=0; failed=0
ok()  { echo "  ✔ $1"; pass=$((pass + 1)); }
bad() { echo "  ✖ $1"; failed=$((failed + 1)); }

# ── image: sshd + python3 + the gate, key installed with the production options ──
mkdir -p "$WORK/ctx"
ssh-keygen -q -t ed25519 -N '' -C ci-test -f "$WORK/key"
cp "$HERE/deploy-gate" "$WORK/ctx/deploy-gate"
printf 'restrict,command="/home/deploy/beautylife_md/bin/deploy-gate" %s\n' "$(cat "$WORK/key.pub")" > "$WORK/ctx/authorized_keys"
cat > "$WORK/ctx/Dockerfile" <<'EOF'
FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssh-server python3 && mkdir /run/sshd
RUN useradd -m -s /bin/bash deploy && passwd -l deploy >/dev/null && mkdir -p /home/deploy/.ssh /home/deploy/beautylife_md/bin
COPY deploy-gate /home/deploy/beautylife_md/bin/deploy-gate
COPY authorized_keys /home/deploy/.ssh/authorized_keys
RUN chmod 755 /home/deploy/beautylife_md/bin/deploy-gate && chmod 700 /home/deploy/.ssh && chmod 600 /home/deploy/.ssh/authorized_keys \
 && chown -R deploy:deploy /home/deploy
CMD ["/usr/sbin/sshd", "-D", "-e"]
EOF
docker build -q -t "$IMAGE" "$WORK/ctx" >/dev/null || { echo "image build failed"; exit 1; }
docker run -d --name "$NAME" -p "127.0.0.1:$PORT:22" "$IMAGE" >/dev/null
for _ in $(seq 1 30); do ssh-keyscan -p "$PORT" 127.0.0.1 >/dev/null 2>&1 && break; sleep 0.5; done

SSH=(ssh -i "$WORK/key" -p "$PORT" -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o LogLevel=ERROR deploy@127.0.0.1)
run() { "${SSH[@]}" "$@" 2>"$WORK/err"; }

ID=20261217100000-aaaaaaa
mkdir -p "$WORK/site/_nuxt" && echo "<h1>hi</h1>" > "$WORK/site/index.html" && echo js > "$WORK/site/_nuxt/a.js"

echo "what the key is for"
tar -czf - -C "$WORK/site" . | run "upload staging $ID" >/dev/null && ok "upload over ssh (stdin streamed)" || bad "upload: $(cat "$WORK/err")"
out="$(run "activate staging $ID")"; [ "$out" = "current=$ID previous=none" ] && ok "activate prints current/previous" || bad "activate printed '$out' $(cat "$WORK/err")"
[ "$(run "current staging")" = "$ID" ] && ok "current" || bad "current"
[ "$(run "list staging")" = "$ID" ] && ok "list" || bad "list"
docker exec "$NAME" test -L /home/deploy/beautylife_md/sites/staging/current && ok "release is live as a symlink in the deploy user's home" || bad "no symlink"
[ "$(docker exec "$NAME" stat -c %a /home/deploy/beautylife_md/sites/staging/current/index.html)" = 644 ] && ok "files are world-readable (nginx can read them)" || bad "file mode"

echo "what the key must NOT be able to do"
"${SSH[@]}" </dev/null >"$WORK/out" 2>"$WORK/err" && bad "interactive login allowed" || { grep -q "not allowed" "$WORK/err" && ok "no interactive shell" || bad "no shell, but unexpected error: $(cat "$WORK/err")"; }
run "id" >/dev/null && bad "ran 'id'" || ok "cannot run arbitrary commands (id)"
run "cat /etc/passwd" >/dev/null && bad "read /etc/passwd" || ok "cannot read files (cat /etc/passwd)"
run "bash -c 'touch /tmp/pwned'" >/dev/null && bad "ran bash" || ok "cannot run bash"
docker exec "$NAME" test -e /tmp/pwned && bad "/tmp/pwned was created" || ok "nothing was executed (no /tmp/pwned)"
run 'activate staging $(touch /tmp/pwned2)' >/dev/null && bad "injection accepted" || ok "command substitution is not interpreted"
run 'upload staging 20261217100000-aaaaaaa; touch /tmp/pwned3' >/dev/null </dev/null && bad "injection accepted" || ok "';' injection is rejected"
leftovers="$(docker exec "$NAME" sh -c 'ls /tmp/pwned* 2>/dev/null')"
[ -z "$leftovers" ] && ok "no injected file exists" || bad "injection executed: $leftovers"
echo x > "$WORK/f"
scp -q -i "$WORK/key" -P "$PORT" -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o LogLevel=ERROR "$WORK/f" deploy@127.0.0.1:/tmp/f >/dev/null 2>&1 && bad "scp worked" || ok "scp is refused"
docker exec "$NAME" test -e /tmp/f && bad "scp wrote /tmp/f" || ok "scp wrote nothing"
printf 'put %s /tmp/g\n' "$WORK/f" | sftp -q -b - -i "$WORK/key" -P "$PORT" -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o LogLevel=ERROR deploy@127.0.0.1 >/dev/null 2>&1 && bad "sftp worked" || ok "sftp is refused"
docker exec "$NAME" test -e /tmp/g && bad "sftp wrote /tmp/g" || ok "sftp wrote nothing"
# port forwarding: the tunnel may open locally, but the server must refuse every connection through it
"${SSH[@]}" -f -N -L "127.0.0.1:$((PORT + 1)):127.0.0.1:22" 2>/dev/null
sleep 1
banner="$( (exec 3<>"/dev/tcp/127.0.0.1/$((PORT + 1))" && head -c 8 <&3) 2>/dev/null || true)"
[ "$banner" = "SSH-2.0-" ] && bad "port forwarding reached sshd through the tunnel" || ok "port forwarding is refused (restrict)"
pkill -f "L 127.0.0.1:$((PORT + 1)):" 2>/dev/null || true
run "activate production $ID" >/dev/null && bad "activated a release that was never uploaded to production" || ok "cannot activate a release that does not exist"

echo
echo "$pass passed, $failed failed"
[ "$failed" -eq 0 ]
