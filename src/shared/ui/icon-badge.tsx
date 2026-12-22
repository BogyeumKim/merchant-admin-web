import type { LucideIcon } from 'lucide-react'

import { cn } from '@/shared/lib/utils'

/**
 * 메뉴·서비스 아이콘 범주색(index.css `--category-*`, 앱 colors.ts와 같은 값). 이름은 색이고, 쓰는 곳은 아래와 같다.
 * - violet: 결제·결제 요청·취소 요청
 * - indigo: 정산·입금·선지급
 * - teal: 세금·부가세·현금영수증·서류
 * - amber: 공지
 * - green: 혜택
 * - danger: 실패·오류 메뉴만(거래 실패 내역. 앱 홈 결제 실패 배지와 같다). 범주색이 아니라 `--destructive` 토큰이다:
 *   글리프/면 라이트 6.05·다크 7.57. 빨강이 흔하면 주 버튼과 경고가 묻히므로 다른 메뉴에 쓰지 않는다.
 * 이동·도구(탭·상단 바·쉐브론·설정 목록)는 tone 없이 무채색, 상태 표시는 Badge(warning·success)를 쓴다.
 */
export type IconBadgeTone = 'violet' | 'indigo' | 'teal' | 'amber' | 'green' | 'danger'

/**
 * Tailwind가 클래스 이름을 읽을 수 있게 색마다 글자 그대로 적는다(문자열 조합 금지).
 * 면 색은 변수(`--badge-surface`) 하나로 둔다: 타일 바탕과 글리프의 파낸 선(아래 KNOCKOUT)이 같은 색이어야 해서다.
 */
const TONE_CLASS: Record<IconBadgeTone, { surface: string; glyph: string }> = {
  violet: { surface: '[--badge-surface:var(--color-category-violet-surface)]', glyph: 'text-category-violet' },
  indigo: { surface: '[--badge-surface:var(--color-category-indigo-surface)]', glyph: 'text-category-indigo' },
  teal: { surface: '[--badge-surface:var(--color-category-teal-surface)]', glyph: 'text-category-teal' },
  amber: { surface: '[--badge-surface:var(--color-category-amber-surface)]', glyph: 'text-category-amber' },
  green: { surface: '[--badge-surface:var(--color-category-green-surface)]', glyph: 'text-category-green' },
  danger: { surface: '[--badge-surface:var(--color-destructive-surface)]', glyph: 'text-destructive' },
}

const NEUTRAL = { surface: '[--badge-surface:var(--color-secondary)]', glyph: 'text-ink' }
const MUTED = { surface: '[--badge-surface:var(--color-secondary)]', glyph: 'text-muted-foreground' }

/**
 * 채운 글리프(앱 SF Symbols `.fill`·Material Rounded fill과 같은 꼴). lucide에는 채운 아이콘이 없어 선 아이콘을
 * 글리프색으로 채우고 선은 타일 면 색으로 그린다(knockout): 바깥 윤곽은 면에 묻히고 안쪽 선(카드 띠·X·물음표·글줄)은
 * 채운 모양을 파낸 틈으로 보인다. 단색 채움(선도 글리프색)은 안쪽 선이 채움에 묻혀 원 아이콘(X·물음표·멈춤·i)이 그냥 원이 된다.
 * 대신 선으로만 된 부분(닫히지 않은 화살표·막대·기둥)은 사라지므로 메뉴 아이콘은 닫힌 모양 위에 뜻이 파이는 것을 고른다
 * (예: Undo2 → CircleArrowLeft, Landmark → University, HandCoins → Banknote). 새 아이콘을 넣으면 화면에서 꼭 확인한다.
 */
const GLYPH_CLASS = 'col-start-1 row-start-1'
/** md: 목록 줄(40) / lg: 메뉴 칸·상세 머리(48). */
const SIZE_CLASS = {
  md: { tile: 'size-10 rounded-md', glyph: 'size-5' },
  lg: { tile: 'size-12 rounded-lg', glyph: 'size-6' },
} as const
const KNOCKOUT_LINE_CLASS = 'fill-none stroke-(--badge-surface)'
const KNOCKOUT_STROKE_WIDTH = 2

/**
 * 행 맨 앞의 아이콘 타일(둥근 사각, 반경 12 = 40의 30%, 앱 홈 카드 배지와 같은 꼴). 크기는 px(타일 40·글리프 20)라
 * 큰 글씨에서도 그대로다(글자만 커지고 아이콘이 행 폭을 먹지 않게, `ToolIcon`과 같은 규칙). 장식이므로 스크린리더에서 숨긴다(뜻은 옆의 제목이 전한다).
 * - tone 없음(기본): tonal 면 + ink 글리프. 이동·도구·설정 목록용(세 레퍼런스 앱 공통으로 무채색).
 * - tone: 연한 범주 면 + 진한 범주 글리프(SOL 메뉴 바로가기·토스 홈과 같은 꼴). 범주색 채움 + 흰 글리프는 한 목록에
 *   색 타일이 꽉 차 보여 주 버튼(빨강 채움)과 시선을 다툰다.
 * - muted(막힌 메뉴): tone과 상관없이 무채색 면 + 흐린 글리프(아이콘만 흐림. 범주색을 남기면 쓸 수 있어 보인다).
 * 넓은 창에서 선택한 행(`aria-current="page"`)과 고른 토글 줄(`data-state="on"`, 알림 분류 팝오버)은 바탕이 muted라 타일이 사라지므로
 * 그 안에서는 카드 바탕으로 바꿔 타일을 남긴다.
 * 범주 면도 muted와 대비가 1.0~1.1이라 같은 규칙을 쓴다(글리프/흰 카드 대비 5.2 이상이라 범주색은 글리프로 남는다).
 */
export function IconBadge({
  icon: Icon,
  tone,
  muted = false,
  size = 'md',
}: {
  icon: LucideIcon
  tone?: IconBadgeTone
  muted?: boolean
  size?: keyof typeof SIZE_CLASS
}) {
  const colors = muted ? MUTED : tone ? TONE_CLASS[tone] : NEUTRAL
  return (
    <span
      aria-hidden
      className={cn(
        'inline-grid size-10 shrink-0 place-items-center bg-(--badge-surface)',
        SIZE_CLASS[size].tile,
        colors.surface,
        'in-[[aria-current=page]]:[--badge-surface:var(--color-card)] in-[[data-state=on]]:[--badge-surface:var(--color-card)]',
      )}
      data-slot="icon-badge"
    >
      {/* 같은 아이콘 두 장: 아래는 채움만, 위는 파낼 선만. 한 장이면 path 순서에 따라 뒤에 그린 채움이 앞의 파낸 선을 덮는다(ReceiptText 글줄). */}
      <Icon className={cn(GLYPH_CLASS, SIZE_CLASS[size].glyph, 'fill-current stroke-none', colors.glyph)} />
      <Icon
        className={cn(GLYPH_CLASS, SIZE_CLASS[size].glyph, KNOCKOUT_LINE_CLASS)}
        strokeWidth={KNOCKOUT_STROKE_WIDTH}
      />
    </span>
  )
}
