import { ApiError, createSeededRandom, dummyNowMs, paginateDummy, type CursorPageParams } from '@/shared/api'
import { todayKey } from '@/shared/lib/date'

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
const IMPORTANT_IDS = new Set(['notice-3', 'notice-11'])

type DummyNotice = {
  id: string
  title: string
  important: boolean
  publishedAt: string
  read: boolean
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
      title: `[예시] ${topic} (샘플 공지 ${index})`,
      important: IMPORTANT_IDS.has(id),
      publishedAt: new Date(at).toISOString(),
      // 최근 글 몇 개만 읽지 않음으로 둔다.
      read: index > 4,
      paragraphs: [
        '이 글은 화면 확인용 예시 공지예요. 실제 안내가 아니에요.',
        `${topic}에 관한 내용이 이 자리에 들어가요. 서버가 본문 형식을 정하면 문단·목록·이미지 표시 방식을 맞출 거예요.`,
        '긴 문단 예시: 가맹점 관리자 앱에서 확인할 수 있는 내용과 PC 가맹점관리자에서 해야 하는 일을 나눠서 안내해요. 글자가 커져도 줄이 자연스럽게 바뀌는지 보려고 일부러 길게 적었어요.',
        '문의: 고객센터 1588-0000(예시 번호)',
      ],
    })
    at -= random.int(1, 6) * 86_400_000 + random.int(0, 12) * 3_600_000
  }
  // 서버처럼 중요 공지를 먼저, 그다음 최신순.
  rows.sort((a, b) => Number(b.important) - Number(a.important) || b.publishedAt.localeCompare(a.publishedAt))
  cache = { today, rows }
  return rows
}

export function buildNoticePage(page: CursorPageParams) {
  const result = paginateDummy(allNotices(), page)
  return {
    ...result,
    items: result.items.map(({ id, title, important, publishedAt, read }) => ({
      id,
      title,
      important,
      publishedAt,
      read,
    })),
  }
}

export function buildNoticeDetail(id: string) {
  const notice = allNotices().find((row) => row.id === id)
  if (!notice) throw new ApiError({ status: 404, code: 'UNKNOWN' })
  const { title, important, publishedAt, paragraphs } = notice
  return { id, title, important, publishedAt, paragraphs }
}
