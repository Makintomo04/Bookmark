"use client"
import { FC } from 'react'
import Link from 'next/link'
import moment from 'moment'
import { Loader2, Crown } from 'lucide-react'
import { isIndefiniteComp, planStatusOf } from '@/lib/entitlements'
import useUser from '@/app/hooks/useUser'
import useBilling from '@/app/hooks/useBilling'
import { Button } from '../ui/button'
import SettingsSection, { ActionRow } from './SettingsSection'

// Bookmark Plus in settings: the plan, and the way to manage it in Stripe's portal.
// The looks Plus unlocks (profile theme, shelf colour) live in Edit profile (profile/ProfileStyling).
const PlusSettings: FC<{ disabled?: boolean }> = ({ disabled = false }) => {
  const { user } = useUser()
  const billing = useBilling()
  if (!user) return <SettingsSection title="Bookmark Plus" line="Your plan, and how to manage it." loading />

  const status = planStatusOf(user)
  const busy = disabled || billing.pending !== null

  const summary = status.source === "lifetime" ? "Lifetime Plus. Thank you for backing Bookmark from the start."
    : status.source === "subscription"
      ? status.trialing
        ? `On your free trial until ${moment(status.until).format("D MMMM")}. Add a card in the portal to keep Plus after that.`
        : status.until ? `Renews or ends on ${moment(status.until).format("D MMMM YYYY")}.` : "Thanks for supporting Bookmark."
      : status.source === "store"
        ? `Plus through ${status.store === "PLAY_STORE" ? "Google Play" : "the App Store"}${status.until ? `, renewing or ending on ${moment(status.until).format("D MMMM YYYY")}` : ""}. Manage or cancel it in ${status.store === "PLAY_STORE" ? "the Play Store app" : "your iPhone's Settings"}.`
      : status.source === "comp" && status.compUntil
        ? isIndefiniteComp(status.compUntil) ? "Complimentary Plus from the Bookmark team, with no end date." : `Free Plus until ${moment(status.compUntil).format("D MMMM YYYY")}.`
        : "Every stat, import and circle you join stays free."
  const label = status.source === "lifetime" ? "Lifetime" : status.patron ? "Patron" : status.trialing ? "Trial" : status.source === "comp" ? (isIndefiniteComp(status.compUntil) ? "Complimentary" : "Free months") : status.plan === "PLUS" ? "Active" : "Free"

  return (
    <SettingsSection title="Bookmark Plus" line={status.plan === "PLUS" ? "Your plan, and how to manage it." : "Your plan, and what Plus would add."}>
      <ActionRow
        label={<span className="flex items-center gap-2"><Crown size={16} aria-hidden />{label}</span>}
        hint={summary}
      >
        {status.hasBilling && (
          <Button type="button" variant="outline" disabled={busy} onClick={billing.openPortal} className="gap-2">
            {billing.pending === "portal" && <Loader2 size={16} className="animate-spin" aria-hidden />}
            Manage subscription
          </Button>
        )}
        {status.source !== "subscription" && status.source !== "store" && status.source !== "lifetime" && (
          <Button asChild variant="inverse"><Link href="/plus">{status.trialUsed ? "See Plus" : "Try Plus free"}</Link></Button>
        )}
      </ActionRow>
    </SettingsSection>
  )
}

export default PlusSettings
