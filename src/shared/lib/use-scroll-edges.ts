import { useEffect, useState, type RefObject } from 'react'

/**
 * 스크롤 단서(edge fade): 스크롤바를 숨긴 가로 스크롤 줄에서 가려진 쪽 끝 2rem만 투명 → 불투명 마스크를 둔다.
 * 어느 쪽이 가려졌는지는 `data-fade-start`·`data-fade-end`(아래 `useScrollEdges`)가 정하고, 넘치지 않으면 두 폭 모두 0이라 그대로 보인다.
 * 움직임이 아니므로 동작 줄이기 설정과 상관없이 같다. 키보드로 끝 항목에 초점이 가면 브라우저가 항목을 끝에 딱 붙여 스크롤해
 * 글자와 포커스 링이 흐린 띠에 걸리므로, 같은 폭만큼 스크롤 여백(`scroll-px-8`)을 둬 띠 밖으로 꺼낸다.
 */
export const SCROLL_EDGE_FADE_CLASS =
  'scroll-px-8 [--fade-end:0rem] [--fade-start:0rem] [mask-image:linear-gradient(to_right,transparent,#000_var(--fade-start),#000_calc(100%-var(--fade-end)),transparent)] data-fade-end:[--fade-end:2rem] data-fade-start:[--fade-start:2rem]'

/**
 * 가로 스크롤 상자의 앞·뒤에 가려진 내용이 있는지. 스크롤할 때와 상자·자식 크기가 바뀔 때(글자 크기·언어·창 폭) 다시 잰다.
 * 1px 여유는 소수점 픽셀 반올림 탓에 끝에 닿았는데도 덜 닿은 것으로 읽히는 것을 막는다. 화면은 왼쪽 → 오른쪽(ko·en)만 쓴다.
 * 가려진 쪽 끝을 흐리게 하는 스크롤 단서(edge fade)에 쓴다: 정산 상태 탭(`LineTabsList`)·필터 칩 줄(`ChipGroup`).
 */
export function useScrollEdges(ref: RefObject<HTMLElement | null>) {
  const [edges, setEdges] = useState({ start: false, end: false })

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => {
      const start = element.scrollLeft > 1
      const end = element.scrollLeft + element.clientWidth < element.scrollWidth - 1
      setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }))
    }
    measure()
    element.addEventListener('scroll', measure, { passive: true })
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    for (const child of element.children) observer.observe(child)
    return () => {
      element.removeEventListener('scroll', measure)
      observer.disconnect()
    }
  }, [ref])

  return edges
}
