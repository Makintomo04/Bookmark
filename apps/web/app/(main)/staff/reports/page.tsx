import { notFound } from 'next/navigation'
import getCurrentUser from '@/app/actions/getCurrentUser'
import StaffReports from '@/app/components/staff/StaffReports'
import { can } from '@/lib/roles'
import { isReportView, reportQueue } from '@/lib/staffReports'

// ?view=escalated or closed opens that tab, and ?report=review:<id> one report on it (the overview and staff
// notifications link here).
const Page = async (props: { searchParams: Promise<{ view?: string }> }) => {
  const user = await getCurrentUser()
  if (!user || !can(user, 'reports.review')) notFound()
  const { view: param } = await props.searchParams
  const view = isReportView(param) ? param : 'open'
  const asOf = new Date().toISOString()
  return <StaffReports canSuspend={can(user, 'users.suspend')} viewerName={user.username} initialView={view} initial={await reportQueue(view)} asOf={asOf} />
}

export default Page
