import { Link } from 'react-router'

import { useMerchantScope } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { usePaneLink } from '@/shared/ui/list-detail'
import { SkeletonText } from '@/shared/ui/skeleton'

/** 고객센터 안내(전화·운영 시간)가 있는 화면. 카탈로그 고객지원 묶음의 "자주 묻는 질문" 맨 아래에 있다. */
const CUSTOMER_CENTER_PATH = '/menu/faq'

/**
 * 머리 링크(회색 글자). 자리가 모자라 링크 묶음이 여러 줄이 되면 링크 글자도 칸 안에서 꺾는다(`min-w-0`):
 * 넓은 창 왼쪽 칸·큰 글씨·영어에서 링크가 칸 밖(오른쪽 칸)으로 넘어가 겹치고 오른쪽 칸 항목 대신 눌리던 것을 막는다.
 */
const LINK_CLASS =
  'inline-flex min-h-11 min-w-0 items-center rounded-md px-2 text-base font-medium text-muted-foreground outline-none transition-colors hover:text-foreground active:bg-muted'

/**
 * 링크 사이 세로 막대(`|`). `MetaLine`의 가운뎃점과 같은 방식으로 각 링크 앞 칸(`::before`, 폭 13 = 여백 6 + 선 1 + 여백 6)에
 * 그리고, 안쪽 줄을 그 폭만큼 왼쪽으로 당긴 뒤 바깥(`nav`)에서 잘라 줄 맨 앞 막대가 보이지 않게 한다(링크가 두 줄로 쌓여도
 * "| 설정"으로 시작하는 줄이 없다). 바깥은 사방 4px 안쪽 여백(`p-1`, 바깥 여백 `-m-1`로 자리는 그대로, 왼쪽은 `ml-auto`가 오른쪽으로 민다)을 둬
 * 포커스 링(2px + 간격 2px)은 잘리지 않고, 막대(왼쪽 끝에서 6~7px 안)만 잘린다.
 */
const SEPARATED_CLASS =
  "flex min-w-0 max-w-full before:mx-1.5 before:my-auto before:h-4 before:w-px before:shrink-0 before:bg-border before:content-['']"

/**
 * 전체메뉴 탭 머리(토스 전체 탭): 왼쪽 계정 표시 이름(굵게) ……… 오른쪽 회색 글자 링크 "고객센터 | 설정".
 * 이름은 범위 데이터의 `displayName`(대표 상호나 사업자명, 1곳이면 그 상호) 하나다. 고른 범위와 상관없이 "누구의 계정인지"를 보인다.
 * 가맹점 수·건수는 쓰지 않는다(메뉴 화면 규칙).
 *
 * 배치는 기본 흐름 하나다(폰·넓은 창 왼쪽 칸·큰 글씨·영어 모두 같고 폭·배율 문턱이 없다):
 * 1. 이름은 자기 글자 폭을 다 쓰고 줄이지 않는다(말줄임 없음). 줄보다 길면 보통 글처럼 다음 줄로 꺾는다.
 * 2. 이름과 링크가 한 줄에 다 들어가지 않으면 링크 묶음이 `flex-wrap`으로 다음 줄 오른쪽(`ml-auto`)으로 내려간다.
 * 3. 링크 묶음이 칸보다 넓으면(넓은 창 왼쪽 칸·큰 글씨·영어) 링크끼리도 줄을 바꾸고, 그래도 넓은 링크는 글자를 꺾는다.
 *    링크와 누르는 영역은 늘 자기 칸 안에 있다(`max-w-full`, 칸 밖으로 넘치지 않음).
 */
export function MenuTabHeader({ onOpenSettings }: { onOpenSettings: () => void }) {
  const t = useT()
  const name = useAccountName()
  const customerCenter = usePaneLink(CUSTOMER_CENTER_PATH)

  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-1 px-gutter pt-6 pb-4">
      <h1 className="min-w-0 flex-auto px-1 text-2xl font-bold tracking-tight">{name}</h1>
      <nav aria-label={t('menuTab.links')} className="-m-1 ml-auto max-w-[calc(100%+4px)] overflow-hidden p-1">
        <div className="-ml-[13px] flex flex-wrap">
          <span className={SEPARATED_CLASS}>
            <Link className={LINK_CLASS} {...customerCenter}>
              {t('menuTab.customerCenter')}
            </Link>
          </span>
          <span className={SEPARATED_CLASS}>
            <button type="button" className={LINK_CLASS} onClick={onOpenSettings}>
              {t('menu.settings')}
            </button>
          </span>
        </div>
      </nav>
    </header>
  )
}

/**
 * 머리 첫 로딩(범위 응답 전). 이름 길이를 모르므로 머리 높이(이름이 몇 줄인지, 링크가 다음 줄로 내려가는지)를 미리 맞출 수 없다.
 * 그래서 탭 화면(`MenuPage`)은 응답 전에 머리·검색·목록을 통째로 이 자리표시 + 목록 스켈레톤으로 두고, 응답이 오면 함께 바꾼다.
 * 높이는 이름 한 줄과 링크 줄(최소 44)이 한 줄에 있을 때와 같다.
 */
export function MenuTabHeaderSkeleton() {
  return (
    <div aria-hidden className="px-gutter pt-6 pb-4">
      <div className="flex min-h-11 items-center px-1">
        <SkeletonText size="2xl" className="w-40 max-w-full" />
      </div>
    </div>
  )
}

/** 머리에 쓸 계정 이름. 범위를 못 받았으면 이름 대신 탭 이름을 둔다(머리가 비지 않게. 실패 줄은 메뉴 목록 위에 있다). */
function useAccountName(): string {
  const t = useT()
  const { scope } = useMerchantScope()
  return scope?.displayName ?? t('tab.menu')
}
