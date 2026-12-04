import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { definitions, pack, root } from './pack.mjs'
import { publishRelease } from './release.mjs'
import { previousCatalog, selectIDs, Resources, copyPackage, publicationTag } from './distribution.mjs'

export async function prepareBatch(results, directory = path.join(root, '.output', 'release')) {
  if (!results.length || results.some(r => r.commit === 'uncommitted' || r.commit !== results[0].commit)) throw Error('All Spaces require one committed source revision')
  await rm(directory, { recursive: true, force: true })
  const stage = path.join(directory, 'assets')
  await mkdir(stage, { recursive: true })
  const files = []
  for (const result of results) {
    const dest = path.join(stage, result.entry.id)
    await mkdir(dest, { recursive: true })
    for (const name of result.entry.screenshots) await copyFile(path.join(result.directory, name), path.join(dest, name))
    files.push(result.archive)
  }
  const archive = path.join(directory, 'assets.zip')
  execFileSync('python3', [path.join(root, 'scripts', 'zip.py'), stage, archive])
  await rm(stage, { recursive: true })
  const catalog = path.join(directory, 'catalog.json')
  await writeFile(catalog, JSON.stringify(results.map(r => r.entry).sort((a, b) => a.id.localeCompare(b.id)), null, 2) + '\n')
  const commit = results[0].commit
  return { repository: 'xyc999-ai/go-bot-spaces', tag: publicationTag('spaces', commit), commit,
    title: 'Go Bot Spaces · ' + commit.slice(0, 12), files: [...files, archive, catalog] }
}

export async function publish(selection = 'all', {
  loadDefinitions = definitions,
  loadPrevious = () => previousCatalog('xyc999-ai/go-bot-spaces', path.join(root, 'catalog.json')),
  build = pack,
  reuse = reuseSpace,
  prepare = prepareBatch,
  upload = publishRelease,
} = {}) {
  const entries = await loadDefinitions(), ids = entries.map(e => e.id)
  const selected = selectIDs(ids, selection)
  const previous = await loadPrevious()
  if (selected.length !== ids.length && ids.some(id => !selected.includes(id) && !previous.some(e => e.id === id))) {
    throw Error('No previous complete publication; publish all first')
  }
  const results = [], resources = new Resources(path.join(root, '.output', 'previous'))
  for (const id of ids) results.push(selected.includes(id) ? await build(id) : await reuse(previous.find(e => e.id === id), resources))
  await upload(await prepare(results))
}

async function reuseSpace(entry, resources) {
  const directory = path.join(root, '.output', entry.id)
  await rm(directory, { recursive: true, force: true })
  await mkdir(directory, { recursive: true })
  const archive = path.join(directory, entry.id + '.zip')
  await copyPackage(entry.packageUrl, archive, entry.size)
  // All previous projects share a bundle; keep one downloader for this publication.
  await resources.copy(entry, entry.id, entry.screenshots, directory)
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()
  const base = `https://github.com/xyc999-ai/go-bot-spaces/releases/download/${publicationTag('spaces', commit)}/`
  const { assetBase, ...metadata } = entry
  return { archive, directory, commit, entry: { ...metadata, packageUrl: base + entry.id + '.zip', assetsUrl: base + 'assets.zip' } }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length > 3) throw Error('Usage: node scripts/publish.mjs [all|space-id]')
  await publish(process.argv[2])
}
