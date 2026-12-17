const {readFileSync} = require('node:fs')
const assert = require('node:assert/strict')
const {join}=require('node:path')
const asar=require('./source/node_modules/.pnpm/node_modules/@electron/asar')
const [archive,mode]=process.argv.slice(2)
const trial=mode==='trial'
const files=asar.listPackage(archive)
const forbidden=/(?:^|\/)(?:@missher|dsh-windows-guard|\.credentials\.ya?ml|\.env|session\.v\d+\.jsonl(?:\.zstd)?|cordis\.patch\.local\.ya?ml|\.dsh|\.ssh|\.git|\.npmrc|\.DS_Store|Cookies|mse-learning|memory-v1\.json|\.netrc|id_rsa|\.codex)(?:\/|$)/i
// Undici distributes a cookies parser directory. Accept only its four upstream JS files.
const libCookies='/dsh/node_modules/undici/lib/web/cookies'
const suspect=files.filter(f=>forbidden.test(f) && f!==libCookies &&
  !['constants.js','index.js','parse.js','util.js'].some(n=>f===libCookies+'/'+n))
for(const n of ['constants.js','index.js','parse.js','util.js']){
  const file=libCookies+'/'+n
  if(files.includes(file)) assert.ok(asar.extractFile(archive,file.slice(1)).equals(readFileSync(join(process.env.TARGET,file))))
}
assert.deepEqual(suspect,[])
const get=f=>asar.extractFile(archive,f)
const meta=JSON.parse(get('package.json'))
const runtime=JSON.parse(get('dsh/desktop-runtime.json'))
const brand=get('dsh/node_modules/@deepseek-ai/dsh-client-ui-brand-official/lib/client.js').toString()
assert.equal(meta.version,'0.3.0-rc.3')
assert.equal(meta.dshBuildCommit,require('./source-version.mjs').default)
assert.equal(meta.dshBuildDirty,trial)
assert.equal(meta.dshMandatoryUpdatePolicy,undefined)
assert.equal(runtime.release.version,meta.version)
assert.equal(runtime.platform,'darwin')
assert.equal(runtime.arch,'x64')
assert.ok(brand.includes('sidebar.brand.mark') && brand.includes('sidebar.brand.name'))
assert.equal(JSON.parse(readFileSync('./source/.dsh-build/client-build-environment.json')).environment.DSH_CLIENT_BUILD_PROFILE,'official')
const main=get('lib/main.js')
assert.ok(main.equals(readFileSync(trial?'trial/shell/main.js':'source/apps/desktop/lib/main.js')))
assert.equal(main.includes('Missher12/Missher-DeepseekHarness-Desktop'),trial)
assert.equal(main.includes('github-updates-unsigned.zip'),trial)
assert.equal(main.includes('this.updater.checkForUpdates()'),!trial)
assert.equal(meta.dshIntelCommunity?.installation,trial?'manual':undefined)
assert.ok(files.some(f=>f.includes('lib/native/darwin-x64/shared-texture-ingress.node')))
if(trial) {
  const other = join(process.env.APP,'Contents/Resources/app.asar')
  assert.deepEqual(files.sort(),asar.listPackage(other).sort())
  for(const filename of ['dsh/desktop-runtime.json','dsh/node_modules/@deepseek-ai/dsh-client-ui-brand-official/lib/client.js','lib/preload-app.cjs','lib/preload-update-dialog.cjs']) {
    assert.ok(get(filename).equals(asar.extractFile(other,filename)))
  }
}
console.log('PASS',mode,'official frontend, desktop runtime, archive contents, community update mode, files',files.length)
