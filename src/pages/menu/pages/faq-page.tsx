import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'

import { FAQ_CATEGORIES, useFaqsData, type FaqCategory, type FaqItem } from '@/entities/support'
import { useT, type MessageKey } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/shared/ui/accordion'
import { Card } from '@/shared/ui/card'
import { ChipGroup } from '@/shared/ui/chip-group'
import { magnifyingGlassIcon } from '@/shared/ui/color-icons'
import { EmptyState } from '@/shared/ui/empty-state'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { ListSkeleton } from '@/shared/ui/skeleton'
import { SearchField } from '@/shared/ui/search-field'
import { ValueUnavailableRows } from '@/shared/ui/value-unavailable'

import { CustomerCenterSection } from '../ui/customer-center'

type CategoryFilter = 'all' | FaqCategory

const CATEGORY_LABEL: Record<CategoryFilter, MessageKey> = {
  all: 'faq.category.all',
  payment: 'faq.category.payment',
  settlement: 'faq.category.settlement',
  cashReceipt: 'faq.category.cashReceipt',
  account: 'faq.category.account',
  app: 'faq.category.app',
}

const isCategory = (value: string | null): value is FaqCategory => FAQ_CATEGORIES.some((category) => category === value)

/** 검색은 띄어쓰기·대소문자를 무시하고 질문과 답변에서 찾는다. */
const normalize = (text: string) => text.replace(/\s+/g, '').toLowerCase()

/**
 * `/menu/faq`: 검색(클라이언트 필터) + 분류 칩 + 아코디언 + 맨 아래 고객센터 안내.
 * 검색어·분류는 URL(`?q=`, `?category=`)에 둬서 뒤로 돌아와도 유지된다.
 */
export function FaqPage() {
  const t = useT()
  const query = useFaqsData()
  const [searchParams, setSearchParams] = useSearchParams()
  const rawCategory = searchParams.get('category')
  const category: CategoryFilter = isCategory(rawCategory) ? rawCategory : 'all'
  const keyword = searchParams.get('q') ?? ''

  const updateParam = (key: 'q' | 'category', value: string) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (value === '' || (key === 'category' && value === 'all')) next.delete(key)
        else next.set(key, value)
        return next
      },
      // 글자마다 히스토리가 쌓이면 뒤로가기가 검색어를 한 글자씩 지운다.
      { replace: true },
    )
  }

  const items = query.data?.items
  const filtered = useMemo(() => {
    if (!items) return []
    const needle = normalize(keyword)
    return items.filter(
      (item) =>
        (category === 'all' || item.category === category) &&
        (needle === '' || normalize(`${item.question}${item.answer.join('')}`).includes(needle)),
    )
  }, [items, category, keyword])

  // 펼친 질문. 검색·분류로 목록에서 빠진 질문은 닫는다(다시 보여도 닫힌 채로: 질문마다 상태를 들던 때와 같다).
  const [openIds, setOpenIds] = useState<string[]>([])
  const visibleOpenIds = openIds.filter((id) => filtered.some((item) => item.id === id))
  if (visibleOpenIds.length !== openIds.length) setOpenIds(visibleOpenIds)

  return (
    <Page>
      <PageHeader title={t('menu.faq')} backTo="/menu" />
      <PageContent>
        <div role="search" className="flex flex-col gap-4">
          {/* 전체메뉴 탭 검색과 같은 칸(흰 알약 + 돋보기 + 지우기). */}
          <SearchField
            label={t('faq.searchLabel')}
            placeholder={t('faq.searchPlaceholder')}
            clearLabel={t('menuSearch.clear')}
            value={keyword}
            onValueChange={(value) => updateParam('q', value)}
          />
          <ChipGroup
            label={t('faq.categoryLabel')}
            options={(['all', ...FAQ_CATEGORIES] as const).map((value) => ({ value, label: t(CATEGORY_LABEL[value]) }))}
            value={category}
            onValueChange={(value) => updateParam('category', value)}
          />
        </div>

        {query.isPending ? (
          <ListSkeleton icon={false} description={false} value={false} />
        ) : query.isError ? (
          // 못 불러와도 목록 자리는 그대로: 위 상태 줄 + 줄 모양에 "-"(오류 화면으로 바꾸지 않는다).
          <>
            <RefreshStatus
              className="-mb-2 px-1"
              updatedAt={query.dataUpdatedAt}
              refreshing={query.isFetching}
              failed={query.error}
              onRefresh={() => void query.refetch()}
            />
            <ValueUnavailableRows />
          </>
        ) : filtered.length === 0 ? (
          <Card padding="none">
            <EmptyState
              icon={magnifyingGlassIcon}
              // 검색어가 있으면 무엇으로 찾았는지 문장에 넣는다(조건 이름을 넣는 빈 상태 규칙).
              title={keyword.trim() === '' ? t('faq.empty') : t('faq.emptyQuery', { query: keyword.trim() })}
              description={t('faq.emptyHint')}
            />
          </Card>
        ) : (
          <Card padding="list">
            {/* 여러 개를 함께 펼칠 수 있다(비교하며 읽기 쉽게). */}
            {/* 질문 사이 선은 다른 카드 목록(`RowList inset="none"`)과 같이 좌우 24 안쪽에서 그린다(카드 끝까지 닿지 않게). */}
            <Accordion
              type="multiple"
              value={openIds}
              onValueChange={setOpenIds}
              asChild
              className="[&>li]:relative [&>li+li]:before:absolute [&>li+li]:before:inset-x-6 [&>li+li]:before:top-0 [&>li+li]:before:h-px [&>li+li]:before:bg-separator"
            >
              <ul>
                {filtered.map((item) => (
                  <FaqAccordionItem key={item.id} item={item} />
                ))}
              </ul>
            </Accordion>
          </Card>
        )}

        <CustomerCenterSection />
      </PageContent>
    </Page>
  )
}

/**
 * 질문 한 줄(shadcn Accordion, Radix: 제목 h3 안 버튼의 `aria-expanded`·`aria-controls`, 답변 `role="region"`, 위아래 화살표·Home·End로
 * 질문 사이 이동). 닫힌 답변은 그리지 않아 스크린리더·Tab 순서에서 빠진다. 받은 원본(accordion.tsx)은 고치지 않고 여기 className으로 덮는다.
 * 배치는 [Q] 질문 [∨] 한 줄이다. 줄이 좁아지면(큰 글씨: 줄 폭에서 여백·간격·∨ 자리 96px을 빼고 Q와 질문 칸이 10rem 미만, `row-narrow`와 같은 셈) Q와 ∨를 위 줄 양 끝으로 올리고 질문은 아래 줄
 * 전체 폭을 쓴다(그대로 두면 질문이 한 글자씩 꺾이고 "?"만 혼자 남는다). Q는 무채색 굵은 글자(빨강은 주 버튼·링크 전용).
 * ∨는 원본 아이콘을 도구 아이콘 규격(24, 무채색)으로 키운다. 답변 높이는 원본이 연 순간 잰 값으로 고정하므로 `h-auto`로 풀어
 * 연 채로 글씨·창 폭이 바뀌어도 잘리지 않게 한다. 움직임 줄이기에서는 여닫힘 애니메이션을 끈다(`index.css`).
 */
const TRIGGER_CLASS = cn(
  'grid min-h-14 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-none border-0 px-6 py-4 text-base font-medium transition-colors hover:bg-muted/60 hover:no-underline focus-visible:bg-muted active:bg-muted',
  '**:data-[slot=accordion-trigger-icon]:col-start-3 **:data-[slot=accordion-trigger-icon]:row-start-1 **:data-[slot=accordion-trigger-icon]:size-6 **:data-[slot=accordion-trigger-icon]:justify-self-end',
)

function FaqAccordionItem({ item }: { item: FaqItem }) {
  return (
    <AccordionItem value={item.id} asChild className="@container not-last:border-b-0">
      <li>
        <AccordionTrigger className={TRIGGER_CLASS}>
          {/* 질문이 두 줄이면 Q는 첫 줄에 맞춘다(가운데 두면 두 줄 사이에 떠 질문 머리와 어긋난다). ∨는 줄 가운데 그대로. */}
          <span aria-hidden className="self-start font-bold text-foreground">
            Q
          </span>
          <span className="@max-[calc(10rem+96px)]:col-span-full @max-[calc(10rem+96px)]:row-start-2">
            {item.question}
          </span>
        </AccordionTrigger>
        <AccordionContent className="flex h-auto flex-col gap-2 px-6 pt-0 pb-5 text-sm leading-relaxed break-words whitespace-pre-line text-muted-foreground [&_p:not(:last-child)]:mb-0">
          {item.answer.map((paragraph, index) => (
            // 문단은 순서만 있고 id가 없다. 목록이 바뀌지 않으므로 인덱스 키로 충분하다.
            <p key={index}>{paragraph}</p>
          ))}
        </AccordionContent>
      </li>
    </AccordionItem>
  )
}
