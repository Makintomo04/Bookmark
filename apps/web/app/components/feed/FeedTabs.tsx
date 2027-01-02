"use client"
import { FC } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { segmentClass, segmentTrackClass } from '@/app/components/ui/segmented'
import useNotifications from '@/app/hooks/useNotifications'
import ActivityFeed from './ActivityFeed'
import NotificationsList from '../notifications/NotificationsList'
import { feedTabHref, type FeedTab } from '@/lib/feedTabs'

// The two halves of the feed: what the people you follow are reading, and what's addressed to you. Each
// tab is a link, so the one you're on survives a reload and the bell can point straight at Notifications.
// Only the open tab's list is on the page, so the notifications are marked read only when you look at them.
const FeedTabs: FC<{ tab: FeedTab }> = ({ tab }) => {
  const { unreadCount } = useNotifications()
  const tabs: { key: FeedTab; label: string; count?: number }[] = [
    { key: "following", label: "Following" },
    { key: "notifications", label: "Notifications", count: unreadCount },
  ]

  return (
    <>
      <nav role="tablist" aria-label="Feed" className={cn(segmentTrackClass, "mb-6 grid grid-cols-2 shadow-none sm:max-w-md")}>
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={feedTabHref(t.key)}
            scroll={false}
            role="tab"
            aria-selected={tab === t.key}
            aria-controls={`feed-${t.key}`}
            className={cn(segmentClass(tab === t.key), "shadow-none")}
          >
            {t.label}
            {t.count ? (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand-fill px-1 text-xs font-semibold leading-none tabular-nums text-white">
                <span className="sr-only">, </span>{t.count > 9 ? "9+" : t.count}<span className="sr-only"> unread</span>
              </span>
            ) : null}
          </Link>
        ))}
      </nav>
      <div id={`feed-${tab}`} role="tabpanel" className={tab === "notifications" ? "max-w-2xl" : undefined}>
        {tab === "notifications" ? <NotificationsList /> : <ActivityFeed />}
      </div>
    </>
  )
}

export default FeedTabs
