/** Return the exact upstream revision after checking the tag's commit contents. */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

const cwd = join(import.meta.dirname, 'source')
const tag = 'refs/tags/dsh-v0.3.0-rc.3^{commit}'
const upstream = execFileSync('git', ['rev-parse', '--verify', tag], { cwd, encoding: 'utf8' }).trim()
const contents = execFileSync('git', ['cat-file', 'commit', upstream], { cwd })
const digest = createHash('sha256').update(contents).digest('hex')
if (digest !== 'c76d625fe34e972455a679a61a96c799052b919d38bd8aed57f9763544a71c0f') {
  throw new Error('Unexpected upstream rc.3 commit contents')
}
if (execFileSync('git', ['rev-parse', 'HEAD'], { cwd, encoding: 'utf8' }).trim() !== upstream) {
  throw new Error('Check out the pinned upstream tag before building')
}
export default upstream
