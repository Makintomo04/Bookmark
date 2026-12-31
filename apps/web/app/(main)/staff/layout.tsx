import { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import Container from '@/app/components/Container'
import getCurrentUser from '@/app/actions/getCurrentUser'
import StaffShell from '@/app/components/staff/StaffShell'
import { can, isStaffRole, ROLE_LABELS, roleOf } from '@/lib/roles'

export const metadata: Metadata = {
  title: 'Staff',
  robots: { index: false },
}

// The staff console. Readers get a 404, so it isn't advertised. Each page checks its own permission
// as well, and so does every /api/staff route: this layout only decides what's shown.
const StaffLayout = async ({ children }: { children: React.ReactNode }) => {
  const user = await getCurrentUser()
  if (!user) redirect('/signin?callbackUrl=/staff')
  if (!isStaffRole(user)) notFound()

  const tabs = [
    { href: '/staff', label: 'Overview' },
    can(user, 'reports.review') && { href: '/staff/reports', label: 'Reports' },
    can(user, 'reports.review') && { href: '/staff/ratings', label: 'Ratings' },
    can(user, 'catalogue.edit') && { href: '/staff/catalogue', label: 'Catalogue' },
    can(user, 'users.view') && { href: '/staff/users', label: 'Readers' },
    (can(user, 'staff.log') || can(user, 'log.own')) && { href: '/staff/log', label: 'Log' },
  ].filter((t): t is { href: string, label: string } => !!t)

  return (
    <div className="mt-4 sm:mt-7">
      <Container>
        <StaffShell tabs={tabs} role={ROLE_LABELS[roleOf(user)].toLowerCase()}>{children}</StaffShell>
      </Container>
    </div>
  )
}

export default StaffLayout
