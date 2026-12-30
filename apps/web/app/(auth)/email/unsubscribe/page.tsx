import { Suspense } from 'react'
import UnsubscribeLanding from '@/app/components/settings/UnsubscribeLanding'

export const metadata = { title: 'Stop the weekly email', robots: { index: false } }

const Page = () => (
  <Suspense fallback={null}>
    <UnsubscribeLanding/>
  </Suspense>
)

export default Page
