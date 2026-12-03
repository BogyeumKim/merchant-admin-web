import { createContext, use, type ReactNode } from 'react'
import { PanelLeft } from 'lucide-react'
import { useLocation, useNavigate, useOutlet, useResolvedPath } from 'react-router'

import { useT } from '@/shared/i18n'
import { goBackAndWait, splitEntryOf, type SplitEntry } from '@/shared/lib/history'
import { useIsExpandedLayout } from '@/shared/lib/use-expanded-layout'

import { EmptyState } from './empty-state'

/**
 * 지금 그리는 칸. 목록 칸은 좁은 창에서도 둔다(고른 항목 링크가 묶음 표시를 붙여야 접기·펼치기 뒤에도 맞게 돌아간다).
 * 상세 칸은 넓은 창 두 칸 배치에서만 있다.
 */
type Pane =
  | {
      pane: 'list'
      /** 두 칸으로 그리는 중(넓은 창). */
      split: boolean
      /** 지금 주소가 묶음의 어느 항목인지(`location.state.split`). */
      entry: SplitEntry
      /** 상세 칸에 연 항목의 경로(두 칸이고 상세가 열렸을 때만). 목록 행의 선택 표시에 쓴다. */
      selectedPath: string | null
      /** 지금 주소의 쿼리(목록 조건). 상세로 가도 이어 붙여 두 칸의 목록 조건이 그대로 남게 한다. */
      search: string
      /** 목록 화면 경로(상세를 닫을 때 돌아갈 곳). */
      listPath: string
    }
  | { pane: 'detail' }

const PaneContext = createContext<Pane | null>(null)

const DETAIL_PANE: Pane = { pane: 'detail' }

/** 두 칸 배치 안의 칸이면 `Page`는 `<main>` 대신 칸 틀(`div`)이 된다(랜드마크 `main`은 두 칸 전체 하나). */
export function useInSplitPane(): boolean {
  const pane = use(PaneContext)
  return pane !== null && (pane.pane === 'detail' || pane.split)
}

/**
 * 화면 머리의 뒤로 버튼. 목록 칸은 묶음이 쌓은 만큼 더 되감아 묶음 밖으로 나가고(`1 + depth`), 두 칸의 상세 칸은
 * 뒤로 버튼을 두지 않는다(목록이 옆에 보이므로. 앱 뒤로가기는 웹 히스토리로 상세를 닫는다).
 */
export function usePaneBackSteps(): number | null {
  const pane = use(PaneContext)
  if (pane?.pane === 'detail') return null
  return 1 + (pane?.entry.depth ?? 0)
}

/**
 * 목록 칸 안에서 상세로 가는 링크의 이동 방법. 목록 칸 밖이면 `undefined`(보통 링크).
 * - 상세가 열린 두 칸에서 다른 항목을 고르면 replace: 뒤로가기가 본 항목을 하나씩 되밟지 않고 목록으로 돌아간다
 *   (Material 목록·상세). 처음 고를 때(그리고 좁은 창)는 push.
 * - 묶음 표시(`state.split`)를 붙여 넓은 창에서 목록을 다시 그리지 않게 한다.
 * - 지금 쿼리(목록 조건: 기간·상태 등)를 상세 주소에 이어 붙인다: 두 칸에서는 목록이 지금 주소의 쿼리를 읽으므로
 *   상세를 바꿔도 조건이 풀리지 않고, 좁은 창에서 상세를 연 채 펼쳐도 같은 조건의 목록이 나온다.
 * - 두 칸에서 지금 상세에 연 항목이면 `aria-current="page"`(행이 선택 모양을 그린다).
 */
export function useListPaneLink(to: string | undefined) {
  const pane = use(PaneContext)
  if (to === undefined || pane?.pane !== 'list') return undefined
  const replace = pane.selectedPath !== null
  return {
    to: { pathname: to, search: pane.search },
    replace,
    state: { split: { key: pane.entry.key, depth: replace ? pane.entry.depth : pane.entry.depth + 1 } },
    'aria-current': pane.selectedPath === to ? ('page' as const) : undefined,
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
    const { entry, listPath, selectedPath } = pane
    const state = { split: { key: entry.key, depth: 0 } }
    if (selectedPath === null) {
      void navigate({ pathname: location.pathname, search }, { replace: true, state: { split: entry } })
      return
    }
    void (async () => {
      if (entry.depth > 0) await goBackAndWait((delta) => navigate(delta), entry.depth)
      await navigate({ pathname: listPath, search }, { replace: true, state })
    })()
  }
}

/**
 * 목록 → 상세 화면 묶음(canonical list-detail). 목록 화면(`children`)의 라우트 요소로 두고, 상세는 자식 라우트(`Outlet`)다.
 * 주소는 그대로다: 목록 `/…/history`, 상세 `/…/history/:id`.
 * - 좁은 창(52.5rem 미만, 큰 글씨 포함): 지금과 같다. 상세 주소면 상세 화면만, 아니면 목록 화면만 그린다.
 * - 넓은 창: 왼쪽 목록(창 스크롤) + 오른쪽 상세 칸(화면 높이에 붙어 따로 스크롤). 고른 항목이 없으면 안내.
 *   상세를 바꿔도 목록은 그대로 있다(스크롤·필터·무한 목록 유지). 상세 칸만 짧게 나타난다.
 * 폭 상한은 64rem(`CardGrid`가 있는 탭 루트와 같은 틀): 거래 탭 루트 큰 제목과 목록 칸 왼쪽 끝이 같다.
 */
export function ListDetailLayout({ children }: { children: ReactNode }) {
  const t = useT()
  const expanded = useIsExpandedLayout()
  const detail = useOutlet()
  const location = useLocation()
  const listPath = useResolvedPath('.').pathname
  const listPane: Pane = {
    pane: 'list',
    split: expanded,
    entry: splitEntryOf(location),
    selectedPath: expanded && detail !== null ? location.pathname : null,
    search: location.search,
    listPath,
  }
  const list = <PaneContext value={listPane}>{children}</PaneContext>

  if (!expanded) return detail ?? list

  return (
    <main className="mx-auto grid w-full max-w-5xl grid-cols-[minmax(20rem,2fr)_minmax(0,3fr)] items-start">
      <div className="min-w-0">{list}</div>
      {/* 주소마다 칸을 새로 그려 상세 스크롤을 맨 위에서 시작한다. */}
      <section
        key={location.pathname}
        aria-label={t('listDetail.detailPane')}
        className="sticky top-0 h-dvh min-w-0 animate-pane-enter overflow-y-auto overscroll-contain border-l border-border"
      >
        <PaneContext value={DETAIL_PANE}>{detail ?? <DetailPlaceholder />}</PaneContext>
      </section>
    </main>
  )
}

/** 아직 고른 항목이 없을 때: 조용한 안내 하나(버튼 없음). 칸 높이만큼 가운데에 둔다. */
function DetailPlaceholder() {
  const t = useT()
  return (
    <div className="flex h-full items-center justify-center">
      <EmptyState
        icon={PanelLeft}
        title={t('listDetail.placeholderTitle')}
        description={t('listDetail.placeholderBody')}
      />
    </div>
  )
}
