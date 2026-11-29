import { computed, onScopeDispose, ref, type MaybeRefOrGetter, toValue } from 'vue'

export type CountdownParts = {
  totalMs: number
  days: number
  hours: number
  minutes: number
  seconds: number
  done: boolean
}

export function diffToCountdown(targetMs: number, nowMs: number): CountdownParts {
  const totalMs = Math.max(0, targetMs - nowMs)
  const done = targetMs <= nowMs
  const totalSec = Math.floor(totalMs / 1000)
  const days = Math.floor(totalSec / 86400)
  const hours = Math.floor((totalSec % 86400) / 3600)
  const minutes = Math.floor((totalSec % 3600) / 60)
  const seconds = totalSec % 60
  return { totalMs, days, hours, minutes, seconds, done }
}

/** Hitung mundur ke target — interval dijalankan langsung di client (detik bergerak). */
export function useRealtimeCountdown(
  target: MaybeRefOrGetter<Date | null | undefined>,
  options?: { tickMs?: number },
) {
  const nowMs = ref(0)
  const tickMs = options?.tickMs ?? 1000

  function pulse() {
    nowMs.value = Date.now()
  }

  if (import.meta.client) {
    pulse()
    const timer = setInterval(pulse, tickMs)
    onScopeDispose(() => clearInterval(timer))
  }

  const parts = computed<CountdownParts | null>(() => {
    const t = toValue(target)?.getTime()
    if (t == null || !Number.isFinite(t)) return null
    const now = import.meta.client && nowMs.value > 0 ? nowMs.value : Date.now()
    return diffToCountdown(t, now)
  })

  return { parts, nowMs }
}