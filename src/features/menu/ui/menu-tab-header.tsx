import { Link } from 'react-router'

import { useMerchantScope } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { usePaneLink } from '@/shared/ui/list-detail'
import { Separator } from '@/shared/ui/separator'
import { Skeleton } from '@/shared/ui/skeleton'

/** 고객센터 안내(전화·운영 시간)가 있는 화면. 카탈로그 고객지원 묶음의 "자주 묻는 질문" 맨 아래에 있다. */
const CUSTOMER_CENTER_PATH = '/menu/faq'

const LINK_CLASS =
  'inline-flex min-h-11 items-center rounded-md px-2 text-base font-medium text-muted-foreground outline-none transition-colors hover:text-foreground active:bg-muted'

/**
 * 전체메뉴 탭 머리(토스 전체 탭): 왼쪽 계정 표시 이름(굵게) ……… 오른쪽 회색 글자 링크 "고객센터 | 설정".
 * 이름은 범위 데이터의 `displayName`(대표 상호나 사업자명, 1곳이면 그 상호) 하나다. 고른 범위와 상관없이 "누구의 계정인지"를 보인다.
 * 가맹점 수·건수는 쓰지 않는다(메뉴 화면 규칙). 이름이 길면 줄바꿈하고 링크는 자리가 모자라면 다음 줄 오른쪽으로 내려간다.
 */
export function MenuTabHeader({ onOpenSettings }: { onOpenSettings: () => void }) {
  const t = useT()
  const name = useAccountName()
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

/** 머리에 쓸 계정 이름. 아직 모르면 `undefined`(자리 표시). */
function useAccountName(): string | undefined {
  const t = useT()
  const { scope, error } = useMerchantScope()
  // 범위를 못 받았으면 이름 대신 탭 이름을 둔다(머리가 비지 않게. 실패 줄은 메뉴 목록 위에 있다).
  if (error) return t('tab.menu')
  return scope?.displayName
}
