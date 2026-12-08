import { useT } from '@/shared/i18n'
import { SkeletonText } from '@/shared/ui/skeleton'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'

import { STATE_NAMES, type HeaderState, type HeaderVariant } from '../menu-header'

/*
 * 링크·막대 클래스는 `features/menu/ui/menu-tab-header.tsx`의 사본이다(feature끼리 import하지 않는다).
 * 시안이 정해지면 이 파일은 지우고 본 머리만 고친다.
 */
const LINK_CLASS =
  'inline-flex min-h-11 min-w-0 items-center rounded-md px-2 text-base font-medium text-muted-foreground outline-none transition-colors hover:text-foreground active:bg-muted'

const SEPARATED_CLASS =
  "flex min-w-0 max-w-full before:mx-1.5 before:my-auto before:h-4 before:w-px before:shrink-0 before:bg-border before:content-['']"

/** "고객센터 | 설정". 시안이라 눌러도 아무것도 하지 않는다(둘 다 버튼). 바깥 자르기·막대 방식은 본 머리와 같다. */
function HeaderLinks() {
  const t = useT()
  return (
    <nav aria-label={t('menuTab.links')} className="-m-1 ml-auto max-w-[calc(100%+4px)] overflow-hidden p-1">
      <div className="-ml-[13px] flex flex-wrap">
        <span className={SEPARATED_CLASS}>
          <button type="button" className={LINK_CLASS}>
            {t('menuTab.customerCenter')}
          </button>
        </span>
        <span className={SEPARATED_CLASS}>
          <button type="button" className={LINK_CLASS}>
            {t('menu.settings')}
          </button>
        </span>
      </div>
    </nav>
  )
}

/** 이름 자리: 본 머리 `AccountName`과 같은 세 모양(자리표시 w-40 / 이름 / "-"). */
function NameSlot({ state }: { state: HeaderState }) {
  if (state === 'loading') return <SkeletonText size="2xl" className="w-40 max-w-full" />
  if (state === 'error') return <ValueUnavailable />
  return STATE_NAMES[state]
}

/** A(지금): 이름 줄 오른쪽에 링크. 이름 길이에 따라 링크가 같은 줄에 남거나 다음 줄로 내려간다. */
function HeaderA({ state }: { state: HeaderState }) {
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-1 px-gutter pt-6 pb-4">
      <h1 className="min-w-0 flex-auto px-1 text-2xl font-bold tracking-tight">
        <NameSlot state={state} />
      </h1>
      <HeaderLinks />
    </header>
  )
}

/**
 * B(제안): 링크를 맨 위 자기 줄 오른쪽에 두고(토스 전체 탭의 위쪽 동작 줄) 이름은 그 아래 전체 폭을 쓴다.
 * 링크 자리는 이름과 상관없이 늘 같고, 응답 뒤 바뀌는 것은 이름 자기 줄 수뿐이다.
 * 위 여백: 링크 줄은 누르는 높이 44 안에 글자가 가운데라 글자 위아래가 이미 10px 안팎 비어 있다. 그래서 바깥 위 여백은
 * A의 24 대신 8로 줄이고 링크 줄과 이름 사이에는 따로 간격을 두지 않는다(눈에 보이는 간격: 위 18, 링크 글자와 이름 글자 사이 16 안팎).
 * 그래도 링크 줄(44)만큼 A보다 높다: 배율 1.0에서 머리가 16 높고, 배율 2.0에서는 A가 응답 전부터 링크를 아래로 내려 B가 더 낮다.
 * DOM 순서도 보이는 순서와 같게 링크 → 이름이다(포커스·읽기 순서가 화면과 어긋나지 않게 `order`로 바꾸지 않는다).
 */
function HeaderB({ state }: { state: HeaderState }) {
  return (
    <header className="flex flex-col px-gutter pt-2 pb-4">
      <HeaderLinks />
      <h1 className="min-w-0 px-1 text-2xl font-bold tracking-tight">
        <NameSlot state={state} />
      </h1>
    </header>
  )
}

export function MenuHeaderVariant({ variant, state }: { variant: HeaderVariant; state: HeaderState }) {
  return variant === 'a' ? <HeaderA state={state} /> : <HeaderB state={state} />
}
