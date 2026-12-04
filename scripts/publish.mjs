import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { definitions, pack, root } from './pack.mjs'

const gh = args => execFileSync('gh', args, { cwd: root, stdio: 'inherit' })
const repo = 'xyc999-ai/go-bot-spaces'
const catalogPath = path.join(root, 'catalog.json')

export function selectSpaces(entries, input) {
  const id = input?.trim() || 'all'
  if (id === 'all') return entries.map(e => e.id)
  if (!entries.some(e => e.id === id)) throw Error('Unknown Space: ' + id)
  return [id]
}

export function reuseRelease(result, release) {
  const names = [path.basename(result.archive), ...result.entry.screenshots]
  if (release.draft || release.tag_name !== result.entry.packageId || release.target_commitish !== result.commit ||
      !names.every(name => release.assets?.some(asset => asset.name === name && asset.state === 'uploaded' && asset.size > 0))) {
    throw Error('Existing Release is incomplete or has a different source: ' + result.entry.packageId)
  }
  // Rebuilds may differ in ZIP timestamps. Keep the published archive's actual size.
  return { ...result.entry, size: release.assets.find(asset => asset.name === names[0]).size }
}

function publishRelease(result) {
  let existing
  try {
    existing = JSON.parse(execFileSync('gh', ['api', `repos/${repo}/releases/tags/${result.entry.packageId}`], {
      cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    }))
  } catch (err) {
    if (!/\(HTTP 404\)/.test(String(err.stderr))) throw err
  }
  // A retry can reuse complete immutable uploads from an interrupted batch.
  if (existing) return reuseRelease(result, existing)
  gh(['release', 'create', result.entry.packageId, '--repo', repo, '--target', result.commit,
    '--title', result.entry.name.en, '--notes', `Installable Space package built from ${result.commit}. Private user data is not included.`,
    result.archive, ...result.entry.screenshots.map(name => path.join(result.directory, name))])
  return result.entry
}

export async function publish(input, {
  loadDefinitions = definitions,
  build = pack,
  upload = publishRelease,
  loadCatalog = async () => JSON.parse(await readFile(catalogPath, 'utf8')),
  saveCatalog = async entries => writeFile(catalogPath, JSON.stringify(entries, null, 2) + '\n'),
} = {}) {
  const ids = selectSpaces(await loadDefinitions(), input)
  const catalog = await loadCatalog(), results = []
  // Finish every build before uploading any package; update the catalog only after all uploads succeed.
  for (const id of ids) {
    const result = await build(id)
    if (result.commit === 'uncommitted') throw Error('Publish requires a committed source revision')
    results.push(result)
  }
  const entries = []
  for (const result of results) entries.push(await upload(result))
  await saveCatalog(catalog.filter(e => !ids.includes(e.id)).concat(entries).sort((a, b) => a.id.localeCompare(b.id)))
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await publish(process.argv[2])
}
