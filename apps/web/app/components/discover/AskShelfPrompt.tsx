"use client"
import { FC, useState } from 'react'
import Form from 'next/form'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { markAsked } from '@/lib/askHandoff'
import { secondaryButtonClass } from '../profile-head/ProfileHeader'
import { discoverHeadingClass } from './styles'

// The way into Ask the shelf, as a sentence to finish: a search the reader starts, never a feed of AI picks.
// Beside it, the first-book picker (BOO-52) for anyone stuck, which uses no AI.
const AskShelfPrompt: FC<{ picker: boolean, maxLength: number }> = ({ picker, maxLength }) => {
  const [mood, setMood] = useState("")
  return (
    <Form
      action="/discover/ask"
      onSubmit={() => markAsked(mood)}
      className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-4 border-y border-neutral-200 py-6 dark:border-neutral-800 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center"
    >
      <label htmlFor="discover-mood" className={discoverHeadingClass}>I&apos;m in the mood for</label>
      <div className="flex items-center gap-3">
        <input
          id="discover-mood"
          name="q"
          value={mood}
          onChange={(e) => setMood(e.target.value)}
          maxLength={maxLength}
          autoComplete="off"
          placeholder="cosy and low-stakes"
          className="h-11 min-w-0 flex-1 rounded-none border-0 border-b border-input bg-transparent font-display text-base font-medium sm:text-xl placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
        />
        <button type="submit" className={cn(secondaryButtonClass, "shrink-0 rounded-full border-neutral-400 dark:border-neutral-600")}>Ask the shelf</button>
      </div>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground lg:col-start-2">
        <span className="rounded-md border border-neutral-300 px-2 text-xs font-medium leading-5 dark:border-neutral-700">AI search</span>
        <span>Your friends&apos; favourites come first.</span>
        {picker && <Link href="/first-book" className="rounded-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Or help me pick a book</Link>}
      </p>
    </Form>
  )
}

export default AskShelfPrompt
