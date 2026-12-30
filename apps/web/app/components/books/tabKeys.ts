import type { KeyboardEvent } from 'react'

// Left and Right move along a row of tabs and Home and End go to its ends, opening each as it lands. For the
// element with role="tablist"; only the open tab is in the Tab order (tabIndex 0, the rest -1).
export function moveTab(e: KeyboardEvent<HTMLElement>) {
  const tabs = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]'))
  const at = tabs.indexOf(document.activeElement as HTMLElement)
  if (at < 0) return
  const to = e.key === 'ArrowRight' ? (at + 1) % tabs.length
    : e.key === 'ArrowLeft' ? (at - 1 + tabs.length) % tabs.length
    : e.key === 'Home' ? 0
    : e.key === 'End' ? tabs.length - 1
    : -1
  if (to < 0) return
  e.preventDefault()
  tabs[to].focus()
  tabs[to].click()
}
