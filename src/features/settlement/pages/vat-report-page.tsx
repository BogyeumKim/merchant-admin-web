import { useState } from 'react'
import { BadgePercent } from 'lucide-react'

import { useVatReportData, VAT_METHODS, type VatAmount, type VatReport } from '@/entities/settlement'
import { Message, useT } from '@/shared/i18n'
import { todayKey } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Card, Section } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { PeriodPickerSheet, type PeriodPickerGroup } from '@/shared/ui/period-picker-sheet'
import { PeriodStepper } from '@/shared/ui/period-stepper'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { Skeleton } from '@/shared/ui/skeleton'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'

import { formatMonth } from '../lib/settlement-format'
import { useRememberedPeriod } from '../model/period-store'
import { DetailRow, DetailRows } from '../ui/detail-rows'
import { VatFilingSchedule } from '../ui/vat-filing-schedule'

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
 * `/settlement/vat-report`: "◀ 2026년 2기 ▶"(누르면 연도 × 1기·2기 격자 시트) → 결제수단별 공급가액·부가세 → 월별 합계.
 * 연도와 반기를 따로 고르던 두 줄을 신고 기간 하나로 합쳤다(정산 탭 다른 화면의 "◀ 12월 ▶"과 같은 틀).
 * 기간은 화면 상태(`useRememberedPeriod`, URL에 두지 않음). 예정·확정(분기) 단위 선택과 파일 내보내기·세무사 전달은
 * 계약이 없어 두지 않는다(docs/pending-decisions.md).
 */
export function VatReportPage() {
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

  const query = useVatReportData({ year, half })
  const { data, isPlaceholderData } = query
  const inProgress = period === current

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

  return (
    <Page>
      <PageHeader title={t('menu.vatReport')} backTo="/settlement" />
      <PageContent>
        {/* 고정 안내: 다른 단말기·배달앱·현금 매출은 빠져 있다(docs/references.md 8절). */}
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
        {/* 이 화면은 합계 카드가 없어 기간 줄 바로 아래가 맨 위 요약 자리다. */}
        <RefreshStatus
          updatedAt={query.dataUpdatedAt}
          refreshing={query.isFetching}
          failed={query.isError}
          onRefresh={() => void query.refetch()}
          className="-mt-3 justify-center"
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
          // 실패해도 같은 배치: 결제수단 묶음 이름만 두고 값은 "-"(알림·다시 부르기는 위 "불러오지 못했어요 ↻").
          query.isError ? (
            <VatUnavailable />
          ) : (
            <VatSkeleton />
          )
        ) : data.months.length === 0 ? (
          <Card padding="none">
            <EmptyState icon={BadgePercent} title={t('settle.vat.emptyPeriod', { period: periodLabel })} />
          </Card>
        ) : (
          <div
            aria-busy={isPlaceholderData}
            className={cn('flex flex-col gap-6 transition-opacity', isPlaceholderData && 'opacity-60')}
          >
            {inProgress && <p className="px-1 text-sm text-muted-foreground">{t('settle.vat.inProgress')}</p>}
            <ReportBody report={data} locale={locale} />
          </div>
        )}

        <VatFilingSchedule />
      </PageContent>
    </Page>
  )
}

/** 첫 로딩: 결제수단 묶음(이름 + 세 줄) 모양 그대로. */
function VatSkeleton() {
  return (
    <Card aria-hidden className="gap-4">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="flex flex-col gap-3">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
        </div>
      ))}
    </Card>
  )
}

function VatUnavailable() {
  const t = useT()
  return (
    <Section title={t('settle.vat.byMethod')} padding="none">
      <ul className="[&>li+li]:border-t [&>li+li]:border-separator">
        {VAT_METHODS.map((method) => (
          <li key={method} className="flex flex-col gap-3 p-6">
            <h3 className="text-base font-semibold">{t(`settle.vat.method.${method}`)}</h3>
            <DetailRows className="gap-2">
              <DetailRow label={t('settle.vat.supply')} value={<ValueUnavailable />} />
              <DetailRow label={t('settle.vat.vat')} value={<ValueUnavailable />} />
              <DetailRow label={t('settle.vat.total')} value={<ValueUnavailable />} />
            </DetailRows>
          </li>
        ))}
      </ul>
    </Section>
  )
}

function ReportBody({ report, locale }: { report: VatReport; locale: ReturnType<typeof useLocale> }) {
  const t = useT()
  return (
    <>
      {/*
        결제수단별 표. 375px·큰 글씨에서 세 열(합계·공급가액·부가세)이 들어가지 않으므로
        수단마다 묶음을 두고 그 안에 이름–값 줄로 쌓는다(가로 스크롤 없음).
      */}
      <Section title={t('settle.vat.byMethod')} padding="none">
        <ul className="[&>li+li]:border-t [&>li+li]:border-separator">
          {report.byMethod.map((row) => (
            <li key={row.method} className="p-6">
              <VatBlock
                title={t(`settle.vat.method.${row.method}`)}
                hint={row.method === 'other' ? t('settle.vat.method.otherHint') : undefined}
                amount={row}
              />
            </li>
          ))}
          <li className="bg-muted/50 p-6">
            <VatBlock title={t('settle.vat.grandTotal')} amount={report.total} strong />
          </li>
        </ul>
      </Section>

      <Section title={t('settle.vat.months')} padding="list">
        <RowList inset="none">
          {report.months.map((row) => (
            <li key={row.month}>
              <ListRow
                title={formatMonth(row.month, locale)}
                description={
                  <Message
                    k="settle.vat.breakdown"
                    vars={{ supply: <Amount value={row.supply} />, vat: <Amount value={row.vat} /> }}
                  />
                }
                value={<Amount value={row.total} />}
              />
            </li>
          ))}
        </RowList>
      </Section>
    </>
  )
}

function VatBlock({
  title,
  hint,
  amount,
  strong = false,
}: {
  title: string
  hint?: string
  amount: VatAmount
  strong?: boolean
}) {
  const t = useT()
  return (
    <div className="flex flex-col gap-3">
      <h3 className={cn('text-base', strong ? 'font-bold' : 'font-semibold')}>
        {title}
        {hint && <span className="block text-sm font-normal text-muted-foreground">{hint}</span>}
      </h3>
      <DetailRows className="gap-2">
        <DetailRow label={t('settle.vat.supply')} value={<Amount value={amount.supply} />} />
        <DetailRow label={t('settle.vat.vat')} value={<Amount value={amount.vat} />} />
        <DetailRow strong={strong} label={t('settle.vat.total')} value={<Amount value={amount.total} />} />
      </DetailRows>
    </div>
  )
}
