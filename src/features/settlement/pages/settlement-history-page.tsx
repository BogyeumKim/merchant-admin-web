import { Link } from 'react-router'

import { exceptionBadge, ListBody, useListConditions } from '@/entities/scoped-list'
import {
  SETTLEMENT_STATUSES,
  useSettlementHoldsData,
  useSettlementsData,
  type SettlementFilters,
  type SettlementHolds,
  type SettlementItem,
} from '@/entities/settlement'
import { useT } from '@/shared/i18n'
import { addDays, todayKey } from '@/shared/lib/date'
import { formatDayHeading } from '@/shared/lib/format'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { useListPaneLink } from '@/shared/ui/list-detail'
import { ListRow } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { formatDateRange } from '../lib/settlement-format'
import { SETTLEMENT_LIST_KINDS } from '../list/list-kinds'
import { SettlementStatusBadge } from '../ui/status-badges'

const KIND = SETTLEMENT_LIST_KINDS.history

/** 기간이 오늘까지면 앞으로 들어올 돈도 보이게 오늘 이후 7일까지 넓힌다(docs/pending-decisions.md 25번). */
const UPCOMING_DAYS = 7

// 날짜 키(YYYY-MM-DD)는 그대로 날짜별 묶음 기준이 된다(한국 날짜 0시 이후로 읽힌다).
const getTime = (item: SettlementItem) => item.depositDate
const getKey = (item: SettlementItem) => item.id

/**
 * `/settlement/history`: 거래 목록과 같은 틀. [요약 줄 + 필터] → [입금액 합계] → 입금일별 목록.
 * 기간·가맹점 범위·상태·금액으로 거르고, 범위는 거래 탭과 같은 메모리 store(앱과 `scope`로 공유)를 쓴다.
 * 보류는 기간과 상관없이 맨 위 경고 배너로 올린다.
 */
export function SettlementHistoryPage() {
  const t = useT()
  const state = useListConditions(KIND)
  const { conditions, range } = state
  const today = todayKey()
  const filters: SettlementFilters = {
    from: range.from,
    to: range.to === today ? addDays(today, UPCOMING_DAYS) : range.to,
    scope: state.scopeFilter,
    status: SETTLEMENT_STATUSES.find((value) => value === conditions.status),
    minAmount: conditions.min ?? undefined,
    maxAmount: conditions.max ?? undefined,
  }
  const query = useSettlementsData(filters)
  const holds = useSettlementHoldsData(state.scopeFilter)
  // 행과 같은 기준: 여러 가맹점을 함께 볼 때만 가맹점 이름을 붙인다.
  const showMerchant = (state.merchantScope?.selectable ?? false) && conditions.scope?.level !== 'mid'

  return (
    <Page>
      <PageHeader title={t(KIND.title)} backTo="/settlement" />
      <PageContent>
        {holds.data && holds.data.holds.length > 0 && (
          <HoldBanner holds={holds.data.holds} showMerchant={showMerchant} />
        )}
        <ListBody
          kind={KIND}
          state={state}
          query={query}
          getTime={getTime}
          getKey={getKey}
          renderRow={(item, context) => <SettlementRow item={item} showMerchant={context.showMerchant} />}
        />
      </PageContent>
    </Page>
  )
}

/** 행: 매출 기간 / (가맹점) … 입금액 (입금예정·보류 배지). 입금일은 묶음 제목에 있다. */
function SettlementRow({ item, showMerchant }: { item: SettlementItem; showMerchant: boolean }) {
  const t = useT()
  const locale = useLocale()
  return (
    <ListRow
      to={`/settlement/history/${item.id}`}
      title={t('settle.history.sales', { range: formatDateRange(item.salesFrom, item.salesTo, locale) })}
      caption={showMerchant ? item.merchantName : undefined}
      value={<Amount value={item.amount} />}
      valueDescription={exceptionBadge(KIND, item.status, <SettlementStatusBadge status={item.status} />)}
    />
  )
}

/** 보류는 목록 맨 위 경고 배너로 올린다. 위험 용어(보류·한도)는 순화하지 않는다(docs/references.md 10절). */
function HoldBanner({ holds, showMerchant }: { holds: SettlementHolds['holds']; showMerchant: boolean }) {
  const t = useT()
  const locale = useLocale()
  return (
    <Notice tone="warning" title={t('settle.hold.bannerTitle')}>
      <ul className="flex flex-col gap-2">
        {holds.map((hold) => (
          <li key={hold.id} className="flex flex-col gap-0.5">
            <span>
              {formatDayHeading(hold.depositDate, locale)}
              {showMerchant && ` · ${hold.merchantName}`} · <Amount value={hold.amount} />
            </span>
            <span>{t('settle.hold.reason', { reason: t(`settle.hold.${hold.reason}`) })}</span>
            <HoldDetailLink id={hold.id} />
          </li>
        ))}
      </ul>
    </Notice>
  )
}

/** 보류 건 상세 링크. 목록 행과 같이 목록·상세 칸의 이동 방법(넓은 창 replace·선택 표시)을 따른다. */
function HoldDetailLink({ id }: { id: string }) {
  const t = useT()
  const to = `/settlement/history/${id}`
  const paneLink = useListPaneLink(to)
  return (
    <Link
      to={to}
      onClick={(event) => {
        if (!tryAcquireNavigation()) event.preventDefault()
      }}
      className="-my-2 inline-flex min-h-11 w-fit items-center font-semibold text-action-text underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
      {...paneLink}
    >
      {t('settle.hold.viewDetail')}
    </Link>
  )
}
