import assert from 'node:assert/strict'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { describe, it } from 'node:test'
import sharp from 'sharp'
import { Router } from 'express'
import { HttpError } from '../../../server/src/platform/http/responses.js'
import { recordTransactionOutcome } from '../../../server/src/platform/db/transaction-outcome.js'
import { startTestApp } from '../../helpers/http-server.js'
import { commitFixture } from '../../helpers/sec02-commit.js'
import { createImageStorage } from '../../../server/src/platform/storage/image-storage.js'
import { createAdminCatalogRouter } from '../../../server/src/features/catalog/routes/admin-routes.js'
import { createHomepageRouters } from '../../../server/src/features/homepage/routes/homepage-routes.js'

// Real owner routers/repositories, FND transaction adapter, filesystem and loopback HTTP.
// Only the mysql2 protocol is modeled; this suite never opens a database connection.
async function setup(t, owner, { lostAck = true, role = 'admin', logger, commitErrorCode } = {}) {
  const root = await mkdtemp(path.join(tmpdir(), 'press-sec02-http-'))
  t.after(() => rm(root, { force: true, recursive: true }))
  let writes = 0, image
  const f = commitFixture({ commitMode: lostAck ? 'lost-ack' : undefined, commitErrorCode, faultWhen: () => writes > 0,
    execute: async (sql, values) => {
      if (sql.includes('SELECT actor_type')) return values[1] === role
        ? [{ actor_type: role, admin_id: '1', customer_id: '2' }] : []
      if (sql.includes('INSERT INTO categories')) { writes++; image = values[1]; return [] }
      if (sql.includes('INSERT INTO hero_slides')) { writes++; image = values[6]; return [] }
      if (sql.includes('LAST_INSERT_ID()')) return [{ id: '1' }]
      if (sql.includes('FROM categories')) return [{ id: '1', name: 'Coats', image_path: image, version: 1, updated_at: new Date(0) }]
      if (sql.includes('FROM homepage_states')) return [{ state_id: 1 }]
      if (sql.includes('COUNT(*) AS count')) return [{ count: 0 }]
      return []
    } })
  const context = { database: f.database, config: { nodeEnv: 'production' }, appOrigin: 'https://store.example', storageConfig: { root } }
  const router = owner === 'catalog' ? createAdminCatalogRouter({ ...context, storage: createImageStorage({ root,
    onReconciliationRequired() {} }) }) : createHomepageRouters(context).admin
  const mount = owner === 'catalog' ? '/admin' : '/admin/homepage'
  const app = await startTestApp(t, { ...(logger ? { logger } : {}), manifests: [{ id: 'sec-image', path: mount, router }] })
  const bytes = await sharp({ create: { width: 2, height: 2, channels: 3, background: '#123456' } }).png().toBuffer()
  const endpoint = owner === 'catalog' ? '/admin/categories' : '/admin/homepage/hero-slides'
  const input = owner === 'catalog' ? { name: 'Coats' } : { title: 'Collection', subtitle: 'New', buttonText: 'Shop',
    buttonLink: '/products', isActive: true, displayOrder: 0 }
  async function request({ cookie = `__Host-press-${role}=${Buffer.alloc(32, 1).toString('base64url')}`, origin = 'https://store.example' } = {}) {
    const form = new FormData()
    form.set('data', JSON.stringify(input))
    form.append('images', new Blob([bytes], { type: 'image/png' }), 'fixture.png')
    return fetch(`${app.origin}/api/v1${endpoint}`, { method: 'POST', headers: { Cookie: cookie, Origin: origin }, body: form })
  }
  return { ...app, root, f, request, get writes() { return writes } }
}

describe('SEC-02 database-free owner HTTP image safety', () => {
  for (const owner of ['catalog', 'homepage']) {
    it(`${owner}: lost acknowledgement preserves published file and emits safe correlated 500`, async (t) => {
      const s = await setup(t, owner)
      const response = await s.request()
      assert.equal(response.status, 500)
      assert.equal(response.headers.get('set-cookie'), null)
      const body = await response.json()
      assert.equal(body.error.code, 'INTERNAL_ERROR')
      assert.equal(body.error.requestId, response.headers.get('x-request-id'))
      assert.doesNotMatch(JSON.stringify(body), /private|COMMIT|image_path|\.png|password/)
      assert.equal((await readdir(s.root)).length, 1)
      assert.equal(s.writes, 1)
      const warning = s.logs.find((entry) => entry.event === 'database.reconciliation.required')
      assert.ok(warning)
      assert.equal(warning.requestId, body.error.requestId)
      assert.equal(warning.errorCode, 'IMAGE_RECONCILIATION_REQUIRED')
      assert.doesNotMatch(JSON.stringify(s.logs), /private|image_path|\.png|password/)
    })

    it(`${owner}: uncertain constraint-coded COMMIT cannot become a validation response`, async (t) => {
      const s = await setup(t, owner, { commitErrorCode: 'ER_DUP_ENTRY' })
      const response = await s.request()
      assert.equal(response.status, 500)
      assert.equal((await response.json()).error.code, 'INTERNAL_ERROR')
      assert.equal((await readdir(s.root)).length, 1)
      assert.ok(s.logs.some((entry) => entry.event === 'database.reconciliation.required'))
    })

    it(`${owner}: acknowledged creation retains existing success contract`, async (t) => {
      const s = await setup(t, owner, { lostAck: false })
      const response = await s.request()
      assert.equal(response.status, 201)
      const body = await response.json()
      assert.equal(body.data.cleanupPending, false)
      assert.equal(response.headers.get('set-cookie'), null)
      assert.equal((await readdir(s.root)).length, 1)
      assert.equal(s.logs.some((entry) => entry.event === 'database.reconciliation.required'), false)
    })

    for (const [name, options, request, status] of [
      ['anonymous', {}, { cookie: '' }, 401],
      ['customer', { role: 'customer' }, {}, 403],
      ['cross-origin', {}, { origin: 'https://evil.example' }, 403],
    ]) {
      it(`${owner}: ${name} rejected before image publication`, async (t) => {
        const s = await setup(t, owner, options)
        const response = await s.request(request)
        assert.equal(response.status, status)
        await response.arrayBuffer()
        assert.equal(response.headers.get('set-cookie'), null)
        assert.equal(s.writes, 0)
        assert.deepEqual(await readdir(s.root), [])
      })
    }
  }

  it('an unconfirmed rollback cannot expose a prior HttpError as a confirmed domain failure', async (t) => {
    const router = Router()
    router.post('/failure', () => {
      throw recordTransactionOutcome(new HttpError(409, 'EDIT_CONFLICT', 'private callback message'), 'ROLLBACK_UNCONFIRMED')
    })
    const s = await startTestApp(t, { manifests: [{ id: 'sec-boundary', path: '/sec-boundary', router }] })
    const response = await fetch(`${s.origin}/api/v1/sec-boundary/failure`, { method: 'POST' })
    assert.equal(response.status, 500)
    const body = await response.json()
    assert.equal(body.error.code, 'INTERNAL_ERROR')
    assert.doesNotMatch(JSON.stringify(body), /private|EDIT_CONFLICT/)
  })

  for (const asyncFailure of [false, true]) {
    it(`logger ${asyncFailure ? 'rejection' : 'throw'} does not alter uncertain mutation handling`, async (t) => {
      const logger = { log() {
        if (asyncFailure) return Promise.reject(new Error('private logger'))
        throw new Error('private logger')
      } }
      const s = await setup(t, 'catalog', { logger })
      const response = await s.request()
      assert.equal(response.status, 500)
      assert.equal((await response.json()).error.code, 'INTERNAL_ERROR')
      assert.equal((await readdir(s.root)).length, 1)
    })
  }
})
