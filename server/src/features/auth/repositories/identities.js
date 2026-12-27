import { normalizePhone } from '../services/auth-validation.js'

function customerSummary(row) {
  return row ? { customerId: row.customer_id, firstName: row.first_name,
    lastName: row.last_name, phone: row.phone } : null
}

function adminCredentials(row) {
  return row ? { adminId: row.admin_id, phone: row.phone,
    passwordHash: row.password_hash, revision: row.credential_revision } : null
}

const adminCredentialColumns = `admin_id, phone, password_hash,
  DATE_FORMAT(updated_at, '%Y-%m-%d %H:%i:%s.%f') AS credential_revision`
// Distinguish a phone changed away and back while an earlier login was verifying.
const nextCredentialRevision = 'GREATEST(UTC_TIMESTAMP(6), updated_at + INTERVAL 1 MICROSECOND)'

async function countCustomers(database) {
  const [{ total }] = await database.query('SELECT COUNT(*) AS total FROM customers')
  return Number(total)
}

/** Credential methods are server-internal; only explicit summaries may become API DTOs. */
export function createIdentityRepository(database) {
  return Object.freeze({
    async readBootstrapAdmin() {
      const [row] = await database.query('SELECT admin_id, phone, password_hash FROM admins WHERE admin_id = 1')
      return row ? { adminId: row.admin_id, phone: row.phone, passwordHash: row.password_hash } : null
    },
    async createAdmin({ phone, passwordHash, now }) {
      await database.query(`INSERT INTO admins
        (admin_id, phone, password_hash, created_at, updated_at) VALUES (1, ?, ?, ?, ?)`,
      [phone, passwordHash, now, now])
    },
    async createCustomer({ firstName, lastName, phone, passwordHash, now }) {
      await database.query(`INSERT INTO customers
        (first_name, last_name, phone, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
      [firstName, lastName, phone, passwordHash, now, now])
      return this.readCustomerByPhone(phone)
    },
    async readCustomerByPhone(phone) {
      const [row] = await database.query(`SELECT customer_id, first_name, last_name, phone
        FROM customers WHERE phone = ?`, [normalizePhone(phone)])
      return customerSummary(row)
    },
    async findCustomerCredentials(phone) {
      const [row] = await database.query(`SELECT customer_id, first_name, last_name, phone, password_hash
        FROM customers WHERE phone = ?`, [normalizePhone(phone)])
      return row ? { ...customerSummary(row), passwordHash: row.password_hash } : null
    },
    async findAdminCredentials(phone) {
      const [row] = await database.query(`SELECT ${adminCredentialColumns} FROM admins
        WHERE phone = ? AND admin_id = 1`, [normalizePhone(phone)])
      return adminCredentials(row)
    },
    async readAdminCredentials(adminId, { lock = false } = {}) {
      const [row] = await database.query(`SELECT ${adminCredentialColumns} FROM admins
        WHERE admin_id = ?${lock ? ' FOR UPDATE' : ''}`, [adminId])
      return adminCredentials(row)
    },
    async changeAdminPhone(adminId, phone) {
      const result = await database.query(`UPDATE admins SET phone = ?,
        updated_at = ${nextCredentialRevision} WHERE admin_id = ?`, [phone, adminId])
      if (result.affectedRows !== 1) throw new Error('Administrator update failed')
    },
    async changeAdminPassword(adminId, passwordHash) {
      const result = await database.query(`UPDATE admins SET password_hash = ?,
        updated_at = ${nextCredentialRevision} WHERE admin_id = ?`, [passwordHash, adminId])
      if (result.affectedRows !== 1) throw new Error('Administrator update failed')
    },
    async readCustomerSummary(customerId) {
      // IDs are strings because DB-FND-001 preserves BIGINT precision.
      if (typeof customerId !== 'string' || !/^[1-9][0-9]{0,19}$/.test(customerId)
        || BigInt(customerId).toString() !== customerId || BigInt(customerId) > 18446744073709551615n) {
        throw new TypeError('Invalid customer identity')
      }
      const [row] = await database.query(`SELECT customer_id, first_name, last_name, phone
        FROM customers WHERE customer_id = ?`, [customerId])
      return customerSummary(row)
    },
    async readCustomerPage({ limit, offset }) {
      if (!Number.isInteger(limit) || limit < 1 || limit > 50 || !Number.isSafeInteger(offset) || offset < 0) {
        throw new TypeError('Invalid customer pagination')
      }
      return database.transaction(async (tx) => {
        const total = await countCustomers(tx)
        const rows = await tx.query(`SELECT customer_id, first_name, last_name, phone FROM customers
          ORDER BY customer_id LIMIT ? OFFSET ?`, [limit, offset])
        return { items: rows.map(customerSummary), total }
      })
    },
    countCustomers: () => countCustomers(database),
  })
}
