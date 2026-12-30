import { Suspense } from 'react'
import ResetPasswordComponent from '@/app/components/signIn/ResetPasswordComponent'

const Page = () => (
  <Suspense fallback={null}>
    <ResetPasswordComponent/>
  </Suspense>
)

export default Page
