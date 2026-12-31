import { ReactNode } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { pillClass } from './ShelfToolbar'
import { SHELF_PREVIEW } from './shelf'

// What shows below md: two rows of covers, three across, or six rows of the list.
const SHOWN = 6

interface ShelfPreviewProps<T> {
  items: T[]
  render: (item: T) => ReactNode
  className?: string
  // How many the shelf holds, when `items` is only the first of them.
  count: number
  // The shelf's own page, or (for All, which has none) opening it here.
  href?: string | null
  onAll?: () => void
}

// The first of a shelf and a way to the rest, for a phone, where everything else on the profile comes after it: a
// shelf that grew as you scrolled kept all of that out of reach. From md up the shelf is beside the rest or last,
// so it grows (GrowingList). CSS does the hiding, so the server's markup is already the right height.
function ShelfPreview<T>({ items, render, className, count, href, onAll }: ShelfPreviewProps<T>) {
  const buttonClass = cn(pillClass, "inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring")
  const label = `Show all ${count.toLocaleString('en-GB')}`
  return (
    <>
      <div className={cn(className, "max-md:[&>*:nth-child(n+7)]:hidden")}>
        {items.slice(0, SHELF_PREVIEW).map(render)}
      </div>
      {count > SHOWN && (
        <div className="mt-6 flex justify-center md:hidden">
          {href
            ? <Link href={href} className={buttonClass}>{label}</Link>
            : <button type="button" onClick={onAll} className={buttonClass}>{label}</button>}
        </div>
      )}
    </>
  )
}

export default ShelfPreview
