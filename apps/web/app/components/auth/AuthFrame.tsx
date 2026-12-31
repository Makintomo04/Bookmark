"use client"
import { CSSProperties, FC, ReactNode, useEffect, useRef } from 'react'
import Link from 'next/link'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import Container from '@/app/components/Container'
import Ribbon from './Ribbon'

// The page behind signing in, signing up and onboarding: no header and no card. The logo hangs off the left edge
// of the screen as a ribbon. On a wide screen the title takes the left of the page and the form the right.

export const authLinkClass = "whitespace-nowrap rounded-sm font-semibold text-brand-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

const wordmarkClass = "font-display text-xl font-semibold leading-none"
// Beside the wordmark on a phone, in the margin to its left from sm up, so the words line up with the title.
const markClass = "sm:absolute sm:right-full sm:mr-4"

const Shell: FC<{ children: ReactNode }> = ({ children }) => (
  <Container className="flex min-h-dvh flex-col pb-[calc(2.5rem+env(safe-area-inset-bottom))] pt-6 lg:pt-10">{children}</Container>
)

interface AuthFrameProps {
  title: ReactNode
  // The line under the title: what this page is for, or the way to the other one.
  lede?: ReactNode
  // Gives the form more of the page, for the profile form.
  wide?: boolean
  // Nothing to fill in, just something to read and maybe a button: it goes under the title instead of across from it.
  message?: boolean
  children?: ReactNode
}

const AuthFrame: FC<AuthFrameProps> = ({ title, lede, wide, message, children }) => (
  <Shell>
    <Link href="/" aria-label="Bookmark home" className="relative flex h-8 items-center gap-3 self-start rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4">
      <Ribbon className={markClass} />
      <span className={wordmarkClass}>Bookmark</span>
    </Link>
    <div className="mt-10 grid gap-8 sm:mt-16 lg:mt-[14dvh] lg:grid-cols-12">
      <div className={message ? "lg:col-span-8" : wide ? "lg:col-span-5" : "lg:col-span-6"}>
        <h1 className="page-title break-words lg:text-[56px] lg:leading-[60px] lg:tracking-[-0.02em]">{title}</h1>
        {lede && <p className="mt-3 max-w-md text-balance text-muted-foreground lg:mt-5">{lede}</p>}
        {message && <div className="mt-5 max-w-md lg:mt-7">{children}</div>}
      </div>
      {!message && <div className={cn("w-full min-w-0", wide ? "max-w-2xl lg:col-span-7" : "max-w-md lg:col-span-5 lg:col-start-8")}>{children}</div>}
    </div>
  </Shell>
)

export default AuthFrame

interface StepsFrameProps extends Pick<AuthFrameProps, 'title' | 'lede' | 'children'> {
  steps: readonly string[]
  // Counted from 1.
  step: number
}

// Onboarding: the steps are a contents list down the left with the ribbon at the one you're on. The list is as wide as
// its longest step with a tick beside it, whatever step you're on, and the form has the rest. A phone has no room
// for the list, so there the ribbon pulls further out of the page with each step.
export const StepsFrame: FC<StepsFrameProps> = ({ steps, step, title, lede, children }) => {
  const heading = useRef<HTMLHeadingElement>(null)
  const shown = useRef(step)
  // The button that was pressed is gone, so a screen reader or keyboard picks up from the new step's title.
  useEffect(() => {
    if (shown.current === step) return
    shown.current = step
    heading.current?.focus({ preventScroll: true })
  }, [step])
  const count = `Step ${step} of ${steps.length}`

  return (
    <Shell>
      <div style={{ '--step': step } as CSSProperties} className="grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-x-20 xl:gap-x-24">
        <div className="flex h-8 items-center justify-between lg:hidden">
          <div className="ribbon-room mr-4 flex-1"><Ribbon className="ribbon-pull" /></div>
          <p className="text-sm text-muted-foreground">{count}</p>
        </div>

        <div className="hidden lg:block">
          <p className={cn(wordmarkClass, "flex h-8 items-center")}>Bookmark</p>
          <div className="relative mt-[8dvh]">
            <div className="ribbon-slide absolute right-full top-0 mr-4 flex h-12 items-center"><Ribbon /></div>
            <ol>
            {steps.map((name, i) => (
              <li key={name} aria-current={i + 1 === step ? "step" : undefined} className={cn("flex h-12 items-center gap-2 font-display text-2xl font-semibold transition-colors", i + 1 === step ? "text-foreground" : "text-muted-foreground")}>
                {name}
                {i + 1 < step && <><Check size={18} aria-hidden /><span className="sr-only">done</span></>}
              </li>
            ))}
            </ol>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">{count}</p>
        </div>

        <div className="w-full min-w-0 max-w-2xl lg:mt-[calc(2rem+8dvh)] lg:max-w-none">
          <h1 ref={heading} tabIndex={-1} className="page-title break-words focus:outline-none">{title}</h1>
          {lede && <p className="mt-2 text-pretty text-muted-foreground">{lede}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </Shell>
  )
}
