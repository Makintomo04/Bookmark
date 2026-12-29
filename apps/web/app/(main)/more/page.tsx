import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Container, { PAGE_TOP } from '@/app/components/Container'
import MoreMenu from '@/app/components/more/MoreMenu'
import getCurrentUser from '@/app/actions/getCurrentUser'
import { supportEmail } from '@/lib/support'

export const metadata: Metadata = {
  title: 'More',
  robots: { index: false },
}

// The last tab on a phone (components/TabBar.tsx): everything the header's menu holds on a wider screen.
const Page = async () => {
  const user = await getCurrentUser()
  if (!user) redirect('/signin?callbackUrl=/more')
  // Only what the menu shows, not the whole account.
  const { username, displayName, image, favColour, role, isStaff, hideStaffBadge, plan, foundingMember, lifetime, patron, compPlusUntil, storePlusUntil } = user
  const reader = { username, displayName, image, favColour, role, isStaff, hideStaffBadge, plan, foundingMember, lifetime, patron, compPlusUntil, storePlusUntil }

  return (
    <div className={PAGE_TOP}>
      <Container width="narrow">
        <h1 className="page-title">More</h1>
        <MoreMenu reader={reader} supportEmail={supportEmail} />
      </Container>
    </div>
  )
}

export default Page
