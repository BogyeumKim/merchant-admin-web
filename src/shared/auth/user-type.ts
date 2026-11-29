import { z } from 'zod'

/**
 * 로그인 계정 유형(서버 USR_TYPE). 0 CO_NO(사업자번호), 1 MID(단일 가맹점), 2 GID, 3 L3_VID, 4 L2_VID, 5 L1_VID, 9 VGRP.
 * 서버가 서명한 액세스 토큰(JWT)의 클레임에서 읽는다. 앱이 따로 보낸 값은 조작될 수 있어 쓰지 않는다.
 * **화면 분기용일 뿐이다**(예: 기능 상태를 MID API로 받을지 그룹 요약 API로 받을지). 권한 판단은 서버가 한다.
 * 서명은 검증하지 않는다: 토큰을 고치면 서버가 401을 주므로, 결국 서버가 집행하는 권한과 같은 값만 쓰게 된다.
 * 서버 의견(main bbf8563): "액세스 토큰은 관례상 클라이언트에게 불투명한 값이라 이 클레임은 화면 분기용 보조 수단이다.
 * 권한은 서버가 판단하고, 어긋나면 403 폴백으로 맞춘다."
 */
export const USER_TYPES = [0, 1, 2, 3, 4, 5, 9] as const
export type UserType = (typeof USER_TYPES)[number]

/**
 * 클레임 이름(서버 main bbf8563 확정): `userType`, JSON number. 발급된 액세스 토큰에는 늘 들어 있다.
 * payload에는 sub(로그인 아이디) 등 다른 필드도 있지만 이 클레임 하나만 읽는다(식별자는 꺼내지 않는다).
 */
export const USER_TYPE_CLAIM = 'userType'

/** 허용 목록 밖 숫자·문자열은 실패(→ null). */
const userTypeSchema = z.literal(USER_TYPES)

/** 클레임 하나만 검증한다. `z.object`는 모르는 키를 결과에서 버리므로 sub 같은 식별자가 결과에 남지 않는다. */
const payloadSchema = z.object({ [USER_TYPE_CLAIM]: userTypeSchema })

function decodeBase64Url(segment: string): string {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
  const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0))
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
}

/**
 * JWT payload에서 계정 유형을 꺼낸다. JWT가 아니거나 디코드 실패·클레임 없음·잘못된 값이면 `null`.
 * 토큰과 payload 원문은 로그·저장소·브리지·쿼리 키에 넣지 않는다(이 함수도 예외 내용을 버린다).
 */
export function decodeUserType(token: string): UserType | null {
  const parts = token.split('.')
  const payload = parts[1]
  if (parts.length !== 3 || !payload) return null
  let json: unknown
  try {
    json = JSON.parse(decodeBase64Url(payload))
  } catch {
    return null
  }
  const parsed = payloadSchema.safeParse(json)
  return parsed.success ? parsed.data[USER_TYPE_CLAIM] : null
}
