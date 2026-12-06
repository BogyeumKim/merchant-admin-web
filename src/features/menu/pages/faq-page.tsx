import { useId, useMemo, useState } from 'react'
import { ChevronDown, Headset, SearchX } from 'lucide-react'
import { useSearchParams } from 'react-router'

import { FAQ_CATEGORIES, useFaqsData, type FaqCategory, type FaqItem } from '@/entities/support'
import { useT, type MessageKey } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { Card, Section } from '@/shared/ui/card'
import { ChipGroup } from '@/shared/ui/chip-group'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { IconBadge } from '@/shared/ui/icon-badge'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { ListSkeleton } from '@/shared/ui/skeleton'
import { SearchField } from '@/shared/ui/search-field'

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

/**
 * 고객센터 전화번호: 실제 번호가 정해지지 않아 누가 봐도 예시인 값. 전화 걸기(tel:)는 WebView 처리 확인 전이라
 * 링크 없이 글자로만 보인다(docs/pending-decisions.md "고객센터 전화번호와 전화 걸기").
 */
const CUSTOMER_CENTER_PHONE = '1588-0000'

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
          <ListSkeleton icon={false} />
        ) : query.isError ? (
          <Card padding="none">
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          </Card>
        ) : filtered.length === 0 ? (
          <Card padding="none">
            <EmptyState
              icon={SearchX}
              // 검색어가 있으면 무엇으로 찾았는지 문장에 넣는다(조건 이름을 넣는 빈 상태 규칙).
              title={keyword.trim() === '' ? t('faq.empty') : t('faq.emptyQuery', { query: keyword.trim() })}
              description={t('faq.emptyHint')}
            />
          </Card>
        ) : (
          <Card padding="list">
            <ul className="[&>li+li]:border-t [&>li+li]:border-separator">
              {filtered.map((item) => (
                <li key={item.id}>
                  <FaqAccordionItem item={item} />
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Section title={t('support.center.question')}>
          <div className="flex items-center gap-4">
            <IconBadge icon={Headset} />
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="text-base font-medium">
                {t('support.center.title')}{' '}
                <span className="whitespace-nowrap tabular-nums">{CUSTOMER_CENTER_PHONE}</span>
              </p>
              <p className="text-sm text-muted-foreground">{t('support.center.hours')}</p>
              <p className="text-xs text-muted-foreground">{t('support.center.sampleNote')}</p>
            </div>
          </div>
        </Section>
      </PageContent>
    </Page>
  )
}

/**
 * 질문 → 답변 아코디언(WAI-ARIA Accordion 패턴): 제목(h3) 안의 버튼이 `aria-expanded`·`aria-controls`를 갖고,
 * 답변은 `role="region"`으로 질문에 이름을 붙인다. 닫힌 답변은 `hidden`이라 스크린리더·Tab 순서에서 빠진다.
 * 여러 개를 함께 펼칠 수 있다(비교하며 읽기 쉽게).
 */
function FaqAccordionItem({ item }: { item: FaqItem }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const buttonId = `${id}-question`
  const panelId = `${id}-answer`

  return (
    <>
      <h3>
        <button
          type="button"
          id={buttonId}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="flex min-h-14 w-full items-center gap-3 px-6 py-4 text-left text-base font-medium transition-colors outline-none hover:bg-muted/60 focus-visible:bg-muted active:bg-muted"
        >
          <span aria-hidden className="shrink-0 font-semibold text-action-text">
            Q
          </span>
          <span className="min-w-0 flex-1">{item.question}</span>
          <ChevronDown
            aria-hidden
            className={cn(
              'size-5 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none',
              open && 'rotate-180',
            )}
          />
        </button>
      </h3>
      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        hidden={!open}
        className="flex flex-col gap-2 px-6 pb-5 text-sm leading-relaxed break-words whitespace-pre-line text-muted-foreground"
      >
        {item.answer.map((paragraph, index) => (
          // 문단은 순서만 있고 id가 없다. 목록이 바뀌지 않으므로 인덱스 키로 충분하다.
          <p key={index}>{paragraph}</p>
        ))}
      </div>
    </>
  )
}
