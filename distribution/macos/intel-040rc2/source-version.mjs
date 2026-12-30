import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const cwd=join(import.meta.dirname,'source'), up='29eacede0b60be1d4943f53ab40854d55a207ffd'
for (const ref of ['HEAD','refs/tags/dsh-v0.4.0-rc.2^{commit}']) assert.equal(execFileSync('git',['rev-parse','--verify',ref],{cwd,encoding:'utf8'}).trim(),up)
for (const path of ['package.json','apps/desktop/package.json']) assert.equal(JSON.parse(readFileSync(join(cwd,path))).version,'0.4.0-rc.2')
export default up
