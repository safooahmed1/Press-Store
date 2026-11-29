import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { commitFixture } from '../../../../tests/helpers/sec02-commit.js'
import { recordTransactionOutcome, transactionOutcome, requiresImagePreservation } from './transaction-outcome.js'

const write = (tx) => tx.query('SEC02_WRITE', [['new.png']])

describe('SEC-02 transaction outcome safety', () => {
  it('preserves durable writes after lost COMMIT acknowledgement, without ROLLBACK or reuse', async () => {
    const f = commitFixture({ commitMode: 'lost-ack' })
    await assert.rejects(f.database.transaction(write), (error) => {
      assert.equal(error.code, 'DB_TRANSACTION_FAILED')
      assert.equal(transactionOutcome(error), 'COMMIT_UNKNOWN')
      assert.equal(error.cause, undefined)
      assert.doesNotMatch(JSON.stringify(error) + error.message, /private|password|SQL/)
      return true
    })
    assert.deepEqual(f.state.references, ['new.png'])
    assert.equal(f.calls.includes('ROLLBACK'), false)
    assert.equal(f.calls.includes('release'), false)
    assert.equal(f.calls.filter((call) => call === 'destroy').length, 1)
  })

  for (const rejectLate of [false, true]) {
    it(`keeps COMMIT timeout uncertain after late ${rejectLate ? 'rejection' : 'success'}`, async (t) => {
      t.mock.timers.enable({ apis: ['setTimeout'] })
      const f = commitFixture({ commitMode: 'delayed' })
      const result = f.database.transaction(write)
      const rejected = assert.rejects(result, (error) => {
        assert.equal(error.code, 'DB_TIMEOUT')
        assert.equal(transactionOutcome(error), 'COMMIT_UNKNOWN')
        return true
      })
      await f.entered.promise
      t.mock.timers.tick(1001)
      await rejected
      if (rejectLate) f.settlement.reject(new Error('late driver failure'))
      else f.settlement.resolve()
      await Promise.resolve()
      assert.deepEqual(f.state.references, ['new.png'])
      assert.equal(f.calls.includes('ROLLBACK'), false)
      assert.equal(f.calls.includes('release'), false)
    })
  }

  for (const rollbackFails of [false, true]) {
    it(`preserves the primary domain error when rollback ${rollbackFails ? 'fails' : 'succeeds'}`, async () => {
      const f = commitFixture({ rollbackFails, releaseFails: true, destroyFails: true })
      const primary = new Error('domain failure')
      await assert.rejects(f.database.transaction(async (tx) => { await write(tx); throw primary }), (error) => {
        assert.equal(error, primary)
        assert.equal(transactionOutcome(error), rollbackFails ? 'ROLLBACK_UNCONFIRMED' : 'ROLLED_BACK')
        return true
      })
      assert.deepEqual(f.state.references, [])
      assert.equal(f.calls.includes('COMMIT'), false)
    })
  }

  for (const option of ['acquireFails', 'sessionFails']) {
    it(`marks ${option} as NOT_STARTED`, async () => {
      const f = commitFixture({ [option]: true })
      await assert.rejects(f.database.transaction(write), (error) => transactionOutcome(error) === 'NOT_STARTED')
      assert.equal(f.calls.includes('COMMIT'), false)
      assert.equal(f.calls.includes('ROLLBACK'), false)
    })
  }

  it('requires confirmed rollback after a lost START acknowledgement', async () => {
    for (const rollbackFails of [false, true]) {
      const f = commitFixture({ startFails: true, rollbackFails })
      await assert.rejects(f.database.transaction(write), (error) =>
        transactionOutcome(error) === (rollbackFails ? 'ROLLBACK_UNCONFIRMED' : 'ROLLED_BACK'))
      assert.ok(f.calls.includes('ROLLBACK'))
    }
  })

  it('does not turn an acknowledged commit into failure when release/disposal throws', async () => {
    const f = commitFixture({ releaseFails: true, destroyFails: true })
    assert.equal(await f.database.transaction(async (tx) => { await write(tx); return 'saved' }), 'saved')
    assert.deepEqual(f.state.references, ['new.png'])
    assert.equal(f.calls.includes('ROLLBACK'), false)
    assert.ok(f.calls.includes('destroy'))
  })

  it('follows nested causes and aggregates without downgrading unsafe outcomes or trusting public properties', () => {
    const primary = recordTransactionOutcome(new Error('private'), 'COMMIT_UNKNOWN')
    recordTransactionOutcome(primary, 'ROLLED_BACK')
    const wrapped = new AggregateError([new Error('wrapper', { cause: primary })], 'operation failed')
    assert.equal(transactionOutcome(wrapped), 'COMMIT_UNKNOWN')
    assert.equal(requiresImagePreservation(wrapped), true)
    assert.equal(requiresImagePreservation({ code: 'COMMIT_UNKNOWN', outcome: 'COMMITTED' }), false)
    assert.equal(transactionOutcome(recordTransactionOutcome(new Error(), 'COMMITTED')), 'COMMITTED')
    assert.equal(transactionOutcome(recordTransactionOutcome('primitive rejection', 'ROLLBACK_UNCONFIRMED')), 'ROLLBACK_UNCONFIRMED')
    const cycle = new Error(); cycle.cause = cycle
    assert.equal(transactionOutcome(cycle), undefined)
    const getter = Object.defineProperty(new Error(), 'cause', { get() { throw new Error('getter') } })
    assert.equal(requiresImagePreservation(getter), true)
    let deep = primary
    for (let i = 0; i < 300; i++) deep = new Error('wrapper', { cause: deep })
    assert.equal(requiresImagePreservation(deep), true)
  })
})
