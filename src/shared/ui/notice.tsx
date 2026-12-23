import type { ReactNode } from 'react'
import type { FluentIcon } from '@fluentui/react-icons/headless'
import { CheckmarkCircle24Regular } from '@fluentui/react-icons/headless/svg/checkmark-circle'
import { ErrorCircle24Regular } from '@fluentui/react-icons/headless/svg/error-circle'
import { Info24Regular } from '@fluentui/react-icons/headless/svg/info'
import { Warning24Regular } from '@fluentui/react-icons/headless/svg/warning'

import { cn } from '@/shared/lib/utils'

import { Alert, AlertDescription, AlertTitle } from './alert'

type NoticeTone = 'info' | 'success' | 'warning' | 'danger'

/**
 * tone별 면·테두리·아이콘 색. `Alert`는 아이콘을 글자색(`currentColor`)으로 칠하므로 아이콘 색을 상자 글자색으로 주고,
 * 제목·본문은 아래에서 기본 글자색으로 되돌린다(어느 tone에서도 본문 대비가 충분하게).
 */
const TONE: Record<NoticeTone, { box: string; Icon: FluentIcon }> = {
  info: { box: 'border-border bg-info-surface text-muted-foreground', Icon: Info24Regular },
  success: { box: 'border-success/30 bg-success-surface text-success', Icon: CheckmarkCircle24Regular },
  warning: { box: 'border-warning/30 bg-warning-surface text-warning', Icon: Warning24Regular },
  danger: { box: 'border-destructive/40 bg-destructive-surface text-destructive', Icon: ErrorCircle24Regular },
}

type NoticeProps = {
  tone?: NoticeTone
  /** 보통 글자. 응답을 기다리는 안내는 같은 상자에 `SkeletonText`를 넣는다(자리가 그대로이게). */
  title?: ReactNode
  children?: ReactNode
  /** 제출 실패처럼 바로 알려야 하면 "alert". 늘 떠 있는 안내는 생략. */
  role?: 'alert' | 'status'
  className?: string
}

/**
 * 작은 안내·오류 상자(반경 16). 안쪽은 shadcn `Alert`다. 색조 면 + 테두리 + 아이콘 + 글자로 뜻을 전한다(색만으로 알리지 않음).
 * `Alert`는 늘 `role="alert"`라 늘 떠 있는 안내까지 스크린리더가 끼어들어 읽으므로, 역할은 `role` prop이 있을 때만 둔다.
 * 여백 16·아이콘 20·아이콘과 글자 사이 12·제목과 본문 사이 4로 맞추고, 본문 문단 사이 여백은 두지 않는다(`Alert` 기본은 16).
 * 제목과 본문 사이는 격자 줄 간격이 아니라 본문 위 여백으로 둔다: 아이콘이 두 줄을 차지해 본문만 있어도 빈 둘째 줄의 간격이 생긴다.
 * 줄바꿈은 기본(원본의 `text-balance`는 짧은 안내를 두 줄로 고르게 나눠 높이가 달라진다).
 * 아이콘은 끌어내리기(translate) 대신 위 여백으로 첫 줄 가운데에 둔다: 아이콘(20px)은 글자를 따라 커지지 않으므로 여백을
 *   첫 줄 높이(`1lh`)에서 계산한다(100%면 2, 큰 글씨면 그만큼 더 내려감). 한 줄 안내 높이는 그대로다. `lh`가 없는 옛 WebView는 2.
 * 본문 링크는 링크 자기 모양을 따른다: 원본의 늘 밑줄·hover 기본 글자색을 끄고 hover도 링크색(action-text)으로 둔다.
 * 링크 모양 버튼(`Button variant="link"`)은 본문처럼 왼쪽 정렬한다: 버튼 기본(가운데)이면 큰 글씨·영어에서 두 줄로 꺾일 때 가운데로 몰린다.
 */
export function Notice({ tone = 'info', title, children, role, className }: NoticeProps) {
  const { box, Icon } = TONE[tone]
  return (
    <Alert role={role} className={cn('gap-y-0 p-4 has-[>svg]:gap-x-3 *:[svg]:translate-y-0', box, className)}>
      <Icon className="mt-0.5 size-5 h-text-line" aria-hidden />
      {title && <AlertTitle className="font-semibold text-foreground">{title}</AlertTitle>}
      {children && (
        <AlertDescription className="text-wrap text-foreground md:text-wrap [&_[data-slot=button]]:justify-start [&_[data-slot=button]]:text-left [&_a]:no-underline [&_a]:hover:text-action-text [&_p:not(:last-child)]:mb-0 [[data-slot=alert-title]+&]:mt-1">
          {children}
        </AlertDescription>
      )}
    </Alert>
  )
}
