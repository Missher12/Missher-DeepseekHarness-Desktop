import {verifyCuaHelperPayload,readCuaApplication} from './source/scripts/cua-helper/payload.ts'
import {cuaHelperSourceDigest} from './source/scripts/cua-helper/build-inputs.ts'
import {readDesktopRuntime,verifyDesktopRuntime,writeDesktopRuntime} from './source/apps/desktop/src/runtime-tree.ts'
import {join,resolve} from 'node:path'
import {cpSync,existsSync,readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const dir=import.meta.dirname,source=join(dir,'source'),release='0.4.0-rc.2'
const inputs=join(dir,'native/package')
const entry=verifyCuaHelperPayload(inputs,{sourceDigest:cuaHelperSourceDigest(source),architectures:['x64','arm64']})
assert.equal(entry.teamId,'NAN929V4UM')
assert.equal(entry.version,release)
assert.equal(JSON.parse(readFileSync(join(inputs,'package.json'))).version,release)
const group='native/bin/darwin-x64', provider='node_modules/@deepseek-ai/dsh-cua-macos'
const from=join(inputs,group), selected=readCuaApplication(from)
assert.equal(selected.bundle,'c552424e32d2b4b08bd3ac7b35e8f6ded9b44f823b4dd5a9f660475339c3120b')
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
