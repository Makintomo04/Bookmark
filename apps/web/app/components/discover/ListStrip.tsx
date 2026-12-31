import { FC } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { isOpenLibraryCover, openLibraryThumb } from '@/utils/helpers'
import type { ListSummary } from '@/lib/lists'
import { BookFallback } from '../cards/BookCover'
import { ListMeta } from './ListCard'

// A list on Discover: its first covers cut into one edge-to-edge picture. `lead` is the large one that opens a
// section, filling the height of the two rows beside it. `label` is what the team called it when they featured it.
const ListStrip: FC<{ list: ListSummary, lead?: boolean, label?: string | null, className?: string }> = ({ list, lead, label, className }) => (
  <Link href={`/lists/${list.id}`} className={cn("group flex min-w-0 flex-col rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4", className)}>
    <div className={cn("flex gap-0.5 overflow-hidden rounded-[10px]", lead ? "h-52 lg:h-auto lg:min-h-[20rem] lg:flex-1" : "h-32")}>
      {list.items.length === 0 ? (
        <p className="grid flex-1 place-items-center bg-neutral-100 text-sm text-muted-foreground dark:bg-neutral-900">No books yet</p>
      ) : list.items.map((item, i) => (
        <div key={i} className="relative min-w-0 flex-1 overflow-hidden">
          {/* The book sits under the image, so a cover that's slow or fails to load still says something. */}
          <BookFallback title={item.title} author={item.author} variant="thumb" />
          {item.coverUrl && (
            <Image
              src={lead ? item.coverUrl : openLibraryThumb(item.coverUrl)}
              alt=""
              fill
              sizes={lead ? "240px" : "120px"}
              unoptimized={isOpenLibraryCover(item.coverUrl)}
              className="object-cover object-[50%_30%] motion-safe:transition-transform motion-safe:duration-500 group-hover:scale-[1.04]"
            />
          )}
        </div>
      ))}
    </div>
    <p className={cn("mt-3 font-display font-semibold leading-snug line-clamp-2 underline-offset-4 group-hover:underline", lead && "text-2xl")}>{list.title}</p>
    {label && <p className="mt-1 text-sm text-foreground/80">{label}</p>}
    <ListMeta list={list} />
  </Link>
)

export default ListStrip
