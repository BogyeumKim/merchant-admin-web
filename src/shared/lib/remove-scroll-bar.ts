import { useLayoutEffect } from 'react'
import { useLockAttribute } from 'react-remove-scroll-bar/dist/es2015/component'

/**
 * 시트(Radix Dialog)가 쓰는 `react-remove-scroll-bar`를 대신한다(`vite.config.ts` alias).
 * 원본은 스크롤 잠금 규칙을 `<style>`로 넣어 시트를 열 때마다 CSP(`style-src 'self'`) 오류가 난다. 같은 규칙은
 * `index.css`의 `body[data-scroll-locked]`가 맡으므로 여기서는 그 속성을 달고, 잠긴 동안 문서 위치를 지킨다.
 */
export function RemoveScrollBar() {
  useLockAttribute()
  useFocusWithoutScroll()
  useKeepDocumentScroll()
  return null
}

/**
 * iOS는 고정 위치 시트 안 입력칸에 포커스하면 문서를 직접 스크롤한다. `overflow: hidden`은 이것을 막지 못해
 * 뒤 목록이 밀리고 시트를 닫아도 남는다. 잠긴 동안 문서가 움직이면 되돌린다.
 */
function useKeepDocumentScroll() {
  // 레이아웃 이펙트: 시트를 연 채 화면이 바뀌면 새 화면이 스크롤을 정하기 전에 풀려야 한다.
  useLayoutEffect(() => {
    const { scrollX, scrollY } = window
    const restore = () => {
      // 키보드가 닫혀 문서가 짧아지면 기억한 위치에 닿을 수 없다. 그대로 부르면 iOS가 scroll 이벤트를 계속 보내
      // 끝없이 되풀이되고 시트의 누름(click)이 사라진다. iOS의 scrollY는 소수라 1px 미만 차이는 같은 위치로 본다.
      const top = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - window.innerHeight))
      if (Math.abs(window.scrollY - top) >= 1) window.scrollTo(scrollX, top)
    }
    window.addEventListener('scroll', restore)
    return () => window.removeEventListener('scroll', restore)
  }, [])
}

/**
 * iOS는 입력칸을 누르거나 키보드의 ∧ ∨로 칸을 옮기면 화면 전체를 밀어 칸을 보이게 한다(되돌리는 동안 시트가 흔들린다).
 * 이전 요소의 blur에서 옮겨 갈 칸에 먼저 `preventScroll`로 포커스하면 밀지 않는다. 칸을 보이게 하는 스크롤은 시트 본문이
 * 한다(`useKeepFocusedFieldVisible`). 키보드 [완료]처럼 갈 곳이 없으면 시트에 포커스를 둔다: 문서에 두면 같은 칸을 다시
 * 누를 때 blur가 없어 이 처리를 지나친다. React Aria `usePreventScroll`의 iOS 처리(`handleBlur`)와 같은 방식이다.
 * 원본처럼 iOS에서만 켠다: 화면을 미는 것은 iOS뿐이고, Android에서는 먼저 준 포커스 때문에 커서가 누른 자리로 가지 않는다.
 */
function useFocusWithoutScroll() {
  useLayoutEffect(() => {
    if (!isIOS()) return
    const onBlur = ({ target, relatedTarget }: FocusEvent) => {
      const next =
        relatedTarget ?? (target instanceof Element ? target.parentElement?.closest<HTMLElement>('[tabindex]') : null)
      if (relatedTarget && !(next instanceof HTMLInputElement || next instanceof HTMLTextAreaElement)) return
      if (next instanceof HTMLElement) next.focus({ preventScroll: true })
    }
    document.addEventListener('blur', onBlur, true)
    return () => document.removeEventListener('blur', onBlur, true)
  }, [])
}

/** React Aria의 `isIOS`와 같은 판정. iPadOS는 자신을 Mac이라고 알려 터치 지원으로 가린다. */
const isIOS = () =>
  /^(iPhone|iPad)/i.test(navigator.platform) || (/^Mac/i.test(navigator.platform) && navigator.maxTouchPoints > 1)
