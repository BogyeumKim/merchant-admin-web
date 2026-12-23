/**
 * 둘 중 하나라도 중단되면 중단되는 신호. `AbortSignal.any`와 같다: 그 함수는 iOS 17.4부터 있어 앱 최소 버전(iOS 16.4)에서는
 * 부르는 순간 오류가 나 요청이 모두 실패한다. 최소 버전이 17.4 이상이 되면 `AbortSignal.any`로 바꾼다.
 */
export function anySignal(signals: readonly AbortSignal[]): AbortSignal {
  const controller = new AbortController()
  for (const signal of signals) {
    if (signal.aborted) {
      controller.abort(signal.reason)
      break
    }
    // signal 옵션: 하나가 먼저 중단되면 나머지에 건 리스너도 함께 떨어진다.
    signal.addEventListener('abort', () => controller.abort(signal.reason), { signal: controller.signal })
  }
  return controller.signal
}
