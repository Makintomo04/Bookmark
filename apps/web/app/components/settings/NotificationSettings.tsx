"use client"
import { FC } from 'react'
import useNotificationSettings from '@/app/hooks/useNotificationSettings'
import { PUSH_GROUP_LABELS, type PushGroup } from '@bookmark/shared/push'
import ReminderControls from './ReminderControls'
import { Toggle } from './controls'
import SettingsSection from './SettingsSection'

// Reminders, the weekly email, and which notifications reach your phone. Each saves as soon as it changes
// (PATCH /api/push/settings), the same settings as the app's.
const NotificationSettings: FC<{ disabled?: boolean }> = ({ disabled = false }) => {
  const { settings, save, pending } = useNotificationSettings()
  const reminders = { title: "Reminders", line: "All off until you turn them on, and all free." }
  if (!settings) return <SettingsSection {...reminders} loading />
  const busy = disabled || pending
  const groups = (Object.keys(PUSH_GROUP_LABELS) as PushGroup[]).filter((g) => g in settings.push)

  return (
    <>
      <SettingsSection {...reminders}>
        <ReminderControls settings={settings} save={save} disabled={busy} rows />
      </SettingsSection>
      <SettingsSection title="Notifications on your phone" line={settings.hasPhone ? "The bell keeps every notification, whichever you switch off here." : "These arrive on your phone once you sign in to the Bookmark app. The bell keeps them all either way."}>
        {groups.map((group) => (
          <div key={group}>
            <Toggle
              label={PUSH_GROUP_LABELS[group].title}
              hint={PUSH_GROUP_LABELS[group].description}
              checked={!!settings.push[group]}
              onChange={(on) => save({ push: { [group]: on } })}
              disabled={busy}
            />
          </div>
        ))}
      </SettingsSection>
    </>
  )
}

export default NotificationSettings
