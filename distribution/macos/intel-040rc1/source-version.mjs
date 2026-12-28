import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const cwd=join(import.meta.dirname,'source'), up='a27af8b2726eccfcbdbffc1c79b5100248bb81bc'
for (const ref of ['HEAD','refs/tags/dsh-v0.4.0-rc.1^{commit}']) assert.equal(execFileSync('git',['rev-parse','--verify',ref],{cwd,encoding:'utf8'}).trim(),up)
for (const path of ['package.json','apps/desktop/package.json']) assert.equal(JSON.parse(readFileSync(join(cwd,path))).version,'0.4.0-rc.1')
export default up
