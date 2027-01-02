"use client"
import { useParams } from 'next/navigation'
import Container from '@/app/components/Container'
import GenreHeader from '@/app/components/discover/GenreHeader'
import { GenreBooksSkeleton } from '@/app/components/discover/GenreBooks'
import { Skeleton, SkeletonLine } from '@/app/components/ui/skeleton'
import { genreBySlug } from '@/lib/genres'

// Shown the moment a genre tile is clicked, so the click registers straight away instead of
// Discover sitting still until the page is ready. Loading files don't get params, hence useParams.
export default function Loading() {
  const params = useParams<{ slug: string }>()
  const genre = genreBySlug(params?.slug ?? "")

  return (
    <div className="mt-6 sm:mt-8">
      <span className="sr-only">Loading genre…</span>
      <Container className="flex flex-col gap-10">
        {genre ? <GenreHeader genre={genre} /> : <Skeleton className="mt-8 h-32 sm:h-40 rounded-2xl" />}
        {/* Where the page links to readers' lists, or shows a row of them when the genre has any. */}
        <SkeletonLine className="-mt-4 h-5" bar="h-3.5 w-36" />
        <section>
          {genre ? <h2 className="section-title">Trending in {genre.label}</h2> : <SkeletonLine className="h-7" bar="h-5 w-56" />}
          <p className="mt-1 text-sm text-muted-foreground">Most read this week.</p>
          <div className="mt-4"><GenreBooksSkeleton /></div>
        </section>
      </Container>
    </div>
  )
}
