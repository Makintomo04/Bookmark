import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Container from '@/app/components/Container'
import FirstBookPicker from '@/app/components/first-book/FirstBookPicker'
import getCurrentUser from '@/app/actions/getCurrentUser'

export const metadata: Metadata = {
  title: "Help me pick a book",
}

// The book picker (BOO-52): "Help me pick my first book" in onboarding, and "Can't decide? Help me pick a book"
// from an empty shelf, a Library with nothing on the go and Discover, for any reader who doesn't know what to
// read next.
const Page = async () => {
  const user = await getCurrentUser()
  if (!user) redirect('/signin?callbackUrl=/first-book')

  return (
    // The page's own box: an opened book's colour is placed against it (CoverWash.tsx) and the ledge runs past the
    // container to the screen's edges, so anything wider than the screen is clipped here.
    <div className="relative overflow-x-clip pt-6 sm:pt-8">
      <Container>
        <FirstBookPicker profileHref={user.username ? `/u/${encodeURIComponent(user.username)}` : '/'} />
      </Container>
    </div>
  )
}

export default Page
