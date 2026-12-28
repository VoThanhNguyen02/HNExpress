import { HubConnectionBuilder, HubConnectionState, LogLevel } from '@microsoft/signalr'
import { getSession } from './api.js'

let connection = null
let startingPromise = null
const listeners = new Set()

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
  const session = getSession()
  if (!session?.accessToken) return null
  if (connection?.state === HubConnectionState.Connected) return connection
  if (startingPromise) return startingPromise

  if (!connection) {
    connection = new HubConnectionBuilder()
      .withUrl(getHubUrl(), {
        accessTokenFactory: () => getSession()?.accessToken || '',
      })
      .withAutomaticReconnect([0, 1000, 3000, 5000, 10000])
      .configureLogging(LogLevel.Warning)
      .build()

    connection.on('realtime:event', (payload) => {
      listeners.forEach((handler) => handler(payload))
    })
  }

  startingPromise = connection
    .start()
    .then(() => connection)
    .catch(() => null)
    .finally(() => {
      startingPromise = null
    })

  return startingPromise
}

export function subscribeShipperRealtime(handler) {
  listeners.add(handler)
  ensureConnected()
  return () => listeners.delete(handler)
}

export async function disconnectShipperRealtime() {
  if (!connection) return
  const active = connection
  connection = null
  startingPromise = null
  try {
    await active.stop()
  } catch {
    // ignore stop errors
  }
}
