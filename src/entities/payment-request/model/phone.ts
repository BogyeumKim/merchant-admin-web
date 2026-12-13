/**
 * 받는 번호(국내 휴대폰) 입력 도우미. 입력한 번호는 화면 상태와 발송 요청 본문에만 두고
 * 로그·브리지 메시지·URL·쿼리 키에 싣지 않는다(개인정보).
 */

/**
 * 숫자만 남긴다. 휴대폰 번호는 최대 11자리. 받는 번호는 늘 국내 번호라 국가 번호(+82)는 받지 않는다(사용자 결정 2026-12-13):
 * '+'·하이픈·공백은 숫자가 아니어서 빠지고, 국가 번호를 붙여 넣으면 국내 규칙에 맞지 않아 오류로 알린다.
 */
export const toPhoneDigits = (value: string) => value.replace(/\D/g, '').slice(0, 11)

/**
 * 입력 중 자동 하이픈. 010은 3-4-4, 그 외 01X는 10자리 3-3-4 / 11자리 3-4-4.
 * 입력이 덜 끝나도 앞에서부터 끊어 보여 준다(010-1234-5).
 */
export function formatPhoneInput(value: string): string {
  const digits = toPhoneDigits(value)
  if (digits.length <= 3) return digits
  const middleLength = digits.startsWith('010') || digits.length === 11 ? 4 : 3
  if (digits.length <= 3 + middleLength) return `${digits.slice(0, 3)}-${digits.slice(3)}`
  return `${digits.slice(0, 3)}-${digits.slice(3, 3 + middleLength)}-${digits.slice(3 + middleLength)}`
}

/** 010은 11자리, 011·016~019는 10~11자리. */
export const isValidMobilePhone = (digits: string) => /^010\d{8}$/.test(digits) || /^01[16-9]\d{7,8}$/.test(digits)

/**
 * 가린 번호 "010-****-1234"(발송 내역의 `maskedPhone`과 같은 모양). 보낸 뒤 완료 화면에서 어디로 보냈는지 확인하는 데만 쓴다.
 * 가운데 자리를 가려 화면에 남는 개인정보를 줄인다.
 */
export const maskPhone = (digits: string) => `${digits.slice(0, 3)}-****-${digits.slice(-4)}`
