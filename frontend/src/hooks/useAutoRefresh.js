import { useEffect, useRef } from 'react'
import { subscribeRealtime } from '../services/realtimeClient.js'

export default function useAutoRefresh(callback, options = {}) {
  const normalized =
    typeof options === 'number'
      ? { fallbackMs: options, topics: null, enabled: true }
      : options

  const {
    topics = ['orders', 'shippers', 'cod'],
    fallbackMs = 30000,
    enabled = true,
  } = normalized

  const callbackRef = useRef(callback)
  const inFlightRef = useRef(false)
  const debounceTimerRef = useRef(null)
  const topicsKey = Array.isArray(topics) ? topics.join(',') : ''

  useEffect(() => {
    callbackRef.current = callback
  }, [callback])

  useEffect(() => {
    if (!enabled) return undefined

    let active = true

    async function runRefresh() {
      if (!active || document.hidden || inFlightRef.current) return
      inFlightRef.current = true
      try {
        await callbackRef.current()
      } finally {
        inFlightRef.current = false
      }
    }

    function scheduleRealtimeRefresh() {
      if (!active || document.hidden) return
      if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = window.setTimeout(() => {
        runRefresh()
      }, 150)
    }

    const topicList = topicsKey ? topicsKey.split(',') : null
    const unsubscribe = subscribeRealtime(topicList, scheduleRealtimeRefresh)

    const timer = fallbackMs > 0 ? window.setInterval(runRefresh, fallbackMs) : null
    const onVisibility = () => {
      if (!document.hidden) runRefresh()
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      active = false
      if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current)
      if (timer) window.clearInterval(timer)
      unsubscribe()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [topicsKey, fallbackMs, enabled])
}
