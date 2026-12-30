"use client"
import { ComponentType, FC, useEffect, useState } from 'react'
import Loader from '@/app/components/Loader'
import type { StoreApi, UseBoundStore } from 'zustand'
import useBookDetailsModal from '@/app/hooks/useBookDetailsModal'
import useBookEditModal from '@/app/hooks/useBookEditModal'
import useBookEntryModal from '@/app/hooks/useBookEntryModal'
import useBookNotesModal from '@/app/hooks/useBookNotesModal'
import useBookUpdateModal from '@/app/hooks/useBookUpdateModal'
import useEditProfileModal from '@/app/hooks/useEditProfileModal'
import useFollowListModal from '@/app/hooks/useFollowListModal'
import useJoinPrompt from '@/app/hooks/useJoinPrompt'
import useListEditorModal from '@/app/hooks/useListEditorModal'
import useMoveToFinishedModal from '@/app/hooks/useMoveToFinishedModal'
import useRecommendModal from '@/app/hooks/useRecommendModal'
import useStartDateModal from '@/app/hooks/useStartDateModal'
import useUpgradePrompt from '@/app/hooks/useUpgradePrompt'
import useUser from '@/app/hooks/useUser'
import { notify } from '@/lib/notify'

type Load = () => Promise<{ default: ComponentType }>

// The modals' own backdrop, for a tap that comes before the code has. It holds off for a moment, so it's only
// seen when there's a real wait, and a tap or Escape calls it off.
const Opening: FC<{ onClose: () => void }> = ({ onClose }) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  })
  return (
    <div onClick={onClose} className="fixed inset-0 z-50 flex items-center bg-black/60 animate-in fade-in-0 fill-mode-backwards delay-150 duration-150">
      <Loader notScreen />
    </div>
  )
}

// A modal whose code is fetched when it's first wanted, not with every page. It stays mounted from its first
// opening, as they all did before, so it can animate closed and keep its place. If the code can't be fetched
// the modal closes and says so, and the next try asks again; next/dynamic would take the whole page down.
function lazyModal<S>(load: Load, useStore: UseBoundStore<StoreApi<S>>, isOpenIn: (state: S) => boolean, close: (state: S) => void) {
  let Contents: ComponentType | null = null
  const fetchContents = () => load().then((module) => { Contents = module.default })

  const LazyModal: FC = () => {
    const isOpen = useStore(isOpenIn)
    const [opened, setOpened] = useState(false)
    useEffect(() => {
      if (!isOpen || opened) return
      let current = true
      fetchContents()
        .then(() => { if (current) setOpened(true) })
        .catch(() => {
          if (!current) return
          close(useStore.getState())
          notify.error("Couldn't open that. Check your connection and try again.")
        })
      return () => { current = false }
    }, [isOpen, opened])
    if (Contents && (opened || isOpen)) return <Contents />
    return isOpen ? <Opening onClose={() => close(useStore.getState())} /> : null
  }
  return { LazyModal, preload: () => { fetchContents().catch(() => {}) } }
}

// Most of the stores say whether they're open, and close, the same way.
const modal = <S extends { isOpen: boolean, onClose: () => void }>(load: Load, useStore: UseBoundStore<StoreApi<S>>) =>
  lazyModal(load, useStore, (s) => s.isOpen, (s) => s.onClose())

// What a visitor can open.
const FOR_EVERYONE = [
  modal(() => import('./BookDetailsModal'), useBookDetailsModal),
  modal(() => import('./FollowListModal'), useFollowListModal),
  modal(() => import('./JoinPromptModal'), useJoinPrompt),
]

// What only a reader can.
const FOR_READERS = [
  lazyModal(() => import('./BookUpdateModal'), useBookUpdateModal, (s) => !!s.book && !!s.getBookIsOpen(s.book.id, s), (s) => s.onClose(s.book.id)),
  modal(() => import('./BookEntryModal'), useBookEntryModal),
  modal(() => import('./BookEditModal'), useBookEditModal),
  modal(() => import('./BookNotesModal'), useBookNotesModal),
  modal(() => import('./EditProfileModal'), useEditProfileModal),
  modal(() => import('./ListEditorModal'), useListEditorModal),
  modal(() => import('./RecommendModal'), useRecommendModal),
  modal(() => import('./MoveToFinishedModal'), useMoveToFinishedModal),
  modal(() => import('./StartDateModal'), useStartDateModal),
  modal(() => import('./UpgradePromptModal'), useUpgradePrompt),
]

// Slow covers can hold the load event back for many seconds, so nothing waits for it longer than this.
const LOAD_WAIT_MS = 4000

// Runs once the page has loaded and the browser has nothing better to do. Safari has no requestIdleCallback.
function whenIdle(run: () => void) {
  let cancel = () => {}
  const start = () => {
    stopWaiting()
    if (typeof requestIdleCallback === 'function') {
      const id = requestIdleCallback(run)
      cancel = () => cancelIdleCallback(id)
    } else {
      const id = setTimeout(run, 1500)
      cancel = () => clearTimeout(id)
    }
  }
  const tooLong = setTimeout(start, LOAD_WAIT_MS)
  const stopWaiting = () => { clearTimeout(tooLong); window.removeEventListener('load', start) }
  if (document.readyState === 'complete') start()
  else window.addEventListener('load', start)
  return () => { stopWaiting(); cancel() }
}

// Every modal the pages in (main) can open, from its own store. Their code comes in quietly after the page has
// loaded, the readers' ones only for a reader, so a tap still opens them at once.
const LazyModals: FC = () => {
  const { user } = useUser()
  const isReader = !!user?.id
  useEffect(() => whenIdle(() => FOR_EVERYONE.forEach((m) => m.preload())), [])
  useEffect(() => {
    if (isReader) return whenIdle(() => FOR_READERS.forEach((m) => m.preload()))
  }, [isReader])

  return <>{[...FOR_READERS, ...FOR_EVERYONE].map(({ LazyModal }, i) => <LazyModal key={i} />)}</>
}

export default LazyModals
