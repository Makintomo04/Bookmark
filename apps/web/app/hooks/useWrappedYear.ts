"use client"
import { useEffect, useState } from 'react'
import { isWrappedSeason } from '@/lib/wrappedSeason'

// The year to offer "Your <year> Wrapped" for, or null out of season. From 1 December, in the reader's own
// calendar. Set after mount, so the server's clock (UTC) never disagrees with the browser's at hydration.
export default function useWrappedYear(): number | null {
  const [year, setYear] = useState<number | null>(null)
  useEffect(() => {
    if (isWrappedSeason()) setYear(new Date().getFullYear())
  }, [])
  return year
}
