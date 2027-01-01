"use client"
import type { KeyboardEvent, ReactNode } from "react"
import { cn } from "@/lib/utils"

// One choice from a few, as a chip raised out of a track that's sunk into the page. The track and its segments are
// also classes, for tabs that are links (feed/FeedTabs.tsx) or that scroll sideways.
type Size = "md" | "sm"

export const segmentTrackClass = "rounded-full bg-well p-1 shadow-well"

// 40px under a finger, 48 with the track's edge.
export const segmentClass = (on: boolean, size: Size = "md") => cn(
  "inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60",
  size === "sm" ? "px-4 text-xs pointer-fine:h-7 pointer-fine:px-3" : "px-4 text-sm pointer-fine:h-8",
  on ? "bg-card-up text-foreground shadow-card" : "text-muted-foreground hover:text-foreground",
)

export interface SegmentOption<T extends string> {
  value: T
  label: ReactNode
  // The tab's own id, when its panel is labelled by it.
  id?: string
}

// Arrow keys move along the row and choose, and Tab goes to the chosen one, as a set of radios or tabs should.
// `as="tab"` is for switching what's shown below; the default is an answer to a question. `fill` spans the space it's in,
// in equal shares; "phone" does that on a phone only, and shares it out by the length of the words.
export function Segmented<T extends string>({ options, value, onChange, as = "radio", fill, size, disabled, label, labelledBy, controls, className }: {
  options: readonly SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
  as?: "radio" | "tab"
  fill?: boolean | "phone"
  size?: Size
  disabled?: boolean
  // What the choice is, read out: `label` itself, or `labelledBy`, the id of the words on the page.
  label?: string
  labelledBy?: string
  controls?: string
  className?: string
}) {
  const move = (e: KeyboardEvent<HTMLDivElement>) => {
    const from = options.findIndex((o) => o.value === value)
    const last = options.length - 1
    const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? (from >= last ? 0 : from + 1)
      : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (from <= 0 ? last : from - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : -1
    if (to < 0 || disabled) return
    e.preventDefault()
    e.currentTarget.querySelectorAll<HTMLButtonElement>("button")[to]?.focus()
    if (to !== from) onChange(options[to].value)
  }
  const chosen = options.some((o) => o.value === value)
  return (
    <div role={as === "tab" ? "tablist" : "radiogroup"} aria-label={label} aria-labelledby={labelledBy} onKeyDown={move}
      className={cn(segmentTrackClass, fill === true ? "flex" : "inline-flex self-start", fill === "phone" && "max-sm:flex max-sm:self-stretch", className)}>
      {options.map((o, i) => {
        const on = o.value === value
        return (
          <button key={o.value} id={o.id} type="button" role={as} disabled={disabled} tabIndex={on || (!chosen && i === 0) ? 0 : -1}
            {...(as === "tab" ? { "aria-selected": on, "aria-controls": controls } : { "aria-checked": on })}
            onClick={() => { if (!on) onChange(o.value) }}
            className={cn(segmentClass(on, size), fill === true && "min-w-0 flex-1 px-2", fill === "phone" && "max-sm:flex-auto max-sm:px-2")}>
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
