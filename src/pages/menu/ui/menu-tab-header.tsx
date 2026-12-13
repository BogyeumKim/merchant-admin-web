import { Link } from 'react-router'

import { useMerchantScope } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { usePaneLink } from '@/shared/ui/list-detail'
import { SkeletonText } from '@/shared/ui/skeleton'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'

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
 * 전체메뉴 탭 머리(토스 전체 탭): 맨 위 자기 줄 오른쪽에 회색 글자 링크 "고객센터 | 설정", 그 아래 계정 표시 이름(굵게).
 * 이름은 범위 데이터의 `displayName`(대표 상호나 사업자명, 1곳이면 그 상호) 하나다. 고른 범위와 상관없이 "누구의 계정인지"를 보인다.
 * 가맹점 수·건수는 쓰지 않는다(메뉴 화면 규칙).
 * 머리는 범위 응답 전에도 실제 그대로 그리고 이름 자리만 바꾼다(응답 전 글자 줄 자리표시, 실패 "-"). 링크는 응답과 상관없다.
 *
 * 배치(폰·넓은 창 왼쪽 칸·큰 글씨·영어 모두 같고 폭·배율 문턱이 없다):
 * 1. 링크 줄을 이름 위 자기 줄에 둔다. 링크 자리가 이름 길이와 상관없어 응답·실패 뒤 바뀌는 것은 이름 자기 줄 수뿐이다
 *    (이름 줄 오른쪽에 두면 이름 길이에 따라 링크가 같은 줄에 남거나 다음 줄로 내려가 아래 내용이 한 줄 넘게 움직였다).
 * 2. 이름은 그 아래 전체 폭을 쓰고 줄이지 않는다(말줄임 없음). 줄보다 길면 보통 글처럼 다음 줄로 꺾는다.
 * 3. 링크 묶음이 칸보다 넓으면(넓은 창 왼쪽 칸·큰 글씨·영어) 링크끼리 줄을 바꾸고, 그래도 넓은 링크는 글자를 꺾는다.
 *    링크와 누르는 영역은 늘 자기 칸 안에 있다(`max-w-full`, 칸 밖으로 넘치지 않음).
 * 위 여백: 링크는 누르는 높이 44 안에 글자가 가운데라 글자 위아래가 이미 10px 안팎 비어 있어 바깥 위 여백은 8로 두고
 * 링크 줄과 이름 사이에 따로 간격을 두지 않는다(눈에 보이는 간격: 위 18, 링크 글자와 이름 글자 사이 16 안팎).
 * DOM 순서도 보이는 순서와 같게 링크 → 이름이다(포커스·읽기 순서가 화면과 어긋나지 않게 `order`로 바꾸지 않는다).
 */
export function MenuTabHeader({ onOpenSettings }: { onOpenSettings: () => void }) {
  const t = useT()
  const customerCenter = usePaneLink(CUSTOMER_CENTER_PATH)

  return (
    <header className="flex flex-col px-gutter pt-2 pb-4">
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
      <h1 tabIndex={-1} className="min-w-0 px-1 text-2xl font-bold tracking-tight outline-none">
        <AccountName />
      </h1>
    </header>
  )
}

/**
 * 머리 이름 자리: 계정 표시 이름. 응답 전은 이름 한 줄 자리표시(머리 높이 = 이름 한 줄일 때), 못 받았으면 "-"(값 자리 규칙).
 * 탭 루트에는 실패 줄을 두지 않는다(메뉴 목록은 카탈로그 그대로, `TabMenuList`). 다시 불러오기는 메뉴에서 연 화면
 * (`FeatureGate`·가맹점 범위 화면)의 "불러오지 못했어요 ↻"가 맡고, 같은 쿼리라 거기서 받으면 이 이름도 채워진다.
 */
function AccountName() {
  const { scope, error } = useMerchantScope()
  if (scope) return scope.displayName
  if (error) return <ValueUnavailable />
  return <SkeletonText size="2xl" className="w-40 max-w-full" />
}
