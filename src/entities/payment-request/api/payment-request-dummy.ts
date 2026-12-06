import { dummyMerchantIdsInScope, getDummyMerchants } from '@/entities/merchant'
import {
  ApiError,
  createSeededRandom,
  dummyNowMs,
  matchesDummyQuery,
  paginateDummy,
  sortDummy,
  type CursorPageParams,
} from '@/shared/api'
import { toDateKey, todayKey } from '@/shared/lib/date'

import type {
  DeliveryFailureReason,
  LinkStatus,
  PaymentRequestChannel,
  PaymentRequestDetail,
  PaymentRequestFilters,
  SendPaymentRequestInput,
} from './payment-request-api'

/**
 * 결제 요청 더미 생성기. 서버 API가 생기면 이 파일을 지운다.
 * 값은 누가 봐도 가짜: 상품명 "샘플 상품 A", 성명은 가린 형태(홍*동)만, 번호는 010-****-NNNN, 카드번호 앞 6자리는 000000.
 */

const SEED: Record<PaymentRequestChannel, number> = { sms: 20261129, kakao: 20261130 }
const ROW_COUNT = 140
const PRODUCT_NAMES = ['샘플 상품 A', '샘플 상품 B', '샘플 상품 C', '샘플 상품 D', '샘플 상품 E', '샘플 상품 F']
const MASKED_NAMES = ['홍*동', '김*수', '이*영', '박*민', '최*', '정*호']
const EXPIRY_CHOICES_HOURS = [24, 72, 168]

const iso = (ms: number) => new Date(ms).toISOString()

function buildRows(channel: PaymentRequestChannel, dayKey: string): PaymentRequestDetail[] {
  // 생성 기준 시각: 더미의 "지금"(그날 9시). 실제 지금 시각을 쓰면 여는 시각·기기마다 발송 시각·만료 여부가 달라진다.
  const now = dummyNowMs(dayKey)
  const random = createSeededRandom(SEED[channel])
  const rows: PaymentRequestDetail[] = []
  let cursorMs = now - random.int(5, 90) * 60_000

  for (let index = 0; index < ROW_COUNT; index += 1) {
    // 최근 발송 순. 하루 0~3건 정도가 되게 간격을 둔다.
    cursorMs -= random.int(20, 60 * 18) * 60_000
    const sentMs = cursorMs
    const expiresMs = sentMs + random.pick(EXPIRY_CHOICES_HOURS) * 60 * 60_000
    const alive = expiresMs > now

    const deliveryFailed = random.chance(0.08)
    const failureReason: DeliveryFailureReason | null = deliveryFailed
      ? random.pick<DeliveryFailureReason>(
          channel === 'kakao' ? ['invalidNumber', 'notKakaoUser', 'unknown'] : ['invalidNumber', 'blocked', 'unknown'],
        )
      : null

    // 전달 실패는 결제될 수 없다: 발송됨(살아 있음) 또는 만료·취소.
    let linkStatus: LinkStatus
    if (deliveryFailed) linkStatus = alive ? 'sent' : random.pick<LinkStatus>(['expired', 'canceled'])
    else if (alive) linkStatus = random.pick<LinkStatus>(['sent', 'sent', 'paid', 'canceled'])
    else linkStatus = random.pick<LinkStatus>(['paid', 'paid', 'paid', 'expired', 'canceled'])

    const paidMs = Math.min(sentMs + random.int(2, 600) * 60_000, now - 60_000)
    const canceledMs = Math.min(sentMs + random.int(10, 900) * 60_000, now - 60_000)

    rows.push({
      id: `${channel}-${String(100000 + index)}`,
      channel,
      linkStatus,
      productName: random.pick(PRODUCT_NAMES),
      amount: random.int(1, 400) * 1_000,
      maskedCustomerName: random.pick(MASKED_NAMES),
      maskedPhone: `010-****-${String(random.int(0, 9999)).padStart(4, '0')}`,
      sentAt: iso(sentMs),
      delivery: { status: deliveryFailed ? 'failed' : 'delivered', failureReason },
      expiresAt: iso(expiresMs),
      canceledAt: linkStatus === 'canceled' ? iso(canceledMs) : null,
      payment:
        linkStatus === 'paid'
          ? {
              paidAt: iso(paidMs),
              approvalNumber: String(random.int(10_000_000, 99_999_999)),
              cardName: '샘플카드',
              maskedCardNumber: `0000-00**-****-${String(random.int(0, 9999)).padStart(4, '0')}`,
            }
          : null,
    })
  }
  return rows
}

/**
 * 생성한 더미 목록. 오늘 날짜 키마다 한 번만 만든다: 같은 날에는 페이지를 넘겨도 목록이 같고,
 * 자정을 넘겨 열어 둔 화면도 모듈을 불러온 날이 아니라 오늘 기준으로 다시 만들어 다른 더미와 같은 날을 쓴다.
 */
let seededCache: { dayKey: string; rows: Record<PaymentRequestChannel, PaymentRequestDetail[]> } | null = null

function seeded(channel: PaymentRequestChannel): PaymentRequestDetail[] {
  const dayKey = todayKey()
  if (seededCache?.dayKey !== dayKey) {
    seededCache = { dayKey, rows: { sms: buildRows('sms', dayKey), kakao: buildRows('kakao', dayKey) } }
  }
  return seededCache.rows[channel]
}

/** 이 세션에서 보낸 요청(메모리에만, 새로고침하면 사라진다). 성명·번호 원문은 남기지 않고 가린 값만 둔다. */
const sentInSession: Record<PaymentRequestChannel, PaymentRequestDetail[]> = { sms: [], kakao: [] }

const allRows = (channel: PaymentRequestChannel) => [...sentInSession[channel], ...seeded(channel)]

/** 서버가 할 마스킹 흉내: 첫 글자와 (3자 이상이면) 끝 글자만 남긴다. 홍길동 → 홍*동, 홍길 → 홍*. */
function maskName(name: string): string {
  const chars = Array.from(name)
  if (chars.length <= 1) return '*'
  if (chars.length === 2) return `${chars[0] ?? ''}*`
  return `${chars[0] ?? ''}${'*'.repeat(chars.length - 2)}${chars.at(-1) ?? ''}`
}

/**
 * 더미 행이 속한 가맹점(범위 거르기용). 응답 타입에는 가맹점이 없어서 행 순서로 정해 둔다(거래 더미처럼 앞 30곳에 나눔).
 * 이 세션에서 보낸 행은 가맹점을 모르므로 범위와 상관없이 보인다. 서버가 생기면 범위 거르기는 서버가 한다.
 */
const MAX_ROW_MERCHANTS = 30
function rowMerchantIds(channel: PaymentRequestChannel): Map<string, string> {
  const merchants = getDummyMerchants().slice(0, MAX_ROW_MERCHANTS)
  const result = new Map<string, string>()
  seeded(channel).forEach((row, index) => {
    const merchant = merchants[index % merchants.length]
    if (merchant) result.set(row.id, merchant.id)
  })
  return result
}

export function buildPaymentRequestPage(filters: PaymentRequestFilters, page: CursorPageParams) {
  const merchantIds = dummyMerchantIdsInScope(filters.scope)
  const rowMerchants = merchantIds === null ? null : rowMerchantIds(filters.channel)
  const rows = allRows(filters.channel).filter((row) => {
    const dateKey = toDateKey(row.sentAt)
    if (dateKey < filters.from || dateKey > filters.to) return false
    if (filters.minAmount !== undefined && row.amount < filters.minAmount) return false
    if (filters.maxAmount !== undefined && row.amount > filters.maxAmount) return false
    if (!matchesDummyQuery(filters.query, [row.productName])) return false
    if (merchantIds !== null) {
      const merchantId = rowMerchants?.get(row.id)
      if (merchantId !== undefined && !merchantIds.has(merchantId)) return false
    }
    return filters.status === undefined || row.linkStatus === filters.status
  })
  const total = { count: rows.length, amount: rows.reduce((sum, row) => sum + row.amount, 0), canceledCount: 0 }
  return { ...paginateDummy(sortDummy(rows, filters.sort), page), total }
}

export function buildPaymentRequestDetail(channel: PaymentRequestChannel, id: string) {
  const row = allRows(channel).find((entry) => entry.id === id)
  if (!row) throw new ApiError({ status: 404, code: 'UNKNOWN' })
  return row
}

/** 더미 실패: 끝 4자리가 0000인 번호로 보내면 서버 오류를 낸다(오류 안내 화면 확인용). */
export function buildSentPaymentRequest(input: SendPaymentRequestInput) {
  if (input.customerPhone.endsWith('0000')) throw new ApiError({ status: 500, code: 'UNKNOWN' })

  const sentMs = Date.now()
  const id = `${input.channel}-s${String(sentInSession[input.channel].length + 1)}`
  sentInSession[input.channel].unshift({
    id,
    channel: input.channel,
    linkStatus: 'sent',
    productName: input.productName,
    amount: input.amount,
    maskedCustomerName: maskName(input.customerName),
    maskedPhone: `${input.customerPhone.slice(0, 3)}-****-${input.customerPhone.slice(-4)}`,
    sentAt: iso(sentMs),
    delivery: { status: 'delivered', failureReason: null },
    // 결제 서버가 만료 시각을 줄지 미정이라 더미에서도 비운다.
    expiresAt: null,
    canceledAt: null,
    payment: null,
  })
  return { id, sentAt: iso(sentMs) }
}
