import { useEffect, useEffectEvent } from 'react'

import { onAppMessage } from './bridge'
import type { InboundOf, InboundType } from './messages'

/** 특정 종류의 앱 메시지를 컴포넌트에서 구독한다. 핸들러는 항상 최신 렌더 값을 본다. */
export function useAppMessage<T extends InboundType>(type: T, handler: (message: InboundOf<T>) => void): void {
  const onMessage = useEffectEvent(handler)

  useEffect(
    () =>
      onAppMessage((message) => {
        if (message.type === type) onMessage(message as InboundOf<T>)
      }),
    [type],
  )
}
