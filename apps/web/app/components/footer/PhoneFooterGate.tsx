"use client"
import { FC, ReactNode } from 'react'
import useUser from '@/app/hooks/useUser'

// A signed-in reader on a phone gets around by the tab bar, and More holds the legal links, so the site's footer
// would only be a long scroll past the end of every page. Visitors keep it, as does everyone from md up.
const PhoneFooterGate: FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useUser()
  return <div className={user?.id ? "max-md:hidden" : undefined}>{children}</div>
}

export default PhoneFooterGate
