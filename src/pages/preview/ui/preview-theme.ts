/**
 * 시안에서만 덮어쓰는 테마 값(shadcn 방식: 컴포넌트는 그대로 두고 CSS 변수만 바꾼다). 본 화면 `index.css`는 고치지 않는다.
 * - `--ring`: 브랜드 빨강 대신 중립 ink(라이트 #2D3640 / 다크 #F2F6FF). 검색칸 포커스가 오류처럼 보이지 않게(디자인 결정).
 * - 포커스 링: ink 2px + 오프셋 2px 외곽선 하나로 통일한다. 공용 컴포넌트의 `ring-3 ring-ring/50`(반투명 3px)은 흰 바탕 대비가
 *   3:1 아래라, 시안 안에서는 그 그림자를 끄고(`--tw-ring-shadow`) 외곽선으로 그린다. 입력칸은 칸 테두리(감싼 div)에 그린다.
 * 시트는 body로 포털되므로 범위를 루트(`:root`)로 잡고, 이 `<style>`은 시안 틀이 떠 있는 동안만 문서에 있다.
 * 문자열로 두는 이유: Tailwind 클래스로 쓰면 운영 CSS에도 규칙이 생긴다(이 파일은 시안 chunk에만 들어간다).
 */
export const PREVIEW_THEME_CSS = `
:root:root[data-theme] { --ring: var(--ink); }
:root[data-theme] :focus-visible {
  outline: 2px solid var(--ink) !important;
  outline-offset: 2px !important;
  --tw-ring-shadow: 0 0 #0000 !important;
}
:root[data-theme] input:focus-visible { outline: none !important; }
:root[data-theme] :has(> input:focus-visible) {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
  --tw-ring-shadow: 0 0 #0000 !important;
}
`
