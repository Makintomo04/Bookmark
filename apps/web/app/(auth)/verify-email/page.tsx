import { Suspense } from 'react'
import VerifyEmailComponent from '@/app/components/signIn/VerifyEmailComponent'

const Page = () => (
  <Suspense fallback={null}>
    <VerifyEmailComponent/>
  </Suspense>
)

export default Page
