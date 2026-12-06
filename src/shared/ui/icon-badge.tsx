import type { LucideIcon } from 'lucide-react'

import { cn } from '@/shared/lib/utils'

/**
 * 메뉴·서비스 아이콘 범주색(index.css `--category-*`, 앱 colors.ts와 같은 값). 이름은 색이고, 쓰는 곳은 아래와 같다.
 * - violet: 결제·결제 요청·취소 요청
 * - indigo: 정산·입금·선지급
 * - teal: 세금·부가세·현금영수증·서류
 * - amber: 공지
 * - green: 혜택
 * 이동·도구(탭·상단 바·쉐브론·설정 목록)는 tone 없이 무채색, 위험·실패는 destructive, 상태 표시는 Badge(warning·success)를 쓴다.
 */
export type IconBadgeTone = 'violet' | 'indigo' | 'teal' | 'amber' | 'green'

/** Tailwind가 클래스 이름을 읽을 수 있게 색마다 글자 그대로 적는다(문자열 조합 금지). */
const TONE_CLASS: Record<IconBadgeTone, { surface: string; glyph: string }> = {
  violet: { surface: 'bg-category-violet-surface', glyph: 'text-category-violet' },
  indigo: { surface: 'bg-category-indigo-surface', glyph: 'text-category-indigo' },
  teal: { surface: 'bg-category-teal-surface', glyph: 'text-category-teal' },
  amber: { surface: 'bg-category-amber-surface', glyph: 'text-category-amber' },
  green: { surface: 'bg-category-green-surface', glyph: 'text-category-green' },
}

const NEUTRAL = { surface: 'bg-secondary', glyph: 'text-ink' }
const MUTED = { surface: 'bg-secondary', glyph: 'text-muted-foreground' }

/**
 * 행 맨 앞의 원형 아이콘 배지. 장식이므로 스크린리더에서 숨긴다(뜻은 옆의 제목이 전한다).
 * - tone 없음(기본): tonal 원 + ink 글리프. 이동·도구·설정 목록용(세 레퍼런스 앱 공통으로 무채색).
 * - tone: 연한 범주 면 + 진한 범주 글리프(SOL 메뉴 바로가기·토스 홈과 같은 꼴). 범주색 채움 + 흰 글리프는 한 목록에
 *   색 원이 꽉 차 보여 주 버튼(빨강 채움)과 시선을 다툰다.
 * - muted(막힌 메뉴): tone과 상관없이 무채색 원 + 흐린 글리프(아이콘만 흐림. 범주색을 남기면 쓸 수 있어 보인다).
 * 넓은 창에서 선택한 행(`aria-current="page"`)은 바탕이 muted라 원이 사라지므로 그 안에서는 카드 바탕으로 바꿔 원을 남긴다.
 * 범주 면도 muted와 대비가 1.0~1.1이라 같은 규칙을 쓴다(글리프/흰 카드 대비 5.2 이상이라 범주색은 글리프로 남는다).
 */
export function IconBadge({
  icon: Icon,
  tone,
  muted = false,
}: {
  icon: LucideIcon
  tone?: IconBadgeTone
  muted?: boolean
}) {
  const colors = muted ? MUTED : tone ? TONE_CLASS[tone] : NEUTRAL
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex size-10 shrink-0 items-center justify-center rounded-full in-[[aria-current=page]]:bg-card',
        colors.surface,
      )}
      data-slot="icon-badge"
    >
      <Icon className={cn('size-5', colors.glyph)} strokeWidth={1.75} />
    </span>
  )
}
