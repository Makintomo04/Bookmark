"use client"
import { FC } from 'react'
import { readerName } from '@/lib/profile'
import useUser from '@/app/hooks/useUser'
import useEditProfileModal from '@/app/hooks/useEditProfileModal'
import { Button } from '../ui/button'
import MemberAvatar from '../buddy-reads/MemberAvatar'
import SettingsSection from './SettingsSection'

// Settings points to Edit profile rather than repeating it: how others see you lives there.
const ProfileShortcut: FC = () => {
  const { user } = useUser()
  const { onOpen } = useEditProfileModal()
  return (
    <SettingsSection title="Profile" line="Your photo, banner, username, bio, colour and Plus styling." loading={!user}>
      {user && (
        <div className="flex items-center gap-4">
          <MemberAvatar username={user.username} image={user.image} favColour={user.favColour} size={48} className="rounded-full" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{readerName(user)}</p>
            <p className="truncate text-sm text-muted-foreground">@{user.username}</p>
          </div>
          <Button type="button" variant="outline" onClick={onOpen} className="shrink-0">Edit profile</Button>
        </div>
      )}
    </SettingsSection>
  )
}

export default ProfileShortcut
