const LOCAL_SESSION_KEY = 'hnexpress_auth_session'
const TEMP_SESSION_KEY = 'hnexpress_auth_session_temp'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'

export function getStoredSession() {
  const rawSession =
    localStorage.getItem(LOCAL_SESSION_KEY) ||
    sessionStorage.getItem(TEMP_SESSION_KEY)
  if (!rawSession) return null

  try {
    return JSON.parse(rawSession)
  } catch {
    localStorage.removeItem(LOCAL_SESSION_KEY)
    sessionStorage.removeItem(TEMP_SESSION_KEY)
    return null
  }
}

export async function login({ email, password, remember }) {
  const response = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: email.trim(),
      password,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || 'Email hoặc mật khẩu không chính xác.')
  }

  const session = {
    user: {
      id: data.user.id,
      name: data.user.fullName,
      email: data.user.email,
      phone: data.user.phone,
      role: data.user.roles?.[0] || 'CUSTOMER',
      roles: data.user.roles || [],
    },
    accessToken: data.accessToken,
    tokenType: data.tokenType,
    expiresInMinutes: data.expiresInMinutes,
  }

  const storage = remember ? localStorage : sessionStorage

  const otherStorage = remember ? sessionStorage : localStorage

  otherStorage.removeItem(remember ? TEMP_SESSION_KEY : LOCAL_SESSION_KEY)

  storage.setItem(
    remember ? LOCAL_SESSION_KEY : TEMP_SESSION_KEY,
    JSON.stringify(session),
  )
  return session
}

export async function register({
  fullName,
  email,
  phone,
  password,
  confirmPassword,
}) {
  const response = await fetch(`${API_URL}/api/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password,
      confirmPassword,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    const validationMessage = data.errors
      ? Object.values(data.errors).flat().join(' ')
      : null

    throw new Error(
      data.message || validationMessage || 'Không thể đăng ký tài khoản.',
    )
  }
  return data
}

export function logout() {
  localStorage.removeItem(LOCAL_SESSION_KEY)
  sessionStorage.removeItem(TEMP_SESSION_KEY)
}
