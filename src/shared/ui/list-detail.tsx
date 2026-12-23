import { createContext, use, type MouseEvent, type ReactNode } from 'react'
import { useLocation, useNavigate, useOutlet, useResolvedPath, type To } from 'react-router'

import { useT } from '@/shared/i18n'
import { goBackAndWait, splitEntryOf, type SplitEntry } from '@/shared/lib/history'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { useIsExpandedLayout } from '@/shared/lib/use-expanded-layout'
import { documentTextIcon } from '@/shared/ui/color-icons'

import { EmptyState } from './empty-state'

/**
 * 지금 그리는 칸. 두 칸 모두 좁은 창에서도 둔다: 칸 안의 링크가 묶음 표시(`state.split`)를 붙여야
 * 좁은 창에서 쌓은 히스토리도 펼친 뒤 한 묶음(한 화면)으로 이어진다.
 */
type Pane =
  | {
      pane: 'list'
      /** 두 칸으로 그리는 중(넓은 창). */
      split: boolean
      /** 지금 주소가 묶음의 어느 항목인지(`location.state.split`). */
      entry: SplitEntry
      /** 목록 화면 경로(상세를 닫을 때 돌아갈 곳, 묶음 안 주소의 기준). */
      listPath: string
      /** 지금 주소의 쿼리(목록 조건). 상세로 가도 이어 붙여 두 칸의 목록 조건이 그대로 남게 한다. */
      search: string
      /** 상세 칸에 주소로 연 항목이 있다(두 칸일 때만). 없으면 기본 항목이나 안내를 보여 주는 중이다. */
      detailOpen: boolean
      /** 선택 표시할 행의 경로(두 칸일 때만): 열린 항목, 아니면 기본 항목. */
      selectedPath: string | null
    }
  | {
      pane: 'detail'
      split: boolean
      entry: SplitEntry
      listPath: string
      /** 항목 첫 화면 위에 칸 안에서 더 들어간 화면이다(예: 공지 목록 → 공지 상세). 칸 안 [뒤로]를 둔다. */
      nested: boolean
    }

const PaneContext = createContext<Pane | null>(null)

/** 두 칸 배치 안의 칸이면 `Page`는 `<main>` 대신 칸 틀(`div`)이 된다(랜드마크 `main`은 두 칸 전체 하나). */
export function useInSplitPane(): boolean {
  return use(PaneContext)?.split === true
}

/**
 * 화면 머리의 뒤로 버튼이 되감을 칸 수(`null`이면 버튼 없음).
 * - 목록 칸: 묶음이 쌓은 만큼 더 되감아 묶음 밖으로 나간다(`1 + depth`).
 * - 두 칸의 상세 칸: 항목 첫 화면에는 두지 않는다(목록이 옆에 보이므로. 앱 뒤로가기는 웹 히스토리로 상세를 닫는다).
 *   칸 안에서 더 들어간 화면이면 한 칸(칸 안에서 되돌아간다).
 * - 그 밖(좁은 창 상세 포함): 한 칸.
 */
export function usePaneBackSteps(): number | null {
  const pane = use(PaneContext)
  if (pane === null) return 1
  if (pane.pane === 'list') return 1 + pane.entry.depth
  if (!pane.split) return 1
  return pane.nested ? 1 : null
}

/**
 * 이 링크가 넓은 창 두 칸의 목록 칸에서 오른쪽 상세 칸을 바꾸는지. 그런 행은 [>]를 두지 않는다(Android 12L 설정·iPad 분할 목록:
 * 옆 칸에 바로 열리므로 "다음 화면으로 넘어감" 표시가 맞지 않다). 좁은 창·묶음 밖 주소·상세 칸 안 링크는 false.
 */
export function useOpensInDetailPane(to: string | undefined): boolean {
  const pane = use(PaneContext)
  return to !== undefined && pane?.pane === 'list' && pane.split && isInside(pane.listPath, to)
}

/** 주소가 이 묶음 안(목록 경로 아래)인지. 묶음 밖(다른 메뉴)으로 가는 링크는 보통 이동이다. */
const isInside = (listPath: string, to: string) => to.startsWith(`${listPath}/`)

/** 묶음 안 주소의 항목 첫 화면 경로: 목록 경로 바로 아래 한 조각(`/menu/notices/7` → `/menu/notices`). */
function itemRootOf(listPath: string, pathname: string): string {
  const [first = ''] = pathname.slice(listPath.length + 1).split('/')
  return `${listPath}/${first}`
}

const guardNavigation = (event: MouseEvent) => {
  if (!tryAcquireNavigation()) event.preventDefault()
}

type PaneLinkProps = {
  to: To
  replace?: boolean
  state?: { split: SplitEntry }
  'aria-current'?: 'page'
  onClick: (event: MouseEvent) => void
}

/**
 * 화면 이동 링크(`Link`)의 속성. 연타 잠금(`tryAcquireNavigation`)이 들어 있고, 목록·상세 묶음 안이면 칸이 이동 방법을 정한다.
 * 목록 칸:
 * - 처음 고르면(기본 항목을 보여 주는 중 포함) push, 상세가 열린 채 다른 항목을 고르면 replace(Material 목록·상세: 뒤로가기가
 *   본 항목을 하나씩 되밟지 않고 목록으로 돌아간다). 칸 안에서 더 들어가 있었으면(depth > 1) 항목 첫 화면까지 되감은 뒤 바꾼다.
 * - 기본 항목을 보여 주는 중에 그 행을 다시 누르면 주소를 그대로 둔다(같은 화면을 히스토리에 한 번 더 쌓지 않게).
 * - 지금 쿼리(목록 조건)를 상세 주소에 이어 붙이고, 선택된 행이면 `aria-current="page"`(행이 선택 모양을 그린다).
 * 상세 칸: 묶음 안 주소면 push + 묶음 표시(목록을 다시 그리지 않고 칸 안에서 넘어간다). 묶음 밖이면 보통 링크.
 */
export function usePaneLink(to: string): PaneLinkProps
export function usePaneLink(to: string | undefined): PaneLinkProps | undefined
export function usePaneLink(to: string | undefined): PaneLinkProps | undefined {
  const pane = use(PaneContext)
  const navigate = useNavigate()
  if (to === undefined) return undefined
  if (pane === null || !isInside(pane.listPath, to) || pane.pane === 'detail') {
    const state = pane?.pane === 'detail' && isInside(pane.listPath, to) ? pushState(pane.entry) : undefined
    return { to, state, onClick: guardNavigation }
  }

  const { entry, listPath, search, detailOpen, selectedPath } = pane
  const current = selectedPath === to ? ('page' as const) : undefined
  if (current && !detailOpen) {
    return {
      to: { pathname: listPath, search },
      replace: true,
      state: { split: entry },
      'aria-current': current,
      onClick: guardNavigation,
    }
  }
  if (!detailOpen) {
    return { to: { pathname: to, search }, state: pushState(entry), 'aria-current': current, onClick: guardNavigation }
  }
  const state = { split: { key: entry.key, depth: Math.min(entry.depth, 1) } }
  return {
    to: { pathname: to, search },
    replace: true,
    state,
    'aria-current': current,
    onClick: (event) => {
      guardNavigation(event)
      if (event.defaultPrevented || entry.depth <= 1) return
      event.preventDefault()
      void (async () => {
        await goBackAndWait((delta) => navigate(delta), entry.depth - 1)
        await navigate({ pathname: to, search }, { replace: true, state })
      })()
    },
  }
}

const pushState = (entry: SplitEntry) => ({ split: { key: entry.key, depth: entry.depth + 1 } })

/**
 * 코드로 하는 화면 이동(행 선택 콜백 등)에 칸 규칙을 붙인다. 상세 칸에서 묶음 안 주소로 가면 묶음 표시를 붙여 칸 안에서 넘어간다.
 * 연타 잠금은 부르는 쪽이 한다(`tryAcquireNavigation`).
 */
export function usePaneNavigate(): (to: string) => void {
  const pane = use(PaneContext)
  const navigate = useNavigate()
  return (to) => {
    const state = pane !== null && isInside(pane.listPath, to) ? pushState(pane.entry) : undefined
    void navigate(to, { state })
  }
}

/**
 * 목록 조건(쿼리)을 바꾸는 이동. 히스토리를 쌓지 않고(replace) 묶음 표시는 이어 받는다(목록을 다시 그리지 않게).
 * 두 칸에서 상세가 열려 있으면 상세를 닫고 목록 항목까지 되감은 뒤 바꾼다: 조건이 바뀐 목록에 그 항목이 없을 수 있고,
 * 상세 항목에 조건을 적으면 뒤로가기(상세 닫기)가 이전 조건의 목록을 다시 보여 준다.
 * 목록 칸 밖에서는 지금 주소의 쿼리만 바꾼다.
 */
export function useReplaceListSearch(): (search: string) => void {
  const pane = use(PaneContext)
  const navigate = useNavigate()
  const location = useLocation()

  return (search) => {
    if (pane?.pane !== 'list') {
      const state: unknown = location.state
      void navigate({ pathname: location.pathname, search }, { replace: true, state })
      return
    }
    const { entry, listPath, detailOpen } = pane
    const state = { split: { key: entry.key, depth: 0 } }
    if (!detailOpen) {
      void navigate({ pathname: location.pathname, search }, { replace: true, state: { split: entry } })
      return
    }
    void (async () => {
      if (entry.depth > 0) await goBackAndWait((delta) => navigate(delta), entry.depth)
      await navigate({ pathname: listPath, search }, { replace: true, state })
    })()
  }
}

type DefaultDetail = {
  /** 기본 항목의 주소. 목록에서 이 행을 선택 표시한다. 주소는 바꾸지 않는다(목록 주소 그대로). */
  path: string
  element: ReactNode
}

/**
 * 목록 → 상세 화면 묶음(canonical list-detail). 목록 화면(`children`)의 라우트 요소로 두고, 상세는 자식 라우트(`Outlet`)다.
 * 주소는 그대로다: 목록 `/…/history`, 상세 `/…/history/:id`. 상세 칸 안에서 더 들어가는 주소(`/menu/notices/:id`)도
 * 같은 묶음의 자식 라우트면 칸 안에서 열린다.
 * - 좁은 창(840px 미만, `useIsExpandedLayout`): 지금과 같다. 상세 주소면 상세 화면만, 아니면 목록 화면만 그린다.
 * - 넓은 창: 왼쪽 목록(창 스크롤) + 오른쪽 상세 칸(화면 높이에 붙어 따로 스크롤).
 *   고른 항목이 없으면 `defaultDetail`(설정형 목록: Android 12L 설정처럼 첫 항목), 없으면 안내.
 *   상세를 바꿔도 목록은 그대로 있다(스크롤·필터·무한 목록 유지). 상세 칸만 짧게 나타난다.
 * 폭 상한은 64rem(`CardGrid`가 있는 탭 루트와 같은 틀): 탭 루트 큰 제목과 목록 칸 왼쪽 끝이 같다.
 * 칸 폭은 Material 3 목록·상세 기준: 목록 칸은 고정 폭(360~412dp 사이), 상세 칸이 나머지를 갖는다.
 * 목록 칸 = 글자 폭 22rem(352px) + 좌우 여백(`--gutter` 둘, 넓은 창은 24씩 = 400px): 글자 칸은 rem, 여백은 px라 둘을 더한다.
 * 여백이 16 → 24로 넓어져도 행 글자 칸(352px)은 그대로라 "08:30 · 샘플카드 B · *7298 · 6개월" 같은 보조 줄이 새로 꺾이지 않는다.
 * 비율로 나누면 창이 좁을수록 목록이 줄어 가맹점명·금액이 잘린다. 넓은 창 기준(840px)에서도 상세 칸이
 * 440px 남아 폰 한 화면보다 넓다. 큰 글씨에서도 두 칸은 그대로이고, 칸 안에서 줄바꿈·카드 내려가기로 대응한다.
 * 목록 칸은 창의 절반을 넘지 않는다(`min(…, 50%)`): 큰 글씨(200%)에서 22rem = 704px이 되면 900px 창의 상세 칸이
 * 100px 안팎으로 줄어 글자가 넘쳤다. 절반으로 묶으면 두 칸이 같은 폭을 나눠 갖는다(100% 글씨에서는 늘 400px).
 */
export function ListDetailLayout({ children, defaultDetail }: { children: ReactNode; defaultDetail?: DefaultDetail }) {
  const t = useT()
  const expanded = useIsExpandedLayout()
  const detail = useOutlet()
  const location = useLocation()
  const listPath = useResolvedPath('.').pathname
  const entry = splitEntryOf(location)
  const detailOpen = expanded && detail !== null
  const selectedPath = !expanded
    ? null
    : detail !== null
      ? itemRootOf(listPath, location.pathname)
      : (defaultDetail?.path ?? null)

  const list = (
    <PaneContext
      value={{ pane: 'list', split: expanded, entry, listPath, search: location.search, detailOpen, selectedPath }}
    >
      {children}
    </PaneContext>
  )
  const detailPane: Pane = {
    pane: 'detail',
    split: expanded,
    entry,
    listPath,
    nested: detail !== null && location.pathname !== itemRootOf(listPath, location.pathname),
  }

  // 두 배치가 같은 요소를 같은 자리에 둔다(속성만 다르다): 접기·펼치기 때 새로 만들어지면 열린 시트와 넣던 값이 사라진다.
  return (
    <div
      role={expanded ? 'main' : undefined}
      className={
        expanded
          ? 'mx-auto grid w-full max-w-5xl grid-cols-[min(calc(22rem+2*var(--gutter)),50%)_minmax(0,1fr)] items-start'
          : undefined
      }
    >
      {(expanded || detail === null) && <div className="min-w-0">{list}</div>}
      {/* 주소마다 칸을 새로 그려 상세 스크롤을 맨 위에서 시작한다. */}
      {/* `data-open`: 주소로 연 항목이 있다. 이동 뒤 포커스가 이 칸 제목으로 간다(`useScreenFocus`). */}
      {expanded ? (
        <section
          key={location.pathname}
          data-slot="detail-pane"
          data-open={detail !== null || undefined}
          aria-label={t('listDetail.detailPane')}
          className="sticky top-0 h-dvh min-w-0 animate-pane-enter overflow-y-auto overscroll-contain border-l border-border"
        >
          <PaneContext value={detailPane}>{detail ?? defaultDetail?.element ?? <DetailPlaceholder />}</PaneContext>
        </section>
      ) : (
        detail !== null && (
          <section key={location.pathname}>
            <PaneContext value={detailPane}>{detail}</PaneContext>
          </section>
        )
      )}
    </div>
  )
}

/** 아직 고른 항목이 없을 때: 조용한 안내 하나(버튼 없음). 칸 높이만큼 가운데에 둔다. */
function DetailPlaceholder() {
  const t = useT()
  return (
    <div className="flex h-full items-center justify-center">
      <EmptyState
        icon={documentTextIcon}
        title={t('listDetail.placeholderTitle')}
        description={t('listDetail.placeholderBody')}
      />
    </div>
  )
}
