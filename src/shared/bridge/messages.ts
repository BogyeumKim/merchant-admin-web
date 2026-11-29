import { z } from 'zod'

/**
 * 앱 ↔ 웹 메시지 계약 (version 1). 형태: `{ type, version: 1, id?, payload }`.
 * 앱 → 웹 메시지는 출처를 보장할 수 없으므로 모두 zod로 검증하고, 모르는 메시지는 버린다.
 * 계약을 바꾸면 앱의 `shared/ui/web-screen`도 함께 바꾼다.
 */
export const BRIDGE_VERSION = 1

export const LOCALES = ['ko', 'en'] as const
export type Locale = (typeof LOCALES)[number]

export const APP_PLATFORMS = ['IOS', 'ANDROID'] as const
export type AppPlatform = (typeof APP_PLATFORMS)[number]

const envelope = <TType extends string, TPayload extends z.ZodType>(type: TType, payload: TPayload) =>
  z.object({
    type: z.literal(type),
    version: z.literal(BRIDGE_VERSION),
    id: z.string().max(64).optional(),
    payload,
  })

/** 서버가 요구하는 `X-App-Version` 형식(엄격한 major.minor.patch). */
const appVersionSchema = z.string().regex(/^\d+\.\d+\.\d+$/)

// ---------- 앱 → 웹 ----------

const authTokenPayload = z
  .object({
    token: z.string().min(1).max(4096),
    /** 세션 세대. 로그인·토큰 교체마다 앱이 올린다. 낮은 세대는 무시한다. */
    gen: z.number().int().nonnegative(),
    reason: z.enum(['initial', 'rotated']),
    locale: z.enum(LOCALES),
    /** 앱이 서버에 보내는 것과 같은 값. 앱이 버전을 읽지 못하면 둘 다 `null`(헤더 생략). */
    appVersion: appVersionSchema.nullable(),
    appPlatform: z.enum(APP_PLATFORMS).nullable(),
  })
  .refine((p) => (p.appVersion === null) === (p.appPlatform === null), {
    error: 'appVersion and appPlatform must be sent together',
  })

const prefsPayload = z.object({
  hideAmounts: z.boolean(),
  /** iOS Dynamic Type 배율. Android는 WebView `textZoom`이 처리하므로 보내지 않는다(이중 적용 방지). */
  fontScale: z.number().min(0.5).max(3).optional(),
  /** 앱이 강제한 테마. 없거나 `null`이면 시스템(`prefers-color-scheme`)을 따른다. */
  colorScheme: z.enum(['light', 'dark']).nullable().optional(),
  /** 앱 언어를 바꾼 경우. 처음 언어는 `auth.token`의 `locale`로 온다. */
  locale: z.enum(LOCALES).optional(),
})

const emptyPayload = z.object({}).strict()

export const inboundMessageSchema = z.discriminatedUnion('type', [
  envelope('auth.token', authTokenPayload),
  envelope('auth.cleared', emptyPayload),
  envelope('nav.back', emptyPayload),
  envelope('tab.reselect', emptyPayload),
  envelope('prefs', prefsPayload),
])

export type InboundMessage = z.infer<typeof inboundMessageSchema>
export type InboundType = InboundMessage['type']
export type InboundOf<T extends InboundType> = Extract<InboundMessage, { type: T }>

// ---------- 웹 → 앱 ----------
// 토큰·개인정보를 절대 싣지 않는다. 앱도 이 메시지를 신뢰하지 않는 입력으로 검증한다.

export type BlockingCode = 'MAINTENANCE' | 'UPDATE_REQUIRED'

/** 웹이 열어 달라고 요청할 수 있는 앱 네이티브 화면(허용 목록). 앱은 모르는 값을 무시한다. */
export const NATIVE_SCREENS = ['settings'] as const
export type NativeScreen = (typeof NATIVE_SCREENS)[number]

type OutboundPayloads = {
  'bridge.ready': { webVersion: string }
  'auth.request': Record<string, never>
  'auth.unauthorized': { code: string; gen: number }
  'auth.signOutRequest': Record<string, never>
  'session.activity': { at: number }
  'nav.state': { path: string; canGoBack: boolean }
  /** 웹에 없는 네이티브 화면(예: 설정 = 비밀번호 변경·알림 설정)을 앱에 열어 달라고 요청한다. */
  'nav.openNative': { screen: NativeScreen }
  /** 웹은 점검·필수 업데이트를 직접 그리지 않고 앱의 차단 화면 흐름으로 넘긴다. */
  'api.blocking': {
    code: BlockingCode
    data?: { startedAt?: string; endsAt?: string; minAppVersion?: string }
  }
  'error.report': { code: string }
}

export type OutboundType = keyof OutboundPayloads

export type OutboundMessage<T extends OutboundType = OutboundType> = {
  type: T
  version: typeof BRIDGE_VERSION
  /** 요청에 대한 응답이면 그 요청의 `id`(예: `nav.back`에 대한 `nav.state`). */
  id?: string
  payload: OutboundPayloads[T]
}

export type OutboundPayload<T extends OutboundType> = OutboundPayloads[T]
