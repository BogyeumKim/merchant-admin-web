import type { z } from 'zod'

import { ApiError } from './errors'

/**
 * 서버 API가 생기기 전의 더미 응답 도우미. 운영 빌드에도 들어가므로(화면을 미리 볼 수 있게) 값은 누가 봐도 가짜여야 한다.
 * 실제 API로 바꿀 때는 `dummyResponse(schema, build, { signal })` 한 줄을 `apiJson(path, schema, { signal })`로 바꾸고
 * 더미 생성 파일(`*-dummy.ts`)을 지운다.
 */

/** 화면의 로딩 상태가 보이도록 넣는 지연. 100ms보다 길어야 스켈레톤이 보인다. */
export const DUMMY_DELAY_MS = 400

type DummyOptions = {
  signal?: AbortSignal
  delayMs?: number
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason as Error)
      return
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    function onAbort() {
      clearTimeout(timer)
      reject(signal?.reason as Error)
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

/**
 * `apiJson`과 같은 모양: 지연 후 `build()` 결과를 `schema`로 검증해 돌려준다.
 * 검증 실패는 `apiJson`처럼 `INVALID_RESPONSE`(더미와 스키마가 어긋났다는 뜻). 취소는 `signal`을 따른다.
 */
export async function dummyResponse<T>(
  schema: z.ZodType<T>,
  build: () => unknown,
  { signal, delayMs = DUMMY_DELAY_MS }: DummyOptions = {},
): Promise<T> {
  if (delayMs > 0) await wait(delayMs, signal)
  const parsed = schema.safeParse(build())
  if (!parsed.success) throw new ApiError({ status: 200, code: 'INVALID_RESPONSE' })
  return parsed.data
}

export type SeededRandom = {
  /** 0 이상 1 미만 */
  next: () => number
  /** min 이상 max 이하 정수 */
  int: (min: number, max: number) => number
  pick: <T>(items: readonly T[]) => T
  chance: (probability: number) => boolean
}

/**
 * 시드가 같으면 늘 같은 순서를 내는 난수(mulberry32). 더미 목록을 새로고침·페이지 이동마다 같게 만든다.
 * `Math.random`을 쓰지 않는다: 페이지마다 값이 바뀌면 커서 페이지네이션이 겹치거나 빠진다.
 */
export function createSeededRandom(seed: number): SeededRandom {
  let state = seed >>> 0
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    pick: <T>(items: readonly T[]): T => {
      const item = items[Math.floor(next() * items.length)]
      if (item === undefined) throw new Error('pick: empty list')
      return item
    },
    chance: (probability) => next() < probability,
  }
}
