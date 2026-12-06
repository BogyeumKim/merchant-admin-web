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
 * 가맹점 수·건수는 쓰지 않는다(메뉴 화면 규칙).
 * 좁은 칸(넓은 창 두 칸의 왼쪽 등)에서도 이름과 링크를 한 줄에 둔다: 이름을 먼저 말줄임하고(전체 이름은 `title`,
 * 스크린리더는 잘리지 않은 글자를 그대로 읽는다) 링크는 줄이지 않는다. 이름 자리가 7rem보다 좁아지면 그때만 링크가
 * 다음 줄 오른쪽으로 내려간다(rem이라 큰 글씨에서는 일찍 두 줄이 된다). 큰 글씨에서는 말줄임 대신 이름을 어절 단위로 꺾는다
 * (긴 이름이 몇 글자만 남지 않게).
 */
export function MenuTabHeader({ onOpenSettings }: { onOpenSettings: () => void }) {
  const t = useT()
  const name = useAccountName()
  const customerCenter = usePaneLink(CUSTOMER_CENTER_PATH)

  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-1 px-gutter pt-6 pb-4">
      {name === undefined ? (
        <div role="status" className="min-w-0 flex-[1_1_7rem] px-1">
          <span className="sr-only">{t('common.loading')}</span>
          <Skeleton className="h-8 w-40" />
        </div>
      ) : (
        <h1
          title={name}
          className="min-w-0 flex-[1_1_7rem] truncate px-1 text-2xl font-bold tracking-tight large-text:break-keep large-text:whitespace-normal"
        >
          {name}
        </h1>
      )}
      <nav aria-label={t('menuTab.links')} className="ml-auto flex shrink-0 items-center">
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
