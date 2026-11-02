// Integration checks against the Development Docker stack. Test records are retained.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createHmac, randomBytes } from 'node:crypto'

const base = process.env.TEST_API_URL || 'http://localhost:8080'
const email = `integration-${Date.now()}@example.invalid`
const password = randomBytes(18).toString('hex')
const newPassword = randomBytes(18).toString('hex')
const env = Object.fromEntries(readFileSync(new URL('../.env', import.meta.url), 'utf8')
  .split(/\r?\n/).filter(line => /^[A-Z_]+=/.test(line)).map(line => {
    const index = line.indexOf('='); return [line.slice(0, index), line.slice(index + 1)]
  }))
function docker(...args) {
  return execFileSync('docker', ['compose', ...args], { encoding: 'utf8', cwd: new URL('..', import.meta.url) })
}
function sql(query) {
  return execFileSync('docker', ['compose', 'exec', '-T', 'mysql', 'sh', '-c',
    'MYSQL_PWD="$MYSQL_PASSWORD" mysql -N -u"$MYSQL_USER" "$MYSQL_DATABASE"'],
    { input: query, encoding: 'utf8', cwd: new URL('..', import.meta.url) })
}
function signedToken(role, expires = 300) {
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url')
  const body = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({
    sub: '0', role, iss: 'HNExpress.Api', aud: 'HNExpress.Frontend', exp: Math.floor(Date.now() / 1000) + expires,
  })}`
  return `${body}.${createHmac('sha256', env.JWT_KEY).update(body).digest('base64url')}`
}
async function request(path, expected, body, token) {
  const send = () => fetch(`${base}/api/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  let result = await send()
  if (result.status === 429) {
    console.log('Rate limiter active; waiting for the next window.')
    await new Promise(resolve => setTimeout(resolve, 60000))
    result = await send()
  }
  const data = await result.json().catch(() => null)
  assert.equal(result.status, expected, `${path}: ${JSON.stringify(data)}`)
  console.log(`PASS ${path}: ${expected}`)
  return data
}
function latestCode() {
  const log = docker('logs', '--no-color', 'backend')
  const matches = [...log.matchAll(new RegExp(`Password reset code for ${email.replaceAll('.', '\\.')}:(?: )+(\\d{6})`, 'g'))]
  assert.ok(matches.length, 'Development reset code must be available in backend logs')
  return matches.at(-1)[1]
}

await request('shipments', 401)
await request('shipments', 401, null, 'invalid-token')
await request('shipments', 401, null, signedToken('ADMIN', -10))
await request('auth/register', 201, {
  fullName: 'HN Express integration test', email, phone: `09${String(Date.now()).slice(-8)}`, password, confirmPassword: password,
})
try {
  const session = await request('auth/login', 200, { email, password })
  assert.equal(session.tokenType, 'Bearer')
  const me = await request('auth/me', 200, null, session.accessToken)
  assert.equal(me.email, email)
  await request('shipments', 403, null, session.accessToken)
  sql(`INSERT INTO user_roles (user_id,role_id,assigned_at_utc) SELECT u.id,r.id,UTC_TIMESTAMP() FROM users u JOIN roles r ON r.code='ADMIN' WHERE u.email='${email}';`)
  const admin = (await request('auth/login', 200, { email, password })).accessToken
  await request('shipments?pageSize=100', 200, null, admin)
  await request('shipments?pageSize=101', 400, null, admin)
  await request('shipments', 400, { senderName: ' ', receiverName: 'Test' }, admin)
  const shipment = await request('shipments', 201, { senderName: 'Integration test', receiverName: 'Integration test' }, admin)
  assert.match(shipment.trackingNumber, /^HNX-/)
  assert.equal(shipment.status, 'CREATED')
  await request(`shipments/${shipment.id}`, 200, null, admin)
  await request('auth/forgot-password', 200, { email })
  const code = latestCode()
  await request('auth/reset-password', 400, { email, code, newPassword, confirmPassword: newPassword })
  const wrongCode = code === '000000' ? '000001' : '000000'
  await request('auth/verify-reset-code', 400, { email, code: wrongCode })
  await request('auth/verify-reset-code', 200, { email, code })
  await request('auth/reset-password', 200, { email, code, newPassword, confirmPassword: newPassword })
  await request('auth/reset-password', 400, { email, code, newPassword, confirmPassword: newPassword })
  await request('auth/login', 401, { email, password })
  await request('auth/login', 200, { email, password: newPassword })
  await request('auth/forgot-password', 200, { email })
  const expiredCode = latestCode()
  sql(`UPDATE password_reset_codes p JOIN users u ON u.id=p.user_id SET p.expires_at_utc=UTC_TIMESTAMP()-INTERVAL 1 SECOND WHERE u.email='${email}';`)
  await request('auth/verify-reset-code', 400, { email, code: expiredCode })
  console.log('All integration checks passed. Test shipment retained; test user deactivated.')
} finally {
  sql(`UPDATE users SET is_active=0 WHERE email='${email}';`)
}
