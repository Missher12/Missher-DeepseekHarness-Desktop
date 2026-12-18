import {join} from 'node:path'
import {smokePreparedRuntime} from './source/apps/desktop/scripts/smoke-prepared-runtime.ts'
import {readDesktopRuntime,verifyDesktopRuntime} from './source/apps/desktop/src/runtime-tree.ts'
const dsh = join(import.meta.dirname,'source/apps/desktop/.desktop-build/targets/mac-x64/dsh')
const app = process.argv[2]
if (!app.startsWith(import.meta.dirname + '/extracted/')) throw Error('Run this only on an extracted archive')
if(readDesktopRuntime(dsh).release.version!=='0.3.0-rc.4') throw Error('Unexpected release')
const descriptor=await verifyDesktopRuntime(dsh, '0.3.0-rc.4',{platform:'darwin',arch:'x64'})
const resources=join(app,'Contents/Resources')
await smokePreparedRuntime(join(resources,'app.asar','dsh'),join(app,'Contents/MacOS/DeepSeek Harness'),join(resources,'runtime'),descriptor)
console.log('PASS extracted desktop runtime')
