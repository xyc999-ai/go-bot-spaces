import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pack, root } from './pack.mjs'

const id = process.argv[2], result = await pack(id)
if (result.commit === 'uncommitted') throw Error('Publish requires a committed source revision')
const gh = args => execFileSync('gh', args, { cwd: root, stdio: 'inherit' })
const repo = 'xyc999-ai/go-bot-spaces'
// Never mutate an existing release. Fail before changing the catalog if upload fails.
gh(['release', 'create', result.entry.packageId, '--repo', repo, '--target', result.commit,
  '--title', result.entry.name.en, '--notes', `Installable Space package built from ${result.commit}. Private user data is not included.`,
  result.archive, ...result.entry.screenshots.map(name => path.join(result.directory, name))])
const catalogPath = path.join(root, 'catalog.json'), catalog = JSON.parse(await readFile(catalogPath, 'utf8'))
const next = catalog.filter(e => e.id !== id).concat(result.entry).sort((a, b) => a.id.localeCompare(b.id))
await writeFile(catalogPath, JSON.stringify(next, null, 2) + '\n')
