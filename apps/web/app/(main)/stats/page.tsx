import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Container from '@/app/components/Container'
import getCurrentUser from '@/app/actions/getCurrentUser'
import { getCardPeriods, getReadingStats, getStatCovers, getYearBooks, wrappedYearsFor } from '@/lib/stats'
import StatsView, { StatsEmpty } from '@/app/components/stats/StatsView'
import { ACCENT_SCOPE, accentVars, readerAccent } from '@/app/components/stats/accent'
import MonthlyWrapCards from '@/app/components/wrapped/MonthlyWrapCards'
import WrapCardMaker from '@/app/components/wrapped/WrapCardMaker'
import { entitlementsOf } from '@/lib/entitlements'
import { cardToday } from '@bookmark/shared/wrapCards'
import ExploreLink from '@/app/components/stats/ExploreLink'

export const metadata: Metadata = {
  title: 'Reading stats',
  description: 'Every stat here is free: books and pages by year and month, ratings, genres, authors, re-reads and your streak.',
  robots: { index: false },
}

interface PageProps {
  searchParams: Promise<{ year?: string }>
}

const Page = async (props: PageProps) => {
  const searchParams = await props.searchParams;
  const user = await getCurrentUser()
  if (!user) redirect('/signin?callbackUrl=/stats')

  const [stats, cardPeriods] = await Promise.all([getReadingStats(user.id), getCardPeriods(user.id)])
  const thisYear = stats.years[stats.years.length - 1]?.year ?? new Date().getFullYear()
  const asked = Number(searchParams.year)
  const year = stats.years.some((y) => y.year === asked) ? asked : thisYear
  const isEmpty = stats.booksRead === 0 && stats.dnf === 0
  const [yearBooks, covers] = await Promise.all([getYearBooks(user.id, year), getStatCovers(user.id)])

  const wrappedYears = wrappedYearsFor(stats)

  return (
    <div className={`mt-8 sm:mt-12 ${ACCENT_SCOPE}`} style={accentVars(readerAccent(user.favColour))}>
      <Container>
        <div className="flex flex-col gap-x-12 gap-y-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="page-title">Your reading stats</h1>
            <p className="mt-2 text-muted-foreground">Every stat on this page is free, and always will be. It&apos;s your data.</p>
          </div>
          <ExploreLink isPlus={entitlementsOf(user).statsExplorer} />
        </div>
        {isEmpty ? <StatsEmpty /> : (
          <StatsView
            stats={stats}
            year={year}
            yearBooks={yearBooks}
            covers={covers}
            yearHref={(y) => `/stats?year=${y}`}
            wrappedYears={wrappedYears}
            shareCards={<><WrapCardMaker canPickDesigns={entitlementsOf(user).customWrapDesigns} today={cardToday(user.timeZone)} filled={cardPeriods} /><MonthlyWrapCards filled={cardPeriods} /></>}
          />
        )}
      </Container>
    </div>
  )
}

export default Page
