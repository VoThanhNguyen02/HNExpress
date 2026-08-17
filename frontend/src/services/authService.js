const LOCAL_SESSION_KEY = 'hnexpress_auth_session'
const TEMP_SESSION_KEY = 'hnexpress_auth_session_temp'

const demoUser = {
  id: 1,
  name: 'Nguyễn Văn A',
  email: 'admin@hnexpress.vn',
  role: 'Administrator',
}

export function getStoredSession() {
  const rawSession = localStorage.getItem(LOCAL_SESSION_KEY) || sessionStorage.getItem(TEMP_SESSION_KEY)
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
  await new Promise((resolve) => setTimeout(resolve, 550))

  if (email.trim().toLowerCase() !== demoUser.email || password !== 'Admin@123') {
    throw new Error('Email hoặc mật khẩu không chính xác.')
  }

  const session = { user: demoUser, accessToken: 'demo-access-token' }
  const storage = remember ? localStorage : sessionStorage
  const otherStorage = remember ? sessionStorage : localStorage

  otherStorage.removeItem(remember ? TEMP_SESSION_KEY : LOCAL_SESSION_KEY)
  storage.setItem(remember ? LOCAL_SESSION_KEY : TEMP_SESSION_KEY, JSON.stringify(session))
  return session
}

export function logout() {
  localStorage.removeItem(LOCAL_SESSION_KEY)
  sessionStorage.removeItem(TEMP_SESSION_KEY)
}
