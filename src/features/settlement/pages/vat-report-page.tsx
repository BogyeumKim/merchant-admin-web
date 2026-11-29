import { BadgePercent } from 'lucide-react'
import { useSearchParams } from 'react-router'

import { useVatReportData, type VatAmount, type VatReport } from '@/entities/settlement'
import { useT } from '@/shared/i18n'
import { todayKey } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Card, Section } from '@/shared/ui/card'
import { ChipGroup } from '@/shared/ui/chip-group'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { ListSkeleton } from '@/shared/ui/skeleton'

import { fill, formatMonth } from '../lib/settlement-format'
import { DetailRow, DetailRows } from '../ui/detail-rows'
import { FillNodes } from '../ui/fill-nodes'
import { PeriodStepper } from '../ui/period-stepper'
import { WRAP_ROW_CLASS } from '../ui/wrap-row'

/** 부가세 경정청구 기간(5년)에 맞춰 5년 전까지 거슬러 본다. */
const YEARS_BACK = 5
const HALVES = ['1', '2'] as const
type Half = (typeof HALVES)[number]

/**
 * `/settlement/vat-report`: 신고 기간(연도 + 1기/2기) → 결제수단별 공급가액·부가세 → 월별 합계.
 * 예정·확정(분기) 단위 선택과 파일 내보내기·세무사 전달은 계약이 없어 두지 않는다(docs/pending-decisions.md).
 */
export function VatReportPage() {
  const t = useT()
  const locale = useLocale()
  const [searchParams, setSearchParams] = useSearchParams()

  const today = todayKey()
  const thisYear = Number(today.slice(0, 4))
  const thisHalf: Half = Number(today.slice(5, 7)) <= 6 ? '1' : '2'
  const rawYear = Number(searchParams.get('year'))
  const year = Number.isInteger(rawYear) && rawYear >= thisYear - YEARS_BACK && rawYear <= thisYear ? rawYear : thisYear
  const half = HALVES.find((value) => value === searchParams.get('half')) ?? thisHalf

  const { data, error, isPending, isPlaceholderData, refetch } = useVatReportData({
    year,
    half: half === '1' ? 1 : 2,
  })
  const inProgress = year === thisYear && half === thisHalf

  const setParams = (next: Partial<Record<'year' | 'half', string>>) => {
    const params = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(next)) params.set(key, value)
    setSearchParams(params, { replace: true })
  }

  return (
    <Page>
      <PageHeader title={t('menu.vatReport')} backTo="/settlement" />
      <PageContent>
        {/* 고정 안내: 다른 단말기·배달앱·현금 매출은 빠져 있다(docs/references.md 8절). */}
        <Notice tone="warning">{t('settle.vat.notice')}</Notice>

        <div className="flex flex-col gap-3">
          <PeriodStepper
            label={fill(t('settle.vat.year'), { year })}
            prevLabel={t('settle.vat.prevYear')}
            nextLabel={t('settle.vat.nextYear')}
            canPrev={year > thisYear - YEARS_BACK}
            canNext={year < thisYear}
            onPrev={() => setParams({ year: String(year - 1) })}
            onNext={() => setParams({ year: String(year + 1) })}
          />
          <ChipGroup<Half>
            label={t('settle.vat.half')}
            options={HALVES.map((value) => ({ value, label: t(`settle.vat.half.${value}`) }))}
            value={half}
            onValueChange={(value) => setParams({ half: value })}
          />
        </div>

        {isPending ? (
          <ListSkeleton rows={4} icon={false} />
        ) : error ? (
          <Card padding="none">
            <ErrorState error={error} onRetry={() => void refetch()} />
          </Card>
        ) : data.months.length === 0 ? (
          <Card padding="none">
            <EmptyState icon={BadgePercent} title={t('settle.vat.empty')} />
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
      </PageContent>
    </Page>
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
                className={WRAP_ROW_CLASS}
                title={formatMonth(row.month, locale)}
                description={
                  <FillNodes
                    template={`${t('settle.vat.supply')} {supply} · ${t('settle.vat.vat')} {vat}`}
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
