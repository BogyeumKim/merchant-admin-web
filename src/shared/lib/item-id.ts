/**
 * 상세 화면 주소(`/<tab>/<menuId>/<itemId>`)와 상세 API 경로(`/api/.../{id}`)에 넣는 항목 id 모양: 영문·숫자·`_`·`-` 64자 이하.
 * 주소는 누구나 바꿀 수 있으므로 앱이 연 경로(`resolveNavPath`)와 상세 API 호출 앞에서 같은 규칙 하나로 거른다:
 * 경로 구분자·점 세그먼트·인코딩 문자가 API 경로에 들어갈 여지를 없앤다. 서버 거래 id(`QATID00001397` 모양)도 이 모양이다.
 */
export const ITEM_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/

export const isItemId = (value: string): boolean => ITEM_ID_PATTERN.test(value)
