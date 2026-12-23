/**
 * 웹이 다루는 오류 코드. 앱(`korpay-merchant-admin/src/shared/api/errors.ts`)과 같은 이름을 쓴다.
 * 로그인 전용 코드(OTP, 잠김 등)는 웹 API에서 오지 않아 뺐다.
 */
export const ERROR_CODES = [
  'UNKNOWN',
  'MAINTENANCE',
  'UPDATE_REQUIRED',
  'TOO_MANY_REQUESTS',
  // 401은 서버 코드를 그대로 앱에 넘긴다(문구는 앱이 정함): TOKEN_EXPIRED = 12시간 수명 만료, SESSION_EXPIRED = 15분 무활동,
  // UNAUTHORIZED = 만료가 아닌 인증 실패(위조·형식 불량·토큰 없음). 만료로 바꿔 넘기면 앱이 틀린 로그아웃 이유를 보여 준다.
  'TOKEN_EXPIRED',
  'UNAUTHORIZED',
  'SESSION_REPLACED',
  'SESSION_EXPIRED',
  'SESSION_STORE_UNAVAILABLE',
  'FORBIDDEN',
  'NETWORK_ERROR',
  'TIMEOUT',
  'INVALID_RESPONSE',
  // 가맹점 기능 상태 API(서버 main 0fd571b)와 요청 재검증(결제 요청 등): 계정에 가맹점이 없음(400), 쓸 수 없는 기능을 요청함(400).
  'MERCHANT_NOT_FOUND',
  'MERCHANT_FEATURE_UNAVAILABLE',
  // 알림 읽음 처리(400): 없거나 보관 기간(90일)이 지난 알림. 화면은 알리지 않고 목록을 다시 불러온다.
  'NOTIFICATION_NOT_FOUND',
  // 공지 상세(400): 없거나 지금 보이지 않는 공지(서버 main 7888f41). 화면은 "찾을 수 없어요".
  'NOTICE_NOT_FOUND',
  // 공통 입력 오류(400). 결제 요청은 `data.fieldErrors`([{ field, reason }])로 어느 칸인지 알려 준다(서버 결제 요청 샘플 API).
  'BAD_REQUEST',
  // 거래 상세(400): 없거나 이 계정 범위에서 볼 수 없는 거래. 화면은 "찾을 수 없어요"(404와 같이).
  'TRANSACTION_NOT_FOUND',
  'SETTLEMENT_NOT_FOUND',
  'FAILED_TRANSACTION_NOT_FOUND',
  'PAYMENT_REQUEST_NOT_FOUND',
  // 거래 조회(503): 거래 검색 저장소를 잠시 쓸 수 없음. 점검이 아니라 보통 불러오기 실패다(앱 차단 화면으로 넘기지 않는다).
  'TRANSACTION_SEARCH_UNAVAILABLE',
  // 서버 코드가 아니다: 아직 서버 API가 없는 자료를 운영 빌드에서 부름(`dummyResponse`). 화면은 "준비 중".
  'NOT_READY',
] as const

export type ErrorCode = (typeof ERROR_CODES)[number]

const isErrorCode = (value: unknown): value is ErrorCode => ERROR_CODES.some((code) => code === value)

/** 우리 코드 중 하나와 의미가 같은 서버 코드. */
const SERVER_CODE_ALIASES: Record<string, ErrorCode> = {
  INTERNAL_ERROR: 'UNKNOWN',
}

/** 모르는 서버 코드는 원문이 UI에 노출되지 않게 `UNKNOWN`으로 낮춘다. */
export function toErrorCode(value: unknown): ErrorCode {
  if (isErrorCode(value)) return value
  return (typeof value === 'string' ? SERVER_CODE_ALIASES[value] : undefined) ?? 'UNKNOWN'
}

export class ApiError extends Error {
  readonly status: number
  readonly code: ErrorCode
  /** 오류 envelope의 `data`(예: 점검 `startedAt`/`endsAt`, `minAppVersion`). */
  readonly extras: Readonly<Record<string, unknown>>

  constructor(init: { status: number; code: ErrorCode; message?: string; extras?: Record<string, unknown> }) {
    super(init.message ?? init.code)
    this.name = 'ApiError'
    this.status = init.status
    this.code = init.code
    this.extras = init.extras ?? {}
  }
}

export const isApiError = (error: unknown): error is ApiError => error instanceof ApiError

/** 아직 서버 API가 없는 자료(운영 빌드). 다시 불러와도 같아서 다시 시도 버튼 대신 "준비 중"만 보인다. */
export const isNotReady = (error: unknown) => isApiError(error) && error.code === 'NOT_READY'

/** `ApiError`가 아닌 throw는 모두 `UNKNOWN`으로 바꿔 UI는 오류 타입 하나만 다룬다. */
export const asApiError = (error: unknown): ApiError =>
  isApiError(error) ? error : new ApiError({ status: 0, code: 'UNKNOWN' })

/** 4xx는 다시 보내도 결과가 같다(429 제외). 401은 세션 종료, 403은 권한·업데이트. */
export const isClientError = (error: ApiError) => error.status >= 400 && error.status < 500
