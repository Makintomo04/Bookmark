"use client"
import Image from 'next/image'
import BookCover from '@/app/components/cards/BookCover'
import InitialAvatar, { avatarColour } from '@/app/components/profile/InitialAvatar'
import { coverColour } from '@/lib/colour'
import { cn } from '@/lib/utils'
import { isOpenLibraryCover } from '@/utils/helpers'
import { waited } from '@/lib/staffQueueRules'
import type { Face } from '@/lib/staffOverview'
import type { EntryCover } from '@/lib/staffReports'

// The pictures on the staff console: covers standing in their own colours, and the ribbon that says how long
// something has waited. All of it is decoration beside a title, so none of it is read out except the ribbon.

export const FaceAvatar = ({ face, className, sizes = '40px' }: { face: Omit<Face, 'id'>, className?: string, sizes?: string }) => (
  <span className={cn('relative block size-8 shrink-0 overflow-hidden rounded-full', className)}>
    {face.image
      ? <Image src={face.image} alt="" fill sizes={sizes} className="object-cover" />
      : <InitialAvatar username={face.username} favColour={face.favColour} />}
  </span>
)

// A cover as an object: its spine edge catches the light. Set the width with className.
export const StandingCover = ({ book, sizes, variant = 'grid', className }: { book: EntryCover, sizes: string, variant?: 'grid' | 'thumb', className?: string }) => (
  <div className={cn('relative overflow-hidden rounded-l-[3px] rounded-r-md shadow-[0_18px_36px_-12px_rgba(0,0,0,0.55),0_2px_6px_rgba(0,0,0,0.25)]', className)}>
    <BookCover book={book} sizes={sizes} variant={variant} className="rounded-none" />
    <div aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.28),rgba(255,255,255,0.14)_4%,rgba(0,0,0,0.08)_6%,transparent_12%)]" />
  </div>
)

// A cover's colours, blurred out behind it. The book's card colour shows until the picture's there, or without one.
export const CoverWash = ({ book, className }: { book: EntryCover, className?: string }) => (
  <div aria-hidden className={cn('relative', className)} style={{ background: book.cardColour || coverColour(book.title, book.author) }}>
    {book.coverImage && <Image src={book.coverImage} alt="" fill sizes="96px" unoptimized={isOpenLibraryCover(book.coverImage)} className="object-cover" />}
  </div>
)
const WASH = 'absolute -inset-16 -z-10 opacity-90 blur-[38px] saturate-125 dark:opacity-60'

const Ribbon = ({ since, now }: { since: string, now: Date }) => {
  const { n, unit } = waited(since, now)
  return (
    <p className="absolute left-4 top-0 z-10 w-[46px] bg-foreground pb-6 pt-3 text-center text-[11px] font-medium leading-tight text-background [clip-path:polygon(0_0,100%_0,100%_100%,50%_calc(100%-13px),0_100%)] sm:left-[22px]">
      <span className="sr-only">Waiting </span>
      <span className="block font-display text-2xl font-semibold leading-none tracking-[-0.02em]">{n}</span>
      {unit.startsWith('minute') ? 'min' : unit}
    </p>
  )
}

const stageClass = 'relative isolate grid place-items-center overflow-hidden pb-7 pt-8 sm:place-items-start sm:justify-items-center sm:pb-10 sm:pt-[94px]'

// The left side of an open report: its cover, or a list's first three fanned out.
export const ReportStage = ({ covers, since, now }: { covers: EntryCover[], since: string | null, now: Date }) => {
  const [first] = covers
  // The first book in the list sits on top, so it's drawn last.
  const fan = covers.slice(0, 3).reverse()
  return (
    <div className={stageClass}>
      {first && <CoverWash book={first} className={WASH} />}
      {since && <Ribbon since={since} now={now} />}
      {fan.length > 1 ? (
        <div className="relative h-44 w-[150px] sm:h-[225px] sm:w-[172px]">
          {fan.map((book, i) => (
            <div key={i} className={cn('absolute bottom-0 left-6 w-[100px] sm:left-[22px] sm:w-32',
              i < fan.length - 1 && (i === 0 ? '-translate-x-6 -translate-y-2 -rotate-[9deg]' : 'translate-x-6 -translate-y-2 rotate-[7deg]'))}>
              <StandingCover book={book} sizes="128px" />
            </div>
          ))}
        </div>
      ) : first && <StandingCover book={first} sizes="164px" className="w-28 sm:w-[148px] xl:w-[164px]" />}
    </div>
  )
}

// The same for an appeal: the reader, in their own colour.
export const ReaderStage = ({ reader, since, now }: { reader: Face, since: string, now: Date }) => (
  <div className={stageClass}>
    <div aria-hidden className={WASH} style={{ background: avatarColour(reader.favColour) }} />
    <Ribbon since={since} now={now} />
    <FaceAvatar face={reader} sizes="132px" className="size-24 shadow-[0_18px_36px_-12px_rgba(0,0,0,0.55)] sm:size-[132px]" />
  </div>
)
