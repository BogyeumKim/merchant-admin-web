import type { FaqCategory } from './faq-api'

/** 화면 확인용 예시 질문. 답변은 실제 정책이 아니다. */
const ROWS: { category: FaqCategory; question: string; answer: string[] }[] = [
  {
    category: 'payment',
    question: '결제를 취소하려면 어떻게 하나요?',
    answer: [
      '예시 답변이에요. 거래내역에서 취소할 거래를 골라 취소를 요청할 수 있어요.',
      '부분 취소 가능 여부는 결제 수단마다 달라요.',
    ],
  },
  {
    category: 'payment',
    question: '문자로 결제를 요청할 수 있나요?',
    answer: ['예시 답변이에요. 문자 결제 요청 기능을 쓰는 가맹점이면 거래 탭에서 보낼 수 있어요.'],
  },
  {
    category: 'payment',
    question: '결제가 실패한 이유는 어디서 보나요?',
    answer: ['예시 답변이에요. 거래 탭의 거래 실패 내역에서 건마다 실패 사유를 볼 수 있어요.'],
  },
  {
    category: 'settlement',
    question: '정산금은 언제 들어오나요?',
    answer: ['예시 답변이에요. 계약한 정산 주기(D+n)에 따라 들어와요.', '주말·공휴일에는 다음 영업일에 들어와요.'],
  },
  {
    category: 'settlement',
    question: '정산이 보류됐다고 나와요.',
    answer: [
      '예시 답변이에요. 정산 보류는 확인이 필요한 거래가 있을 때 생겨요. 보류 사유와 해제 조건은 정산 내역 상세에서 볼 수 있어요.',
    ],
  },
  {
    category: 'settlement',
    question: '수수료는 어떻게 계산되나요?',
    answer: ['예시 답변이에요. 결제 수단별 계약 수수료율에 부가세를 더해 계산해요.'],
  },
  {
    category: 'cashReceipt',
    question: '현금영수증은 앱에서 발행할 수 있나요?',
    answer: ['예시 답변이에요. 앱에서는 발행 내역만 볼 수 있어요. 발행·취소는 PC 가맹점관리자에서 할 수 있어요.'],
  },
  {
    category: 'cashReceipt',
    question: '소득공제와 지출증빙은 무엇이 다른가요?',
    answer: ['예시 답변이에요. 소득공제는 개인 고객용, 지출증빙은 사업자 고객용 현금영수증이에요.'],
  },
  {
    category: 'account',
    question: '비밀번호를 바꾸고 싶어요.',
    answer: ['예시 답변이에요. 전체메뉴 → 설정에서 비밀번호를 바꿀 수 있어요.'],
  },
  {
    category: 'account',
    question: '가맹점이 여러 곳이에요. 한 계정으로 볼 수 있나요?',
    answer: ['예시 답변이에요. 그룹 계정이면 소속 가맹점의 내역을 함께 볼 수 있어요.'],
  },
  {
    category: 'app',
    question: '금액을 가리고 싶어요.',
    answer: ['예시 답변이에요. 앱 설정의 금액 숨기기를 켜면 모든 화면의 금액이 가려져요.'],
  },
  {
    category: 'app',
    question: '글자를 크게 볼 수 있나요?',
    answer: ['예시 답변이에요. 휴대폰의 글자 크기 설정을 따라 커져요.'],
  },
]

export function buildFaqList() {
  return { items: ROWS.map((row, index) => ({ id: `faq-${index + 1}`, ...row })) }
}
