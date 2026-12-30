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

const loadIntel = 'import intel, {acknowledge as intelReady} from '+JSON.stringify(join(trial,'transfer.mjs'))+';\n'
const replace=(s,phrase,value)=>once(s,phrase,phrase,value)
const body=f=>f.toString().slice(f.toString().indexOf('{')+1,-1)
const transformIntel = {
  name:'intel-direct-update',
  transform(code,id){
    if(id===join(desktop,'lib/types/host-process.js')){
      transformed.add('host')
      return replace(code,'const graceful = await exitsWithin(exited, 10_000);',
        'const graceful = requireGraceful ? await exited.then(()=>true) : await exitsWithin(exited, 10_000);')
    }
    if(id===join(desktop,'lib/types/update-coordinator.js')){
      transformed.add('coordinator')
      let s=once(code,'if (!this.enabled())',"return this.setState(this.candidate === undefined ? { phase: 'idle' } : { phase: 'available', version });",body(async function(){
        const found=await intel.check(this.currentVersion())
        if(generation!==this.generation||this.disposed)return this.current
        this.verifiedIntel=found
        this.release=found?{kind:'checked',version:found.version}:{kind:'none'}
        return this.setState(found?{phase:'available',version:found.version}:{phase:'idle'})
      }))
      s=replace(s,'await this.updater.downloadUpdate(this.cancellation);',body(async function(){
        await intel.fetch(this.verifiedIntel,percent=>this.onProgress({percent}),()=>!this.disposed && generation===this.generation)
        this.onDownloaded({version})
      }))
      s=replace(s,"this.setState({ phase: 'installing', version });",'')
      s=once(s,"this.release = { kind: 'handed-off', version };",'this.updater.quitAndInstall(true, true);',body(async function(){
        this.setState({phase:'installing',version})
        await intel.restart()
        this.release={kind:'handed-off',version}
      }))
      s=replace(s,"if (this.current.phase === 'error' && this.current.failedOperation === 'install')",body(async function(){
        intel.step=null
        await intel.cleanup()
        this.release={kind:'none'}
      })+"if (this.current.phase === 'error' && this.current.failedOperation === 'install')")
      s=replace(s,'this.disposed = true;','this.disposed = true; intel.cancel();')
      s=replace(s,'this.cancellation?.cancel();','this.cancellation?.cancel(); intel.cancel();')
      return loadIntel+s
    }
    if(id!==join(desktop,'lib/types/main.js'))return
    transformed.add('main')
    let s=replace(code,'new DesktopUpdateSchedule(updates, resolveDesktopUpdateScheduleConfig(process.env))',
      'new DesktopUpdateSchedule(updates, {intervalMs:21600000, maxBackoffMs:86400000, jitter:0.10})')
    s=once(s,"if (state.phase === 'ready' || (state.phase === 'error'",'await showUpdateFailure(await downloadUpdate(state.version, revision));\n                }',body(async function(){
      if(!(state.phase==='available'||(state.phase==='error'&&state.failedOperation==='download'))||!state.version)return
      controller?.abort()
      if(manual||!directClick){
        const zh=locale.id==='zh-CN'
        const result=await ordinaryMessageBox({title:locale.messages.updateCheckTitle,
          message:formatDesktopMessage(locale.messages.updateAvailable,{version:state.version}),
          detail:zh?'在应用内下载并校验。任务结束后自动安装并重启，保留旧版。':'Download and verify here. Install and restart automatically when tasks finish. Keep a backup.',
          buttons:[zh?'更新并重启':'Update and restart',locale.messages.later],cancelId:1})
        if(result.response!==0)return
      }
      if(!quitting && !isMandatory() && revision===updates.revision && updates.state.version===state.version){
        failedOperation='download'
        await showUpdateFailure(await downloadUpdate(state.version,revision))
      }
    }))
    const open='const openUpdatePrompt = (manual = false) => {'
    s=replace(s,open,open+body(function(){
      const directClick=updates.state.phase==='available'||updates.state.failedOperation==='download'
      if(intel.step && !isMandatory()){
        const zh=locale.id==='zh-CN'
        if(intel.step==='commit'||updateDialog.isOpen){updateDialog.focus();return Promise.resolve()}
        return ordinaryMessageBox({title:locale.messages.updateCheckTitle,
          message:zh?'更新包已校验，正在等待空闲。':'Verified. Waiting for the workspace to be idle.',
          detail:zh?'任务和定时提醒结束后将自动安装并重启。':'Installation and restart will start when tasks and scheduled reminders finish.',
          buttons:[zh?'继续等待':'Keep waiting',zh?'取消更新':'Cancel update'],cancelId:0
        }).then(result=>{if(result.response===1&&intel.step!=='commit')intel.cancel()})
      }
    }))
    s=replace(s,"detail: formatDesktopMessage(locale.messages.updateCurrentDetail, { version: app.getVersion() })",
        "detail: formatDesktopMessage(locale.messages.updateCurrentDetail, { version: app.getVersion() + '+intel.' + intelBuild }) + ' · GitHub / Missher12'")
    s=once(s,'// Only a completed user-driven download opens this prompt;', 'return updates.install(version, revision);','return updates.install(version, revision);')
    s=once(s,"const warning = desktopUpdateWarning(locale.messages, await host.updateTasks('inspect'));",'mandatoryUI?.preparingRestart(stillActive !== null);',body(async function(){
      const validIntel=()=>!quitting&&!shuttingDown&&!sessionEnding&&!isMandatory()&&backend.host===host
      const locked=await intel.idle({getHost:()=>backend.host,profile:paths.profile,satisfies:intelSatisfies,
        valid:validIntel,settle:()=>commandManager.idle()})
    })+'try { appImagePathLocked=true; if(launchIdentity) await appImageWork; if(locked!==host||!validIntel())throw Error("Update cancelled");')
    s=replace(s,'requireCleanStop = true;',body(async function(){
      const finalStatus=await host.inspectQuit()
      if(finalStatus.activeTasks!==false||finalStatus.scheduledTasks!==false||await host.updateTasks('inspect')!==null||!validIntel())
        throw new DesktopUpdatePreparationError('tasks-changed',locale.messages.updateTasksChanged)
      requireCleanStop=true
    }))
    s=s.replaceAll("updateJournal?.action('workspace-ready');","{ updateJournal?.action('workspace-ready'); void intelReady().catch(()=>{}); }")
    s=replace(s,"if (app.isPackaged || process.env.DSH_DESKTOP_DEV_APP === '1')\n        app.setAsDefaultProtocolClient('dsh');",
      "if (process.execPath==='/Applications/DeepSeek Harness.app/Contents/MacOS/DeepSeek Harness') app.setAsDefaultProtocolClient('dsh');")
    return loadIntel+'import {revision as intelBuild} from '+JSON.stringify(join(trial,'releases.mjs'))+';\nimport {satisfies as intelSatisfies} from "semver";\n'+s
  }
}
const outDir = join(trial,'shell')
mkdirSync(outDir,{recursive:true})
const {onSuccess, ...selected}=config
await build({...selected, config:false, outDir, plugins:[transformIntel,...selected.plugins]})
if (transformed.size!==3) throw Error('Missing Intel transforms')
const out=readFileSync(join(outDir,'main.js'),'utf8')
if(!out.includes('Missher12/Missher-DeepseekHarness-Desktop') || out.includes(trial) ||
   out.includes('this.updater.checkForUpdates()') || !out.includes('intel-update-v1.json') || out.includes('this.updater.quitAndInstall(') ||
   !out.includes('dsh-intel-restart') || out.includes('DSH_FIXTURE')) throw Error('Unexpected community output')
console.log('Verified Intel in-app update integration')
