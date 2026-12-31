import getCurrentUser from '@/app/actions/getCurrentUser'
import StaffDesk from '@/app/components/staff/StaffDesk'
import { can } from '@/lib/roles'
import { staffDesk } from '@/lib/staffOverview'

// The overview: what's waiting on this person, the first of it open to deal with. The layout has already turned
// readers away.
const Page = async () => {
  const user = await getCurrentUser()
  if (!user || !can(user, 'reports.review')) {
    return (
      <>
        <h1 className="page-title mt-7 sm:mt-10">Staff</h1>
        <p className="mt-6 text-muted-foreground">Nothing to look at here yet.</p>
      </>
    )
  }
  return <StaffDesk initial={await staffDesk(user)} viewer={{ id: user.id, username: user.username, canSuspend: can(user, 'users.suspend') }} />
}

export default Page
