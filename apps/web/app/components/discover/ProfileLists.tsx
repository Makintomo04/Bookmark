"use client"
import { FC } from 'react'
import { Plus } from 'lucide-react'
import { useOwnerLists } from '@/app/hooks/useLists'
import useListEditorModal, { emptyList } from '@/app/hooks/useListEditorModal'
import useUser from '@/app/hooks/useUser'
import { preferencesOf } from '@/lib/preferences'
import { cn } from '@/lib/utils'
import { SeeAllLink, ShelfSection } from '../books/shelf'
import { ListsSkeleton } from '../profile-head/ProfileSkeleton'
import { secondaryButtonClass } from '../profile-head/ProfileHeader'
import ListCard from './ListCard'
import FetchErrorState from '../FetchErrorState'
import useScrollRow from '@/app/hooks/useScrollRow'
import RowArrows from '../RowArrows'

interface ProfileListsProps {
  username: string
  isSelf: boolean
  // Beside favourites near the top of someone's profile (ProfileShowcase): no top margin, two lists to a
  // row, and the first two until "See all" opens the lists page (/u/<name>/lists). On a row of their own
  // they show the first four, and "See all" opens the same page.
  half?: boolean
  // At the top of a profile, where the section above sets the spacing: no top margin of its own.
  flush?: boolean
  // In bands: on a phone the lists are a row you swipe rather than a grid (with `half`, more than the two
  // it shows from sm up).
  swipe?: boolean
  // In bands, once on the page at every width: a row you swipe on a phone, up to four in a grid from sm, and two
  // across in the narrow left column from lg.
  column?: boolean
}

// Lists shown before "See all": two when they share a row with favourites, four when they have a row to themselves.
const HALF_SHOWN = 2
const FULL_SHOWN = 4
// Lists in the row you swipe on a phone.
const SWIPE_SHOWN = 8

const ProfileLists: FC<ProfileListsProps> = ({ username, isSelf, half = false, flush: flushed = false, swipe: swiped = false, column = false }) => {
  const flush = flushed || column
  const swipe = swiped || column
  const { lists, isLoading, isError, mutate } = useOwnerLists(username)
  const { onOpen } = useListEditorModal()
  const { user } = useUser()
  // On a phone the swipe row drags with a mouse too, with arrows while there's more (useScrollRow).
  const scroller = useScrollRow<HTMLDivElement>()

  if (isLoading) return <ListsSkeleton half={half} swipe={swipe} column={column} own={isSelf} className={half || flush ? undefined : "mt-12"} />
  if (isError) {
    // Only the owner gets an error: on someone else's profile a missing section reads the same as none.
    return isSelf ? <div className="mt-12"><FetchErrorState error={isError} what="your lists" onRetry={() => mutate()} /></div> : null
  }
  // Someone else's profile with no public lists: nothing worth a section.
  if (lists.length === 0 && !isSelf) return null

  // In the empty section the button has the words; beside a heading in a narrow column it's an icon.
  const newList = (icon: boolean) => (
    <button type="button" onClick={() => onOpen(emptyList(false, user ? preferencesOf(user).defaultListVisibility : undefined))} className={cn(secondaryButtonClass, icon && half && "w-11 px-0 pointer-fine:w-9", icon && column && "lg:w-9 lg:px-0")} title={icon && (half || column) ? "New list" : undefined}>
      <Plus size={16} aria-hidden />
      {/* Half a column is too narrow for the words beside "See all": an icon, with the label for screen readers. */}
      <span className={icon && half ? "sr-only" : icon && column ? "lg:sr-only" : undefined}>New list</span>
    </button>
  )

  // Swiping, the phone gets up to SWIPE_SHOWN in its row; from sm up, the rest past the cap stay hidden.
  const cap = half ? HALF_SHOWN : FULL_SHOWN
  const shown = lists.slice(0, swipe ? SWIPE_SHOWN : cap)
  // On a phone that swipes through eight, "See all" is only for the reader with more than that.
  const seeAll = lists.length > (column ? HALF_SHOWN : cap)
    ? <span className={cn("whitespace-nowrap", swipe && lists.length <= SWIPE_SHOWN && "max-sm:hidden", column && lists.length <= FULL_SHOWN && "sm:max-lg:hidden")}><SeeAllLink href={`/u/${encodeURIComponent(username)}/lists`} /></span>
    : null
  const action = isSelf && lists.length > 0 ? <div className="flex items-center gap-3 whitespace-nowrap">{seeAll}{newList(true)}</div> : seeAll ?? undefined

  return (
    <div className={half || flush ? undefined : "mt-12"}>
      <ShelfSection id="profile-lists" title="Lists" count={lists.length} action={action} display={column}>
        {lists.length === 0 ? (
          <div className={cn("flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 p-6", column && "lg:flex-col lg:items-start")}>
            <div>
              <p className="font-medium">Make your first list</p>
              <p className="mt-1 text-sm text-muted-foreground">Group books you&apos;d recommend: a genre you love, a theme, a reading challenge. Make it public and other readers can find you through it.</p>
            </div>
            <div className="shrink-0">{newList(false)}</div>
          </div>
        ) : (
          <div className="relative">
          <div ref={swipe ? scroller.ref : undefined} className={cn(
            half ? "grid grid-cols-2 gap-x-4 gap-y-8" : column ? "grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-x-4 gap-y-8" : "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4",
            // scroll-px keeps the page's 16px when a tile snaps, or the first one slides under the screen's edge.
            swipe && "scrollbar-none max-sm:relative max-sm:flex max-sm:overflow-x-auto max-sm:snap-x max-sm:-mx-4 max-sm:px-4 max-sm:scroll-px-4 max-sm:pb-1 max-sm:[&>*]:w-[44%] max-sm:[&>*]:shrink-0 max-sm:[&>*]:snap-start",
            swipe && (half ? "sm:[&>*:nth-child(n+3)]:hidden" : "sm:[&>*:nth-child(n+5)]:hidden"),
            column && "lg:[&>*:nth-child(n+3)]:hidden",
          )}>
            {shown.map((list) => <ListCard key={list.id} list={list} hideOwner />)}
          </div>
          {swipe && <div className="sm:hidden"><RowArrows row={scroller} label="lists" top="top-[30%]" /></div>}
          </div>
        )}
      </ShelfSection>
    </div>
  )
}

export default ProfileLists
