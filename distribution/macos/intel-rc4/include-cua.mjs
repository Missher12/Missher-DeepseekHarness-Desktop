import {verifyCuaHelperPayload,readCuaApplication} from './source/scripts/cua-helper/payload.ts'
import {cuaHelperSourceDigest} from './source/scripts/cua-helper/build-inputs.ts'
import {readDesktopRuntime,verifyDesktopRuntime,writeDesktopRuntime} from './source/apps/desktop/src/runtime-tree.ts'
import {join,resolve} from 'node:path'
import {cpSync,existsSync,readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const dir=import.meta.dirname,source=join(dir,'source'),release='0.3.0-rc.4'
const inputs=join(dir,'native/package')
const entry=verifyCuaHelperPayload(inputs,{sourceDigest:cuaHelperSourceDigest(source)})
assert.equal(entry.teamId,'NAN929V4UM')
assert.equal(entry.version,'0.3.0-rc.3') // unchanged signed native payload shipped by rc.4; require rc.4 package below
assert.equal(JSON.parse(readFileSync(join(inputs,'package.json'))).version,release)
const group='native/bin/darwin-x64', provider='node_modules/@deepseek-ai/dsh-cua-macos'
const from=join(inputs,group), selected=readCuaApplication(from)
assert.equal(selected.bundle,'f5816e5d13c241cd871c8d3aea8f1a5cbfad8e6e781ee8ceb02014a3a961c4e1')
function audit(directory) {
  const {application,bundle}=readCuaApplication(directory)
  assert.equal(bundle,selected.bundle)
  const run=(cmd,...args)=>execFileSync(cmd,args,{encoding:'utf8'}).trim()
  for (const binary of ['MacOS/dsh-cua-native','Helpers/dsh-app-cast-helper']) {
    assert.equal(run('lipo','-archs',join(application,'Contents',binary)),'x86_64')
  }
  run('codesign','--verify','--deep','--strict','-R=anchor apple generic and certificate leaf[subject.OU] = "NAN929V4UM"',application)
  console.log('PASS signed DeepSeek Computer Use and cast helper x86_64',bundle)
}
if(process.argv[2]==='--check') {
  const app=resolve(process.argv[3])
  assert(app.startsWith(dir+'/'))
  audit(join(app,'Contents/Resources/app.asar.unpacked/dsh',provider,group))
} else if(process.argv[2]==='--verify-source') audit(from)
else {
  assert.equal(process.argv[2],undefined)
  const runtime=join(source,'apps/desktop/.desktop-build/targets/mac-x64/dsh')
  const target={platform:'darwin',arch:'x64'}
  const descriptor=readDesktopRuntime(runtime)
  await verifyDesktopRuntime(runtime,release,target)
  const pkg=join(runtime,provider)
  const meta=JSON.parse(readFileSync(join(pkg,'package.json'),'utf8'))
  assert.equal(meta.name,'@deepseek-ai/dsh-cua-macos')
  assert.equal(meta.version,release)
  const dest=join(pkg,group)
  if (!existsSync(dest)) cpSync(from,dest,{recursive:true,errorOnExist:true,force:false})
  audit(dest)
  writeDesktopRuntime(runtime,descriptor.release,descriptor.sharedPackages.map(e=>e.name),target)
  await verifyDesktopRuntime(runtime,release,target)
  console.log('PASS Intel runtime including verified native provider')
}
