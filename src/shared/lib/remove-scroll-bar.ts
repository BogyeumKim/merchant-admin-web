import { useLockAttribute } from 'react-remove-scroll-bar/dist/es2015/component'

/**
 * 시트(Radix Dialog)가 쓰는 `react-remove-scroll-bar`를 대신한다(`vite.config.ts` alias).
 * 원본은 스크롤 잠금 규칙을 `<style>`로 넣어 시트를 열 때마다 CSP(`style-src 'self'`) 오류가 난다. 같은 규칙은
 * `index.css`의 `body[data-scroll-locked]`가 맡으므로 여기서는 그 속성만 단다.
 */
export function RemoveScrollBar() {
  useLockAttribute()
  return null
}
