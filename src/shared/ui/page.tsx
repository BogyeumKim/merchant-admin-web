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
 * 메뉴·설정형 탭 루트(`SectionColumn`)도 상한을 같이 64rem으로 넓히되 머리·본문을 읽기 폭(42rem)으로 묶어 왼쪽 끝에 둔다:
 * 가운데로 모으면 넓은 창에서 거래(격자) 탭과 제목·카드 왼쪽 끝이 달라진다(2026-12-07 기기 점검).
 * 이것도 화면이 prop으로 고르지 않고 `:has()`로 본다: 목록·상세·입력 화면은 묶음이 없으니 그대로 가운데 한 컬럼이다.
 * 구성: `<Page><PageHeader /><PageContent>…</PageContent><BottomActionBar>…</BottomActionBar></Page>`
 *
 * 아래 safe-area(홈 인디케이터) 여백은 화면 맨 아래 요소 한 곳만 더한다(body는 더하지 않는다, index.css).
 * 하단 버튼 바가 있으면 바가 더하므로(키보드가 열리면 바가 뺀다) 여기서는 0, 없으면 여기서 더해 마지막 내용이
 * 홈 인디케이터에 가리지 않게 한다. 바 유무를 prop으로 받지 않고 CSS `:has()`로 본다: 화면마다 맞춰 줄 값이 없고
 * Tailwind v4가 이미 요구하는 브라우저 범위(iOS 16.4+)에서 지원된다.
 *
 * 넓은 창 목록·상세(`ListDetailLayout`)의 칸 안이면 `<main>` 대신 `div`다: 랜드마크 `main`은 두 칸 전체 하나.
 * 폭 상한·가운데 정렬은 칸 안에서도 같다(칸이 상한보다 좁으면 칸을 채운다).
 */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  const Root = useInSplitPane() ? 'div' : 'main'
  return (
    <Root
      className={cn(
        'mx-auto flex min-h-dvh w-full max-w-2xl flex-col pb-[env(safe-area-inset-bottom)] has-[[data-slot=card-grid]]:max-w-5xl has-[[data-slot=section-column]]:max-w-5xl has-[[data-slot=section-column]]:*:max-w-2xl has-[>[data-slot=bottom-action-bar]]:pb-0',
        className,
      )}
    >
      {children}
    </Root>
  )
}

/** 본문: 좌우 여백(gutter 16), 묶음 사이 24. 남는 높이를 채워 하단 버튼을 아래로 민다. */
export function PageContent({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex flex-1 flex-col gap-6 px-gutter pt-2 pb-8', className)}>{children}</div>
}

type PageHeaderProps = {
  /** 화면 제목. 보통 글자이고, 큰 제목에 분류 고르기 버튼(토스 "알림 ∨")을 둘 때만 요소를 넘긴다. */
  title: ReactNode
  /** 상세 화면이면 뒤로 갈 곳(히스토리가 없을 때). 탭 루트면 생략한다: 큰 제목(28)으로 그린다. */
  backTo?: string
  /**
   * 상세 화면이지만 제목을 큰 제목(28)으로 그린다(토스 알림: 위 바에는 [뒤로]만, 그 아래 큰 "알림 ∨").
   * 바에 같은 제목을 또 두지 않는다. 제목 줄 오른쪽에 `trailing`이 온다.
   */
  largeTitle?: boolean
  /** 오른쪽 동작(아이콘 버튼 등, 44px 이상). 큰 제목이면 제목 줄 오른쪽, 아니면 바 오른쪽. */
  trailing?: ReactNode
}

/**
 * 탭 루트: 왼쪽 정렬 큰 제목(28, 스크롤과 함께 올라간다).
 * 상세: 위에 붙는 헤더. [뒤로] 가운데 제목(17) [trailing]. 네이티브 내비게이션 바처럼 바탕은 canvas와 같고
 * 제목은 양쪽 칸 너비를 같게 잡아 정확히 가운데 둔다. 바가 좁으면(큰 글씨) 제목을 왼쪽 정렬해 한 줄 폭을 넓힌다.
 * 긴 제목은 줄바꿈한다(큰 글씨에서 잘리지 않게).
 * 상세 + `largeTitle`: [뒤로]만 있는 바(붙지 않음) 아래 큰 제목 줄. 뒤로 버튼이 없는 칸(두 칸의 상세 첫 화면)이면 바도 없다.
 * 뒤로 몇 칸 가는지는 칸이 정한다(`usePaneBackSteps`): 보통 1, 넓은 창 목록 칸은 상세를 연 만큼 더, 상세 칸은 항목 첫 화면이면 버튼 없음(칸 안에서 더 들어간 화면은 1).
 */
export function PageHeader({ title, backTo, largeTitle = false, trailing }: PageHeaderProps) {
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

  if (backTo === undefined || largeTitle) {
    const hasBar = backTo !== undefined && backSteps !== null
    return (
      <header>
        {hasBar && <div className="flex min-h-14 items-center px-2 py-1">{backButton}</div>}
        <div className={cn('flex flex-wrap items-center gap-x-4 gap-y-1 px-gutter pb-4', hasBar ? 'pt-2' : 'pt-6')}>
          {/* 최소 높이 44: 오른쪽 버튼(44)이 나타나거나 사라져도 제목 줄 높이가 같다(아래 내용이 들썩이지 않게). */}
          {/*
           * 제목은 가장 긴 낱말 폭(min-content)보다 줄지 않는다: 더 줄면 "Notifications" 같은 한 낱말 제목이 오른쪽 버튼 위로 넘쳐 겹친다.
           * 자리가 모자라면 오른쪽 버튼이 다음 줄로 내려간다(flex-wrap).
           */}
          <h1 className="flex min-h-11 min-w-min flex-1 items-center px-1 text-3xl font-bold tracking-tight">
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
        <h1 className="text-center text-lg font-semibold @max-[calc(12rem+120px)]:px-1 @max-[calc(12rem+120px)]:text-left">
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
 * 붙는 바의 높이를 화면 틀(`Page`, 바의 부모)에 CSS 변수로 둔다. 넓은 창 두 칸이면 칸마다 화면 틀이 따로라 칸끼리 섞이지 않는다.
 * 높이는 글씨 크기·창 폭·제목 길이로 바뀌므로 잰다(하단 버튼 바의 가린 높이와 같은 방식). 바가 사라지면 지운다.
 */
function useShareHeaderHeight() {
  return useCallback((header: HTMLElement | null) => {
    const page = header?.parentElement
    if (!header || !page) return
    const observer = new ResizeObserver(() => {
      page.style.setProperty('--page-header-height', `${Math.ceil(header.offsetHeight)}px`)
    })
    observer.observe(header)
    return () => {
      observer.disconnect()
      page.style.removeProperty('--page-header-height')
    }
  }, [])
}
