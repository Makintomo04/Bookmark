import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface IStaffKeysStore {
  on: boolean
  toggle: () => void
}

// Whether the staff console's one-letter shortcuts are on, kept in this browser. WCAG 2.1.4 asks for a way to
// turn single-letter keys off: they get in the way of speech input.
const useStaffKeys = create<IStaffKeysStore>()(
  persist(
    (set) => ({
      on: true,
      toggle: () => set((s) => ({ on: !s.on })),
    }),
    { name: 'bookmark-staff-keys' }
  )
)

export default useStaffKeys
