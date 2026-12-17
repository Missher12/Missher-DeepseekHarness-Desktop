import upstream from './source-version.mjs'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { localUnsignedPackageEnvironment } from './source/apps/desktop/scripts/desktop-package-environment.mjs'
import { desktopBuildCommitEnvironment, readDesktopBuildCommit } from './source/apps/desktop/scripts/desktop-build-commit.mjs'
import { DESKTOP_BUILD_VERSION_ENV } from './source/apps/desktop/scripts/desktop-build-version.mjs'

const root = join(import.meta.dirname, 'source')
const desktop = join(root, 'apps/desktop')
const target = join(desktop, '.desktop-build/targets/mac-x64')
const commit = readDesktopBuildCommit(root)
if (commit.commit !== upstream || commit.dirty) {
  throw new Error('Expected the clean upstream dsh-v0.3.0-rc.3 source tree.')
}
const env = {
  ...localUnsignedPackageEnvironment(process.env),
  ...desktopBuildCommitEnvironment(commit),
  [DESKTOP_BUILD_VERSION_ENV]: '0.3.0-rc.3',
  DSH_DESKTOP_TARGET_PLATFORM: 'darwin',
  DSH_DESKTOP_TARGET_ARCH: 'x64',
  DSH_DESKTOP_MACOS_SKIP_NOTARIZATION: '0',
  CSC_IDENTITY_AUTO_DISCOVERY: 'false',
}
function run(label, args, cwd = root) {
  console.log('STAGE', label, new Date().toISOString())
  const result = spawnSync('pnpm', args, { cwd, env, stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(label + ' failed with ' + (result.status ?? result.signal))
  console.log('PASSED', label)
}
const steps = [
  ['official-build', ['run', 'build:official'], root],
  ['native-desktop', ['run', 'build:native', '--arch', 'x64'], desktop],
  ['pack-dsh', ['run', 'release:pack', '--family', 'dsh', '--out', join(target, 'packed/dsh'), '--concurrency', '4'], root],
  ['pack-desktop-host', ['--dir', 'apps/desktop-host', 'pack', '--pack-destination', join(target, 'packed/dsh')], root],
  ['pack-vendor', ['run', 'release:pack', '--family', 'vendor', '--out', join(target, 'packed/vendor'), '--concurrency', '4'], root],
  ['build-system-entry', ['--dir', 'native/system', 'run', 'build:ts'], root],
  ['pack-system-entry', ['--dir', 'native/system/packages/entry', 'pack', '--pack-destination', join(target, 'packed/landlock')], root],
  ['prepare-runtime', ['run', 'prepare:runtime'], desktop],
  ['prepare-packages', ['run', 'prepare:packages'], desktop],
  ['prepare-dsh', ['run', 'prepare:dsh'], desktop],
  ['sanitize-runtime', ['exec', 'tsx', join(import.meta.dirname, 'sanitize-runtime.mjs'), root], root],
  ['include-cua', ['exec','tsx', join(import.meta.dirname, 'include-cua.mjs')],root],
  ['package-intel-app', ['exec', 'electron-builder', '--config', 'electron-builder.config.mjs', '--mac', '--x64', '--dir', '--publish', 'never'], desktop],
  ['smoke-packaged-runtime', ['exec', 'tsx', 'scripts/smoke-packaged-runtime.ts', '--unsigned'], desktop],
]
const from = process.argv[2] ?? steps[0][0]
const index = steps.findIndex(([label]) => label === from)
if (index < 0) throw new Error('Unknown stage ' + from)
for (const [label,args,cwd] of steps.slice(index)) run(label,args,cwd)
console.log('VERIFIED official UI Intel 0.3.0-rc.3 build and packaged runtime')
