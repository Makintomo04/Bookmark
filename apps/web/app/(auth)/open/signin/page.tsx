import { Suspense } from 'react'
import { Metadata } from 'next'
import OpenInApp from '@/app/components/signIn/OpenInApp'

export const metadata: Metadata = { title: 'Sign in to the Bookmark app', robots: { index: false } }

// Where the app's emailed sign-in link lands when the phone doesn't open the app straight away
// (lib/mobileMagicLink.ts). It never spends the token itself.
const Page = () => (
  <Suspense fallback={null}>
    <OpenInApp/>
  </Suspense>
)

export default Page
