import type { z } from 'zod'

import { ApiError } from './errors'

/**
 * 서버 API가 생기기 전의 더미 응답 도우미. 개발 서버와 테스트에서만 값을 준다(누가 봐도 가짜여야 한다).
 * 운영 빌드는 `NOT_READY`로 끝나 화면이 "-"와 "준비 중"을 보이고, 생성 파일은 번들에서 빠진다(`vite.config.ts`의 `sampleDataPlugin`).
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
  // 실제 사용자에게 가짜 금액·이름이나 가짜 "저장됨"을 보이지 않는다.
  if (import.meta.env.PROD) throw new ApiError({ status: 501, code: 'NOT_READY' })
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

/**
 * 여러 값(시드 상수, 날짜 키, 가맹점 id …)을 묶어 시드 하나로 만든다(FNV-1a).
 * 난수 하나를 여러 날·가맹점이 차례로 나눠 쓰면 가맹점 수(개발 시나리오)나 "오늘"이 바뀔 때 뒤쪽 값이 모두 밀린다.
 * 날짜·가맹점마다 따로 시드를 정하면 같은 날·같은 가맹점은 언제 어느 기기에서 열어도 같은 값이다.
 */
export function dummySeed(...parts: readonly (string | number)[]): number {
  let hash = 0x811c9dc5
  for (const char of parts.join('|')) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0
  return hash
}

/**
 * 더미 데이터의 "지금": 오늘(한국 날짜 키) 9시. 실제 지금 시각(`Date.now()`)으로 만들면 여는 시각·기기마다 행 시각이 달라지고
 * 자정 근처에서는 날짜 묶음·날짜별 합계까지 달라진다. 날짜 키만으로 정해 같은 날에는 늘 같은 값이 나오게 한다
 * (9시 전에 열면 오늘 행 몇 개가 지금보다 조금 뒤 시각으로 보인다. 더미 한정). 한국은 서머타임이 없어 +09:00으로 고정한다.
 */
export const dummyNowMs = (today: string): number => new Date(`${today}T09:00:00+09:00`).getTime()
