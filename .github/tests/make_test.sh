#!/usr/bin/env bash
# Exercises the Makefile in throwaway copies, with fake docker-compose, yarn and browser commands.
set -euo pipefail

root=$(cd "$(dirname "$0")/../.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

mkdir "$tmp/bin"
for tool in corepack yarn docker-compose npm npx open xdg-open; do
	printf '#!/bin/sh\necho "%s $*" >> "$CALLS"\n' "$tool" > "$tmp/bin/$tool"
	chmod +x "$tmp/bin/$tool"
done
printf '#!/bin/sh\necho "%s"\n' '${FAKE_UNAME:-Linux}' > "$tmp/bin/uname"
chmod +x "$tmp/bin/uname"
export PATH="$tmp/bin:$PATH" CALLS="$tmp/calls"

fail() { echo "FAIL: $*" >&2; exit 1; }

fresh() {
	rm -rf "$tmp/repo" && mkdir "$tmp/repo"
	git -C "$root" ls-files -z | (cd "$root" && xargs -0 tar cf -) | tar xf - -C "$tmp/repo"
	: > "$CALLS"
	cd "$tmp/repo"
}

for name in ligo archetype; do
	fresh
	# a second run of the template's install must not be needed after the move
	make "init-$name" > /dev/null || fail "init-$name"
	for f in package.json .nvmrc .eslintrc.js .prettierrc.js .env; do
		[ -f "$f" ] || fail "init-$name: $f missing at the root"
	done
	[ ! -e ligo-template ] && [ ! -e archetype-template ] || fail "init-$name: template folders left"
	grep -q '^yarn install' "$CALLS" || fail "init-$name: dependencies not installed"
	grep -q '^xdg-open http://localhost:8000/' "$CALLS" || fail "init-$name: Linux should use xdg-open"
	if [ "$name" = archetype ]; then
		for target in compile genbinding test deploy; do
			make "archetype-$target" > /dev/null || fail "archetype-$target"
		done
	fi
	echo "ok init-$name"
done

fresh
echo "PGADMIN_PORT=1234" > .env
make init-ligo > /dev/null
grep -q '^PGADMIN_PORT=1234$' .env || fail "init overwrote an existing .env"
echo "ok existing .env kept"

fresh
FAKE_UNAME=Darwin make sandbox-start > /dev/null || fail "sandbox-start on macOS"
grep -q '^open http://localhost:8000/' "$CALLS" || fail "macOS should use open"
echo "ok sandbox-start on macOS"
