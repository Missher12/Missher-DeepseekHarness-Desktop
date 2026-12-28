import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {createHash,randomBytes} from 'node:crypto'
import {createRequire} from 'node:module'
import {chooseRelease,release,compare} from '../releases.mjs'
import {acquireIdle,authenticate,ensure,fetchAsset,proofName,receive,signedInfo} from '../policy.mjs'
import {readFile} from 'node:fs/promises'
const root=process.env.LAB,raw=readFileSync(new URL('./intel-update-v1.json',import.meta.url),'utf8')
const target=release(JSON.parse(raw).tag)
const good=authenticate(raw,target)
const asset=(name)=>({name,state:'uploaded',size:200,browser_download_url:new URL(name,target.url).href})
const row={tag_name:target.tag,draft:false,assets:[asset(proofName),asset(target.file)]}
test('offers only newer matching Intel zip+proof',()=>{
  const pick=x=>chooseRelease([x],'0.3.0-rc.3')
  assert.deepEqual(pick(row),target)
  for(const bad of [{draft:true},{assets:[asset(target.file)]},{assets:[asset(proofName)]},
    {assets:[asset(proofName),{...asset(target.file),browser_download_url:'https://example.org/bad'}]},
    {assets:[asset(proofName),asset('arm64.zip')]},{tag_name:target.tag+'/../bad'}])assert.equal(pick({...row,...bad}),undefined)
  assert.equal(chooseRelease([row],'0.3.0-rc.4'),undefined)
  assert.equal(chooseRelease([row],'0.3.0'),undefined)
  assert.equal(compare(release('desktop-v0.3.0-rc.10.intel.1'),target),1)
})
test('altered release metadata and invalid signatures are rejected',()=>{
  for(const [k,v] of Object.entries({tag:'other',file:'dummy',bytes:0,sha256:'a'.repeat(64),code:'0'.repeat(64),asar:'c'.repeat(64),signature:randomBytes(64).toString('base64')})){
    assert.throws(()=>authenticate(JSON.stringify({...good,[k]:v}),target))
  }
})
test('block wrong transport, foreign redirect, oversized metadata, 404',async()=>{
  const reply=(url,status=200,data=raw)=>async()=>Object.defineProperty(new Response(data,{status}),'url',{value:url})
  const controller=new AbortController()
  await assert.rejects(fetchAsset(reply(target.url),'http://github.com/f',controller.signal))
  await assert.rejects(signedInfo(reply('https://example.com/'),target,controller.signal))
  await assert.rejects(signedInfo(reply(target.url,404),target,controller.signal))
  await assert.rejects(signedInfo(reply(target.url,200,' '.repeat(9000)+raw),target,controller.signal))
  assert.deepEqual(await signedInfo(reply('https://release-assets.githubusercontent.com/f'),target,controller.signal),good)
})
test('streaming digest, truncation, oversize, content length, cancel and corruption',async t=>{
  const dir=mkdtempSync(join(root,'negative-'))

  const msg='test'
  const info={bytes:4,sha256:createHash('sha256').update(msg).digest('hex')}
  const got=[]
  const download=(data,headers={},signal)=>receive(new Response(data,{headers}),join(dir,randomBytes(5).toString('hex')),info,n=>got.push(n),signal)
  await download(msg);assert.equal(got.at(-1),100)
  for(const bad of ['tes','tEst','testing'])await assert.rejects(download(bad))
  await assert.rejects(download(msg,{'content-length':'8'}))
  await assert.rejects(download(msg,{},AbortSignal.abort()))
})
function fake(){
  const values={activeTasks:false,scheduledTasks:false}
  const log=[]
  const host={inspectQuit:async()=>({...values}),updateTasks:async a=>{log.push(a);return null}}
  return {log,host,values,args:{getHost:()=>host,valid:()=>true,preflight:async()=>{},wait:async()=>{}}}
}
for(const kind of ['activeTasks','scheduledTasks','queued']){
  test('no lock during '+kind+' and wait for stable idle',async()=>{
    const {log,host,values,args}=fake()
    values[kind]=true
    host.updateTasks=async a=>{log.push(a);return values.queued?'session':null}
    let waits=0
    args.wait=async()=>{assert(!log.includes('lock'));waits++;values[kind]=false}
    assert.equal(await acquireIdle(args),host)
    assert.equal(waits,2)
  })
}
test('work arriving during lock releases it and waits again',async()=>{
  const {log,host,args}=fake()
  let n=0
  host.updateTasks=async action=>{log.push(action);return action==='lock' && !n++?'background':null}
  assert.equal(await acquireIdle(args),host)
  assert.deepEqual(log.filter(x=>x!=='inspect'),['lock','unlock','lock'])
})
test('missing/failed status, cancellation or plugin race never commits',async()=>{
  for(const error of ['status','cancel','plugin','afterlock']){
    const {log,host,args}=fake()
    if(error==='status')host.inspectQuit=async()=>({})
    if(error==='cancel')args.valid=()=>false
    if(error==='plugin')args.preflight=async()=>{if(log.includes('lock'))throw Error('busy')}
    if(error==='afterlock')host.inspectQuit=async()=>{if(log.includes('lock'))throw Error('unknown');return {activeTasks:false,scheduledTasks:false}}
    await assert.rejects(acquireIdle(args))
    if(log.includes('lock'))assert.equal(log.at(-1),'unlock')
  }
})
test('actual plugin checks on isolated manifests, mismatch prevents replacement',async t=>{
  const dir=mkdtempSync(join(root,'plugin-'))

  const code=readFileSync(new URL('../transfer.mjs',import.meta.url),'utf8')
  const json=async f=>JSON.parse(await readFile(f,'utf8'))
  const check=eval('('+code.slice(code.indexOf('async function checkProfile'),code.indexOf('const update='))+')')
  const semver=createRequire(import.meta.url)(join(root,'source/apps/desktop/node_modules/semver'))
  const write=(f,m)=>writeFileSync(join(dir,f),JSON.stringify(m))
  const name='@local/test'
  mkdirSync(join(dir,'node_modules',name),{recursive:true})
  write('package.json',{dsh:{profile:{bundles:[name]}}})
  const f='node_modules/'+name+'/package.json'
  write(f,{name,engines:{dsh:'0.3.0-rc.4'}})
  await check(dir,'0.3.0-rc.4',semver.satisfies)
  const before=readFileSync(join(dir,f))
  await assert.rejects(check(dir,'0.3.0-rc.5',semver.satisfies),/不支持/)
  assert.deepEqual(before,readFileSync(join(dir,f)))
  write('package.json.lock',{})
  await assert.rejects(check(dir,'0.3.0-rc.4',semver.satisfies),/正在安装/)
  if(process.env.CHECK_ISOLATED)await check(process.env.CHECK_ISOLATED,'0.3.0-rc.4',semver.satisfies)
})
test('reject unknown answers before or while holding the update lock',async()=>{
  for(const bad of [false, true,undefined,0,'unknown',{}]){
    for (const step of ['inspect','lock']){
      const {host,args,log}=fake()
      host.updateTasks=async op=>{log.push(op);return op===step?bad:null}
      await assert.rejects(acquireIdle(args), /无法确认/)
      if(step==='lock')assert.equal(log.at(-1),'unlock')
      else assert(!log.includes('lock'))
    }
  }
})
test('rc.1 sees Intel releases after rc.4, never offers a downgrade',()=>{
  const next=release('desktop-v0.4.0-rc.1.intel.1')
  assert.equal(compare(next,target),1)
  assert.equal(chooseRelease([row],'0.4.0-rc.1'),undefined)
})
