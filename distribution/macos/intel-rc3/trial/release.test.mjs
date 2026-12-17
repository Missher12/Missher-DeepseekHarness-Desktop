import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chooseRelease, checkIntel, confirmIntel} from './intel-releases.mjs'
const repo = 'Missher12/Missher-DeepseekHarness-Desktop'
const root = 'https://github.com/' + repo + '/releases'
const current = '0.3.0-rc.3'
function row(v, n=1) {
  const tag_name = 'desktop-v'+v+'.intel.'+n
  const name = 'deepseek-harness-'+v+'-mac-x64-github-updates-unsigned.zip'
  const browser_download_url = root + '/download/' + tag_name + '/' + name
  return {tag_name, draft:false, prerelease:v.includes('rc'),assets:[{name,state:'uploaded',size:100,browser_download_url}]}
}
const future = row('0.3.0-rc.4')
const find = (...rows) => chooseRelease(rows,current)?.version
test('RC, stable and multi-digit builds sort by version, not publication order',()=>{
  assert.equal(find(row('0.3.0-rc.10'),future), '0.3.0-rc.10+intel.1')
  assert.equal(find(row('0.3.0'),row('0.3.0-rc.30')), '0.3.0+intel.1')
  assert.equal(find(row('0.4.0-rc.1'),row('0.3.0')), '0.4.0-rc.1+intel.1')
  assert.equal(find(row(current,2),row(current,11)),current+'+intel.11')
  assert.equal(find(row('0.2.2-rc.5'),row(current),row('0.2.2',22)),undefined)
})
test('drafts, missing packages, alternative channels and forged links never qualify',()=>{
  for(const change of [{name:'x.dmg'},{state:'new'},{size:0},{browser_download_url:'https://example.org/test.zip'},
    {name:future.assets[0].name.replace('x64','arm64')},{name:future.assets[0].name.replace('github-updates','official-ui')}]) {
    assert.equal(find({...future,assets:[{...future.assets[0],...change}]}),undefined)
  }
  assert.equal(find(row('0.4.0-alpha.1'),row('0.30.0/../'),{...future,draft:true},{...future,assets:[]}),undefined)
  assert.throws(()=>chooseRelease({message:'rate limited'},current))
})
test('anonymous read fetches metadata only',async()=>{
  const requests=[]
  const found = await checkIntel(async(url,options)=>{
    requests.push(url)
    assert.equal(options.credentials,'omit')
    assert.equal(options.redirect,'error')
    assert.deepEqual(Object.keys(options.headers),['Accept'])
    return Response.json([future])
  },current)
  assert.deepEqual(requests,['https://api.github.com/repos/'+repo+'/releases?per_page=50'])
  assert.equal(found.url,future.assets[0].browser_download_url)
})
test('public Atom fallback after API limit checks the actual ZIP and ignores unrelated files',async()=>{
  const candidate=row('0.3.0-rc.8')
  const xml = '<feed><id>tag:github.com,2008:'+root+'</id>'+[candidate,future].map(r=>'<entry><id>tag:github.com,2008:Repository/1392106874/'+r.tag_name+'</id><link href="'+root+'/tag/'+r.tag_name+'"/></entry>').join('')+'</feed>'
  const found=await checkIntel(async url=>{
    if(url.startsWith('https://api.github.com/')) return new Response(null,{status:403})
    if(url===root+'.atom') return new Response(xml)
    const path = new URL(future.assets[0].browser_download_url).pathname
    return new Response('<a href="/'+repo+'/archive/refs/tags/test.zip"/><a href="'+(url.endsWith(future.tag_name)?path:path.replace('x64','arm64'))+'"/>')
  },current)
  assert.equal(found.url,future.assets[0].browser_download_url)
})
test('offline, broken XML or a login page never claim the app is current', async()=>{
  for (const fetcher of [async()=>{throw Error('offline')},async()=>new Response('<html>sign in</html>')]) await assert.rejects(checkIntel(fetcher,current))
})
test('only explicit confirmation of a current offer opens the canonical GitHub ZIP',async()=>{
  const opened=[]
  const offer={target:'0.3.0-rc.4+intel.1',current,locale:{id:'zh_CN',messages:{updateDownload:'下载更新',later:'稍后'}},message:'发现新版本',
    valid:()=>true,open:url=>opened.push(url),show:async o=>{assert.equal(o.cancelId,1);assert.match(o.detail,/手动安装/);return {response:0}}}
  await confirmIntel({...offer,show:async()=>({response:1})})
  let valid=true
  await confirmIntel({...offer,valid:()=>valid,show:async()=>{valid=false;return {response:0}}})
  await confirmIntel({...offer,target:current+'+intel.1'})
  await assert.rejects(confirmIntel({...offer,target:'0.3.0-rc.4+intel.1/../../bad'}))
  assert.deepEqual(opened,[])
  await confirmIntel(offer)
  assert.deepEqual(opened,[future.assets[0].browser_download_url])
})
