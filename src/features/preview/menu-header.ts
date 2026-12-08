import { useLayoutEffect } from 'react'
import { z } from 'zod'

import { getPrefs } from '@/shared/model/prefs-store'

/**
 * 전체메뉴 탭 머리 배치 비교 시안(`/preview/menu-header`)의 표. 개발 서버 전용.
 * A = 지금 머리(이름 줄 오른쪽에 링크, 자리가 모자라면 링크가 아래로 내려감), B = 제안(링크를 이름 위 자기 줄 오른쪽에 고정).
 * 이름 값은 누가 봐도 가짜인 더미다.
 */
export const HEADER_VARIANTS = ['a', 'b'] as const
export type HeaderVariant = (typeof HEADER_VARIANTS)[number]

export const HEADER_STATES = ['loading', 'short', 'long', 'error'] as const
export type HeaderState = (typeof HEADER_STATES)[number]

export const HEADER_SCALES = [1, 2] as const
export type HeaderScale = (typeof HEADER_SCALES)[number]

export const VARIANT_LABELS: Record<HeaderVariant, string> = { a: 'A 현재', b: 'B 제안' }

export const STATE_LABELS: Record<HeaderState, string> = {
  loading: '응답 전(자리표시)',
  short: '짧은 이름',
  long: '긴 이름',
  error: '실패("-")',
}

/** 상태별 이름 값. 응답 전·실패는 이름 대신 자리표시·"-"를 그린다. */
export const STATE_NAMES: Record<'short' | 'long', string> = {
  short: '테스트 가맹점',
  long: '테스트 가맹점 본사 서울특별시 강남구 지점 운영 법인',
}

/** 비교 틀 폭: 흔한 안드로이드 폰 폭(411dp). */
export const FRAME_WIDTH = 411

export function frameKey(variant: HeaderVariant, state: HeaderState, scale: HeaderScale) {
  return `${variant}-${state}-${scale}`
}

export function framePath(variant: HeaderVariant, state: HeaderState, scale: HeaderScale) {
  return `/preview/menu-header/frame?variant=${variant}&state=${state}&scale=${scale}`
}

/** 틀(iframe) → 비교 화면 메시지: 머리 아래 내용(검색칸) 위끝 y와 문서 높이(틀 높이를 맞춘다). */
export const frameMeasureSchema = z.object({
  type: z.literal('menu-header-preview.measure'),
  key: z.string(),
  contentTop: z.number(),
  height: z.number(),
})
export type FrameMeasure = z.infer<typeof frameMeasureSchema>

export function parseFrameParams(params: URLSearchParams) {
  const variant = HEADER_VARIANTS.find((value) => value === params.get('variant')) ?? 'a'
  const state = HEADER_STATES.find((value) => value === params.get('state')) ?? 'loading'
  const scale = HEADER_SCALES.find((value) => String(value) === params.get('scale')) ?? 1
  return { variant, state, scale }
}

/** 시안 문서(<html>)에 밝은 테마·글자 배율을 입히고, 떠나면 앱 prefs 값으로 되돌린다. 비교 화면과 틀이 같이 쓴다. */
export function useLightPreviewRoot(scale: number) {
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.theme = 'light'
    root.style.fontSize = scale === 1 ? '' : `${scale * 100}%`
    return () => {
      const prefs = getPrefs()
      if (prefs.colorScheme) root.dataset.theme = prefs.colorScheme
      else delete root.dataset.theme
      root.style.fontSize = prefs.fontScale === 1 ? '' : `${prefs.fontScale * 100}%`
    }
  }, [scale])
}
