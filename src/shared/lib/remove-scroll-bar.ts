import { useLayoutEffect } from 'react'
import { useLockAttribute } from 'react-remove-scroll-bar/dist/es2015/component'

/**
 * 시트(Radix Dialog)가 쓰는 `react-remove-scroll-bar`를 대신한다(`vite.config.ts` alias).
 * 원본은 스크롤 잠금 규칙을 `<style>`로 넣어 시트를 열 때마다 CSP(`style-src 'self'`) 오류가 난다. 같은 규칙은
 * `index.css`의 `body[data-scroll-locked]`가 맡으므로 여기서는 그 속성을 달고, 잠긴 동안 문서 위치를 지킨다.
 */
export function RemoveScrollBar() {
  useLockAttribute()
  useKeepDocumentScroll()
  return null
}

/**
 * iOS는 고정 위치 시트 안 입력칸에 포커스하면 문서를 직접 스크롤한다. `overflow: hidden`은 이것을 막지 못해
 * 뒤 목록이 밀리고 시트를 닫아도 남는다. 잠긴 동안 문서가 움직이면 되돌린다(React Aria `usePreventScroll`과 같은 방식).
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
