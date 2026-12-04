import assert from 'node:assert/strict'
import test from 'node:test'
import { publish, reuseRelease, selectSpaces } from '../scripts/publish.mjs'

const definitions = [{ id: 'first' }, { id: 'second' }]

test('all, empty and omitted selections publish all; a known ID selects just that Space', () => {
  for (const input of ['all', '', '   ', undefined]) assert.deepEqual(selectSpaces(definitions, input), ['first', 'second'])
  assert.deepEqual(selectSpaces(definitions, ' second '), ['second'])
  assert.throws(() => selectSpaces(definitions, 'typo'), /Unknown Space/)
})

function fixture({ failBuild, failUpload } = {}) {
  const events = [], saved = []
  return { events, saved, options: {
    loadDefinitions: async () => definitions,
    loadCatalog: async () => [{ id: 'first', packageId: 'old' }, { id: 'unselected', packageId: 'keep' }],
    build: async id => {
      events.push('build:' + id)
      if (id === failBuild) throw Error('build failed')
      return { commit: 'source', entry: { id, packageId: 'new-' + id } }
    },
    upload: async result => {
      events.push('upload:' + result.entry.id)
      if (result.entry.id === failUpload) throw Error('upload failed')
      return result.entry
    },
    saveCatalog: async catalog => { events.push('save'); saved.push(catalog) },
  } }
}

test('a batch finishes all builds before uploads and writes the merged catalog once', async () => {
  const f = fixture()
  await publish('all', f.options)
  assert.deepEqual(f.events, ['build:first', 'build:second', 'upload:first', 'upload:second', 'save'])
  assert.deepEqual(f.saved, [[{ id: 'first', packageId: 'new-first' }, { id: 'second', packageId: 'new-second' }, { id: 'unselected', packageId: 'keep' }]])
})

test('single-Space publication preserves every unselected catalog entry', async () => {
  const f = fixture()
  await publish('second', f.options)
  assert.deepEqual(f.events, ['build:second', 'upload:second', 'save'])
  assert.equal(f.saved[0].find(e => e.id === 'first').packageId, 'old')
})

test('unknown selections and build failures cause no uploads or catalog writes', async () => {
  const unknown = fixture()
  await assert.rejects(publish('typo', unknown.options), /Unknown Space/)
  assert.deepEqual(unknown.events, [])
  const failed = fixture({ failBuild: 'second' })
  await assert.rejects(publish('all', failed.options), /build failed/)
  assert.deepEqual(failed.events, ['build:first', 'build:second'])
  assert.deepEqual(failed.saved, [])
})

test('an upload failure leaves the catalog unchanged', async () => {
  const f = fixture({ failUpload: 'second' })
  await assert.rejects(publish('all', f.options), /upload failed/)
  assert.deepEqual(f.saved, [])
})

test('retry reuses only complete published Releases for the exact source commit', () => {
  const result = { commit: 'source', archive: '/output/first.zip', entry: { packageId: 'first-source', screenshots: ['cover.png'], size: 10 } }
  const release = { tag_name: 'first-source', target_commitish: 'source', draft: false, assets: [
    { name: 'first.zip', state: 'uploaded', size: 20 },
    { name: 'cover.png', state: 'uploaded', size: 30 },
  ] }
  assert.equal(reuseRelease(result, release).size, 20)
  for (const change of [{ draft: true }, { tag_name: 'wrong' }, { target_commitish: 'other' }, { assets: [] },
    { assets: [{ ...release.assets[0], state: 'new' }, release.assets[1]] }]) {
    assert.throws(() => reuseRelease(result, { ...release, ...change }), /Existing Release/)
  }
})
