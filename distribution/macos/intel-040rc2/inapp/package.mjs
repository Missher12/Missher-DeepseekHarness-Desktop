import upstream from '../source-version.mjs'
import {join,resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {localUnsignedPackageEnvironment} from '../source/apps/desktop/scripts/desktop-package-environment.mjs'
import {desktopBuildCommitEnvironment, readDesktopBuildCommit} from '../source/apps/desktop/scripts/desktop-build-commit.mjs'
const root=resolve(import.meta.dirname,'../source')
const desktop=join(root,'apps/desktop')
const commit=readDesktopBuildCommit(root)
if(commit.commit!==upstream||commit.dirty) throw Error('Use the pinned clean 0.4.0-rc.2 checkout')
const env = {...localUnsignedPackageEnvironment(process.env),...desktopBuildCommitEnvironment(commit),
  DSH_DESKTOP_BUILD_VERSION:'0.4.0-rc.2', DSH_DESKTOP_TARGET_PLATFORM:'darwin',
  DSH_DESKTOP_TARGET_ARCH:'x64',DSH_DESKTOP_MACOS_SKIP_NOTARIZATION:'0', CSC_IDENTITY_AUTO_DISCOVERY:'false'}
const buildRecord=JSON.parse(readFileSync(join(root,'.dsh-build/client-build-environment.json'))).environment
if (buildRecord.DSH_CLIENT_VERSION!=='0.4.0-rc.2' || buildRecord.DSH_CLIENT_BUILD_PROFILE!=='official') throw Error('Unexpected frontend profile')
const opts = {cwd:desktop,env,stdio:'inherit'}
execFileSync(process.execPath,['--import',join(root,'node_modules/tsx/dist/loader.mjs'),join(import.meta.dirname,'bundle.mjs')],opts)
execFileSync('pnpm',['exec','electron-builder','--config',join(import.meta.dirname,'electron-builder.config.mjs'),'--mac','--x64','--dir','--publish','never'],opts)
