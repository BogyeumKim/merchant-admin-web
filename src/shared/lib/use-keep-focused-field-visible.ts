import { useEffect, useRef } from 'react'

/** 포커스한 칸과 보이는 영역 끝(하단 바·시트 하단 버튼 등) 사이에 남길 여유. */
const FOCUS_GAP_PX = 16

/** 포커스한 칸을 맞출 영역: 화면 좌표의 위·아래 끝과 그 영역을 움직이는 스크롤 함수. */
export type FocusRevealArea = {
  top: number
  bottom: number
  scrollBy: (dy: number) => void
}

/**
 * 키보드가 열린 동안 포커스한 입력칸(input·textarea)과 그 설명(오류·도움말)이 보이는 영역 안에 있게 스크롤한다(`revealRect`).
 * `getArea(field)`가 맞출 영역을 돌려준다(이 화면의 칸이 아니면 `null`). 긴 입력 폼(`KeyboardScrollSpace`)은 window를, 바텀시트는 본문 스크롤 칸을 쓴다.
 * iOS는 키보드를 띄울 때 WebView를 줄이기도(401, 381) 덮기만 하기도(678 그대로) 하고, 덮기만 한 회차에는
 * 포커스한 칸까지 스크롤하지 않아 칸이 키보드 뒤에 남는다(시뮬레이터 실측). `scrollIntoView`는 하단 바를 모르므로 직접 잰다.
 * 사용자가 스크롤하는 중에 끌어당기지 않도록 키보드가 열린 순간·포커스 이동·보이는 영역 크기 변화·레이아웃 높이 변화
 * (window `resize`: 키보드가 열린 채 iOS가 줄였던 WebView를 되돌리면 칸이 바 뒤로 들어간다, 시뮬레이터 실측) 때만 맞춘다.
 * 스크롤 이벤트에는 하지 않는다(사용자가 칸을 화면 밖으로 보낸 건 그대로 둔다). 키보드 애니메이션 뒤 값이 자리 잡도록
 * 두 프레임 뒤에 잰다. `getArea`는 렌더마다 바뀌어도 되고(마지막 것을 쓴다) 구독은 `active`가 바뀔 때만 다시 한다.
 */
export function useKeepFocusedFieldVisible(active: boolean, getArea: (field: HTMLElement) => FocusRevealArea | null) {
  const getAreaRef = useRef(getArea)
  useEffect(() => {
    getAreaRef.current = getArea
  }, [getArea])

  useEffect(() => {
    const viewport = window.visualViewport
    if (!active || !viewport) return
    let frame = 0
    const reveal = () => {
      const field = document.activeElement
      if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return
      const area = getAreaRef.current(field)
      if (!area) return
      const limit = area.bottom - FOCUS_GAP_PX
      const rect = revealRect(field, area.bottom - area.top - FOCUS_GAP_PX * 2)
      if (rect.bottom > limit) area.scrollBy(rect.bottom - limit)
      else if (rect.top < area.top + FOCUS_GAP_PX) area.scrollBy(rect.top - area.top - FOCUS_GAP_PX)
    }
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(reveal)
      })
    }
    schedule()
    viewport.addEventListener('resize', schedule)
    window.addEventListener('resize', schedule)
    document.addEventListener('focusin', schedule)
    return () => {
      cancelAnimationFrame(frame)
      viewport.removeEventListener('resize', schedule)
      window.removeEventListener('resize', schedule)
      document.removeEventListener('focusin', schedule)
    }
  }, [active])
}

/**
 * 보이게 할 사각형. 큰 것부터 보이는 높이(`room`)에 들어가는 첫 번째를 고른다:
 * 1) 칸 + 칸에 연결된 설명(`aria-describedby`가 가리키는 오류·도움말): 칸만 맞추면 칸 아래 오류 문구가 하단 버튼 뒤에 남는다.
 * 2) 칸: 입력의 부모(라벨·단위까지 담은 상자, `index.css`가 포커스 링을 그리는 요소). 입력만 맞추면 채움형 칸 안 위의
 *    작은 라벨이 시트 머리 뒤에 남는다.
 * 3) 입력 자체: 큰 글씨로 칸조차 보이는 높이보다 크면 지금 글자를 넣는 줄이 우선이다.
 */
function revealRect(field: HTMLElement, room: number): { top: number; bottom: number } {
  const input = field.getBoundingClientRect()
  const box = (field.parentElement ?? field).getBoundingClientRect()
  let top = box.top
  let bottom = box.bottom
  for (const id of field.getAttribute('aria-describedby')?.split(/\s+/) ?? []) {
    const rect = id ? document.getElementById(id)?.getBoundingClientRect() : undefined
    if (!rect || rect.height === 0) continue
    top = Math.min(top, rect.top)
    bottom = Math.max(bottom, rect.bottom)
  }
  const fits = (rect: { top: number; bottom: number }) => rect.bottom - rect.top <= room
  return [{ top, bottom }, box].find(fits) ?? input
}
