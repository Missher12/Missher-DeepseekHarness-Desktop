#!/bin/sh
# Run from a fresh copy of this directory outside the packaging repository.
set -eu
umask 022
cd "$(dirname "$0")"
test "$(uname -sm)" = 'Darwin x86_64'
test "$(pnpm --version)" = 11.28.5
test "$(node -p 'process.arch')" = x64
test -z "${PYTHONOPTIMIZE:-}"
command -v rg >/dev/null
for path in source native output trial/artifacts trial/shell extracted build.log; do
  if test -e "$path"; then echo "Use a fresh directory. Found $path" >&2; exit 1; fi
done
node --test trial/release.test.mjs
git clone --depth 1 --single-branch --branch dsh-v0.3.0-rc.3 \
  https://github.com/deepseek-ai/deepseek-harness.git source
node source-version.mjs
mkdir native output
curl --fail --location --proto '=https' --proto-redir '=https' \
  'https://registry.npmjs.org/@deepseek-ai/dsh-cua-macos/-/dsh-cua-macos-0.3.0-rc.3.tgz' -o native/macos.tgz
node -e 'require("node:assert/strict").equal(require("node:crypto").createHash("sha512").update(require("node:fs").readFileSync("native/macos.tgz")).digest("base64"),"SXHHv1TjwFhl13TV022fWmPkWN76pS9be90JFc4w1beVFBlQyAJ0pTw1c4Iaqymf20jBEvJ5Dk7tXyewVoEGWw==")'
tar -xzf native/macos.tgz -C native
(cd source && pnpm install --frozen-lockfile)
source/node_modules/.bin/tsx include-cua.mjs --verify-source
export TARGET="$PWD/source/apps/desktop/.desktop-build/targets/mac-x64"
export APP="$TARGET/unsigned-artifacts/mac/DeepSeek Harness.app"
export DSH_TYPESCRIPT_COMPILER=typescript7
export GOMAXPROCS="${GOMAXPROCS:-6}"
echo 'Building the desktop app. See build.log for progress.'
node build-intel-official.mjs >build.log 2>&1 || { tail -40 build.log >&2; exit 1; }
node trial/package.mjs
python3 zip-verify.py base
python3 zip-verify.py trial
node compare.cjs 'extracted/base/DeepSeek Harness.app' 'extracted/trial/DeepSeek Harness.app'
(cd output && cat *.zip.sha256 > SHA256SUMS && shasum -a 256 -c SHA256SUMS)
