import { ChevronRight24Regular } from '@fluentui/react-icons/headless/svg/chevron-right'
import { Link } from 'react-router'

import type { SettlementCalendar } from '@/entities/settlement'
import { isNotReady, type ApiError } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { addDays, todayKey } from '@/shared/lib/date'
import { formatDayHeading, formatMonthDay } from '@/shared/lib/format'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { HeroCard } from '@/shared/ui/hero-card'
import { MetaLine } from '@/shared/ui/meta-line'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { SkeletonText } from '@/shared/ui/skeleton'
import { ToolIcon } from '@/shared/ui/tool-icon'

type NextDepositHeroProps = {
  /** 다음 입금 예정일. 응답 전 `undefined`, 예정 없음 `null`, 못 받음 `'failed'`, 어제 거래까지 정산되지 않음 `'preparing'`. */
  day: SettlementCalendar['days'][number] | null | undefined | 'failed' | 'preparing'
  /** 며칠 거래까지 든 금액인지(`SettlementCalendar.salesThrough`) */
  salesThrough: string | undefined
  /** 못 받은 이유("준비 중"이면 다시 불러오기를 두지 않는다). */
  error: ApiError | null
  updatedAt: number
  refreshing: boolean
  onRefresh: () => unknown
}

/** 정산 탭 대표 카드: 다음에 들어올 돈과 날짜. */
export function NextDepositHero({ day, salesThrough, error, updatedAt, refreshing, onRefresh }: NextDepositHeroProps) {
  const t = useT()
  const locale = useLocale()
  const today = todayKey()
  const failed = day === 'failed'
  const relative = (date: string) =>
    date === today ? t('date.today') : date === addDays(today, 1) ? t('settleHome.tomorrow') : null

  return (
    <HeroCard className="gap-1">
      <p className="text-sm font-medium">{t('settleHome.next')}</p>
      {day === undefined ? (
        <>
          <SkeletonText size="3xl" className="w-3/5 leading-tight" />
          <SkeletonText className="w-2/5" />
        </>
      ) : failed ? (
        <>
          <Amount size="hero" unavailable />
          {!isNotReady(error) && <p className="text-base">{t('settleHome.nextUnknown')}</p>}
        </>
      ) : day === 'preparing' || day === null ? (
        <>
          <p className="text-3xl leading-tight font-bold tracking-tight">
            {t(day ? 'settleHome.preparing' : 'settleHome.none')}
          </p>
          <p className="text-base">{t(day ? 'settleHome.preparingBody' : 'settleHome.noneBody')}</p>
        </>
      ) : (
        <>
          <Amount size="hero" value={day.amount} />
          <MetaLine
            className="text-base font-semibold"
            items={[relative(day.date), formatDayHeading(day.date, locale)]}
          />
        </>
      )}
      {day && !failed && salesThrough && (
        <p className="text-sm">{t('settleHome.salesThrough', { date: formatMonthDay(salesThrough, locale) })}</p>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <RefreshStatus updatedAt={updatedAt} refreshing={refreshing} failed={failed && error} onRefresh={onRefresh} />
        <Link
          to="/settlement/history"
          onClick={(event) => {
            if (!tryAcquireNavigation()) event.preventDefault()
          }}
          className="-my-2.5 inline-flex min-h-11 items-center gap-0.5 rounded-md text-sm font-semibold transition-transform outline-none active:scale-[0.97] motion-reduce:active:scale-100"
        >
          {t('settleHome.history')}
          <ToolIcon icon={ChevronRight24Regular} size="sm" />
        </Link>
      </div>
    </HeroCard>
  )
}
