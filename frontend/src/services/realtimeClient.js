import { HubConnectionBuilder, HubConnectionState, LogLevel } from '@microsoft/signalr'
import { getStoredSession } from './authService.js'

let connection = null
let startingPromise = null
const listeners = new Set()
const stateListeners = new Set()
let currentState = 'offline'

function emitState(next) {
  currentState = next
  stateListeners.forEach((fn) => fn(next))
}

export function getRealtimeState() {
  return currentState
}

export function onRealtimeStateChange(listener) {
  stateListeners.add(listener)
  listener(currentState)
  return () => stateListeners.delete(listener)
}

function getHubUrl() {
  const apiBase = (import.meta.env?.VITE_API_URL || '').replace(/\/+$/, '')
  const isLocalHost =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1'
  if (apiBase && !isLocalHost) {
    return `${apiBase}/hubs/realtime`
  }
  return '/hubs/realtime'
}

async function ensureConnected() {
  const session = getStoredSession()
  if (!session?.accessToken) return null

  if (connection?.state === HubConnectionState.Connected) {
    return connection
  }

  if (startingPromise) return startingPromise

  if (!connection) {
    connection = new HubConnectionBuilder()
      .withUrl(getHubUrl(), {
        accessTokenFactory: () => getStoredSession()?.accessToken || '',
      })
      .withAutomaticReconnect([0, 1000, 3000, 5000, 10000])
      .configureLogging(LogLevel.Warning)
      .build()

    connection.on('realtime:event', (payload) => {
      listeners.forEach((entry) => {
        if (!entry.topics || entry.topics.includes(payload?.topic)) {
          entry.handler(payload)
        }
      })
    })

    connection.onreconnecting(() => emitState('reconnecting'))
    connection.onreconnected(() => emitState('connected'))
    connection.onclose(() => emitState('offline'))
  }

  startingPromise = connection
    .start()
    .then(() => {
      emitState('connected')
      return connection
    })
    .catch(() => {
      emitState('offline')
      return null
    })
    .finally(() => {
      startingPromise = null
    })

  return startingPromise
}

export function subscribeRealtime(topics, handler) {
  const entry = {
    topics: Array.isArray(topics) && topics.length > 0 ? topics : null,
    handler,
  }
  listeners.add(entry)
  ensureConnected()

  return () => {
    listeners.delete(entry)
  }
}

export async function disconnectRealtime() {
  if (!connection) {
    emitState('offline')
    return
  }
  const active = connection
  connection = null
  startingPromise = null
  try {
    await active.stop()
  } catch {
    // ignore stop errors
  } finally {
    emitState('offline')
  }
}
