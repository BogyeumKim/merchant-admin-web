import { z } from 'zod'

/**
 * 앱 ↔ 웹 메시지 계약 (version 1). 형태: `{ type, version: 1, id?, payload }`.
 * 앱 → 웹 메시지는 출처를 보장할 수 없으므로 모두 zod로 검증하고, 모르는 메시지는 버린다.
 * 계약을 바꾸면 앱의 `shared/ui/web-screen`도 함께 바꾼다.
 * 버전은 그대로 두고 하위 호환으로만 넓힌다: `nav.open`·`scope`(앱 → 웹), `scope.select`(웹 → 앱)는 2026-11-29 추가.
 */
export const BRIDGE_VERSION = 1

/**
 * 앱 → 웹 메시지 문자열 길이 상한(UTF-16 글자 수). `JSON.parse` 전에 이보다 긴 문자열은 버린다:
 * 모양 검증 전에 큰 문자열을 파싱하느라 메인 스레드를 오래 붙잡지 않게 한다.
 * 가장 긴 정상 메시지는 `auth.token`(토큰 4096자 + 봉투·나머지 필드 수백 자)이라 4배 여유를 둔다.
 */
export const INBOUND_MESSAGE_MAX_LENGTH = 16_384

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
  /**
   * 시스템 글꼴 배율(iOS Dynamic Type, Android 글꼴 크기). 두 플랫폼 모두 보내고 웹이 루트 font-size로만 적용한다:
   * rem이 함께 커져야 큰 화면 격자(`CardGrid`)·줄바꿈 기준이 큰 글꼴에서 1칸으로 떨어진다. Android `textZoom`은 100으로
   * 고정한다(글자만 키우면 rem 기준이 안 바뀌고, 함께 쓰면 두 번 커진다).
   */
  fontScale: z.number().min(0.5).max(3).optional(),
  /** 앱이 강제한 테마. 없거나 `null`이면 시스템(`prefers-color-scheme`)을 따른다. */
  colorScheme: z.enum(['light', 'dark']).nullable().optional(),
  /** 앱 언어를 바꾼 경우. 처음 언어는 `auth.token`의 `locale`로 온다. */
  locale: z.enum(LOCALES).optional(),
})

const emptyPayload = z.object({}).strict()

/**
 * `nav.open` 경로의 1차 관문: 512자 이하, RFC 3986 문자만.
 * 탭 루트·허용 목록·점 세그먼트·인코딩 우회 검사는 `entities/menu`의 `resolveNavPath`가 다시 한다.
 */
export const NAV_PATH_MAX_LENGTH = 512
const navPathSchema = z
  .string()
  .min(1)
  .max(NAV_PATH_MAX_LENGTH)
  .regex(/^[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]+$/)

/**
 * 범위 경로: `"all"` 또는 `"<단계>:<불투명 ID>"`. 128자 이하, `[A-Za-z0-9_\-:]`만.
 * 단계 이름과 나누는 규칙은 `entities/merchant`가 다시 확인한다. URL·로그·저장소에 넣지 않는다.
 */
export const SCOPE_PATH_MAX_LENGTH = 128
export const scopePathSchema = z
  .string()
  .min(1)
  .max(SCOPE_PATH_MAX_LENGTH)
  .regex(/^[A-Za-z0-9_\-:]+$/)

export const inboundMessageSchema = z.discriminatedUnion('type', [
  envelope('auth.token', authTokenPayload),
  envelope('auth.cleared', emptyPayload),
  envelope('nav.back', emptyPayload),
  envelope('tab.reselect', emptyPayload),
  envelope('prefs', prefsPayload),
  /** 앱이 탭 안 화면을 열어 달라고 한다(앱 홈 바로가기 등). 웹은 이 탭 루트 아래 허용 경로만 history push로 연다. 응답 없음. */
  envelope('nav.open', z.object({ path: navPathSchema })),
  /** 다른 탭에서 고른 범위(앱이 메모리에 두고 모든 탭에 보낸다). 같은 값이면 웹이 무시한다. */
  envelope('scope', z.object({ path: scopePathSchema })),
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

/** 앱 하단 탭(WebView 하나씩). 카탈로그 `TABS`(entities/menu)와 같은 값이다. */
export const APP_TABS = ['transactions', 'settlement', 'menu'] as const
export type AppTab = (typeof APP_TABS)[number]

type OutboundPayloads = {
  'bridge.ready': { webVersion: string }
  'auth.request': Record<string, never>
  'auth.unauthorized': { code: string; gen: number }
  'auth.signOutRequest': Record<string, never>
  'session.activity': { at: number }
  'nav.state': { path: string; canGoBack: boolean }
  /** 웹에 없는 네이티브 화면(예: 설정 = 비밀번호 변경·알림 설정)을 앱에 열어 달라고 요청한다. */
  'nav.openNative': { screen: NativeScreen }
  /**
   * 다른 탭 WebView의 화면을 열어 달라고 요청한다(예: 알림 → 거래 상세). `path`는 웹이 대상 탭 기준 `resolveNavPath`로
   * 검증·다시 조립한 경로만 싣는다. 앱은 그 탭으로 바꾸고 그 탭 WebView에 `nav.open`으로 넘긴다(받는 쪽이 다시 검증한다).
   * 2026-12-06 추가(하위 호환: 앱이 모르면 무시한다).
   */
  'nav.openTab': { tab: AppTab; path: string }
  /** 웹은 점검·필수 업데이트를 직접 그리지 않고 앱의 차단 화면 흐름으로 넘긴다. */
  'api.blocking': {
    code: BlockingCode
    data?: { startedAt?: string; endsAt?: string; minAppVersion?: string }
  }
  /**
   * 오류 코드만(메시지·스택·경로 없음). 앱이 Sentry로 넘긴다. `apiStatus`·`apiCode`는 `code: 'API_ERROR'`일 때만.
   * 2026-12-20 `webVersion`·`CHUNK_LOAD_ERROR`·`API_ERROR` 추가(하위 호환: 앱이 모르는 키는 버린다).
   */
  'error.report': { code: string; webVersion: string; apiStatus?: number; apiCode?: string }
  /** 웹에서 범위를 골랐다(`"all"` 또는 `"<단계>:<ID>"`, `scopePathSchema` 형식). 앱은 메모리에 두고 열린 모든 탭(보낸 탭 포함)에 `scope`로 보낸다. */
  'scope.select': { path: string }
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
