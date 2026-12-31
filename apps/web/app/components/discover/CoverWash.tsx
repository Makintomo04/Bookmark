import { FC } from 'react'
import Image from 'next/image'
import { cn } from '@/lib/utils'
import { coverColour } from '@/lib/colour'
import { isOpenLibraryCover } from '@/utils/helpers'

// One class, written out whole so Tailwind finds it.
const VEIL = "bg-[linear-gradient(hsl(var(--background)/var(--head))_3.5rem,hsl(var(--background)/var(--words))_9rem,hsl(var(--background)/var(--words))_38%,hsl(var(--background)/var(--books))_57%,hsl(var(--background)/var(--words))_78%)]"

interface CoverWashProps {
  // The last is the colour now; the one before stays underneath while it fades in.
  books: { title: string, author: string, coverUrl: string | null }[]
  // The same `sizes` the cover itself has, so one download does for both.
  sizes: string
}

// The page takes its colour from a book: its cover, blurred until only the colour is left, behind the top of the
// page and the header. It's placed against the page's own box (`relative overflow-x-clip` on the page), not the
// section it's written in. The blur is on a small copy scaled up, which costs a tenth of blurring the full size.
const CoverWash: FC<CoverWashProps> = ({ books, sizes }) => (
  <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-14 -z-10 h-[56rem] overflow-hidden [mask-image:linear-gradient(black_60%,transparent)]">
    {books.map(({ title, author, coverUrl }) => (
      <div key={`${title}|${author}`} className="absolute inset-0 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-700">
        <div className="absolute -left-[10%] -top-[12%] h-[12.4%] w-[12%] origin-top-left scale-[10] blur-[6px] saturate-[1.6] dark:brightness-[.72]" style={coverUrl ? undefined : { background: coverColour(title, author) }}>
          {coverUrl && <Image src={coverUrl} alt="" fill sizes={sizes} priority unoptimized={isOpenLibraryCover(coverUrl)} className="object-cover" />}
        </div>
      </div>
    ))}
    {/* The page's ground laid back over it: most where there are words (the header, the titles, under the books),
        so they read over any cover, black or white, and least behind the books. */}
    <div className={cn("absolute inset-0 [--head:.94] [--words:.9] [--books:.35] dark:[--head:.86] dark:[--words:.72] dark:[--books:.2]", VEIL)} />
  </div>
)

export default CoverWash
