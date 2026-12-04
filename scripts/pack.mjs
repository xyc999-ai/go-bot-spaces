import { execFileSync } from 'node:child_process'
import { cp, lstat, mkdir, readFile, readdir, realpath, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { publicationTag } from './distribution.mjs'

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export async function definitions() {
  const entries = JSON.parse(await readFile(path.join(root, 'publish.json'), 'utf8'))
  const ids = new Set()
  for (const e of entries) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(e.id) || ids.has(e.id) || !e.name?.en || !e.summary?.en || !e.build?.command?.length || !e.build.output || !e.screenshots?.length) throw Error('Invalid Space definition: ' + e.id)
    ids.add(e.id)
  }
  return entries
}
export function within(base, name, allowRoot = false) {
  const result = path.resolve(base, name)
  if (!(allowRoot && result === base) && !result.startsWith(base + path.sep)) throw Error('Path must stay within the project: ' + name)
  return result
}
async function checkTree(dir) {
  let bytes = 0, files = 0
  async function walk(current) {
    for (const name of await readdir(current)) {
      const target = path.join(current, name), info = await lstat(target)
      if (info.isSymbolicLink()) throw Error('Packages cannot contain symlinks: ' + target)
      if (info.isDirectory()) await walk(target)
      else if (info.isFile()) { bytes += info.size; files++ }
      else throw Error('Packages contain only regular files')
    }
  }
  await walk(dir)
  if (bytes > 512 * 1024 * 1024 || files > 4096) throw Error('Source/app exceeds Host limits')
}
export async function pack(id, { build = true } = {}) {
  const e = (await definitions()).find(e => e.id === id)
  if (!e) throw Error('Unknown Space: ' + id)
  const project = within(path.join(root, 'spaces'), id), output = within(project, e.build.output, true)
  if (build) {
    try { await stat(path.join(project, 'package-lock.json')); execFileSync('npm', ['ci', '--prefer-offline', '--no-audit', '--no-fund', '--fetch-timeout=60000', '--fetch-retry-mintimeout=1000', '--fetch-retry-maxtimeout=10000'], { cwd: project, stdio: 'inherit' }) } catch (err) { if (err.code !== 'ENOENT') throw err }
    try {
      const manifest = JSON.parse(await readFile(path.join(project, 'package.json'), 'utf8'))
      if (manifest.scripts?.test) execFileSync('npm', ['test'], { cwd: project, stdio: 'inherit' })
    } catch (err) { if (err.code !== 'ENOENT') throw err }
    const [command, ...args] = e.build.command
    execFileSync(command, args, { cwd: project, stdio: 'inherit' })
  }
  if (await realpath(output) !== output) throw Error('Build output cannot be a symlink')
  const index = await stat(path.join(output, 'index.html'))
  if (!index.isFile() || !index.size || index.size > 2 * 1024 * 1024) throw Error('Invalid index.html')
  await checkTree(output)
  const dest = path.join(root, '.output', id)
  await rm(dest, { recursive: true, force: true }); await mkdir(path.join(dest, 'stage'), { recursive: true })
  const stage = path.join(dest, 'stage')
  await cp(project, path.join(stage, 'project'), { recursive: true, filter: source => {
    const parts = path.relative(project, source).split(path.sep)
    return (output === project || source !== output && !source.startsWith(output + path.sep)) && !parts.some(name => ['node_modules', '.git', '.DS_Store'].includes(name) || name === '.env' || name.startsWith('.env.'))
  } })
  try { await stat(path.join(stage, 'project', 'LICENSE')) }
  catch (err) { if (err.code !== 'ENOENT') throw err; await cp(path.join(root, 'LICENSE'), path.join(stage, 'project', 'LICENSE')) }
  await checkTree(path.join(stage, 'project'))
  await cp(output, path.join(stage, 'app'), { recursive: true })
  const archive = path.join(dest, id + '.zip')
  execFileSync('python3', [path.join(root, 'scripts', 'zip.py'), stage, archive])
  const size = (await stat(archive)).size
  if (size > 1024 * 1024 * 1024) throw Error('Installation package exceeds 1 GiB')
  let commit = 'uncommitted'
  try { commit = execFileSync('git', ['rev-parse', '--verify', 'HEAD'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim() } catch {}
  const packageId = id + '-' + commit.slice(0, 12)
  const assetBase = `https://github.com/xyc999-ai/go-bot-spaces/releases/download/${publicationTag('spaces', commit)}/`
  const names = new Set([id + '.zip'])
  const screenshots = []
  for (const source of e.screenshots) {
    const input = within(project, source), name = path.basename(input)
    if (names.has(name)) throw Error('Duplicate release asset name: ' + name)
    names.add(name); screenshots.push(name)
    await cp(input, path.join(dest, name))
  }
  const { build: _, screenshots: __, ...metadata } = e
  const entry = { ...metadata, sourceUrl: `https://github.com/xyc999-ai/go-bot-spaces/tree/${commit}/spaces/${id}`, packageId, packageUrl: assetBase + id + '.zip', size, assetsUrl: assetBase + 'assets.zip', screenshots }
  await writeFile(path.join(dest, 'entry.json'), JSON.stringify(entry, null, 2) + '\n')
  await rm(stage, { recursive: true })
  return { archive, directory: dest, entry, commit }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const selected = process.argv[2] || 'all'
  if (selected === 'all') {
    for (const entry of await definitions()) console.log((await pack(entry.id)).archive)
  } else console.log((await pack(selected)).archive)
}
