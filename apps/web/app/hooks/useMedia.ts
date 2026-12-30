import { useCallback, useSyncExternalStore } from 'react'

// Whether a media query matches, kept up to date. False on the server and for the first paint of a page rendered
// there, so the markup agrees.
export default function useMedia(query: string) {
  const subscribe = useCallback((onChange: () => void) => {
    const media = window.matchMedia(query)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [query])
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false)
}

// Below Tailwind's sm.
export const PHONE = "(max-width: 639px)"
// Tailwind's md and up: where the profile stops being one column with the shelf in the middle.
export const FROM_MD = "(min-width: 768px)"
