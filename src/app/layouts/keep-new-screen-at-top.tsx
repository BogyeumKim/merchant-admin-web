import { Component, type Key } from 'react'

import { keepAtTop } from './keep-at-top'

type Props = { screenKey: Key; locationKey: string }

/**
 * 이동해서 새 화면이 되면 `keepAtTop`을 건다. `ScrollRestoration` 뒤에 둔다(라우터가 위치를 정한 다음에 본다).
 * 저장한 위치로 돌아간 뒤로가기는 맨 위가 아니므로 걸지 않는다.
 * 이전 화면의 위치는 DOM이 바뀌기 직전에만 읽을 수 있고, 그 자리는 클래스의 `getSnapshotBeforeUpdate`뿐이다(훅에는 없다).
 */
export class KeepNewScreenAtTop extends Component<Props> {
  private stop: (() => void) | undefined

  override getSnapshotBeforeUpdate() {
    return window.scrollY
  }

  override componentDidUpdate(previous: Props, _state: unknown, previousY: number) {
    if (previous.locationKey === this.props.locationKey) return
    this.stop?.()
    if (previous.screenKey !== this.props.screenKey && previousY > 0 && window.scrollY === 0)
      this.stop = keepAtTop(previousY)
  }

  override componentWillUnmount() {
    this.stop?.()
  }

  override render() {
    return null
  }
}
