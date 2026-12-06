import { ApiError } from '@/shared/api'

/** 실제 약관이 아니다. 본문 모두 "예시"를 드러낸다. */
const TERMS = [
  { id: 'service', title: '서비스 이용약관', effectiveDate: '2026-01-01' },
  { id: 'privacy', title: '개인정보 처리방침', effectiveDate: '2026-03-01' },
  { id: 'electronic-finance', title: '전자금융거래 이용약관', effectiveDate: '2026-01-01' },
] as const

export function buildTermsList() {
  return { items: TERMS.map((terms) => ({ ...terms })) }
}

export function buildTermsDetail(id: string) {
  const terms = TERMS.find((row) => row.id === id)
  if (!terms) throw new ApiError({ status: 404, code: 'UNKNOWN' })
  return {
    ...terms,
    sections: [
      {
        heading: '제1조 (목적) [예시]',
        paragraphs: [
          `이 문서는 "${terms.title}" 화면을 확인하려고 넣은 예시 문구예요. 실제 약관이 아니에요.`,
          '실제 약관이 정해지면 서버에서 받은 본문으로 바뀌어요.',
        ],
      },
      {
        heading: '제2조 (정의) [예시]',
        paragraphs: ['1. "회사"는 예시 회사를 말해요.', '2. "가맹점"은 예시 가맹점(테스트 가맹점 1호점 등)을 말해요.'],
      },
      {
        heading: '제3조 (긴 문단 예시) [예시]',
        paragraphs: [
          '글자 크기를 키웠을 때 줄바꿈과 문단 간격이 자연스러운지 확인하려고 일부러 길게 쓴 문단이에요. 법적 효력이 없는 예시 문구이며 어떤 권리나 의무도 정하지 않아요.',
        ],
      },
    ],
  }
}
