import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Container from '@/app/components/Container'
import getCurrentUser from '@/app/actions/getCurrentUser'
import AchievementsView from './AchievementsView'

export const metadata: Metadata = {
  title: "Achievements",
}

const Page = async () => {
  const user = await getCurrentUser()
  if (!user) redirect('/signin?callbackUrl=/achievements')

  return (
    <div className="mt-8 sm:mt-12">
      <Container className="isolate">
        <h1 className="page-title mb-8">Achievements</h1>
        <AchievementsView />
      </Container>
    </div>
  )
}

export default Page
