import assert from 'node:assert/strict'
import test from 'node:test'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { definitions, pack, root, within } from '../scripts/pack.mjs'

test('public IDs are stable, package folders are transport-only, and source remains editable', async () => {
  const entries = await definitions()
  assert.ok(entries.some(e => e.id === 'travel-planner'))
  const result = await pack('travel-planner')
  const names = JSON.parse(execFileSync('python3', ['-c', 'import json,sys,zipfile; print(json.dumps(zipfile.ZipFile(sys.argv[1]).namelist()))', result.archive], { encoding: 'utf8' }))
  assert.ok(names.includes('project/LICENSE'))
  assert.ok(names.includes('project/app.js'))
  assert.ok(names.includes('project/build.mjs'))
  assert.ok(names.includes('app/index.html'))
  assert.ok(names.includes('app/styles.css'))
  assert.ok(!names.some(n => n.includes('node_modules') || n.startsWith('project/dist/') || n.includes('.env')))
  const entry = JSON.parse(await readFile(path.join(result.directory, 'entry.json'), 'utf8'))
  assert.equal(entry.id, 'travel-planner')
  assert.ok(entry.size > 0)
  assert.ok(entry.packageUrl.includes('/releases/download/'))
  assert.equal(entry.build, undefined)
})
test('build and asset paths cannot leave the project', () => {
  assert.throws(() => within(root, '../outside'))
  assert.throws(() => within(root, '.'))
})
