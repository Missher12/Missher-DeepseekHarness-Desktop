import upstream from '../source-version.mjs'
import { mkdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { build } from '../source/node_modules/tsdown/dist/index.mjs'
const trial = import.meta.dirname
const root = resolve(trial,'../source')
const desktop = join(root,'apps/desktop')
process.chdir(desktop)
const sha = execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
if (sha !== upstream || execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim()) throw Error('Expected clean pinned source')
const config = (await import('../source/apps/desktop/tsdown.config.ts')).default.find(c=>c.entry?.includes('lib/types/main.js'))
if (!config) throw Error('Missing upstream desktop build config')
const transformed = new Set()
function once(source, start, end, replacement) {
  const i=source.indexOf(start)
  const j=source.indexOf(end,i)
  if(i<0 || j<0 || source.indexOf(start,i+1)!==-1) throw Error('Unexpected compiled desktop source: ' + start)
  return source.slice(0,i) + replacement + source.slice(j+end.length)
}
const moduleName = JSON.stringify(join(trial,'intel-releases.mjs'))
const transformIntel = {
  name:'intel-release-discovery',
  transform(code,id){
    if (id === join(desktop,'lib/types/update-coordinator.js')) {
      transformed.add('check')
      const mod = once(code,'if (!this.enabled())','return this.setState(this.candidate === undefined ? { phase: \'idle\' } : { phase: \'available\', version });',
        `const found = await checkIntel((url,options) => intelNet.fetch(url,options), this.currentVersion());
        if (generation !== this.generation || this.disposed) return this.current;
        return this.setState(found ? { phase:'available', version:found.version } : { phase:'idle' });`)
      return 'import {net as intelNet} from "electron"; import {checkIntel} from ' + moduleName + ';\n' + mod
    }
    if (id !== join(desktop,'lib/types/main.js')) return
    transformed.add('prompt')
    let mod = once(code,'new DesktopUpdateSchedule(updates, resolveDesktopUpdateScheduleConfig(process.env))', 'resolveDesktopUpdateScheduleConfig(process.env))',
      'new DesktopUpdateSchedule(updates, {intervalMs:21600000, maxBackoffMs:86400000, jitter:0.10})')
    mod = once(mod,"if (state.phase !== 'available' &&", 'await showUpdateFailure(await downloadUpdate(state.version, revision));\n                }',
      `if (state.phase !== 'available' || !state.version) return;
      controller?.abort();
      failedOperation = 'download';
      await confirmIntel({
        target:state.version, current:app.getVersion(), locale, show:ordinaryMessageBox,
        message:formatDesktopMessage(locale.messages.updateAvailable, {version:state.version}),
        open: url => shell.openExternal(url),
        valid: () => !quitting && !isMandatory() && revision === updates.revision &&
          updates.state.phase === 'available' && updates.state.version === state.version
      });`)
    mod = once(mod,'detail: formatDesktopMessage(locale.messages.updateCurrentDetail, { version: app.getVersion() })','app.getVersion() })',
        "detail: formatDesktopMessage(locale.messages.updateCurrentDetail, { version: app.getVersion() + '+intel.' + intelBuild }) + ' · GitHub / Missher12'")
    return 'import {confirmIntel, revision as intelBuild} from ' + moduleName + ';\n' + mod
  }
}
const outDir = join(trial,'shell')
mkdirSync(outDir,{recursive:true})
const {onSuccess, ...selected}=config
await build({...selected, config:false, outDir, plugins:[transformIntel,...selected.plugins]})
if (transformed.size!==2) throw Error('Expected both Intel transforms')
const out=readFileSync(join(outDir,'main.js'),'utf8')
if(!out.includes('Missher12/Missher-DeepseekHarness-Desktop') || out.includes(trial) ||
   out.includes('this.updater.checkForUpdates()') || !out.includes('github-updates-unsigned.zip')) throw Error('Unexpected community output')
console.log('Verified the two main-process integrations')
