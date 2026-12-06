import { Link } from 'react-router'

import {
  merchantDisplayName,
  merchantSearchFilters,
  useMerchantScope,
  useMerchantSearchData,
} from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { usePaneLink } from '@/shared/ui/list-detail'
import { Separator } from '@/shared/ui/separator'
import { Skeleton } from '@/shared/ui/skeleton'

/** 고객센터 안내(전화·운영 시간)가 있는 화면. 카탈로그 고객지원 묶음의 "자주 묻는 질문" 맨 아래에 있다. */
const CUSTOMER_CENTER_PATH = '/menu/faq'

const LINK_CLASS =
  'inline-flex min-h-11 items-center rounded-md px-2 text-base font-medium text-muted-foreground outline-none transition-colors hover:text-foreground active:bg-muted'

/**
 * 전체메뉴 탭 머리(토스 전체 탭): 왼쪽 지금 범위의 이름(굵게) ……… 오른쪽 회색 글자 링크 "고객센터 | 설정".
 * 이름은 범위 표시 규칙과 같다: 여러 곳이면 고른 범위 이름, 고르지 않았으면 "전체 가맹점", 1곳이면 그 가맹점 상호.
 * 가맹점 수·건수는 쓰지 않는다(메뉴 화면 규칙). 이름이 길면 줄바꿈하고 링크는 자리가 모자라면 다음 줄 오른쪽으로 내려간다.
 */
export function MenuTabHeader({ onOpenSettings }: { onOpenSettings: () => void }) {
  const t = useT()
  const name = useScopeName()
  const customerCenter = usePaneLink(CUSTOMER_CENTER_PATH)

  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-1 px-gutter pt-6 pb-4">
      {name === undefined ? (
        <div role="status" className="min-w-0 flex-[1_1_10rem] px-1">
          <span className="sr-only">{t('common.loading')}</span>
          <Skeleton className="h-8 w-40" />
        </div>
      ) : (
        <h1 className="min-w-0 flex-[1_1_10rem] px-1 text-2xl font-bold tracking-tight break-keep">{name}</h1>
      )}
      <nav aria-label={t('menuTab.links')} className="ml-auto flex items-center">
        <Link className={LINK_CLASS} {...customerCenter}>
          {t('menuTab.customerCenter')}
        </Link>
        <Separator orientation="vertical" className="mx-1 data-vertical:h-4 data-vertical:self-center" />
        <button type="button" className={LINK_CLASS} onClick={onOpenSettings}>
          {t('menu.settings')}
        </button>
      </nav>
    </header>
  )
}

/** 머리에 쓸 범위 이름. 아직 모르면 `undefined`(자리 표시). */
function useScopeName(): string | undefined {
  const t = useT()
  const { scope, error } = useMerchantScope()
  // 1곳 범위는 범위 데이터에 상호가 없어 가맹점 목록 첫 페이지에서 찾는다(가맹점 정보 화면과 같은 쿼리라 캐시를 함께 쓴다).
  const only = useMerchantSearchData(merchantSearchFilters(undefined), { enabled: scope?.selectable === false })
  const first = only.data?.pages[0]?.items[0]

  if (scope?.selectable) return scope.selected?.name ?? t('txList.scope.all')
  if (first) return merchantDisplayName(first)
  // 범위·목록을 못 받았거나 비었으면 이름 대신 탭 이름을 둔다(머리가 비지 않게. 오류 안내는 목록이 한다).
  if (error || only.isError || only.isSuccess) return t('tab.menu')
  return undefined
}
