import test from 'node:test'
import assert from 'node:assert/strict'
import { getStoredSession, login } from './authService.js'
import { apiRequest } from './apiClient.js'

const storage = () => {
  const entries = new Map()
  return { getItem: key => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value), removeItem: key => entries.delete(key) }
}
const token = exp => `header.${Buffer.from(JSON.stringify({ exp })).toString('base64url')}.signature`
test('JWT session and API handling', async t => {
  globalThis.localStorage = storage()
  globalThis.sessionStorage = storage()
  globalThis.window = new EventTarget()
  const originalFetch = globalThis.fetch
  t.after(() => { globalThis.fetch = originalFetch })
  const key = 'hnexpress_auth_session'
  localStorage.setItem(key, '{bad json')
  assert.equal(getStoredSession(), null)
  localStorage.setItem(key, JSON.stringify({ accessToken: token(1) }))
  assert.equal(getStoredSession(), null)
  assert.equal(localStorage.getItem(key), null)
  const accessToken = token(Math.floor(Date.now() / 1000) + 600)
  globalThis.fetch = async () => Response.json({ accessToken, user: { id: 1, fullName: 'Test', roles: ['ADMIN'] }, tokenType: 'Bearer' })
  await login({ email: ' test@example.invalid ', password: 'test', remember: true })
  assert.equal(getStoredSession().user.role, 'ADMIN')
  await login({ email: 'test@example.invalid', password: 'test', remember: false })
  assert.equal(localStorage.getItem(key), null)
  let called = false
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'http://localhost:8080/api/shipments')
    assert.equal(options.headers.Authorization, `Bearer ${accessToken}`)
    called = true
    return Response.json([])
  }
  assert.deepEqual(await apiRequest('/api/shipments'), [])
  assert.ok(called)
  globalThis.fetch = async () => new Response(null, { status: 403 })
  await assert.rejects(apiRequest('/api/shipments'), /không có quyền/)
  assert.ok(getStoredSession())
  let unauthorized = false
  window.addEventListener('hnexpress:unauthorized', () => { unauthorized = true })
  globalThis.fetch = async () => new Response(null, { status: 401 })
  await assert.rejects(apiRequest('/api/shipments'), /hết hạn/)
  assert.equal(getStoredSession(), null)
  assert.ok(unauthorized)
})
