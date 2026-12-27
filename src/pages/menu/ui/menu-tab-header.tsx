import { Link } from 'react-router'

import { useCustomerCenterData } from '@/entities/support'
import { useT } from '@/shared/i18n'
import { usePaneLink } from '@/shared/ui/list-detail'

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
 * 전체메뉴 탭 머리: 맨 위 자기 줄 오른쪽에 회색 글자 링크 "고객센터 | 설정", 그 아래 큰 제목(다른 탭 루트와 같은 크기).
 * 누구의 계정인지는 바로 아래 가맹점 카드(`MerchantCard`)가 보인다.
 * 링크 묶음이 칸보다 넓으면(넓은 창 왼쪽 칸·큰 글씨·영어) 링크끼리 줄을 바꾸고, 그래도 넓은 링크는 글자를 꺾는다.
 */
export function MenuTabHeader({ onOpenSettings }: { onOpenSettings: () => void }) {
  const t = useT()
  const customerCenter = usePaneLink(CUSTOMER_CENTER_PATH)
  const { data: contact } = useCustomerCenterData()

  return (
    <header className="flex flex-col px-gutter pt-2 pb-4">
      <nav aria-label={t('menuTab.links')} className="-m-1 ml-auto max-w-[calc(100%+4px)] overflow-hidden p-1">
        <div className="-ml-[13px] flex flex-wrap">
          {/* 번호가 없으면 FAQ 아래 고객센터 묶음도 없다. */}
          {contact?.phone && (
            <span className={SEPARATED_CLASS}>
              <Link className={LINK_CLASS} {...customerCenter}>
                {t('menuTab.customerCenter')}
              </Link>
            </span>
          )}
          <span className={SEPARATED_CLASS}>
            <button type="button" className={LINK_CLASS} onClick={onOpenSettings}>
              {t('menu.settings')}
            </button>
          </span>
        </div>
      </nav>
      <h1 tabIndex={-1} className="min-w-0 px-1 text-3xl font-bold tracking-tight outline-none">
        {t('tab.menu')}
      </h1>
    </header>
  )
}
