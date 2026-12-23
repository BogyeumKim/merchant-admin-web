import { Component } from 'react'

/**
 * 다른 화면으로 바뀔 때 이전 화면이 지워지기 **전에** 문서를 맨 위로 올린다. 되돌릴 위치가 있으면 바로 뒤에 `ScrollRestoration`이 옮긴다.
 *
 * 지운 뒤에 올리면 늦다: 새 화면이 처음에 짧으면 문서 위치가 저절로 0이 돼 `scrollTo(0, 0)`이 아무 일도 하지 않고,
 * iOS는 화면 쪽에 남은 예전 위치를 곧 길어진 새 화면에 되돌린다(앱을 켠 뒤 처음 연 부가세 자료가 중간에서 시작했다).
 * 접기·펼치기로 주소는 그대로인데 다른 화면이 될 때는 라우터가 스크롤을 다루지 않으므로 이것만으로 맨 위에서 시작한다.
 * DOM을 바꾸기 직전에 부르는 자리는 클래스의 `getSnapshotBeforeUpdate`뿐이다(훅에는 없다).
 */
export class ScrollTopBeforeSwap extends Component<{ screenKey: string }> {
  override getSnapshotBeforeUpdate(previous: { screenKey: string }) {
    if (previous.screenKey !== this.props.screenKey) window.scrollTo(0, 0)
    return null
  }

  override componentDidUpdate() {
    // 할 일은 없다. React가 getSnapshotBeforeUpdate와 함께 두지 않으면 경고한다.
  }

  override render() {
    return null
  }
}
