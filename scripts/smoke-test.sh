#!/usr/bin/env bash
# Post-deploy smoke test against a live URL.
#
#   scripts/smoke-test.sh <base-url> [expected-release-id]
#
# Env:
#   SMOKE_AUTH   "user:password" for the (basic-auth protected) staging site
#
# Every request carries a random ?cb= query so Cloudflare/browser caches cannot
# hide the state of the origin. Each check is retried a few times to ride out
# a symlink swap or a slow first request. Exit code 1 if anything is wrong.
set -uo pipefail

BASE="${1:?usage: smoke-test.sh <base-url> [expected-release-id]}"
BASE="${BASE%/}"
EXPECT="${2:-}"
AUTH=()
[ -n "${SMOKE_AUTH:-}" ] && AUTH=(-u "$SMOKE_AUTH")

ATTEMPTS="${SMOKE_ATTEMPTS:-5}"
DELAY="${SMOKE_DELAY:-3}"
failures=0

cb() { echo "cb=$(date +%s)$RANDOM"; }

# fetch <path> → sets STATUS and BODY (retrying while the status is wrong)
fetch() {
  local path="$1" want="$2" sep="?" i
  [[ "$path" == *\?* ]] && sep="&"
  for i in $(seq 1 "$ATTEMPTS"); do
    BODY="$(curl -sS --max-time 20 -w $'\n%{http_code}' ${AUTH[@]+"${AUTH[@]}"} "$BASE$path$sep$(cb)" 2>/dev/null)"
    STATUS="${BODY##*$'\n'}"
    BODY="${BODY%$'\n'*}"
    [ "$STATUS" = "$want" ] && return 0
    [ "$i" -lt "$ATTEMPTS" ] && sleep "$DELAY"
  done
  return 1
}

pass() { echo "  ✔ $1"; }
fail() { echo "  ✖ $1"; failures=$((failures + 1)); }

expect_status() { # expect_status <path> <status>
  if fetch "$1" "$2"; then pass "$1 → $2"; else fail "$1 → $STATUS (expected $2)"; fi
}

echo "Smoke test: $BASE${EXPECT:+ (expecting release $EXPECT)}"

for path in / /ru /en /contacts /ru/contacts /preturi /ru/ceny /en/prices /servicii/masaj-chisinau /llms.txt /robots.txt /sitemap_index.xml; do
  expect_status "$path" 200
done

# unknown URLs must be real 404s, not the home page
expect_status "/definitely-missing-$RANDOM" 404

# which build is live?
if fetch /version.json 200; then
  release="$(printf '%s' "$BODY" | sed -n 's/.*"releaseId"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p')"
  env_name="$(printf '%s' "$BODY" | sed -n 's/.*"env"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p')"
  if [ -z "$release" ]; then
    fail "/version.json has no releaseId: $BODY"
  elif [ -n "$EXPECT" ] && [ "$release" != "$EXPECT" ]; then
    fail "live release is $release, expected $EXPECT"
  else
    pass "live release is $release ($env_name)"
  fi
else
  fail "/version.json → $STATUS (expected 200)"
  env_name=""
fi

# content sanity
if fetch / 200; then
  case "$BODY" in *"<h1"*) pass "home page has an <h1>";; *) fail "home page has no <h1>";; esac
  case "$BODY" in *"Chișinău"*|*"Кишинёв"*|*"Chisinau"*) pass "home page mentions the city";; *) fail "home page does not mention the city";; esac
fi
if fetch /robots.txt 200; then
  if [ "$env_name" = "staging" ]; then
    case "$BODY" in *"Disallow: /"*) pass "staging robots.txt blocks crawlers";; *) fail "staging robots.txt must block crawlers";; esac
  else
    case "$BODY" in *"Disallow: /"$'\n'*|*"Disallow: /") fail "production robots.txt blocks crawlers";; *) pass "production robots.txt allows crawlers";; esac
  fi
fi

echo
if [ "$failures" -gt 0 ]; then
  echo "✖ smoke test failed ($failures problem(s))"
  exit 1
fi
echo "✔ smoke test passed"
