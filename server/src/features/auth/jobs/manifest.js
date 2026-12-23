import { cleanupExpiredSessions } from './cleanup-expired-sessions.js'

export const job = Object.freeze({ name: 'auth.cleanup-expired-sessions', run: cleanupExpiredSessions })
