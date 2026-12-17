#!/usr/bin/env bash
# Tests deploy/nginx/default.conf together with deploy-gate (needs Docker):
#   bash deploy/bin/test-nginx.sh [path/to/generated/site]   # default .output/public
#
# The release tree lives in a Docker volume (native Linux file semantics, like the
# server's bind mount — Docker Desktop's macOS file sharing serves stale directory
# entries for a moment after a rename, which would make the swap test flaky).
# deploy-gate runs in python:3.11 (the server's Python), nginx in nginx:latest.
set -uo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../.." && pwd)"
SITE="${1:-$REPO/.output/public}"
WORK="$(mktemp -d)"
NAME="bl-nginx-test-$$"
VOL="bl-sites-test-$$"
PORT="${PORT:-18001}"
cleanup() { docker rm -f "$NAME" >/dev/null 2>&1; docker volume rm -f "$VOL" >/dev/null 2>&1; rm -rf "$WORK"; }
trap cleanup EXIT

pass=0; failed=0
ok()  { echo "  ✔ $1"; pass=$((pass + 1)); }
bad() { echo "  ✖ $1"; failed=$((failed + 1)); }

[ -f "$SITE/index.html" ] || { echo "no generated site at $SITE (run npm run generate)"; exit 1; }
docker volume create "$VOL" >/dev/null

gate() { # gate <command…>   (stdin is forwarded for `upload`)
  docker run --rm -i -v "$VOL:/sites" -v "$HERE:/gate:ro" -e DEPLOY_ROOT=/sites \
    -e SSH_ORIGINAL_COMMAND="$*" python:3.11-slim python3 /gate/deploy-gate
}
release() { # release <env> <id> <marker>: publish a copy of $SITE; /marker.txt tells releases apart
  rm -rf "$WORK/stage" && cp -R "$SITE" "$WORK/stage" && echo "$3" > "$WORK/stage/marker.txt"
  printf '{"sha":"test","env":"%s","builtAt":"2026-12-17T12:00:00Z","releaseId":"%s"}\n' "$1" "$2" > "$WORK/stage/version.json"
  tar -czf "$WORK/stage.tgz" -C "$WORK/stage" .
  gate upload "$1" "$2" < "$WORK/stage.tgz" >/dev/null && gate activate "$1" "$2" </dev/null >/dev/null
}

release production 20261217100000-aaaaaaa marker-one
release staging    20261217100000-aaaaaaa marker-one
docker run --rm httpd:2.4-alpine htpasswd -nbB staging secret 2>/dev/null \
  | docker run --rm -i -v "$VOL:/sites" python:3.11-slim sh -c 'cat > /sites/staging.htpasswd && chmod 644 /sites/staging.htpasswd'

cp "$HERE/../nginx/default.conf" "$WORK/default.conf"   # a copy: one test below edits it in place
docker run -d --name "$NAME" -p "$PORT:8001" \
  -v "$WORK/default.conf:/etc/nginx/conf.d/default.conf" \
  -v "$VOL:/var/www/sites:ro" nginx:latest >/dev/null
for _ in $(seq 1 30); do curl -s -o /dev/null "http://localhost:$PORT/" && break; sleep 0.5; done
docker exec "$NAME" nginx -t >/dev/null 2>&1 && ok "nginx -t accepts the config" || bad "nginx -t failed: $(docker exec "$NAME" nginx -t 2>&1)"

req()    { curl -s -o /dev/null -w '%{http_code}' -H "Host: $1" "http://localhost:$PORT$2" "${@:3}"; }
header() { curl -s -D - -o /dev/null -H "Host: $1" "http://localhost:$PORT$2" "${@:4}" | tr -d '\r' | grep -i "^$3:" | head -1; }
body()   { curl -s -H "Host: $1" "http://localhost:$PORT$2" "${@:3}"; }
check()  { [ "$1" = "$2" ] && ok "$3" || bad "$3 (got '$(echo "$1" | head -c 100)', want '$2')"; }
has()    { grep -qiE "$2" <<<"$1" && ok "$3" || bad "$3 (got: $(echo "$1" | head -c 100))"; }

echo "production"
P=beautylife.md
for path in / /ru /en /contacts /ru/contacts /preturi /ru/ceny /en/prices /servicii/masaj-chisinau /llms.txt /robots.txt /sitemap_index.xml /version.json; do
  check "$(req $P $path)" 200 "GET $path → 200"
done
check "$(req $P /definitely-missing)"        404 "unknown URL → 404 (not the home page)"
check "$(req $P /ru/definitely-missing)"     404 "unknown localized URL → 404"
check "$(req $P /.git/config)"               404 "dotfiles hidden"
check "$(req $P /404.html)"                  404 "/404.html is not directly served"
has "$(body $P /definitely-missing)" "<html" "404 response is the app's HTML error page"
check "$(req www.beautylife.md /contacts)"   301 "www → 301"
has "$(header www.beautylife.md /contacts location)" "^location: https://beautylife\.md/contacts$" "www redirects to the apex, same path, no :8001"
has "$(header $P / cache-control)" "no-cache" "HTML: Cache-Control no-cache"
has "$(header $P /robots.txt cache-control)" "no-cache" "robots.txt: no-cache"
asset="$(find "$SITE/_nuxt" -name '*.js' | head -1 | xargs basename)"
has "$(header $P /_nuxt/$asset cache-control)" "immutable" "/_nuxt/* is immutable"
has "$(header $P /og-image.jpg cache-control)" "max-age=86400" "og-image.jpg: 1 day, not immutable"
has "$(header $P /images/about-1.jpg cache-control)" "max-age=86400" "/images/*: 1 day"
has "$(header $P / strict-transport-security)" "max-age=31536000" "HSTS present"
has "$(header $P / x-content-type-options)" "nosniff" "nosniff present"
has "$(header $P /definitely-missing x-content-type-options)" "nosniff" "security headers also on 404 (always)"
has "$(header $P /llms.txt content-type)" "text/plain; charset=utf-8" "llms.txt is text/plain utf-8"
[ -z "$(header $P / x-robots-tag)" ] && ok "production is indexable (no X-Robots-Tag)" || bad "production must not send X-Robots-Tag"

echo "staging"
S=staging.beautylife.md
check "$(req $S /)"                          401 "no credentials → 401"
check "$(req $S / -u staging:wrong)"         401 "wrong password → 401"
check "$(req $S / -u staging:secret)"        200 "correct password → 200"
check "$(req $S /definitely-missing -u staging:secret)" 404 "unknown URL → 404"
has "$(header $S / x-robots-tag -u staging:secret)" "noindex" "X-Robots-Tag noindex"
has "$(header $S / cache-control -u staging:secret)" "no-store" "no-store"

echo "smoke test script (scripts/smoke-test.sh) against this stack"
SMOKE="bash $REPO/scripts/smoke-test.sh"
SMOKE_ATTEMPTS=1 $SMOKE "http://localhost:$PORT" 20261217100000-aaaaaaa >"$WORK/smoke.out" 2>&1 \
  && ok "smoke test passes for the live release" || { bad "smoke test should pass"; tail -8 "$WORK/smoke.out"; }
SMOKE_ATTEMPTS=1 $SMOKE "http://localhost:$PORT" 20250101000000-0000000 >"$WORK/smoke.out" 2>&1 \
  && bad "smoke test must fail when the live release is not the expected one" || ok "smoke test fails on a release mismatch"
docker exec "$NAME" sh -c "sed 's#=404;#/index.html;#' /etc/nginx/conf.d/default.conf > /tmp/spa.conf && cp /tmp/spa.conf /etc/nginx/conf.d/default.conf && nginx -s reload" >/dev/null 2>&1
sleep 1
SMOKE_ATTEMPTS=1 $SMOKE "http://localhost:$PORT" >"$WORK/smoke.out" 2>&1 \
  && bad "smoke test must catch the old SPA fallback (soft 404)" || ok "smoke test catches the old SPA-fallback (soft 404) config"
echo "atomic release swap (no nginx reload)"
check "$(body $P /marker.txt)" "marker-one" "serving release A"
release production 20261217110000-bbbbbbb marker-two
check "$(body $P /marker.txt)" "marker-two" "serving release B right after the swap"
[ "$(gate previous production </dev/null)" = "20261217100000-aaaaaaa" ] && ok "gate reports A as previous" || bad "gate previous"
gate activate production 20261217100000-aaaaaaa </dev/null >/dev/null
check "$(body $P /marker.txt)" "marker-one" "rollback to release A is instant too"
# hammer the site while swapping: not a single request may fail
fails=0
( for _ in $(seq 1 6); do
    gate activate production 20261217110000-bbbbbbb </dev/null >/dev/null
    gate activate production 20261217100000-aaaaaaa </dev/null >/dev/null
  done ) &
swapper=$!
while kill -0 "$swapper" 2>/dev/null; do
  code="$(req $P /contacts)"; [ "$code" = 200 ] || fails=$((fails + 1))
done
wait "$swapper"
[ "$fails" -eq 0 ] && ok "no failed requests during 12 swaps under load" || bad "$fails failed requests during swaps"

echo
echo "$pass passed, $failed failed"
[ "$failed" -eq 0 ]
