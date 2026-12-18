// Offline-only signing utility. Never place the signing key inside the build or the output directory.
import {createHash,sign} from 'node:crypto'
import {readFileSync,writeFileSync,lstatSync,createReadStream,realpathSync} from 'node:fs'
import {join,basename,resolve} from 'node:path'
import {spawnSync,execFileSync} from 'node:child_process'
import {canonical,authenticate,ensure,proofName} from './policy.mjs'
import {release} from './releases.mjs'
import {createRequire} from 'node:module'
const asar=createRequire(import.meta.url)('../source/node_modules/.pnpm/node_modules/@electron/asar')
const [dir,app,tag,keyPath]=process.argv.slice(2)
const target=release(tag)
ensure(target && basename(app)==='DeepSeek Harness.app' && realpathSync(dir)===resolve(dir))
const zip=join(dir,target.file),contents=join(app,'Contents'),archive=join(contents,'Resources/app.asar')
const keyStat=lstatSync(keyPath)
ensure(keyStat.isFile()&&keyStat.uid===process.getuid()&&(keyStat.mode&0o077)===0)
ensure(!realpathSync(keyPath).startsWith(realpathSync(dir)+'/')&&!realpathSync(keyPath).startsWith(realpathSync(app)+'/'))
const metadata=JSON.parse(asar.extractFile(archive,'package.json'))
ensure(metadata.dshIntelCommunity.installation==='in-app' && metadata.dshIntelCommunity.revision===target.rank[4] && metadata.version===target.version.split('+')[0])
ensure(asar.extractFile(archive,'lib/main.js').equals(readFileSync(join(import.meta.dirname,'shell/main.js'))))
execFileSync('/usr/bin/codesign',['--verify','--deep','--strict',app])
const info=spawnSync('/usr/bin/codesign',['-d','--verbose=4',app],{encoding:'utf8'})
ensure(!info.status && /^Identifier=com\.deepseek\.harness$/m.test(info.stderr))
const code=/^CandidateCDHashFull sha256=([a-f0-9]{64})$/m.exec(info.stderr)[1]
const sum=async file=>{
  const h=createHash('sha256')
  for await(const chunk of createReadStream(file))h.update(chunk)
  return h.digest('hex')
}
const r={tag,file:target.file,bytes:lstatSync(zip).size,sha256:await sum(zip),code,asar:await sum(archive)}
ensure(readFileSync(zip+'.sha256','utf8').trim()===r.sha256+'  '+r.file)
r.signature=sign(null,canonical(r),readFileSync(keyPath)).toString('base64')
const raw=JSON.stringify(r,null,2)+'\n'
authenticate(raw,target)
writeFileSync(join(dir,proofName),raw,{flag:'wx',mode:0o644})
console.log('Verified metadata and signed',r.tag,r.bytes,r.sha256)
