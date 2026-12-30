import {verify,createHash} from 'node:crypto'
import {Readable,Transform} from 'node:stream'
import {pipeline} from 'node:stream/promises'
import {createWriteStream} from 'node:fs'
import {publicKey} from './public-key.mjs'
export const proofName='intel-update-v1.json'
export function ensure(value, reason='更新校验未通过，已保留原应用。') {
  if (!value) throw new Error(reason)
}
export function canonical(r) {
  return Buffer.from(JSON.stringify(['DSH-MAC-X64-V1','Missher12/Missher-DeepseekHarness-Desktop',r.tag,r.file,r.bytes,r.sha256,r.code,r.asar]))
}
export function authenticate(raw,target){
  const r=JSON.parse(raw)
  ensure(r.tag===target.tag && r.file===target.file && Number.isSafeInteger(r.bytes) && r.bytes>0 && r.bytes<=2**31)
  for(const field of ['sha256','code','asar']) ensure(typeof r[field]==='string' && /^[a-f0-9]{64}$/.test(r[field]))
  ensure(typeof r.signature==='string' && verify(null,canonical(r),publicKey,Buffer.from(r.signature,'base64')),'更新发布签名无效，已停止下载。')
  return Object.freeze(r)
}
export async function fetchAsset(fetcher,url,signal){
  const u=new URL(url)
  ensure(u.protocol==='https:' && u.host==='github.com' && !u.username && !u.password && !u.search && !u.hash)
  const response=await fetcher(url,{method:'GET',credentials:'omit',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',signal})
  try{
    const final=new URL(response.url)
    ensure(final.protocol==='https:' && ['github.com','release-assets.githubusercontent.com','objects.githubusercontent.com'].includes(final.host))
    ensure(response.status===200 && response.body,'无法下载 GitHub 更新附件，请稍后重试。')
    return response
  }catch(e){await response.body?.cancel(); throw e}
}
export async function signedInfo(fetcher,target,signal){
  const response=await fetchAsset(fetcher,new URL(proofName,target.url).href,AbortSignal.any([signal,AbortSignal.timeout(30000)]))
  const parts=[]
  let count=0
  for await (const part of response.body) {
    count+=part.byteLength;ensure(count<=8192)
    parts.push(part)
  }
  return authenticate(Buffer.concat(parts).toString(),target)
}
export async function receive(response,dest,proof,progress,signal){
  const hash=createHash('sha256')
  let count=0,percent=-1
  const size=response.headers.get('content-length')
  if(size!==null && Number(size)!==proof.bytes){await response.body.cancel();throw Error('更新包长度不符。')}
  await pipeline(Readable.fromWeb(response.body),new Transform({transform(data,_enc,done){
    count+=data.length
    if(count>proof.bytes)return done(new Error('更新包超过预期长度。'))
    hash.update(data)
    const next=Math.floor(99*count/proof.bytes)
    if(next>percent){percent=next;progress(next)}
    done(null,data)
  }}),createWriteStream(dest,{flags:'wx',mode:0o600}),{signal})
  ensure(count===proof.bytes && hash.digest('hex')===proof.sha256,'安装包 SHA-256 不匹配，已停止更新。')
  progress(100)
}
export async function acquireIdle({getHost,valid,preflight,wait,waitNotice=()=>{},quietMs=5500}){
  const hasWork=work=>{
    ensure(work===null || work==='session' || work==='background','无法确认宿主任务状态。')
    return work!==null
  }
  let first=true
  for(;;){
    ensure(valid(),'更新已取消。')
    const h=getHost()
    ensure(h,'暂时无法读取任务状态。')
    const busy=async()=>{
      const s=await h.inspectQuit()
      ensure(typeof s?.activeTasks==='boolean' && typeof s.scheduledTasks==='boolean','无法确认任务状态。')
      return s.activeTasks || s.scheduledTasks || hasWork(await h.updateTasks('inspect'))
    }
    if(await busy()){
      first=true;waitNotice(true);await wait(quietMs);continue
    }
    if(first){first=false;waitNotice(false);await wait(quietMs);continue}
    ensure(valid() && getHost()===h)
    await preflight()
    ensure(valid() && getHost()===h)
    let retain=false
    try {
      if(!hasWork(await h.updateTasks('lock')) && !await busy()){
        await preflight()
        if(valid() && getHost()===h && !await busy() && valid()){
          retain=true
          return h
        }
      }
    } finally {
      if(!retain)await h.updateTasks('unlock')
    }
    first=true;waitNotice(true);await wait(quietMs)
  }
}
