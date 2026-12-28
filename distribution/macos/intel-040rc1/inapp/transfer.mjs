import {app,net} from 'electron'
import {spawn,execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {join,basename,dirname,resolve} from 'node:path'
import {mkdtemp,chmod,rm,stat,lstat,realpath,readFile,writeFile,access,statfs} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {setTimeout as sleep} from 'node:timers/promises'
import {ensure,receive,signedInfo,fetchAsset,acquireIdle} from './policy.mjs'
import {checkIntel,installed,compare,revision} from './releases.mjs'

const run=promisify(execFile)
const json=async f=>JSON.parse(await readFile(f,'utf8'))
const id=async p=>{const s=await lstat(p,{bigint:true});ensure(s.isDirectory());return String(s.dev)+':'+s.ino}
const bin=process.execPath
const root=resolve(dirname(bin),'../..')
const parent=dirname(root)
const helper=join(root,'Contents/Resources/dsh-intel-restart')
const fetcher=(url,opts)=>net.fetch(url,opts)
const name='DeepSeek Harness.app'
const managed='.dsh-intel-'
const notice=process.env.DSH_INTEL_ACK
delete process.env.DSH_INTEL_ACK

export async function acknowledge(){
  if(!notice || !/^\.dsh-intel-[a-zA-Z0-9]{6}$/.test(notice))return
  const d=join(parent,notice),s=await lstat(d)
  if(!s.isDirectory()||s.uid!==process.getuid()||(s.mode&0o777)!==0o700)return
  await writeFile(join(d,'ready'),String(process.pid),{flag:'wx',mode:0o600})
}
async function digest(file){
  const h=createHash('sha256')
  const disk=createRequire(import.meta.url)('original-fs')
  for await(const block of disk.createReadStream(file))h.update(block)
  return h.digest('hex')
}
async function verifyApp(job){
  const bundle=job.app, contents=join(bundle,'Contents')
  const asar=join(contents,'Resources/app.asar')
  ensure(await realpath(bundle)===bundle)
  const cmd=async (exe,args)=>(await run(exe,args,{timeout:120000})).stdout.trim()
  await cmd('/usr/bin/codesign',['--verify','--deep','--strict',bundle])
  const {stderr}=await run('/usr/bin/codesign',['-d','--verbose=4',bundle])
  ensure(stderr.split('\n').includes('CandidateCDHashFull sha256='+job.proof.code))
  const info=async key=>cmd('/usr/libexec/PlistBuddy',['-c','Print :'+key,join(contents,'Info.plist')])
  ensure(await info('CFBundleIdentifier')==='com.deepseek.harness')
  ensure(await info('CFBundleShortVersionString')===job.version && await info('CFBundleVersion')===job.version)
  ensure(await cmd('/usr/bin/lipo',['-archs',join(contents,'MacOS/DeepSeek Harness')])==='x86_64')
  ensure(await digest(asar)===job.proof.asar)
  const m=await json(join(asar,'package.json'))
  const r=await json(join(asar,'dsh/desktop-runtime.json'))
  ensure(r.platform==='darwin' && r.arch==='x64' && r.release.version===job.version)
  ensure(m.version===job.version && m.dshIntelCommunity?.installation==='in-app' &&
    m.dshIntelCommunity.repository==='Missher12/Missher-DeepseekHarness-Desktop' &&
    m.dshIntelCommunity.revision===job.target.rank[4])
  await access(join(contents,'Resources/dsh-intel-restart'),1)
}

function helperReady(job){
  return new Promise((ok,fail)=>{
    // Keep only launch context. Never forward Electron run-as-node flags, cookies or tokens.
    const env={PATH:'/usr/bin:/bin:/usr/sbin:/sbin'}
    for(const k of ['HOME','USER','LOGNAME','TMPDIR','LANG','LC_ALL','CFFIXED_USER_HOME','DSH_HOME','DSH_AGENTS_HOME','DSH_TELEMETRY_DISABLED']){
      if(process.env[k])env[k]=process.env[k]
    }
    const child=spawn(helper,[String(process.pid),basename(job.dir),job.origin,job.next,job.proof.code],
      {cwd:parent,env,stdio:['pipe','pipe','ignore'],detached:true})
    const timeout=setTimeout(()=>end(Error('更新助手未能启动。')),15000)
    const end=error=>{clearTimeout(timeout);child.stdin.destroy();fail(error)}
    child.once('error',end)
    child.once('exit',()=>end(Error('更新助手提前退出。')))
    child.stdin.on('error',end)
    child.stdout.once('data',buf=>{
      clearTimeout(timeout)
      if(buf.toString()!=='ready\n'){end(Error('更新助手无法确认安装目录。'));return}
      ok(child)
    })
  })
}
async function checkProfile(profile,version,satisfies){
  ensure(!existsSync(join(profile,'package.json.lock')),'插件正在安装，请稍后重试。')
  const m=await json(join(profile,'package.json'))
  const names=m.dsh.profile.bundles
  const blocked=[]
  for(const pkg of names){
    ensure(typeof pkg==='string' && /^(?:@[\w.-]+\/)?[\w-][\w.-]*$/.test(pkg))
    const path=join(profile,'node_modules',pkg,'package.json')
    if(pkg.startsWith('@deepseek-ai/') && !Object.hasOwn(m.dependencies??{},pkg) && !existsSync(path))continue
    const meta=await json(path)
    ensure(meta.name===pkg)
    const ranges=Object.hasOwn(meta.engines??{},'dsh')?[meta.engines.dsh]:
      Object.entries(meta.peerDependencies??{}).filter(([k])=>/^@deepseek-ai\/dsh(?:$|-)/.test(k))
      .map(([,range])=>['workspace:^','workspace:~','workspace:*'].includes(range)?version:range)
    if(ranges.some(range=>typeof range!=='string'||!range.trim()||!satisfies(version,range,{includePrerelease:true})))blocked.push(pkg)
  }
  ensure(!blocked.length,'以下插件尚不支持新版本，已暂停更新。'+blocked.join('、'))
}
const update={
  current:null,busy:null,job:null,step:null,controller:null,
  async check(version){
    const item=await checkIntel(fetcher,version,revision)
    return item
  },
  async cleanup(){
    const j=this.job
    if(!j || j.committed)return
    this.job=null
    j.child?.stdin.destroy()
    if(dirname(j.dir)===parent && /^\.dsh-intel-[A-Za-z0-9]{6}$/.test(basename(j.dir)))
      await rm(j.dir,{recursive:true,force:true}).catch(()=>{})
  },
  cancel(){this.controller?.abort()},
  async fetch(target,progress,valid){
    ensure(target && process.platform==='darwin' && process.arch==='x64' && app.isPackaged && basename(root)===name)
    ensure(compare(target,installed(app.getVersion(),revision))>0)
    ensure(await realpath(root)===root && !root.includes('/AppTranslocation/') && !root.startsWith('/Volumes/'),'请将应用移到本机可写的应用程序目录后再更新。')
    await access(helper,1)
    await this.cleanup()
    this.controller=new AbortController()
    const signal=this.controller.signal
    const proof=await signedInfo(fetcher,target,signal)
    const space=await statfs(parent)
    ensure(space.bavail*space.bsize>proof.bytes*5+200_000_000,'磁盘空间不足。')
    const dir=await mkdtemp(join(parent,managed))
    const job={dir,target,proof,origin:await id(root),version:target.version.split('+')[0],app:join(dir,name)}
    this.job=job
    try{
      await chmod(dir,0o700)
      const archive=join(dir,'update.zip')
      const response=await fetchAsset(fetcher,target.url,AbortSignal.any([signal,AbortSignal.timeout(45*60*1000)]))
      await receive(response,archive,proof,progress,signal)
      ensure(valid())
      signal.throwIfAborted()
      await run('/usr/bin/ditto',['-x','-k',archive,dir],{timeout:300000,signal})
      await verifyApp(job)
      job.next=await id(job.app)
      await rm(archive)
      signal.throwIfAborted()
      ensure(valid())
    }catch(e){await this.cleanup();throw e}
  },
  async idle({getHost,profile,satisfies,valid,settle}){
    const j=this.job
    ensure(j && !j.committed)
    const {signal}=this.controller
    const preflight=async()=>{
      ensure(await id(root)===j.origin && await id(j.app)===j.next,'应用已被更换，请重新检查更新。')
      await checkProfile(profile,j.version,satisfies)
    }
    await preflight()
    this.step='quiet'
    const h=await acquireIdle({getHost,valid:()=>!signal.aborted && valid(),preflight,
      waitNotice:busy=>{this.step=busy?'busy':'quiet'},
      wait:async ms=>{await sleep(ms,undefined,{signal});await settle()}})
    this.step='commit'
    return h
  },
  async restart(){
    const j=this.job
    ensure(j && !j.committed)
    const child=await helperReady(j)
    j.child=child
    ensure(child.exitCode===null && !child.stdin.destroyed)
    await new Promise((ok,fail)=>child.stdin.end('install\n',e=>e?fail(e):ok()))
    j.committed=true
    child.stdout.destroy()
    child.unref()
    app.quit()
  }
}
export default update
