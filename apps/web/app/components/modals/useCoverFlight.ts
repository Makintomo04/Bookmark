import { RefObject, useLayoutEffect, useRef } from 'react'
import { flyIntoModal } from '@/lib/coverFlight'

// Flies the tapped cover into a book modal as it opens and back as it closes (lib/coverFlight.ts). `isOpen` turns
// off before the modal leaves the page (`rendered`), which is when the cover sets off home.
export default function useCoverFlight(dialogRef: RefObject<HTMLElement>, { enabled, isOpen, rendered }: { enabled: boolean; isOpen: boolean; rendered: boolean }) {
  const flight = useRef<ReturnType<typeof flyIntoModal>>(null)
  // Before paint, so the cover is never seen in both places.
  useLayoutEffect(() => {
    if (!enabled || !rendered || !dialogRef.current) return
    if (isOpen) {
      flight.current = flyIntoModal(dialogRef.current)
    } else {
      flight.current?.goHome()
      flight.current = null
    }
  }, [enabled, isOpen, rendered, dialogRef])
  useLayoutEffect(() => () => { flight.current?.end() }, [])
}
