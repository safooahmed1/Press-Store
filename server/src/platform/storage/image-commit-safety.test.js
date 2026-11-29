import assert from 'node:assert/strict'
import fs, { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, it } from 'node:test'
import sharp from 'sharp'
import { createImageStorage } from './image-storage.js'
import { transactionOutcome, recordTransactionOutcome } from '../db/transaction-outcome.js'
import { commitFixture, barrier } from '../../../../tests/helpers/sec02-commit.js'
import { createAdminCatalogService } from '../../features/catalog/services/admin-catalog.js'
import { createCatalogService } from '../../features/catalog/services/catalog.js'
import { CatalogError } from '../../features/catalog/services/catalog-input.js'
import { createAdminCatalogRepository } from '../../features/catalog/repositories/admin-catalog.js'
import { createHomepageService } from '../../features/homepage/services/homepage.js'

const product = (extra = {}) => ({ name: 'Jacket', description: 'Cotton', categoryId: '1', brandId: '1',
  priceMinor: 101, discountPercent: 0, variants: [{ color: 'Black', size: 'M' }], ...extra })
const hero = (extra = {}) => ({ title: 'Collection', subtitle: 'New', buttonText: 'Shop', buttonLink: '/products',
  isActive: true, displayOrder: 0, ...extra })
async function setup(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'press-sec02-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const upload = { originalName: 'image.png', contentType: 'image/png',
    buffer: await sharp({ create: { width: 2, height: 2, channels: 3, background: '#123456' } }).png().toBuffer() }
  let warnings = 0
  const base = createImageStorage({ root, onReconciliationRequired: () => { warnings++; return Promise.reject(new Error('observer failure')) } })
  const deleted = []
  const storage = { ...base, async delete(name) { deleted.push(name); return base.delete(name) } }
  return { root, upload, storage, deleted, get warnings() { return warnings } }
}

const cases = [
  ['product create four images', 'create', 4, (admin, legacy, home, u) => admin.writeProduct(null, product(), Array(4).fill(u))],
  ['product replacement', 'replace', 2, (admin, legacy, home, u) => admin.writeProduct('1', product({ version: '1', images: [{ uploadIndex: 0 }, { uploadIndex: 1 }] }), [u, u])],
  ['category create', 'create', 1, (admin, legacy, home, u) => admin.writeClassification('category', null, { name: 'Coats' }, [u])],
  ['category replacement', 'replace', 1, (admin, legacy, home, u) => admin.writeClassification('category', '1', { name: 'Coats', version: '1' }, [u])],
  ['category delete', 'delete', 0, (admin) => admin.deleteClassification('category', '1', '1')],
  ['hero create', 'create', 1, (admin, legacy, home, u) => home.writeSlide(null, hero(), [u])],
  ['hero replacement', 'replace', 1, (admin, legacy, home, u) => home.writeSlide('1', hero({ version: 1 }), [u])],
  ['hero delete', 'delete', 0, (admin, legacy, home) => home.deleteSlide('1', 1)],
  ['legacy product create four images', 'create', 4, (admin, legacy, home, u) => legacy.createProduct(product(), Array(4).fill(u))],
  ['legacy category create', 'create', 1, (admin, legacy, home, u) => legacy.createCategory({ name: 'Coats' }, u)],
  ['legacy category delete', 'delete', 0, (admin, legacy) => legacy.deleteClassification('category', '1', '1')],
]

describe('SEC-02 real storage and transaction adapters with offline owner repository fixtures', () => {
  for (const [name, action, count, invoke] of cases) {
    for (const mode of ['commit', 'lost-ack', 'rollback', 'failed-rollback']) {
      it(`${name}: ${mode}`, async (t) => {
        const s = await setup(t)
        const old = (await s.storage.put(s.upload)).path
        const f = commitFixture({ commitMode: mode === 'lost-ack' ? 'lost-ack' : undefined, rollbackFails: mode === 'failed-rollback' })
        f.state.references = [old]
        const primary = new Error('domain rejected')
        const mutate = (paths, result) => f.database.transaction(async (tx) => {
          await tx.query('SEC02_WRITE', [action === 'create' ? [old, ...paths] : paths])
          if (['rollback', 'failed-rollback'].includes(mode)) throw primary
          return result
        })
        const result = (obsoletePaths) => ({ productId: '1', version: '2', updatedAt: new Date(0), obsoletePaths })
        const admin = createAdminCatalogService({ storage: s.storage, repository: {
          createProduct: (input, paths) => mutate(paths, result([])),
          updateProduct: (id, input, paths) => mutate(paths, result([old])),
          writeClassification: (kind, id, input, image) => mutate([image], { row: { id: '1', name: 'Coats', version: 2,
            updated_at: new Date(0), image_path: image }, obsoletePaths: id ? [old] : [] }),
          deleteClassification: () => mutate([], { obsoletePaths: [old] }),
        } })
        const legacy = createCatalogService({ storage: s.storage, repository: {
          createProduct: (input, paths) => mutate(paths, { productId: '1' }),
          createClassification: (kind, label, image) => mutate([image], { id: '1' }),
          deleteClassification: () => mutate([], old),
        } })
        const home = createHomepageService({ storage: s.storage, repository: {
          writeSlide: (id, input, image) => mutate([image], { resourceId: '1', version: 2, obsoletePaths: id ? [old] : [] }),
          deleteSlide: () => mutate([], { obsoletePaths: [old] }),
        } })
        const work = invoke(admin, legacy, home, s.upload)
        if (mode === 'commit') await work
        else await assert.rejects(work, (error) => {
          assert.equal(transactionOutcome(error), mode === 'lost-ack' ? 'COMMIT_UNKNOWN' : mode === 'rollback' ? 'ROLLED_BACK' : 'ROLLBACK_UNCONFIRMED')
          if (mode !== 'lost-ack') assert.equal(error, primary)
          return true
        })
        const files = await readdir(s.root)
        const removedOld = mode === 'commit' && action !== 'create'
        assert.equal(files.includes(old), !removedOld)
        assert.equal(files.length, (removedOld ? 0 : 1) + (mode === 'rollback' ? 0 : count))
        if (mode !== 'commit') assert.deepEqual(s.deleted, [])
        if (['commit', 'lost-ack'].includes(mode)) {
          for (const referenced of f.state.references) assert.ok((await readFile(path.join(s.root, referenced))).length)
        } else assert.deepEqual(f.state.references, [old])
        if (count && ['lost-ack', 'failed-rollback'].includes(mode)) assert.equal(s.warnings, count)
      })
    }
  }

  for (const failAt of [1, 2, 3, 4]) {
    it(`compensates a partial batch when publication ${failAt} fails before transaction start`, async (t) => {
      const s = await setup(t)
      let writes = 0, started = false
      const storage = { ...s.storage, withCompensation: (upload, operation) => {
        writes++
        return s.storage.withCompensation(writes === failAt ? { ...upload, buffer: Buffer.from('invalid') } : upload, operation)
      } }
      const service = createCatalogService({ storage, repository: { createProduct() { started = true } } })
      await assert.rejects(service.createProduct(product(), Array(4).fill(s.upload)))
      assert.deepEqual(await readdir(s.root), [])
      assert.equal(started, false)
    })
  }

  it('retains all nested files when a supported wrapper carries uncertainty', async (t) => {
    const s = await setup(t)
    const original = recordTransactionOutcome(new Error('private'), 'COMMIT_UNKNOWN')
    const wrapped = new AggregateError([new Error('wrapped', { cause: original })], 'private wrapper')
    await assert.rejects(s.storage.withCompensation(s.upload, () => s.storage.withCompensation(s.upload, () => { throw wrapped })), (error) => error === wrapped)
    assert.equal((await readdir(s.root)).length, 2)
    assert.equal(s.warnings, 2)
  })

  it('preserves a timed-out image transaction through late driver settlement', async (t) => {
    const s = await setup(t)
    const f = commitFixture({ commitMode: 'delayed', queryTimeout: 10 })
    const work = s.storage.withCompensation(s.upload, (stored) => {
      t.mock.timers.enable({ apis: ['setTimeout'] })
      return f.database.transaction(async (tx) => tx.query('SEC02_WRITE', [[stored.path]]))
    })
    const rejected = assert.rejects(work, (error) => transactionOutcome(error) === 'COMMIT_UNKNOWN')
    await f.entered.promise
    t.mock.timers.tick(11)
    await rejected
    f.settlement.resolve()
    await Promise.resolve()
    assert.deepEqual(await readdir(s.root), f.state.references)
  })

  it('never compensates a successful publication after acknowledged COMMIT cleanup failure', async (t) => {
    const s = await setup(t)
    const f = commitFixture({ releaseFails: true, destroyFails: true })
    const name = await s.storage.withCompensation(s.upload, (stored) => f.database.transaction(async (tx) => {
      await tx.query('SEC02_WRITE', [[stored.path]])
      return stored.path
    }))
    assert.deepEqual(await readdir(s.root), [name])
  })

  it('retains new images and returns cleanupPending after obsolete deletion fails', async (t) => {
    const s = await setup(t)
    const old = (await s.storage.put(s.upload)).path
    const f = commitFixture()
    const admin = createAdminCatalogService({ storage: { ...s.storage, async delete() { throw new Error('private path') } },
      onCleanupFailure() { throw new Error('observer') }, repository: {
        updateProduct: (id, input, paths) => f.database.transaction(async (tx) => {
          await tx.query('SEC02_WRITE', [paths])
          return { productId: '1', version: '2', updatedAt: new Date(0), obsoletePaths: [old] }
        }),
      } })
    const result = await admin.writeProduct('1', product({ version: '1', images: [{ uploadIndex: 0 }] }), [s.upload])
    assert.equal(result.cleanupPending, true)
    assert.equal((await readdir(s.root)).length, 2)
    assert.doesNotMatch(JSON.stringify(result), /private|obsoletePaths|\.png/)
  })

  it('isolates concurrent replacements: stale loser compensates only its own file', async (t) => {
    const s = await setup(t)
    const old = (await s.storage.put(s.upload)).path
    const bothPublished = barrier()
    let arrived = 0, currentVersion = 1, winner
    const f = commitFixture({ commitMode: 'lost-ack' })
    const admin = createAdminCatalogService({ storage: s.storage, repository: {
      async updateProduct(id, input, paths) {
        if (++arrived === 2) bothPublished.resolve()
        await bothPublished.promise
        // Offline owner CAS model; actual MySQL locking remains a separate live gate.
        if (currentVersion !== 1) throw new CatalogError('EDIT_CONFLICT')
        currentVersion = 2
        winner = paths[0]
        return f.database.transaction(async (tx) => {
          await tx.query('SEC02_WRITE', [paths])
          return { productId: '1', version: '2', updatedAt: new Date(0), obsoletePaths: [old] }
        })
      },
    } })
    const invoke = () => admin.writeProduct('1', product({ version: '1', images: [{ uploadIndex: 0 }] }), [s.upload])
    const results = await Promise.allSettled([invoke(), invoke()])
    assert.deepEqual(results.map((result) => result.reason.code).sort(), ['DB_TRANSACTION_FAILED', 'EDIT_CONFLICT'])
    assert.deepEqual((await readdir(s.root)).sort(), [old, winner].sort())
    assert.deepEqual(f.state.references, [winner])
  })

  it('retains a confirmed-rollback file when compensation itself fails, preserving both errors', async (t) => {
    const s = await setup(t)
    const primary = recordTransactionOutcome(new Error('domain failure'), 'ROLLED_BACK')
    let published
    const unlink = fs.unlink
    await assert.rejects(s.storage.withCompensation(s.upload, (stored) => {
      published = stored.path
      t.mock.method(fs, 'unlink', async (file) => {
        if (file === path.join(s.root, published)) throw Object.assign(new Error('private path'), { code: 'EACCES' })
        return unlink(file)
      })
      throw primary
    }), (error) => {
      assert.ok(error instanceof AggregateError)
      assert.equal(error.errors[0], primary)
      assert.equal(error.errors[1].code, 'STORAGE_DELETE_FAILED')
      assert.equal(transactionOutcome(error), 'ROLLED_BACK')
      return true
    })
    assert.deepEqual(await readdir(s.root), [published])
    t.mock.restoreAll()
  })

  it('preserves COMMITTED files even when the reconciliation observer throws synchronously', async (t) => {
    const s = await setup(t)
    const storage = createImageStorage({ root: s.root, onReconciliationRequired() { throw new Error('observer') } })
    const error = recordTransactionOutcome(new Error('post-commit callback failure'), 'COMMITTED')
    await assert.rejects(storage.withCompensation(s.upload, () => { throw error }), (failure) => failure === error)
    assert.equal((await readdir(s.root)).length, 1)
  })

  it('product soft deletion retains image history and never schedules image cleanup', async () => {
    const statements = []
    const repository = createAdminCatalogRepository({ transaction: (work) => work({ async query(sql) {
      statements.push(sql)
      if (sql.includes('SELECT curation_version')) return [{ curation_version: 1 }]
      if (sql.includes('SELECT version')) return [{ version: '1', is_best_seller: 0, is_new_arrival: 0 }]
      return []
    } }) })
    assert.deepEqual(await repository.deleteProduct('1', '1'), { obsoletePaths: [] })
    assert.equal(statements.some((sql) => /DELETE FROM product_images/.test(sql)), false)
  })
})
