import { useCallback, type ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { useNavigate } from 'react-router'

import { useT } from '@/shared/i18n'
import { historyIndex } from '@/shared/lib/history'
import { cn } from '@/shared/lib/utils'

import { Button } from './button'
import { useInSplitPane, usePaneBackSteps } from './list-detail'
import { ToolIcon } from './tool-icon'

/**
 * 화면 틀(canvas 바탕). 폴더블·태블릿에서도 한 컬럼을 가운데 둔다(42rem 상한). 높이는 고정하지 않는다(큰 글씨 대응).
 * 대시보드형 카드 격자(`CardGrid`)가 있는 화면은 카드 수와 상관없이 상한을 64rem으로 넓혀 펼친 화면에서 2칸이 되게 한다
 * (한 칸 최대 30rem 안팎). 카드 수로 폭을 나누면 탭마다 틀 폭이 달라져 탭을 옮길 때 큰 제목의 왼쪽 끝이 튄다
 * (펼친 Duo에서 x 20 ↔ 117). 카드가 하나면 격자 첫 칸(제목과 같은 왼쪽 끝)에 반 폭으로 놓인다.
 * 메뉴·설정형 탭 루트(`SectionColumn`)도 상한을 같이 64rem으로 넓히고 폭을 따로 묶지 않는다: 탭 루트끼리 틀이 같아
 * 탭을 옮겨도 제목·카드 왼쪽 끝과 오른쪽 끝이 같다. 예전처럼 읽기 폭(42rem)으로 묶으면 한 칸 창(펼친 Fold 816px)에서
 * 오른쪽에 160px 빈 띠가 남았다. 840px 이상은 어차피 목록·상세 두 칸(`ListDetailLayout`)이라 목록 칸 폭이 읽기 폭을 맡는다.
 * 이것도 화면이 prop으로 고르지 않고 `:has()`로 본다: 목록·상세·입력 화면은 묶음이 없으니 그대로 가운데 한 컬럼이다.
 * 구성: `<Page><PageHeader /><PageContent>…</PageContent><BottomActionBar>…</BottomActionBar></Page>`
 * safe area 여백은 두지 않는다: 앱이 WebView 바깥에서 맡는다(index.html viewport 주석). 그래서 내용이 짧은 화면은
 * 높이가 꼭 화면만큼이라 스크롤되지 않는다.
 *
 * 넓은 창 목록·상세(`ListDetailLayout`)의 칸 안이면 `<main>` 대신 `div`다: 랜드마크 `main`은 두 칸 전체 하나.
 * 폭 상한·가운데 정렬은 칸 안에서도 같다(칸이 상한보다 좁으면 칸을 채운다).
 */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  const Root = useInSplitPane() ? 'div' : 'main'
  return (
    <Root
      className={cn(
        'mx-auto flex min-h-dvh w-full max-w-2xl flex-col has-[[data-slot=card-grid]]:max-w-5xl has-[[data-slot=section-column]]:max-w-5xl',
        className,
      )}
    >
      {children}
    </Root>
  )
}

/** 본문: 좌우 여백(gutter: 창 폭 600 미만 16·이상 24), 묶음 사이 24. 남는 높이를 채워 하단 버튼을 아래로 민다. */
export function PageContent({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex flex-1 flex-col gap-6 px-gutter pt-2 pb-8', className)}>{children}</div>
}

type PageHeaderProps = {
  /** 화면 제목. 분류 고르기 같은 컨트롤은 제목에 넣지 않고 본문 첫 줄에 둔다(알림 화면). */
  title: ReactNode
  /** 상세 화면이면 뒤로 갈 곳(히스토리가 없을 때). 탭 루트면 생략한다: 큰 제목(28)으로 그린다. */
  backTo?: string
  /** 오른쪽 동작(아이콘 버튼 등, 44px 이상). 탭 루트면 제목 줄 오른쪽, 상세면 바 오른쪽. */
  trailing?: ReactNode
}

/**
 * 탭 루트: 왼쪽 정렬 큰 제목(28, 스크롤과 함께 올라간다).
 * 상세: 위에 붙는 헤더. [뒤로] 가운데 제목(17) [trailing]. 네이티브 내비게이션 바처럼 바탕은 canvas와 같고
 * 제목은 양쪽 칸 너비를 같게 잡아 정확히 가운데 둔다. 바가 좁으면(큰 글씨) 제목을 왼쪽 정렬해 한 줄 폭을 넓힌다.
 * 긴 제목은 기본 글자 흐름대로 줄바꿈한다(줄 수 제한·말줄임 없음).
 * 제목(`h1`)은 `tabIndex=-1`: 화면을 옮긴 뒤 포커스가 여기로 온다(`useScreenFocus`). 탭 순서에는 들지 않고, 누르는 것이 아니라 링을 그리지 않는다.
 * 뒤로 몇 칸 가는지는 칸이 정한다(`usePaneBackSteps`): 보통 1, 넓은 창 목록 칸은 상세를 연 만큼 더, 상세 칸은 항목 첫 화면이면 버튼 없음(칸 안에서 더 들어간 화면은 1).
 */
export function PageHeader({ title, backTo, trailing }: PageHeaderProps) {
  const t = useT()
  const navigate = useNavigate()
  const backSteps = usePaneBackSteps()
  const shareHeight = useShareHeaderHeight()

  const goBack = () => {
    if (backSteps === null || backTo === undefined) return
    if (historyIndex() >= backSteps) void navigate(-backSteps)
    else void navigate(backTo, { replace: true })
  }

  const backButton =
    backSteps === null ? (
      <span aria-hidden />
    ) : (
      <Button variant="ghost" size="icon" onClick={goBack} aria-label={t('common.back')} className="justify-self-start">
        <ToolIcon icon={ChevronLeft} />
      </Button>
    )

  if (backTo === undefined) {
    return (
      <header>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-gutter pt-6 pb-4">
          {/* 최소 높이 44: 오른쪽 버튼(44)이 나타나거나 사라져도 제목 줄 높이가 같다(아래 내용이 들썩이지 않게). */}
          {/*
           * 제목은 가장 긴 낱말 폭(min-content)보다 줄지 않는다: 더 줄면 "Notifications" 같은 한 낱말 제목이 오른쪽 버튼 위로 넘쳐 겹친다.
           * 자리가 모자라면 오른쪽 버튼이 다음 줄로 내려간다(flex-wrap).
           */}
          <h1
            tabIndex={-1}
            className="flex min-h-11 min-w-min flex-1 items-center px-1 text-3xl font-bold tracking-tight outline-none"
          >
            {title}
          </h1>
          {trailing}
        </div>
      </header>
    )
  }

  return (
    // 좁은 바(양옆 버튼 칸·여백 120px을 빼고 제목 칸이 12rem 미만: 360px에서 글자 약 125% 이상)는 iOS 큰 글씨 내비게이션 바처럼 오른쪽 빈 칸을 없애고 제목을 왼쪽에 붙인다.
    // 가운데 정렬은 양쪽 칸 폭을 같게 잡아야 해서 [뒤로] 폭만큼 오른쪽이 비고, 큰 글씨에서 "자주 / 묻는 / 질문"처럼 꺾였다.
    <header ref={shareHeight} className="@container sticky top-0 z-10 bg-background">
      <div className="grid min-h-14 grid-cols-[minmax(44px,1fr)_minmax(0,auto)_minmax(44px,1fr)] items-center gap-2 px-2 py-1 @max-[calc(12rem+120px)]:grid-cols-[auto_minmax(0,1fr)_auto]">
        {backButton}
        <h1
          tabIndex={-1}
          className="text-center text-lg font-semibold outline-none @max-[calc(12rem+120px)]:px-1 @max-[calc(12rem+120px)]:text-left"
        >
          {title}
        </h1>
        <div className="flex justify-self-end">{trailing}</div>
      </div>
    </header>
  )
}

/**
 * 위에 붙는 바(상세 `PageHeader`) 바로 아래에 붙는 sticky 요소(목록 위 검색칸 등)의 `top`.
 * 바 높이는 큰 글씨·두 줄 제목(영어 "Settlement account and fees")이면 56보다 커지므로 고정값(`top-14`)을 쓰면 검색칸이 바 뒤로 들어간다.
 * 바가 잰 높이(`--page-header-height`, 화면 틀에 둔다)를 따르고, 재기 전에는 바 최소 높이 56.
 */
export const BELOW_PAGE_HEADER_CLASS = 'top-[var(--page-header-height,56px)]'

/**
 * 붙는 바의 높이를 화면 틀(`Page`, 바의 부모)에 CSS 변수로 둔다(창 스크롤 바면 문서 루트에도). 넓은 창 두 칸이면 칸마다 화면 틀이 따로라 칸끼리 섞이지 않는다.
 * 높이는 글씨 크기·창 폭·제목 길이로 바뀌므로 잰다(하단 버튼 바의 가린 높이와 같은 방식). 바가 사라지면 지운다.
 */
function useShareHeaderHeight() {
  return useCallback((header: HTMLElement | null) => {
    const page = header?.parentElement
    if (!header || !page) return
    // 창 스크롤에 붙는 바면 문서 루트에도 둔다: `html`의 `scroll-padding-top`이 이 높이만큼 비워 Tab으로 옮긴 포커스가
    // 바 뒤에 가려지지 않는다. 넓은 창 상세 칸의 바는 칸 안 스크롤에 붙으므로 창 스크롤 여백에 넣지 않는다.
    const targets = header.closest('[data-slot="detail-pane"]') ? [page] : [page, document.documentElement]
    const observer = new ResizeObserver(() => {
      for (const target of targets) {
        target.style.setProperty('--page-header-height', `${Math.ceil(header.offsetHeight)}px`)
      }
    })
    observer.observe(header)
    return () => {
      observer.disconnect()
      for (const target of targets) target.style.removeProperty('--page-header-height')
    }
  }, [])
}
