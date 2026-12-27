import { useState, type ReactNode } from 'react'

import { merchantSearchFilters, useMerchantScope, useMerchantSearchData, type ScopeLevel } from '@/entities/merchant'
import { buildingStoreIcon, tableIcon } from '@/shared/ui/color-icons'
import { ScopePicker } from '@/widgets/scoped-list'
import { useVatReportData, VAT_METHODS, type VatAmount, type VatReport } from '@/entities/settlement'
import { Message, useT } from '@/shared/i18n'
import { todayKey } from '@/shared/lib/date'
import { formatMonthDay, formatYearMonth } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Card, CardTitle, Section } from '@/shared/ui/card'
import { SHARE_TONES, ShareChart } from '@/shared/ui/chart/share-chart'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { PeriodPickerSheet, type PeriodPickerGroup } from '@/shared/ui/period-picker-sheet'
import { PeriodStepper } from '@/shared/ui/period-stepper'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { SkeletonText } from '@/shared/ui/skeleton'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'

import { useRememberedPeriod } from '../model/period-store'
import { DetailRow, DetailRows } from '../ui/detail-rows'
import { VatFilingSchedule } from '../ui/vat-filing-schedule'

/** 부가세 신고는 사업자 단위라 가맹점(mid) 하나만 고른다(단계 탭 없이 가맹점 검색만). */
const VAT_LEVELS: readonly ScopeLevel[] = ['mid']

/** 부가세 경정청구 기간(5년)에 맞춰 5년 전까지 거슬러 본다. */
const YEARS_BACK = 5

/** 신고 기간 키 `YYYY-1|2`(1기 1~6월, 2기 7~12월). 문자열 비교가 시간 순서와 같다. */
const halfKeyOf = (year: number, half: 1 | 2) => `${year}-${half}`
const parseHalf = (key: string): { year: number; half: 1 | 2 } => ({
  year: Number(key.slice(0, 4)),
  half: key.endsWith('-1') ? 1 : 2,
})
const stepHalf = (key: string, step: 1 | -1) => {
  const { year, half } = parseHalf(key)
  if (step === 1) return half === 1 ? halfKeyOf(year, 2) : halfKeyOf(year + 1, 1)
  return half === 2 ? halfKeyOf(year, 1) : halfKeyOf(year - 1, 2)
}

/**
 * `/settlement/vat-report`. 부가세는 사업자 단위로 신고하므로 여러 곳 계정은 가맹점(mid) 하나를 골라야 자료가 보인다
 * (사용자 결정 2026-12-06). 고르기 전에는 "가맹점을 골라 주세요" 안내와 고르기 알약만 둔다. 1곳 계정은 바로 보인다.
 * 고른 가맹점은 목록 화면과 같은 메모리 범위 store다(여기서 고르면 다른 목록의 범위도 그 가맹점이 된다).
 */
export function VatReportPage() {
  const t = useT()
  const { scope, error, updatedAt, refreshing, refetch } = useMerchantScope()
  // 1곳 계정은 범위에 MID가 없어 가맹점 검색(검색어 없음) 첫 줄에서 찾는다(가맹점 정보 화면과 같은 쿼리).
  const single = scope?.selectable === false
  const only = useMerchantSearchData(merchantSearchFilters(undefined), { enabled: single })
  const merchantId = single
    ? only.data?.pages[0]?.items[0]?.merchantId
    : scope?.selected?.level === 'mid'
      ? scope.selected.id
      : undefined

  return (
    <Page pullToRefresh>
      <PageHeader title={t('menu.vatReport')} backTo="/settlement" />
      <PageContent>
        <ScopePicker levels={VAT_LEVELS} />
        {merchantId !== undefined ? (
          <VatReportContent merchantId={merchantId} />
        ) : error ? (
          <VatUnavailable
            refresh={<RefreshStatus updatedAt={updatedAt} refreshing={refreshing} failed={error} onRefresh={refetch} />}
          />
        ) : only.isError ? (
          <VatUnavailable
            refresh={
              <RefreshStatus
                updatedAt={only.dataUpdatedAt}
                refreshing={only.isFetching}
                failed={only.error}
                onRefresh={() => only.refetch()}
              />
            }
          />
        ) : scope === undefined || (single && only.isPending) ? (
          <VatSkeleton />
        ) : (
          <Card padding="none">
            <EmptyState
              icon={buildingStoreIcon}
              title={t('settle.vat.pickMerchant.title')}
              description={t('settle.vat.pickMerchant.body')}
            />
          </Card>
        )}
      </PageContent>
    </Page>
  )
}

/**
 * "◀ 2026년 2기 ▶"(누르면 연도 × 1기·2기 격자 시트) → 결제수단별 공급가액·부가세 → 월별 합계.
 * 연도와 반기를 따로 고르던 두 줄을 신고 기간 하나로 합쳤다(정산 탭 다른 화면의 "◀ 12월 ▶"과 같은 틀).
 * 기간은 화면 상태(`useRememberedPeriod`, URL에 두지 않음). 예정·확정(분기) 단위 선택과 파일 내보내기·세무사 전달은
 * 계약이 없어 두지 않는다(docs/pending-decisions.md).
 */
function VatReportContent({ merchantId }: { merchantId: string }) {
  const t = useT()
  const locale = useLocale()
  const [pickerOpen, setPickerOpen] = useState(false)

  const today = todayKey()
  const thisYear = Number(today.slice(0, 4))
  const current = halfKeyOf(thisYear, Number(today.slice(5, 7)) <= 6 ? 1 : 2)
  const earliest = halfKeyOf(thisYear - YEARS_BACK, 1)
  const [period, setPeriod] = useRememberedPeriod('vatReport', () => current)
  const { year, half } = parseHalf(period)
  const periodLabel = t('settle.vat.period', { year, half })

  const query = useVatReportData({ merchantId, year, half })
  const { data, isPlaceholderData } = query

  const pickerGroups: PeriodPickerGroup[] = Array.from({ length: YEARS_BACK + 1 }, (_, index) => {
    const groupYear = thisYear - index
    return {
      label: t('settle.period.year', { year: groupYear }),
      options: ([1, 2] as const).map((value) => {
        const key = halfKeyOf(groupYear, value)
        return { value: key, label: t('settle.vat.halfShort', { half: value }), disabled: key > current }
      }),
    }
  })

  // 다른 화면과 같은 자리: 첫 카드 맨 아래 "13:07 기준 ↻"(실패하면 "불러오지 못했어요 ↻").
  const refresh = (
    <RefreshStatus
      updatedAt={query.dataUpdatedAt}
      refreshing={query.isFetching}
      failed={query.error}
      onRefresh={() => query.refetch()}
    />
  )

  return (
    <>
      {/* 고정 안내: 참고 자료이고, 다른 단말기·배달앱·현금 매출은 빠져 있다(docs/references.md 8절). */}
      <Notice tone="warning">{t('settle.vat.notice')}</Notice>

      <PeriodStepper
        label={periodLabel}
        prevLabel={t('settle.vat.prevPeriod')}
        nextLabel={t('settle.vat.nextPeriod')}
        canPrev={period > earliest}
        canNext={period < current}
        onPrev={() => setPeriod(stepHalf(period, -1))}
        onNext={() => setPeriod(stepHalf(period, 1))}
        onPick={() => setPickerOpen(true)}
        pickerLabel={t('settle.vat.pickPeriodLabel', { period: periodLabel })}
        nextBlockedNote={t('settle.vat.latestPeriod')}
      />
      <PeriodPickerSheet
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        title={t('settle.vat.pickPeriod')}
        description={t('settle.period.pickHint')}
        groups={pickerGroups}
        value={period}
        onSelect={(next) => {
          setPickerOpen(false)
          setPeriod(next)
        }}
      />

      {!data ? (
        query.isError ? (
          <VatUnavailable refresh={refresh} />
        ) : (
          <VatSkeleton />
        )
      ) : data.byMethod.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={tableIcon}
            title={
              data.through === undefined
                ? t('settle.vat.notClosed')
                : t('settle.vat.emptyPeriod', { period: periodLabel })
            }
          />
          <div className="px-6 pb-4">{refresh}</div>
        </Card>
      ) : (
        <div
          aria-busy={isPlaceholderData}
          className={cn('flex flex-col gap-6 transition-opacity', isPlaceholderData && 'opacity-60')}
        >
          {period === current && data.through && (
            <p className="px-1 text-sm text-muted-foreground">
              {t('settle.vat.through', { date: formatMonthDay(data.through, locale) })}
            </p>
          )}
          <ReportBody report={data} locale={locale} refresh={refresh} />
        </div>
      )}

      <VatFilingSchedule />
    </>
  )
}

/** 첫 로딩·실패: 어떤 수단이 있는지 모르므로 늘 있는 "전체 합계" 묶음만 같은 모양으로 둔다. 값 자리만 다르다. */
function VatTotalFrame({ value, footer }: { value: ReactNode; footer?: ReactNode }) {
  const t = useT()
  return (
    <Section title={t('settle.vat.byMethod')} padding="none">
      <div className="flex flex-col gap-3 p-6">
        <h3 className="text-base font-bold">{t('settle.vat.grandTotal')}</h3>
        <DetailRows className="gap-2">
          <DetailRow label={t('settle.vat.supply')} value={value} />
          <DetailRow label={t('settle.vat.vat')} value={value} />
          <DetailRow strong label={t('settle.vat.total')} value={value} />
        </DetailRows>
      </div>
      {footer && <div className="px-6 pb-4">{footer}</div>}
    </Section>
  )
}

function VatSkeleton() {
  const t = useT()
  return (
    <div role="status" aria-busy>
      <span className="sr-only">{t('common.loading')}</span>
      <div aria-hidden>
        <VatTotalFrame value={<SkeletonText className="w-24" />} />
      </div>
    </div>
  )
}

function VatUnavailable({ refresh }: { refresh: ReactNode }) {
  return <VatTotalFrame value={<ValueUnavailable />} footer={refresh} />
}

type ReportBodyProps = {
  report: VatReport
  locale: ReturnType<typeof useLocale>
  /** 첫 카드(결제수단별 합계) 맨 아래 "HH:mm 기준 ↻" */
  refresh: ReactNode
}

function ReportBody({ report, locale, refresh }: ReportBodyProps) {
  const t = useT()
  return (
    <>
      <Card>
        <CardTitle>{t('settle.vat.share')}</CardTitle>
        <ShareChart
          data={report.byMethod.map((row) => ({
            key: row.method,
            label: t(`settle.vat.method.${row.method}`),
            value: row.total,
            // 색은 받은 순서가 아니라 수단에 고정한다(기간을 바꿔도 같은 색).
            tone: SHARE_TONES[VAT_METHODS.indexOf(row.method)] ?? 'other',
          }))}
          renderValue={(value) => <Amount value={value} />}
        />
      </Card>
      {/*
        결제수단별 표. 375px·큰 글씨에서 세 열(합계·공급가액·부가세)이 들어가지 않으므로
        수단마다 묶음을 두고 그 안에 이름–값 줄로 쌓는다(가로 스크롤 없음).
      */}
      <Section title={t('settle.vat.byMethod')} padding="none">
        <RowList inset="none">
          {report.byMethod.map((row) => (
            <li key={row.method} className="p-6">
              <VatBlock title={t(`settle.vat.method.${row.method}`)} amount={row} />
            </li>
          ))}
          <li className="bg-muted/50 p-6">
            <VatBlock title={t('settle.vat.grandTotal')} amount={report.total} strong />
          </li>
        </RowList>
        <div className="px-6 py-3">{refresh}</div>
      </Section>

      <Section title={t('settle.vat.months')} padding="list">
        <RowList inset="none">
          {report.months.map((row) => (
            <li key={row.month}>
              <ListRow
                title={formatYearMonth(row.month, locale)}
                // 토큰("공급가액 X", "부가세 Y") 단위로만 줄바꿈한다(문장 하나로 이으면 토큰 가운데서 꺾였다).
                // 토큰은 span 하나로 감싼다: MetaLine 토큰은 flex라 글자와 금액 사이 공백이 사라진다.
                description={
                  <MetaLine
                    items={[
                      <span key="supply">
                        <Message k="settle.vat.supplyLine" vars={{ amount: <Amount value={row.supply} /> }} />
                      </span>,
                      <span key="vat">
                        <Message k="settle.vat.vatLine" vars={{ amount: <Amount value={row.vat} /> }} />
                      </span>,
                      row.service !== 0 && (
                        <span key="service">
                          <Message k="settle.vat.serviceLine" vars={{ amount: <Amount value={row.service} /> }} />
                        </span>
                      ),
                    ]}
                  />
                }
                caption={<VatCounts amount={row} />}
                value={<Amount value={row.total} />}
              />
            </li>
          ))}
        </RowList>
      </Section>

      <Notice>
        <p>{t('settle.vat.basis')}</p>
        {report.total.estimated && <p>{t('settle.vat.estimated')}</p>}
      </Notice>
    </>
  )
}

/** "승인 12건 · 취소 1건"(취소가 없으면 승인만). */
function VatCounts({ amount }: { amount: VatAmount }) {
  const t = useT()
  return (
    <MetaLine
      items={[
        t('tx.history.approvedCount', { count: amount.approvedCount }),
        amount.canceledCount > 0 && t('tx.history.canceledCount', { count: amount.canceledCount }),
      ]}
    />
  )
}

function VatBlock({ title, amount, strong = false }: { title: string; amount: VatAmount; strong?: boolean }) {
  const t = useT()
  return (
    <div className="flex flex-col gap-3">
      <h3 className={cn('text-base', strong ? 'font-bold' : 'font-semibold')}>{title}</h3>
      <DetailRows className="gap-2">
        <DetailRow label={t('settle.vat.supply')} value={<Amount value={amount.supply} />} />
        <DetailRow label={t('settle.vat.vat')} value={<Amount value={amount.vat} />} />
        {amount.service !== 0 && (
          <DetailRow label={t('settle.vat.service')} value={<Amount value={amount.service} />} />
        )}
        <DetailRow
          strong={strong}
          label={t('settle.vat.total')}
          value={<Amount value={amount.total} />}
          hint={<VatCounts amount={amount} />}
        />
      </DetailRows>
    </div>
  )
}
