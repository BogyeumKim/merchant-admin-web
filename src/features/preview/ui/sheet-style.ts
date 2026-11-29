/**
 * shadcn 원본 Sheet(side="bottom")를 사용처 className으로 맞추는 값(원본 컴포넌트는 고치지 않는다).
 * - 흰 바탕(card), 위 모서리 28(앱 M3 시트와 같은 `rounded-3xl`), 위 테두리 대신 부드러운 그림자
 * - 펼친 폭(폴더블·태블릿)에서 최대 640px 가운데(디자인 결정), 높이는 화면의 88%까지
 * - 아래 safe-area 여백(앱 밖 단독 실행·전체 화면 WebView의 홈 인디케이터)
 * 그래버는 두지 않는다(웹은 드래그로 닫지 않음, 결정 19-5). 닫기는 헤더 오른쪽 [닫기]·바깥 탭·Esc·뒤로가기.
 */
export const BOTTOM_SHEET_CLASS =
  'inset-x-0 mx-auto w-full max-w-[640px] max-h-[88dvh] gap-0 rounded-t-3xl border-t-0 bg-card pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_32px_rgb(25_30_40/0.12)]'

/** 시트 헤더: 제목 왼쪽, [닫기] 오른쪽 한 줄. */
export const SHEET_HEADER_CLASS = 'flex-row items-center gap-2 px-6 pt-5 pb-3'

/** 시트 제목(17 굵게: 앱 시트 제목과 같은 단계). */
export const SHEET_TITLE_CLASS = 'min-w-0 flex-1 text-lg font-bold outline-none'

/**
 * 시트 안 선택 토글(ToggleGroupItem) 모양: 회색 채움 알약 칩, 고르면 ink 채움 + card 글자
 * (라이트 #2D3640/#FFFFFF 12.3:1, 다크 #F2F6FF/#1D2433 14.3:1). 빨강(action)은 주 버튼 전용이라 쓰지 않는다.
 * 높이는 고정하지 않고 최소 44(큰 글씨에서 늘어남).
 */
export const SHEET_TOGGLE_ITEM_CLASS =
  'h-auto min-h-11 rounded-full border-0 bg-secondary px-4 py-2 text-base font-medium text-foreground shadow-none hover:bg-muted hover:text-foreground data-[state=on]:bg-ink data-[state=on]:font-semibold data-[state=on]:text-card data-[state=on]:hover:bg-ink data-[state=on]:hover:text-card'
