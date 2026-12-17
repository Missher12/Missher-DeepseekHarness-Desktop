import {join} from 'node:path'
import {revision} from './intel-releases.mjs'
import config from '../source/apps/desktop/electron-builder.config.mjs'
if (process.env.DSH_DESKTOP_UNSIGNED !== '1' || process.env.DSH_DESKTOP_TARGET_ARCH !== 'x64' ||
    !config.files.includes('lib/main.js') || config.publish !== null || config.extraMetadata.dshMandatoryUpdatePolicy) {
  throw Error('Expected the upstream unsigned Intel packaging profile without installation feeds')
}
config.files = config.files.filter(f=>f!=='lib/main.js')
config.files.push({from:join(import.meta.dirname,'shell'),to:'lib',filter:['main.js']})
config.directories.output=join(import.meta.dirname,'artifacts')
config.extraMetadata.dshBuildDirty=true
config.extraMetadata.dshIntelCommunity={repository:'Missher12/Missher-DeepseekHarness-Desktop',revision,installation:'manual'}
export default config
