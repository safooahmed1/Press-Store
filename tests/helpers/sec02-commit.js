import { createDatabase } from '../../server/src/platform/db/database.js'

export function barrier() {
  let resolve, reject
  const promise = new Promise((yes, no) => { resolve = yes; reject = no })
  return { promise, resolve, reject }
}

/** Offline driver protocol model only. No MySQL process, socket, credentials or SQL parser. */
export function commitFixture(options = {}) {
  const calls = []
  const entered = barrier()
  const settlement = barrier()
  const state = { references: [], version: 1 }
  const connections = []
  const database = createDatabase({ connectionLimit: 2, queryTimeout: options.queryTimeout ?? 1000 }, {
    poolFactory: () => ({
      async getConnection() {
        if (options.acquireFails) throw new Error('private acquisition')
        let pending
        const connection = {
          async execute(sql, values) {
            calls.push(sql)
            if (sql.startsWith('SET SESSION')) {
              if (options.sessionFails) throw new Error('private session')
              return [[], []]
            }
            if (sql === 'SEC02_WRITE') pending = { references: [...values[0]], version: state.version + 1 }
            return [options.execute ? await options.execute(sql, values) : [], []]
          },
          async query(sql) {
            calls.push(sql)
            if (sql === 'START TRANSACTION' && options.startFails) throw new Error('private START')
            if (sql === 'ROLLBACK') {
              if (options.rollbackFails) throw new Error('private rollback')
              pending = undefined
            }
            if (sql === 'COMMIT') {
              if (pending) Object.assign(state, pending)
              entered.resolve()
              const mode = options.faultWhen && !options.faultWhen() ? undefined : options.commitMode
              if (mode === 'lost-ack') throw Object.assign(new Error('private committed acknowledgement SQL/password'),
                { code: options.commitErrorCode })
              if (mode === 'delayed') await settlement.promise
            }
            return [[], []]
          },
          release() { calls.push('release'); if (options.releaseFails) throw new Error('private release') },
          destroy() { calls.push('destroy'); if (options.destroyFails) throw new Error('private disposal') },
        }
        connections.push(connection)
        return connection
      },
      async end() { calls.push('end') },
    }),
  })
  return { database, calls, state, entered, settlement, connections }
}
