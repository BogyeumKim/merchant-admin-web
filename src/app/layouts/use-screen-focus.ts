import { useEffect, useRef, type RefObject } from 'react'
import { NavigationType, useLocation, useNavigationType } from 'react-router'

type Shown = { key: string; pathname: string; screenKey: number }

/**
 * 화면을 옮긴 뒤 포커스를 새 화면으로 옮긴다(스크린리더·키보드 사용자가 이전 화면에 남은 포커스나 문서 맨 앞에서 헤매지 않게).
 * 한 곳(`RootLayout`)에서만 다룬다. 화면마다 포커스를 따로 옮기지 않는다.
 * - 새 화면(PUSH·REPLACE): 화면 제목(`h1`, `tabIndex=-1`).
 * - 뒤로가기(POP): 목록에서 보던 행(`aria-current="page"`, 넓은 창의 선택 행)이 있으면 그 행, 없으면 제목.
 * - 넓은 창 목록·상세 묶음 안 이동(화면은 그대로): 상세 칸에 항목이 열리면 그 칸의 제목. 상세를 닫는 뒤로가기는 위와 같다.
 * - 주소의 쿼리만 바꾼 REPLACE(목록 조건·앱이 같은 주소를 다시 연 경우)와 접기·펼치기(주소 그대로)는 옮기지 않는다:
 *   사용자가 조작하던 칩·시트 단추에서 포커스를 빼앗지 않는다.
 * 스크롤은 `ScrollRestoration`이 맡으므로 포커스는 스크롤을 움직이지 않는다(`preventScroll`).
 */
export function useScreenFocus(container: RefObject<HTMLElement | null>, screenKey: number) {
  const location = useLocation()
  const navigationType = useNavigationType()
  const previous = useRef<Shown | null>(null)

  useEffect(() => {
    const before = previous.current
    previous.current = { key: location.key, pathname: location.pathname, screenKey }
    // 첫 화면은 앱이 막 연 화면이라 옮기지 않는다. 주소 그대로(배치만 바뀜)도 옮기지 않는다.
    if (before === null || before.key === location.key) return
    const root = container.current
    if (!root) return

    const pop = navigationType === NavigationType.Pop
    if (!pop && before.pathname === location.pathname) return

    const heading = root.querySelector<HTMLElement>('h1')
    const selectedRow = () => root.querySelector<HTMLElement>('[aria-current="page"]')
    const openDetailHeading = root.querySelector<HTMLElement>('[data-slot="detail-pane"][data-open] h1')

    let target: HTMLElement | null
    if (before.screenKey !== screenKey) target = pop ? (selectedRow() ?? heading) : heading
    else if (openDetailHeading) target = openDetailHeading
    // 묶음 안에서 상세가 닫힌 REPLACE(목록 조건 바꾸기)는 조작하던 자리를 지킨다.
    else target = pop ? (selectedRow() ?? heading) : null

    target?.focus({ preventScroll: true })
  }, [container, location.key, location.pathname, navigationType, screenKey])
}
