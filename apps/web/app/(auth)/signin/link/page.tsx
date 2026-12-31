import { Suspense } from 'react'
import MagicLinkLanding from '@/app/components/signIn/MagicLinkLanding'

const Page = () => (
  <Suspense fallback={null}>
    <MagicLinkLanding/>
  </Suspense>
)

export default Page
