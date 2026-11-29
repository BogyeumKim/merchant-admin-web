/**
 * 금액이 붙은 `ListRow`에 주는 className. 공용 `ListRow`는 값 칸이 줄지 않아(shrink-0) 큰 글씨(175%)에서
 * 제목 칸이 한 글자 폭으로 눌린다. 줄바꿈을 허용하고 제목 칸에 최소 폭(9rem)을 줘서, 자리가 모자라면
 * 값(금액·배지)이 제목 아래 줄 오른쪽으로 내려가게 한다.
 * TODO: 공용 ListRow 수정 후 제거(이 상수와 각 정산 화면의 `className={WRAP_ROW_CLASS}`를 함께 지운다).
 */
export const WRAP_ROW_CLASS = 'flex-wrap gap-y-2 [&>span:first-of-type]:basis-[9rem] [&>span:nth-of-type(2)]:ml-auto'
