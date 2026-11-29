/**
 * 큰 금액 글자. 숫자와 "원"을 떼지 않고(nowrap), 카드 안쪽 폭이 좁아지면(큰 글씨) 크기를 한 단계씩 줄인다.
 * 감싸는 카드에 `@container`를 둔다. 기준은 rem이라 글자 배율이 커질수록 일찍 줄어든다
 * (375px 화면: 약 130%부터 24, 175%에서 17 단계).
 */
export const BIG_AMOUNT_CLASS =
  'text-3xl font-bold tracking-tight whitespace-nowrap @max-[14rem]:text-2xl @max-[10rem]:text-lg'
