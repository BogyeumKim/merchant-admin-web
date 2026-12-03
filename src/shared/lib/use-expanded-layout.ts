import { useSyncExternalStore } from 'react'

/**
 * 넓은 창(목록·상세 두 칸)의 기준 폭. Material 3 창 크기 'Expanded'(840dp)를 rem으로 둔다.
 * rem이라 큰 글씨(루트 글꼴 배율)면 같은 화면도 좁은 쪽이 된다: 두 칸이 글자를 한 단어씩 꺾지 않게 하고,
 * `CardGrid`가 큰 글씨에서 1칸이 되는 것과 같은 원칙이다. 펼친 Fold(816px)는 좁은 쪽, 펼친 Duo(950px 안팎)는 넓은 쪽.
 */
const EXPANDED_MIN_WIDTH_REM = 52.5

let expanded: boolean | undefined
const listeners = new Set<() => void>()
let observer: ResizeObserver | undefined
let probe: HTMLElement | undefined

/** 화면 틀(루트 요소) 폭을 지금 루트 글꼴 크기로 잰다. 미디어 쿼리의 rem은 기본 글꼴 기준이라 앱 글꼴 배율을 모른다. */
function measure(): boolean {
  const root = document.documentElement
  const rem = Number.parseFloat(getComputedStyle(root).fontSize) || 16
  return root.clientWidth >= EXPANDED_MIN_WIDTH_REM * rem
}

function update() {
  const next = measure()
  if (next === expanded) return
  expanded = next
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!observer) {
    // 기준 폭 그대로인 보이지 않는 막대: 글꼴 배율이 바뀌면(창 폭은 그대로여도) 이 막대 폭이 바뀌어 다시 잰다.
    // fixed라 문서 스크롤 폭에 들어가지 않는다.
    probe = document.createElement('div')
    probe.setAttribute('aria-hidden', 'true')
    probe.style.cssText = `position:fixed;top:0;left:0;height:0;width:${EXPANDED_MIN_WIDTH_REM}rem;visibility:hidden;pointer-events:none`
    document.body.append(probe)
    observer = new ResizeObserver(update)
    observer.observe(document.documentElement)
    observer.observe(probe)
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size > 0) return
    observer?.disconnect()
    probe?.remove()
    observer = undefined
    probe = undefined
  }
}

/** 지금 넓은 창인지(렌더 밖: 스크롤 복원 키 등). 처음 읽을 때 바로 재서 첫 화면부터 맞는 배치로 그린다. */
export const isExpandedLayout = (): boolean => (expanded ??= measure())

/** 넓은 창(두 칸)인지. 회전·접기·펼치기·글꼴 배율 변경 때 다시 그린다. */
export const useIsExpandedLayout = (): boolean => useSyncExternalStore(subscribe, isExpandedLayout)
