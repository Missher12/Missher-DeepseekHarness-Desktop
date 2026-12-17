// Public GitHub metadata only. No plugin lookup, device identifier, API key, cookies or installer.
const repo = 'Missher12/Missher-DeepseekHarness-Desktop'
const web = 'https://github.com/' + repo + '/releases'
const api = 'https://api.github.com/repos/' + repo + '/releases?per_page=50'
export const revision = 1
const n = '(0|[1-9][0-9]{0,7})'
const pattern = new RegExp('^desktop-v' + n + '[.]' + n + '[.]' + n + '(?:-rc[.]' + n + ')?[.]intel[.]([1-9][0-9]{0,7})$')
function release(tag) {
  if (typeof tag !== 'string') return
  const m = pattern.exec(tag)
  if (!m) return
  const version = tag.slice(9, tag.lastIndexOf('.intel.'))
  const rank = [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? Infinity : Number(m[4]), Number(m[5])]
  const file = 'deepseek-harness-' + version + '-mac-x64-github-updates-unsigned.zip'
  return { tag, rank, file, version: version + '+intel.' + m[5], url: web + '/download/' + tag + '/' + file }
}
function compare(a,b) {
  for (let i=0;i<a.rank.length;i++) {
    if (a.rank[i] !== b.rank[i]) return a.rank[i] > b.rank[i] ? 1 : -1
  }
  return 0
}
function installed(version, build) {
  const result = release('desktop-v' + version + '.intel.' + build)
  if (!result) throw Error('Unexpected Intel version')
  return result
}
export function chooseRelease(rows, version, build = revision) {
  if (!Array.isArray(rows) || rows.some(row => typeof row?.tag_name !== 'string' || typeof row.draft !== 'boolean' || !Array.isArray(row.assets))) {
    throw Error('Invalid GitHub Releases response')
  }
  const current = installed(version,build)
  let best
  for (const row of rows) {
    if (row.draft) continue
    const candidate = release(row.tag_name)
    if (!candidate || compare(candidate, best ?? current) <= 0) continue
    if (row.assets.some(a => a?.name === candidate.file && a.state === 'uploaded' && a.size > 0 &&
        a.browser_download_url === candidate.url)) best = candidate
  }
  return best
}

async function read(fetcher, url, accept, signal, limit) {
  const response = await fetcher(url, {method:'GET', headers:{Accept:accept}, signal, credentials:'omit',
    redirect:'error', cache:'no-store', referrerPolicy:'no-referrer'})
  if (response.status !== 200 || !response.body || Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel()
    throw Error('GitHub metadata unavailable')
  }
  let bytes = 0
  const decoder = new TextDecoder()
  let text = ''
  for await (const chunk of response.body) {
    bytes += chunk.byteLength
    if (bytes > limit) throw Error('Unexpected metadata length')
    text += decoder.decode(chunk, {stream:true})
  }
  return text + decoder.decode()
}

// Shared public IPs can exhaust the anonymous REST allowance. GitHub's Atom feed
// also includes prereleases. Match its own numeric repository id and canonical URL,
// then require the exact downloadable asset in the corresponding public asset list.
async function fromFeed(fetcher, version, build, signal) {
  const xml = await read(fetcher,web+'.atom','application/atom+xml',signal,2_000_000)
  if (!xml.includes('<id>tag:github.com,2008:' + web + '</id>') || !xml.includes('</feed>')) throw Error('Unexpected GitHub Atom feed')
  const current = installed(version,build)
  const candidates = []
  let count = 0
  for (const [,entry] of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const tag = /<id>tag:github.com,2008:Repository\/1392106874\/([^<]+)<\/id>/.exec(entry)?.[1]
    if (!tag || !entry.includes('href="' + web + '/tag/' + tag + '"')) continue
    count++
    const candidate = release(tag)
    if (candidate && compare(candidate,current)>0) candidates.push(candidate)
  }
  if (!count) throw Error('No recognized GitHub entries')
  for (const candidate of candidates.sort((a,b) => compare(b,a))) {
    const html = await read(fetcher,web+'/expanded_assets/'+candidate.tag,'text/html',signal,750_000)
    if (!html.includes('/' + repo + '/archive/refs/tags/')) throw Error('Unexpected GitHub asset listing')
    if (html.includes('href="' + new URL(candidate.url).pathname + '"')) return candidate
  }
}
export async function checkIntel(fetcher,version,build=revision) {
  try {
    const raw = await read(fetcher,api,'application/vnd.github+json',AbortSignal.timeout(8000),4_000_000)
    return chooseRelease(JSON.parse(raw),version,build)
  } catch {
    return fromFeed(fetcher,version,build,AbortSignal.timeout(10000))
  }
}
const detail = {
  zh: '这是 Missher12 发布的 Intel Mac 社区版。浏览器将从 GitHub 下载 ZIP。请等任务结束，正常退出 DSH 后再手动安装。',
  en: 'This is the Intel Mac community build from Missher12. Your browser will download the ZIP from GitHub. Finish running tasks and quit DSH before installing manually.',
  ja: 'Missher12 の Intel Mac 向けコミュニティ版です。GitHub から ZIP をダウンロードします。タスクの完了後に DSH を終了し、手動でインストールしてください。',
  es: 'Versión comunitaria de Missher12 para Mac Intel. El navegador descargará el ZIP de GitHub. Espera a que terminen las tareas y cierra DSH antes de instalarlo manualmente.',
  fr: 'Version communautaire de Missher12 pour Mac Intel. Le navigateur téléchargera le ZIP depuis GitHub. Attendez la fin des tâches et quittez DSH avant l’installation manuelle.',
  de: 'Community-Version von Missher12 für Intel-Macs. Der Browser lädt die ZIP-Datei von GitHub herunter. Warten Sie das Ende der Aufgaben ab und beenden Sie DSH vor der manuellen Installation.',
  ru: 'Сборка Missher12 для Mac с Intel. Браузер скачает ZIP с GitHub. Перед ручной установкой дождитесь завершения задач и закройте DSH.',
  pt: 'Versão comunitária de Missher12 para Mac Intel. O navegador baixará o ZIP do GitHub. Aguarde a conclusão das tarefas e feche o DSH antes da instalação manual.',
}
export async function confirmIntel({target,current, locale, show, message, open, valid}) {
  const match = /^([0-9.]+(?:-rc[.][0-9]+)?)[+]intel[.]([0-9]+)$/.exec(target)
  if (!match) throw Error('Unknown Intel package')
  const candidate = installed(match[1],match[2])
  if (candidate.version !== target || compare(candidate,installed(current,revision))<=0 || !valid()) return
  const messages = locale.messages
  const result = await show({title:messages.updateCheckTitle, message,
    detail: detail[locale.id.slice(0,2)] ?? detail.en,
    buttons:[messages.updateDownload, messages.later],cancelId:1})
  if (result.response === 0 && valid()) await open(candidate.url)
}
