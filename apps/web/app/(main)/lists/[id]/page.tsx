import { Metadata } from 'next'
import { readerName } from '@/lib/profile'
import ReaderName from '@/app/components/profile/ReaderName'
import Image from 'next/image'
import Link from 'next/link'
import { booksReadOf, tierRingStyle } from '@/lib/readerTier'
import { notFound } from 'next/navigation'
import { EyeOff, Flag, Lock } from 'lucide-react'
import Container from '@/app/components/Container'
import { TrailStop } from '@/app/components/Crumbs'
import DiscoverBookCard from '@/app/components/discover/DiscoverBookCard'
import PickBadge from '@/app/components/discover/PickBadge'
import ChoiceBadge from '@/app/components/discover/ChoiceBadge'
import ChoiceButton from '@/app/components/lists/ChoiceButton'
import { FollowButton, ReportListButton } from '@/app/components/discover/ListButtons'
import ListActions from '@/app/components/lists/ListActions'
import RemixInfo from '@/app/components/lists/RemixInfo'
import ListNotes from '@/app/components/lists/ListNotes'
import InitialAvatar from '@/app/components/profile/InitialAvatar'
import StaffSeal from '@/app/components/profile-head/StaffSeal'
import getCurrentUser from '@/app/actions/getCurrentUser'
import { genreBySlug } from '@/lib/genres'
import { findList, toEditableList } from '@/lib/lists'

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const params = await props.params;
  const list = await findList(params.id, await getCurrentUser())
  if (!list) return {}
  return {
    title: list.title,
    description: list.description || `${list.items.length} books, curated ${list.isPick ? "by the Bookmark team" : `by ${readerName(list.owner)}`}.`,
  }
}

const Page = async (props: PageProps) => {
  const params = await props.params;
  const viewer = await getCurrentUser()
  const list = await findList(params.id, viewer)
  if (!list) notFound()

  const owner = list.owner
  const genres = list.genres.map(genreBySlug).filter(Boolean)
  const items = list.items.map((item, i) => ({
    id: item.id,
    rank: i + 1,
    book: { workKey: item.workKey, title: item.title, author: item.author, coverUrl: item.coverUrl, pages: item.pages },
    reason: item.note && item.curator ? { text: item.note, by: item.curator } : null,
    borrowed: !!item.curator && item.curator !== owner,
  }))
  const notes = items.flatMap(({ rank, book, reason, borrowed }) => (reason ? [{ rank, book, reason, borrowed }] : []))

  return (
    <div className="mt-8 sm:mt-12">
      <TrailStop label={list.title} />
      <Container className="flex flex-col gap-10">
        <header className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            {list.isPick && <PickBadge />}
            {list.chosenAt && !list.isPick && <ChoiceBadge />}
            {list.visibility === "PRIVATE" && <span className="inline-flex items-center gap-1"><Lock size={14} aria-hidden />Only you can see this</span>}
            {list.hidden && <span className="inline-flex items-center gap-1 text-danger"><EyeOff size={14} aria-hidden />Hidden</span>}
            {list.reportCount > 0 && <span className="inline-flex items-center gap-1 text-danger"><Flag size={14} aria-hidden />{list.reportCount} {list.reportCount === 1 ? "report" : "reports"}</span>}
          </div>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="min-w-0 max-w-3xl">
              <h1 className="page-title break-words">{list.title}</h1>
              {list.description && <p className="mt-3 text-muted-foreground whitespace-pre-line">{list.description}</p>}
              <div className="mt-3 empty:hidden"><RemixInfo forkedFrom={list.forkedFrom} remixCount={list.remixCount} /></div>
            </div>
            <ListActions listId={list.id} editable={list.canEdit ? toEditableList(list) : null} canCopy={list.canCopy}>
              {!list.isPick && list.visibility === "PUBLIC" && !list.hidden && <ChoiceButton listId={list.id} initialChosen={!!list.chosenAt} />}
            </ListActions>
          </div>

          {(genres.length > 0 || list.tags.length > 0) && (
            <div className="flex flex-wrap gap-2">
              {genres.map((g) => (
                <Link key={g!.slug} href={`/discover/genre/${g!.slug}`} className="h-7 inline-flex items-center px-3 rounded-full border border-neutral-300 dark:border-neutral-700 text-xs font-medium hover:bg-neutral-100 dark:hover:bg-neutral-900">{g!.label}</Link>
              ))}
              {list.tags.map((tag) => (
                <span key={tag} className="h-7 inline-flex items-center px-3 rounded-full bg-neutral-100 dark:bg-neutral-900 text-xs font-medium">{tag}</span>
              ))}
            </div>
          )}

          {/* The curator is the way from a list to a person worth following. */}
          <div className="raised flex items-center justify-between gap-4 p-3 sm:max-w-md">
            <Link href={`/u/${owner.username}`} className="flex items-center gap-3 min-w-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <div className="relative size-10 shrink-0 overflow-hidden rounded-[14px]" style={{ background: owner.favColour || "#D92D2D", ...tierRingStyle(booksReadOf(owner)) }}>
                {owner.image
                  ? <Image src={owner.image} alt="" fill sizes="40px" className="object-cover" />
                  : <InitialAvatar username={owner.username} favColour={owner.favColour} />}
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Curated by</p>
                {/* Inside the curator's link, so the seal only marks the role. */}
                <p className="truncate font-medium"><ReaderName reader={owner} badge={owner.staffBadge && <StaffSeal kind={owner.staffBadge} size={18} pressable={false} className="ml-1 align-[-4px]" />} /></p>
              </div>
            </Link>
            {!list.isOwner && owner.username && <FollowButton username={owner.username} initialFollowing={list.isFollowing} />}
          </div>
        </header>

        {items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 p-10 text-center text-muted-foreground">No books on this list yet.</p>
        ) : (
          <ol className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-10">
            {items.map((item) => (
              <li key={item.id} className="flex">
                {/* No reason: the notes have their own section below, so neither the card nor its details repeat them. */}
                <DiscoverBookCard rank={item.rank} actions={false} book={item.book} />
              </li>
            ))}
          </ol>
        )}

        <ListNotes notes={notes} />

        {!list.isOwner && !list.isPick && (
          <div className="border-t border-neutral-200 dark:border-neutral-800 pt-6">
            <ReportListButton listId={list.id} initialReported={list.hasReported} />
          </div>
        )}
      </Container>
    </div>
  )
}

export default Page
