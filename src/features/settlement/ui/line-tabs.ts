/**
 * 정산 탭 화면의 상태 탭(shadcn Tabs line)을 토스 소비 화면 탭처럼: 글자 탭 + 아래 밑줄, 큰 글씨에서 늘어나게
 * 높이를 풀고 44px 이상. 받은 원본(tabs.tsx)은 고치지 않고 사용처 className으로 덮는다.
 */
export const LINE_TABS_LIST_CLASS = 'w-full gap-0 border-b border-separator p-0 group-data-horizontal/tabs:h-auto'
export const LINE_TABS_TRIGGER_CLASS = 'min-h-11 flex-1 px-2 py-2 text-base whitespace-normal data-active:font-semibold'
