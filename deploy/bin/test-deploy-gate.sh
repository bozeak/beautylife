#!/usr/bin/env bash
# Local tests for deploy-gate (no server needed):  bash deploy/bin/test-deploy-gate.sh
# Uses a throwaway DEPLOY_ROOT and the PYTHON env var (default python3).
set -uo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
GATE="$HERE/deploy-gate"
PY="${PYTHON:-python3}"
WORK="$(mktemp -d)"
export DEPLOY_ROOT="$WORK/sites"
trap 'rm -rf "$WORK"' EXIT

pass=0
failed=0
ok()   { echo "  ✔ $1"; pass=$((pass + 1)); }
bad()  { echo "  ✖ $1"; failed=$((failed + 1)); }

# gate <command…>  (stdin passed through)
gate() { SSH_ORIGINAL_COMMAND="$*" "$PY" "$GATE"; }
expect_ok()   { local d="$1"; shift; if gate "$@" >/dev/null 2>"$WORK/err"; then ok "$d"; else bad "$d: $(cat "$WORK/err")"; fi; }
expect_fail() { local d="$1"; shift; if gate "$@" >/dev/null 2>"$WORK/err" </dev/null; then bad "$d (should have failed)"; else ok "$d"; fi; }

make_site() { # make_site <dir> <label>
  mkdir -p "$1/_nuxt" && echo "<h1>$2</h1>" > "$1/index.html" && echo "js" > "$1/_nuxt/app.js"
}

A=20261217100000-aaaaaaa
B=20261217110000-bbbbbbb

echo "happy path"
make_site "$WORK/siteA" A; make_site "$WORK/siteB" B; make_site "$WORK/siteC" C
tar -czf "$WORK/a.tgz" -C "$WORK/siteA" .
tar -czf "$WORK/b.tgz" -C "$WORK/siteB" .
tar -czf "$WORK/c.tgz" -C "$WORK/siteC" .

expect_ok "upload A" upload staging $A < "$WORK/a.tgz"
expect_ok "activate A" activate staging $A
[ "$(gate current staging)" = "$A" ] && ok "current is A" || bad "current is A"
[ "$(readlink "$DEPLOY_ROOT/staging/current")" = "releases/$A" ] && ok "relative symlink" || bad "relative symlink"
[ "$(cat "$DEPLOY_ROOT/staging/current/index.html")" = "<h1>A</h1>" ] && ok "content served via symlink" || bad "content served via symlink"
gate upload staging $B < "$WORK/b.tgz" >/dev/null && out="$(gate activate staging $B)"
[[ "$out" == "current=$B previous=$A" ]] && ok "activate B reports previous A" || bad "activate B output: $out"
[ "$(gate previous staging)" = "$A" ] && ok "previous is A" || bad "previous is A"
expect_ok "rollback = activate existing A" activate staging $A
[ "$(gate current staging)" = "$A" ] && ok "current back to A" || bad "current back to A"
mode="$("$PY" -c 'import os,sys; print(oct(os.stat(sys.argv[1]).st_mode & 0o777)[2:])' "$DEPLOY_ROOT/staging/releases/$A/index.html")"
[ "$mode" = "644" ] && ok "files are 644" || bad "file mode is $mode"
[ "$(gate list staging | head -1)" = "$B" ] && ok "list newest first" || bad "list order"
expect_ok "environments are separate" upload production $A < "$WORK/a.tgz"
[ ! -e "$DEPLOY_ROOT/production/current" ] && ok "production untouched by staging activate" || bad "production isolation"

echo "prune keeps newest 5 + live"
for i in 1 2 3 4 5 6 7; do
  id="2026121800000$i-ddddddd"; gate upload staging "$id" < "$WORK/c.tgz" >/dev/null && gate activate staging "$id" >/dev/null
done
expect_ok "prune" prune staging
[ "$(gate list staging | wc -l | tr -d ' ')" = "5" ] && ok "5 releases remain" || bad "release count $(gate list staging | wc -l)"
[ -d "$DEPLOY_ROOT/staging/releases/$(gate current staging)" ] && ok "live release kept" || bad "live release kept"

echo "hostile input"
expect_fail "empty command (shell login)"      ""
expect_fail "unknown command"                  rm -rf /
expect_fail "unknown environment"              activate dev $A
expect_fail "path-like environment"            activate ../etc $A
expect_fail "bad release id"                   activate staging ../../x
expect_fail "release id with shell chars"      'activate staging 20261217100000-aaaaaaa;id'
expect_fail "extra arguments"                  activate staging $A extra
expect_fail "activate unknown release"         activate staging 20300101000000-eeeeeee
expect_fail "re-upload existing release"       upload staging $B < "$WORK/b.tgz"

mkdir "$WORK/evil" && cd "$WORK/evil" || exit 1
echo ok > index.html
ln -s /etc evil-link && tar -czf "$WORK/symlink.tgz" index.html evil-link && rm evil-link
expect_fail "archive with symlink" upload staging 20270101000000-1111111 < "$WORK/symlink.tgz"
"$PY" - "$WORK" <<'EOF'
import io, sys, tarfile
w = sys.argv[1]
def make(path, name, data=b"x", type_=tarfile.REGTYPE):
    with tarfile.open(path, "w:gz") as t:
        i = tarfile.TarInfo("index.html"); i.size = 2; t.addfile(i, io.BytesIO(b"ok"))
        e = tarfile.TarInfo(name); e.size = len(data); e.type = type_
        t.addfile(e, io.BytesIO(data))
make(f"{w}/dotdot.tgz", "../../escape.txt")
make(f"{w}/abs.tgz", "/tmp/escape-abs.txt")
make(f"{w}/hard.tgz", "hl", b"", tarfile.LNKTYPE)
make(f"{w}/dev.tgz", "dev", b"", tarfile.CHRTYPE)
with tarfile.open(f"{w}/noindex.tgz", "w:gz") as t:
    e = tarfile.TarInfo("other.html"); e.size = 1; t.addfile(e, io.BytesIO(b"x"))
EOF
expect_fail "archive with ../ path"     upload staging 20270101000000-2222222 < "$WORK/dotdot.tgz"
expect_fail "archive with absolute path" upload staging 20270101000000-3333333 < "$WORK/abs.tgz"
expect_fail "archive with hardlink"      upload staging 20270101000000-4444444 < "$WORK/hard.tgz"
expect_fail "archive with device node"   upload staging 20270101000000-5555555 < "$WORK/dev.tgz"
expect_fail "archive without index.html" upload staging 20270101000000-6666666 < "$WORK/noindex.tgz"
expect_fail "not a gzip archive"         upload staging 20270101000000-7777777 < "$WORK/siteA/index.html"
expect_fail "empty upload"               upload staging 20270101000000-8888888 < /dev/null
[ ! -e "$WORK/escape.txt" ] && [ ! -e /tmp/escape-abs.txt ] && ok "nothing written outside the root" || bad "ESCAPE: file written outside root"
[ -z "$(ls "$DEPLOY_ROOT/uploads/staging" 2>/dev/null)" ] && ok "failed uploads leave no residue" || bad "residue: $(ls "$DEPLOY_ROOT/uploads/staging")"

echo
echo "$pass passed, $failed failed"
[ "$failed" -eq 0 ]
