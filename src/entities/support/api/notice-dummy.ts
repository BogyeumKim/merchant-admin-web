import { ApiError, createSeededRandom, dummyNowMs, paginateDummy, type CursorPageParams } from '@/shared/api'
import { toDateKey, todayKey } from '@/shared/lib/date'

import type { NoticeFilters } from './notice-api'

/** 화면 확인용 가짜 공지. 제목·본문 모두 "예시"임이 드러나게 쓴다. */
const TOPICS = [
  '정산 일정 안내',
  '시스템 점검 안내',
  '앱 업데이트 안내',
  '현금영수증 발행 방법 변경 안내',
  '문자 결제 요청 기능 개선',
  '고객센터 운영 시간 변경',
  '개인정보 처리방침 개정 안내',
  '명절 연휴 정산 안내',
] as const

const NOTICE_COUNT = 34
const INSTALLMENT_NOTICE_ID = 'notice-installment-202612'

type DummyNotice = {
  id: string
  category: 'general' | 'installment'
  title: string
  /** 정렬용 게시 시각(ISO). 응답에는 한국 날짜 `date`만 싣는다. */
  publishedAt: string
  paragraphs: string[]
}

let cache: { today: string; rows: DummyNotice[] } | null = null

/** 게시 시각은 더미의 "지금"(오늘 9시)부터 거슬러 정한다(실제 지금 시각을 쓰면 여는 시각마다 날짜가 달라진다). */
function allNotices(): DummyNotice[] {
  const today = todayKey()
  if (cache?.today === today) return cache.rows
  const random = createSeededRandom(20261129)
  let at = dummyNowMs(today) - 2 * 3_600_000
  const rows: DummyNotice[] = []
  for (let index = 1; index <= NOTICE_COUNT; index += 1) {
    const topic = random.pick(TOPICS)
    const id = `notice-${index}`
    rows.push({
      id,
      category: 'general',
      title: `[예시] ${topic} (샘플 공지 ${index})`,
      publishedAt: new Date(at).toISOString(),
      paragraphs: [
        '이 글은 화면 확인용 예시 공지예요. 실제 안내가 아니에요.',
        `${topic}에 관한 내용이 이 자리에 들어가요. 서버가 본문 형식을 정하면 문단·목록·이미지 표시 방식을 맞출 거예요.`,
        '긴 문단 예시: 가맹점 관리자 앱에서 확인할 수 있는 내용과 PC 가맹점관리자에서 해야 하는 일을 나눠서 안내해요. 글자가 커져도 줄이 자연스럽게 바뀌는지 보려고 일부러 길게 적었어요.',
        '문의: 고객센터 1588-0000(예시 번호)',
      ],
    })
    at -= random.int(1, 6) * 86_400_000 + random.int(0, 12) * 3_600_000
  }
  // 앱 홈 공지 블록의 "카드사 무이자" 줄이 여는 공지(id 고정, 앱 세션과 맞춤). "최근 공지"는 notice-1로 남도록 그보다 하루 이르게 둔다.
  rows.push({
    id: INSTALLMENT_NOTICE_ID,
    category: 'installment',
    title: '[예시] 12월 카드사 무이자 할부 안내',
    publishedAt: new Date(dummyNowMs(today) - 26 * 3_600_000).toISOString(),
    paragraphs: [
      '이 글은 화면 확인용 예시 공지예요. 실제 카드사 행사 안내가 아니에요.',
      '이번 달 카드사별 무이자 할부 예시 (카드사 · 대상 금액 · 개월)',
      '예시카드 A · 5만 원 이상 · 2~3개월',
      '예시카드 B · 5만 원 이상 · 2~5개월',
      '예시카드 C · 10만 원 이상 · 2~6개월',
      '실제 대상 카드사·개월·기간은 카드사 사정에 따라 달라질 수 있어요. 서버가 본문 형식을 정하면 표로 보여 줄 거예요.',
      '문의: 고객센터 1588-0000(예시 번호)',
    ],
  })
  // 서버처럼 최신순 하나(중요 공지 고정 없음).
  rows.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
  cache = { today, rows }
  return rows
}

export function buildNoticePage({ category }: NoticeFilters, page: CursorPageParams) {
  const rows = category ? allNotices().filter((row) => row.category === category) : allNotices()
  const { items, nextCursor } = paginateDummy(rows, page)
  return {
    items: items.map(({ id, category, title, publishedAt }) => ({ id, category, title, date: toDateKey(publishedAt) })),
    // 서버처럼 마지막 페이지는 nextCursor를 빼고 hasNext false.
    ...(nextCursor === null ? {} : { nextCursor }),
    hasNext: nextCursor !== null,
  }
}

export function buildNoticeDetail(id: string) {
  const notice = allNotices().find((row) => row.id === id)
  if (!notice) throw new ApiError({ status: 400, code: 'NOTICE_NOT_FOUND' })
  const { category, title, publishedAt, paragraphs } = notice
  return { id, category, title, body: paragraphs.join('\n\n'), date: toDateKey(publishedAt) }
}
