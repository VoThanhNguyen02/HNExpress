import { getStoredSession, logout } from './authService.js'

export const API_URL = import.meta.env?.VITE_API_URL || 'http://localhost:8080'

export async function apiRequest(path, options = {}) {
  const session = getStoredSession()
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
      ...(session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {}),
    },
  })
  if (response.status === 401) {
    logout()
    window.dispatchEvent(new Event('hnexpress:unauthorized'))
    throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
  }
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(response.status === 403
      ? 'Bạn không có quyền quản lý vận đơn.'
      : data?.message || Object.values(data?.errors || {}).flat().join(' ') || 'Không thể kết nối API.')
  }
  return data
}
