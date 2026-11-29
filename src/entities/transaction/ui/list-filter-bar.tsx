import { useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'

import { useT } from '@/shared/i18n'
import { PERIOD_PRESETS, type PeriodPreset } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { ChipGroup, type ChipOption } from '@/shared/ui/chip-group'
import { BottomSheetContent, BottomSheetHeader, SHEET_BODY_CLASS, SHEET_FOOTER_CLASS } from '@/shared/ui/bottom-sheet'
import { Sheet, SheetDescription, SheetFooter } from '@/shared/ui/sheet'

import type { ListFilterState } from '../model/use-list-filters'

import { useMerchantOptionsData } from '../queries/use-merchant-options-data'

import { FilterIconButton } from './filter-icon-button'
import { MerchantPicker } from './merchant-picker'

const PERIOD_LABEL = {
  today: 'tx.period.today',
  week: 'tx.period.week',
  month: 'tx.period.month',
  threeMonths: 'tx.period.threeMonths',
} as const satisfies Record<PeriodPreset, string>

/** 시트 안 필터 묶음 하나(하나만 고르는 칩). "전체"는 이 컴포넌트가 앞에 붙인다. */
export type FilterSection<K extends string> = {
  key: K
  label: string
  options: readonly ChipOption<string>[]
}

type ListFilterBarProps<F extends Record<string, readonly string[]>> = {
  state: ListFilterState<F>
  sections: readonly FilterSection<keyof F & string>[]
}

const ALL = '__all__'

/**
 * 거래 탭 목록 공통 필터 줄: 기간 칩(오늘/1주/1개월/3개월) + 오른쪽 [필터] 아이콘 버튼.
 * 필터 버튼은 바텀시트를 연다. 시트 맨 위는 가맹점(그룹 계정만), 그 아래 화면별 필터 묶음.
 * 시트 안에서 고른 값은 [적용하기]를 눌러야 반영된다(고를 때마다 목록이 다시 불리지 않게).
 * 걸린 가맹점·필터는 줄 아래 요약 글자로 보인다("테스트상점 1호점 · 체크카드").
 */
export function ListFilterBar<F extends Record<string, readonly string[]>>({ state, sections }: ListFilterBarProps<F>) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [draftMerchant, setDraftMerchant] = useState<string | undefined>(undefined)

  const periodOptions = PERIOD_PRESETS.map((preset) => ({ value: preset, label: t(PERIOD_LABEL[preset]) }))

  const appliedLabels = sections.flatMap((section) => {
    const value = state.values[section.key]
    const option = section.options.find((entry) => entry.value === value)
    return option ? [option.label] : []
  })

  const openSheet = () => {
    setDraft(Object.fromEntries(sections.map((section) => [section.key, state.values[section.key] ?? ALL])))
    setDraftMerchant(state.merchantId)
    setOpen(true)
  }

  const apply = () => {
    const values: Partial<Record<keyof F, string | undefined>> = {}
    for (const section of sections) {
      const value = draft[section.key]
      values[section.key] = value === undefined || value === ALL ? undefined : value
    }
    state.update({ values, merchantId: draftMerchant ?? null })
    setOpen(false)
  }

  const merchantName = useMerchantOptionsData().data?.merchants.find(
    (merchant) => merchant.id === state.merchantId,
  )?.name
  const activeCount = appliedLabels.length + (merchantName ? 1 : 0)
  const summary = [merchantName, ...appliedLabels].filter(Boolean).join(' · ')

  return (
    <div className="flex flex-col gap-2">
      {/* 기간 칩 4개 + [필터] 버튼 하나가 375px 한 줄에 들어간다(약 284 + 52 ≤ 343). 큰 글씨에서는 버튼이 다음 줄 오른쪽으로 내려간다. */}
      <div className="flex flex-wrap items-center gap-2">
        <ChipGroup
          label={t('tx.period.label')}
          options={periodOptions}
          value={state.period}
          onValueChange={(period) => state.update({ period })}
        />
        <div className="ml-auto flex">
          <Sheet open={open} onOpenChange={setOpen}>
            <FilterIconButton
              icon={SlidersHorizontal}
              active={activeCount > 0}
              label={
                activeCount > 0
                  ? `${t('tx.filter.button')}, ${t('tx.filter.activeCount', { count: activeCount })}`
                  : t('tx.filter.button')
              }
              onClick={openSheet}
            />
            <BottomSheetContent>
              <BottomSheetHeader title={t('tx.filter.sheetTitle')}>
                <SheetDescription className="sr-only">{t('tx.filter.sheetTitle')}</SheetDescription>
              </BottomSheetHeader>
              <div className={cn(SHEET_BODY_CLASS, 'gap-6 pt-1')}>
                {/* 가맹점이 한 곳이면 MerchantPicker가 그리지 않는다. */}
                <MerchantPicker value={draftMerchant} onChange={setDraftMerchant} />
                {sections.map((section) => (
                  <div key={section.key} className="flex flex-col gap-3">
                    <p className="text-sm font-medium text-muted-foreground" aria-hidden>
                      {section.label}
                    </p>
                    <ChipGroup
                      label={section.label}
                      options={[{ value: ALL, label: t('tx.filter.all') }, ...section.options]}
                      value={draft[section.key] ?? ALL}
                      onValueChange={(value) => setDraft((prev) => ({ ...prev, [section.key]: value }))}
                    />
                  </div>
                ))}
              </div>
              <SheetFooter className={cn(SHEET_FOOTER_CLASS, 'flex-row')}>
                <Button
                  variant="secondary"
                  size="lg"
                  className="flex-1"
                  onClick={() => {
                    setDraft(Object.fromEntries(sections.map((section) => [section.key, ALL])))
                    setDraftMerchant(undefined)
                  }}
                >
                  {t('tx.filter.reset')}
                </Button>
                <Button size="lg" className="flex-[2]" onClick={apply}>
                  {t('tx.filter.apply')}
                </Button>
              </SheetFooter>
            </BottomSheetContent>
          </Sheet>
        </div>
      </div>
      {summary && (
        <p className="px-1 text-sm text-muted-foreground">
          <span className="sr-only">{t('tx.filter.appliedLabel')}: </span>
          {summary}
        </p>
      )}
    </div>
  )
}
