import { createContext, use, useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import { ArrowClockwise24Regular } from '@fluentui/react-icons/headless/svg/arrow-clockwise'

import { cn } from '@/shared/lib/utils'

import { ToolIcon } from './tool-icon'

/** 손가락이 이만큼 움직인 뒤 방향을 정한다(px). */
const SLOP = 8
/** 손가락보다 덜 따라온다(끝까지 끌려면 일부러 끌어야 한다). */
const RESISTANCE = 0.5
/** 표시기가 이만큼 내려온 채 손을 떼면 새로 받는다(px). 새로 받는 동안 머무는 자리이기도 하다. */
const THRESHOLD = 64
const MAX_DISTANCE = 88

type Refresh = () => unknown

const RefreshContext = createContext<Set<Refresh> | null>(null)

/**
 * 끌어당겨 새로고침 때 함께 부를 새로고침을 이 화면(`<Page pullToRefresh>`)에 등록한다. 그 밖의 화면에서는 아무것도 하지 않는다.
 * `RefreshStatus`(↻)가 부른다. `refresh`가 끝나는 때를 표시기가 알 수 있게 Promise를 돌려준다(`void query.refetch()`로 버리지 않는다).
 */
export function usePullRefresh(refresh: Refresh): void {
  const refreshes = use(RefreshContext)
  const latest = useEffectEvent(refresh)
  useEffect(() => {
    if (!refreshes) return
    const run = () => latest()
    refreshes.add(run)
    return () => {
      refreshes.delete(run)
    }
  }, [refreshes])
}

/**
 * 화면 맨 위에서 아래로 끌면 ↻와 같은 조회를 다시 부른다(문서를 다시 불러오지 않아 조건·토큰이 남는다). `Page`가 감싼다.
 * - 창 스크롤이 맨 위일 때 이 화면 틀 안에서 한 손가락으로 시작한 끌기만 본다. 넓은 창 두 칸의 상세 칸은 틀이 달라 들어오지 않고,
 *   시트·팝오버는 문서의 다른 자리(portal)에 그려져 DOM 이벤트가 오지 않는다.
 * - 처음 움직인 방향이 가로면 손을 뗄 때까지 보지 않는다(가로 스크롤 칩·차트). 덜 끌거나 되돌리거나 터치가 취소되면 그만둔다.
 * - 스크롤을 막지 않는다(passive): 맨 위에서 화면이 따라 밀리는 것은 `overscroll-behavior-y: none`(index.css의 html·body)에 맡긴다.
 * - 내용은 밀지 않고 표시기만 겹쳐 내려온다: 본문에 transform을 걸면 위에 붙는 머리·조건 줄이 풀린다.
 * - 표시기는 끌었을 때만 보인다(자동 조회·↻는 ↻ 줄이 알린다). 결과·실패도 ↻ 줄이 알리므로 스크린리더에는 숨긴다.
 * 라이브러리를 쓰지 않은 이유: react-simple-pull-to-refresh는 `<style>`을 넣어(CSP) 본문을 overflow·transform으로 감싸고,
 * use-pull-to-refresh는 가로 움직임·두 손가락·터치 취소를 가리지 않는다.
 */
export function PullToRefresh({ children }: { children: ReactNode }) {
  const indicator = useRef<HTMLDivElement>(null)
  const [refreshes] = useState(() => new Set<Refresh>())
  const [distance, setDistance] = useState(0)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    const frame = indicator.current?.parentElement
    // 새로 받는 동안에는 다시 끌어도 받지 않는다(한 번만).
    if (!frame || refreshing) return
    const listeners = new AbortController()
    const options = { passive: true, signal: listeners.signal }
    let start: { x: number; y: number } | null = null
    let pulling = false
    let pulled = 0

    const stop = () => {
      start = null
      pulling = false
      pulled = 0
      setDistance(0)
    }
    const onStart = ({ touches }: TouchEvent) => {
      stop()
      const touch = touches[0]
      if (touch && touches.length === 1 && window.scrollY <= 0) start = { x: touch.clientX, y: touch.clientY }
    }
    const onMove = ({ touches }: TouchEvent) => {
      const touch = touches[0]
      if (!start || !touch) return
      if (touches.length > 1 || window.scrollY > 0) {
        stop()
        return
      }
      const x = Math.abs(touch.clientX - start.x)
      const y = touch.clientY - start.y
      if (!pulling) {
        if (Math.max(x, Math.abs(y)) < SLOP) return
        if (y <= x) {
          stop()
          return
        }
        pulling = true
      }
      pulled = Math.min(Math.max(0, y - SLOP) * RESISTANCE, MAX_DISTANCE)
      setDistance(pulled)
    }
    const onEnd = () => {
      const enough = pulled >= THRESHOLD
      stop()
      if (!enough) return
      setRefreshing(true)
      void Promise.allSettled([...refreshes].map((refresh) => refresh())).then(() => setRefreshing(false))
    }

    frame.addEventListener('touchstart', onStart, options)
    frame.addEventListener('touchmove', onMove, options)
    frame.addEventListener('touchend', onEnd, options)
    frame.addEventListener('touchcancel', stop, options)
    return () => listeners.abort()
  }, [refreshing, refreshes])

  const shown = refreshing ? THRESHOLD : distance
  return (
    <RefreshContext value={refreshes}>
      <div
        ref={indicator}
        aria-hidden
        data-slot="pull-indicator"
        hidden={shown === 0}
        className="pointer-events-none absolute inset-x-0 -top-10 z-20 mx-auto size-10"
        style={{ transform: `translateY(${shown}px)` }}
      >
        <div
          className={cn(
            'flex size-full items-center justify-center rounded-full bg-popover text-muted-foreground shadow-md ring-1 ring-foreground/10',
            distance >= THRESHOLD && 'text-foreground',
          )}
        >
          <ToolIcon
            icon={ArrowClockwise24Regular}
            className={cn(refreshing && 'animate-spin motion-reduce:animate-none')}
            style={refreshing ? undefined : { transform: `rotate(${(distance / THRESHOLD) * 270}deg)` }}
          />
        </div>
      </div>
      {children}
    </RefreshContext>
  )
}
