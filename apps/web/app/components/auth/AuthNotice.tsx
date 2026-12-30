import { cn } from '@/lib/utils'
import { FC, ReactNode } from 'react'

// What went wrong, or right, above an auth form.
const AuthNotice: FC<{ tone?: "error" | "success"; children: ReactNode }> = ({ tone = "error", children }) => (
  <p
    role={tone === "error" ? "alert" : "status"}
    className={cn("rounded-md px-4 py-3 text-sm", tone === "error" ? "bg-danger/10 text-danger" : "bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300")}
  >
    {children}
  </p>
)

export default AuthNotice
