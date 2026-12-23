import { useState, type ComponentProps, type RefObject } from 'react'
import { ChevronLeft24Regular } from '@fluentui/react-icons/headless/svg/chevron-left'
import { enUS, ko } from 'react-day-picker/locale'

import { useT } from '@/shared/i18n'
import { calendarDateToKey, dateKeyToCalendarDate, todayKey, type DateRange } from '@/shared/lib/date'
import { formatDate } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { SHEET_FOOTER_CLASS, SHEET_HEADER_CLASS, SHEET_TITLE_CLASS, SheetCloseButton } from '@/shared/ui/bottom-sheet'
import { Button } from '@/shared/ui/button'
import { Calendar, CalendarDayButton } from '@/shared/ui/calendar'
import { SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/shared/ui/sheet'
import { ToolIcon } from '@/shared/ui/tool-icon'

import { earliestFrom, latestTo } from '../model/use-list-conditions'

type PeriodStepProps = {
  /** 처음 보여 줄 범위(초안의 기간: 프리셋이면 그 날짜 범위). */
  initial: DateRange
  titleRef: RefObject<HTMLHeadingElement | null>
  /** 조건 화면으로 돌아간다(이 단계의 선택은 버린다). */
  onBack: () => void
  /** 고른 기간을 초안에 넣고 조건 화면으로 돌아간다. */
  onDone: (range: DateRange) => void
}

type PeriodEnd = 'from' | 'to'

/**
 * 고른 날(범위 양 끝)은 ink 채움 + card 글자. 원본의 선택색 `primary`는 브랜드 빨강이라(빨강은 주 버튼·링크 전용)
 * 사용처에서 바꾼다. 원본 `CalendarDayButton`은 고치지 않고 className만 더한다(뒤 클래스가 이긴다).
 */
const DAY_SELECTED_CLASS =
  'data-[range-end=true]:bg-ink data-[range-end=true]:text-card data-[range-start=true]:bg-ink data-[range-start=true]:text-card data-[selected-single=true]:bg-ink data-[selected-single=true]:text-card text-base'

function InkDayButton({ className, ...props }: ComponentProps<typeof CalendarDayButton>) {
  return <CalendarDayButton className={cn(DAY_SELECTED_CLASS, className)} {...props} />
}

/**
 * 필터 시트 안의 "기간 직접 설정" 단계(시트를 겹쳐 열지 않는다. 가맹점 단계와 같은 틀).
 * - 위 [시작일 | 종료일] 칸 중 지금 고르는 쪽을 테두리로 표시하고(aria-pressed), 칸을 누르면 그 끝을 다시 고른다.
 *   "끝 날을 골라 주세요" 같은 안내 문구 대신 이 표시가 순서를 알려 준다.
 * - 시작일을 고르면 종료일 차례로 넘어간다. 이전 종료일이 여전히 규칙 안이면 남기고, 아니면 비운다.
 * - 규칙은 목록 조건과 같다: 한 번에 최대 3개월(양 끝 포함), 오늘 뒤는 고를 수 없다(다음 달로도 넘어가지 않음).
 *   종료일 차례에는 시작일 기준 3개월 안만 누를 수 있고, 시작일보다 앞을 누르면 둘을 바꿔 잡는다.
 * - [이 기간으로 설정]은 종료일이 있을 때만 누를 수 있다. 뒤로는 이 단계의 선택을 버린다.
 * - 칸 크기: 본문 좌우 여백을 16으로 줄이고 칸을 (화면 폭 − 32) / 7, 최대 44px로 잡는다(344px 폭에서도 44 이상).
 *   여백은 px(`--spacing`)라 큰 글씨에서도 16이다(rem이면 344px·175%에서 칸이 41px로 준다).
 *   원본 `calendar.tsx`는 고치지 않고 CSS 변수(`--cell-size`)만 사용처에서 준다.
 */
export function PeriodStep({ initial, titleRef, onBack, onDone }: PeriodStepProps) {
  const t = useT()
  const locale = useLocale()
  const today = todayKey()
  const [from, setFrom] = useState(initial.from)
  const [to, setTo] = useState<string | null>(initial.to)
  const [active, setActive] = useState<PeriodEnd>('from')

  const pick = (day: string) => {
    if (active === 'from') {
      setFrom(day)
      if (to !== null && (to < day || to > latestTo(day, today))) setTo(null)
      setActive('to')
      return
    }
    if (day < from) {
      setTo(from)
      setFrom(day)
      return
    }
    setTo(day)
  }

  const todayDate = dateKeyToCalendarDate(today)
  const disabled = [
    { after: todayDate },
    ...(active === 'to'
      ? [{ before: dateKeyToCalendarDate(earliestFrom(from)) }, { after: dateKeyToCalendarDate(latestTo(from, today)) }]
      : []),
  ]

  return (
    <>
      <SheetHeader className={SHEET_HEADER_CLASS}>
        <Button
          variant="ghost"
          size="icon"
          className="-ml-3 shrink-0"
          aria-label={t('txList.scope.back')}
          onClick={onBack}
        >
          <ToolIcon icon={ChevronLeft24Regular} />
        </Button>
        <SheetTitle ref={titleRef} tabIndex={-1} className={SHEET_TITLE_CLASS}>
          {t('txList.period.stepTitle')}
        </SheetTitle>
        <SheetCloseButton />
        <SheetDescription className="sr-only">{t('txList.period.help')}</SheetDescription>
      </SheetHeader>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 pt-1 pb-6">
        {/* 날짜 칸은 숫자라 줄바꿈되지 않는다. 줄 폭이 17rem보다 좁으면(좁은 화면·큰 글씨) 위아래로 쌓는다. */}
        <div className="@container">
          <div className="grid grid-cols-1 gap-2 @min-[17rem]:grid-cols-2" aria-live="polite">
            {(['from', 'to'] as const).map((end) => {
              const value = end === 'from' ? from : to
              return (
                <button
                  key={end}
                  type="button"
                  aria-pressed={active === end}
                  onClick={() => setActive(end)}
                  className={cn(
                    'flex min-h-14 min-w-0 flex-col items-start justify-center gap-0.5 rounded-2xl border-2 px-4 py-2 text-left transition-colors outline-none',
                    active === end ? 'border-ink bg-card' : 'border-transparent bg-secondary',
                  )}
                >
                  <span className="text-xs text-muted-foreground">
                    {t(end === 'from' ? 'txList.period.from' : 'txList.period.to')}
                  </span>
                  <span
                    className={cn('text-base tabular-nums', value === null ? 'text-muted-foreground' : 'font-semibold')}
                  >
                    {value === null ? t('txList.period.notPicked') : formatDate(value, locale)}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* 날짜 칸 = 칸 폭의 1/7(최대 44): 창 폭(100vw)에서 시트 여백을 빼는 셈은 시트 폭·여백이 바뀌면 어긋나 칸 자기 폭(`cqi`)으로 잰다. */}
        <div className="@container">
          <Calendar
            mode="range"
            locale={locale === 'ko' ? ko : enUS}
            selected={{ from: dateKeyToCalendarDate(from), to: to === null ? undefined : dateKeyToCalendarDate(to) }}
            onSelect={(_, day) => pick(calendarDateToKey(day))}
            defaultMonth={dateKeyToCalendarDate(to ?? from)}
            endMonth={todayDate}
            disabled={disabled}
            showOutsideDays={false}
            components={{ DayButton: InkDayButton }}
            className="mx-auto bg-transparent p-0 [--cell-size:min(--spacing(11),calc(100cqi/7))]"
          />
        </div>
      </div>

      <SheetFooter className={SHEET_FOOTER_CLASS}>
        <Button size="lg" className="w-full" disabled={to === null} onClick={() => to !== null && onDone({ from, to })}>
          {t('txList.period.confirm')}
        </Button>
      </SheetFooter>
    </>
  )
}
