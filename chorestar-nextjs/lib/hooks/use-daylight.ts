'use client'

import { useEffect, useState } from 'react'

export function useDaylight() {
  const [hour, setHour] = useState(12)
  useEffect(() => {
    const update = () => setHour(new Date().getHours())
    update()
    const timer = window.setInterval(update, 60000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  const sky = hour < 6 || hour >= 21 ? 'night' : hour < 9 ? 'dawn' : hour >= 17 ? 'sunset' : 'day'
  return { hour, sky }
}
