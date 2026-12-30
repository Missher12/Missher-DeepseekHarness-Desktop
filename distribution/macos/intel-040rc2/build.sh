#!/bin/sh
# Run from a fresh copy of this directory outside the packaging repository.
set -eu
umask 022
cd "$(dirname "$0")"
test "$(uname -sm)" = 'Darwin x86_64'
test "$(pnpm --version)" = 11.28.5
test "$(node -p 'process.arch')" = x64
test "$(node -v)" = v24.22.3
test -z "${PYTHONOPTIMIZE:-}"
command -v rg >/dev/null
for path in source native output inapp/artifacts inapp/shell extracted build.log; do
  if test -e "$path"; then echo "Use a fresh directory. Found $path" >&2; exit 1; fi
done
export LAB="$PWD" TAG=desktop-v0.4.0-rc.2.intel.1
git clone --depth 1 --single-branch --branch dsh-v0.4.0-rc.2 \
  https://github.com/deepseek-ai/deepseek-harness.git source
node source-version.mjs
mkdir native output
curl --fail --location --proto '=https' --proto-redir '=https' \
  'https://registry.npmjs.org/@deepseek-ai/dsh-cua-macos/-/dsh-cua-macos-0.4.0-rc.2.tgz' -o native/macos.tgz
node -e 'require("node:assert/strict").equal(require("node:crypto").createHash("sha512").update(require("node:fs").readFileSync("native/macos.tgz")).digest("base64"),"EJdV3YgZmvKeTalOs6KoW7VRVQGmSORkdu5rEE2mna3o5ViLHQEP8KGi8s88NF8JhLXehH5xnM1AqSbvlYbj4w==")'
tar -xzf native/macos.tgz -C native
(cd source && pnpm install --frozen-lockfile)
source/node_modules/.bin/tsx include-cua.mjs --verify-source
export TARGET="$PWD/source/apps/desktop/.desktop-build/targets/mac-x64"
export APP="$TARGET/unsigned-artifacts/mac/DeepSeek Harness.app"
export DSH_TYPESCRIPT_COMPILER=typescript7 DSH_SKIP_CUA_HELPER_BUILD=1
export NODE_DISABLE_COMPILE_CACHE=1 PYTHONDONTWRITEBYTECODE=1
export GOMAXPROCS="${GOMAXPROCS:-6}"
echo 'Building the desktop app. See build.log for progress.'
node build-intel-official.mjs >build.log 2>&1 || { tail -40 build.log >&2; exit 1; }

node --test inapp/tests/policy.test.mjs
xcrun swiftc -O -target x86_64-apple-macosx13.0 inapp/Restart.swift -o inapp/dsh-intel-restart
codesign --force --sign - inapp/dsh-intel-restart
node inapp/package.mjs
python3 zip-direct.py trial
export EXACT="$PWD/extracted/inapp/DeepSeek Harness.app"
node compare.cjs "$APP" "$EXACT"
python3 inapp/tests/rollback.py
(cd output && cat *.zip.sha256 > SHA256SUMS && shasum -a 256 -c SHA256SUMS)
