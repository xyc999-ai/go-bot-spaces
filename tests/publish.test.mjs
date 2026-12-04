import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { publish, prepareBatch } from '../scripts/publish.mjs'
import { selectIDs, Resources, publicationTag } from '../scripts/distribution.mjs'

const definitions = [{ id: 'first' }, { id: 'second' }]

test('all/blank select all; a known ID selects one; unknown IDs fail', () => {
  for (const value of ['all', '', '   ', undefined]) assert.deepEqual(selectIDs(['first', 'second'], value), ['first', 'second'])
  assert.deepEqual(selectIDs(['first', 'second'], ' second '), ['second'])
  assert.throws(() => selectIDs(['first'], 'typo'), /Unknown project/)
})

function fixture({ failBuild, previous = definitions } = {}) {
  const events = []
  return { events, options: {
    loadDefinitions: async () => definitions,
    loadPrevious: async () => previous,
    build: async id => {
      events.push('build:' + id)
      if (id === failBuild) throw Error('build failed')
      return { entry: { id } }
    },
    reuse: async entry => { events.push('reuse:' + entry.id); return { entry } },
    prepare: async results => { events.push('prepare:' + results.map(r => r.entry.id).join(',')); return results },
    upload: async () => { events.push('upload-one-release') },
  } }
}

test('all builds finish before publishing one complete Release', async () => {
  const f = fixture()
  await publish('all', f.options)
  assert.deepEqual(f.events, ['build:first', 'build:second', 'prepare:first,second', 'upload-one-release'])
})

test('single selection rebuilds one, reuses the other, and still publishes a complete catalog', async () => {
  const f = fixture()
  await publish('second', f.options)
  assert.deepEqual(f.events, ['reuse:first', 'build:second', 'prepare:first,second', 'upload-one-release'])
})

test('unknown IDs, incomplete previous publication and build failure publish nothing', async () => {
  const f = fixture()
  await assert.rejects(publish('typo', f.options), /Unknown project/)
  assert.deepEqual(f.events, [])
  const initial = fixture({ previous: [] })
  await assert.rejects(publish('second', initial.options), /publish all first/)
  assert.deepEqual(initial.events, [])
  const failed = fixture({ failBuild: 'second' })
  await assert.rejects(publish('all', failed.options), /build failed/)
  assert.deepEqual(failed.events, ['build:first', 'build:second'])
})

test('Release has separate application packages, one resource archive and a complete catalog', async t => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'space-publication-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const results = []
  for (const id of ['first', 'second']) {
    const directory = path.join(dir, id)
    await mkdir(directory)
    const archive = path.join(directory, id + '.zip')
    await writeFile(archive, 'immutable package')
    await writeFile(path.join(directory, 'cover.png'), 'cover-' + id)
    results.push({ commit: 'abcdef1234567890', directory, archive, entry: { id, screenshots: ['cover.png'] } })
  }
  const batch = await prepareBatch(results, path.join(dir, 'release'))
  assert.equal(batch.tag, publicationTag('spaces', 'abcdef1234567890'))
  assert.deepEqual(batch.files.map(f => path.basename(f)), ['first.zip', 'second.zip', 'assets.zip', 'catalog.json'])
  const names = JSON.parse(execFileSync('python3', ['-c', 'import json,sys,zipfile;print(json.dumps(zipfile.ZipFile(sys.argv[1]).namelist()))', batch.files[2]], { encoding: 'utf8' }))
  assert.deepEqual(names, ['first/cover.png', 'second/cover.png'])
  assert.equal(JSON.parse(await readFile(batch.files[3], 'utf8')).length, 2)
  let downloads = 0
  const resources = new Resources(path.join(dir, 'previous'), async (url, destination) => {
    downloads++
    await mkdir(path.dirname(destination), { recursive: true })
    await writeFile(destination, await readFile(batch.files[2]))
    return destination
  })
  for (const id of ['first', 'second']) {
    const dest = path.join(dir, 'reuse-' + id)
    await resources.copy({ assetsUrl: 'https://example.com/assets.zip' }, id, ['cover.png'], dest)
    assert.equal(await readFile(path.join(dest, 'cover.png'), 'utf8'), 'cover-' + id)
  }
  assert.equal(downloads, 1)
})
