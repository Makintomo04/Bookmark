"use client"
import { FC, useState } from 'react'
import axios from 'axios'
import { signOut } from 'next-auth/react'
import { notify } from '@/lib/notify'
import useUser from '@/app/hooks/useUser'
import { Button } from '../ui/button'
import SettingsSection, { ActionRow } from './SettingsSection'

// Deleting needs the username typed back, so it can't happen from one stray click.
const DeleteAccount: FC = () => {
  const { user } = useUser()
  const [confirming, setConfirming] = useState(false)
  const [typed, setTyped] = useState("")
  const [isDeleting, setIsDeleting] = useState(false)
  if (!user) return null

  const cancel = () => {
    setConfirming(false)
    setTyped("")
  }

  const handleDelete = () => {
    setIsDeleting(true)
    axios.delete("/api/user")
      .then(() => signOut({ callbackUrl: `${window.location.origin}/` }))
      .catch(() => {
        notify.error("Couldn't delete your account. Try again.", { retry: handleDelete })
        setIsDeleting(false)
      })
  }

  return (
    <SettingsSection title="Delete account" line="Permanently remove your account, books, notes, goals and followers.">
      {!confirming ? (
        <ActionRow label="This can't be undone" hint="You'll type your username to confirm.">
          <Button type="button" variant="outline" className="border-danger/60 text-danger hover:bg-danger/10 hover:text-danger" onClick={() => setConfirming(true)}>
            Delete account
          </Button>
        </ActionRow>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="font-medium">Delete your account for good?</p>
          <p className="text-sm text-muted-foreground">
            This can&apos;t be undone. Your shelf, notes, lists and the rest of your account go with it. Comments you posted in reading circles stay, shown as a former member&apos;s, and circles you host pass to the reader who&apos;s been in them longest. Type <span className="font-semibold text-foreground">{user.username}</span> to confirm.
          </p>
          <input
            autoFocus
            aria-label="Type your username to confirm"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            disabled={isDeleting}
            autoComplete="off"
            spellCheck={false}
            className="h-10 w-full sm:max-w-xs rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-60"
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" disabled={typed !== user.username} loading={isDeleting} variant="destructive" onClick={handleDelete}>
              {isDeleting ? "Deleting…" : "Delete my account"}
            </Button>
            <Button type="button" variant="outline" disabled={isDeleting} onClick={cancel}>Keep my account</Button>
          </div>
        </div>
      )}
    </SettingsSection>
  )
}

export default DeleteAccount
