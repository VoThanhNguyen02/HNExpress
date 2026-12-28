const LOCAL_SESSION_KEY = 'hnexpress_auth_session'
const TEMP_SESSION_KEY = 'hnexpress_auth_session_temp'

const API_URL = import.meta.env?.VITE_API_URL || 'http://localhost:8080'

export function getStoredSession() {
  const rawSession =
    localStorage.getItem(LOCAL_SESSION_KEY) ||
    sessionStorage.getItem(TEMP_SESSION_KEY)
  if (!rawSession) return null

  try {
    const session = JSON.parse(rawSession)
    const payload = JSON.parse(
      atob(
        session.accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'),
      ),
    )
    if (!payload.exp || payload.exp * 1000 <= Date.now()) {
      logout()
      return null
    }
    return session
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

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error('Bạn thao tác quá nhanh, vui lòng thử lại sau 1 phút.')
    }
    throw new Error(data.message || 'Email hoặc mật khẩu không chính xác.')
  }

  const session = {
    user: {
      id: data.user.id,
      name: data.user.fullName,
      email: data.user.email,
      phone: data.user.phone,
      avatarUrl: data.user.avatarUrl || null,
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
      phone: phone?.trim() || null,
      password,
      confirmPassword,
    }),
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error('Bạn thao tác quá nhanh, vui lòng thử lại sau 1 phút.')
    }
    const validationMessage = data.errors
      ? Object.values(data.errors).flat().join(' ')
      : null

    throw new Error(
      data.message || validationMessage || 'Không thể đăng ký tài khoản.',
    )
  }
  return data
}

export async function verifyEmail({ email, code }) {
  const response = await fetch(`${API_URL}/api/auth/verify-email`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: email.trim(),
      code: code.trim(),
    }),
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error('Bạn thao tác quá nhanh, vui lòng thử lại sau 1 phút.')
    }
    const validationMessage = data.errors
      ? Object.values(data.errors).flat().join(' ')
      : null

    throw new Error(
      data.message ||
        validationMessage ||
        'Mã xác minh không hợp lệ hoặc đã hết hạn.',
    )
  }

  return data
}

export async function resendVerification(email) {
  const response = await fetch(`${API_URL}/api/auth/resend-verification`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: email.trim() }),
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error('Bạn thao tác quá nhanh, vui lòng thử lại sau 1 phút.')
    }
    throw new Error(data.message || 'Không thể gửi lại mã xác minh.')
  }

  return data
}

export async function forgotPassword(email) {
  const response = await fetch(`${API_URL}/api/auth/forgot-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: email.trim(),
    }),
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error('Bạn thao tác quá nhanh, vui lòng thử lại sau 1 phút.')
    }
    const validationMessage = data.errors
      ? Object.values(data.errors).flat().join(' ')
      : null

    throw new Error(
      data.message ||
        validationMessage ||
        'Không thể gửi yêu cầu đặt lại mật khẩu.',
    )
  }

  return data
}

export async function verifyForgotPasswordCode({ email, code }) {
  return verifyResetCode({ email, code })
}

export async function verifyResetCode({ email, code }) {
  const response = await fetch(`${API_URL}/api/auth/verify-reset-code`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: email.trim(),
      code: code.trim(),
    }),
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error('Bạn thao tác quá nhanh, vui lòng thử lại sau 1 phút.')
    }
    const validationMessage = data.errors
      ? Object.values(data.errors).flat().join(' ')
      : null

    throw new Error(
      data.message ||
        validationMessage ||
        'Mã xác minh không hợp lệ hoặc đã hết hạn.',
    )
  }

  return data
}

export async function resetPassword({
  email,
  code,
  newPassword,
  confirmPassword,
}) {
  const response = await fetch(`${API_URL}/api/auth/reset-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: email.trim(),
      code: code.trim(),
      newPassword,
      confirmPassword,
    }),
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error('Bạn thao tác quá nhanh, vui lòng thử lại sau 1 phút.')
    }
    const validationMessage = data.errors
      ? Object.values(data.errors).flat().join(' ')
      : null

    throw new Error(
      data.message || validationMessage || 'Không thể đặt lại mật khẩu.',
    )
  }

  return data
}

export function logout() {
  localStorage.removeItem(LOCAL_SESSION_KEY)
  sessionStorage.removeItem(TEMP_SESSION_KEY)
}

export function updateStoredUser(partial) {
  const key = localStorage.getItem(LOCAL_SESSION_KEY)
    ? LOCAL_SESSION_KEY
    : sessionStorage.getItem(TEMP_SESSION_KEY)
      ? TEMP_SESSION_KEY
      : null
  if (!key) return null

  const storage = key === LOCAL_SESSION_KEY ? localStorage : sessionStorage
  const session = JSON.parse(storage.getItem(key))
  const updated = { ...session, user: { ...session.user, ...partial } }
  storage.setItem(key, JSON.stringify(updated))
  return updated
}
