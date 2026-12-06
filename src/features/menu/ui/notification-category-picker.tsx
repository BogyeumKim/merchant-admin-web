import { useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'

import { useT } from '@/shared/i18n'
import { IconBadge } from '@/shared/ui/icon-badge'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/toggle-group'
import { ToolIcon } from '@/shared/ui/tool-icon'

import { NOTIFICATION_CHOICES, NOTIFICATION_LOOK, type NotificationChoice } from './notification-look'

/** 팝오버 안 선택 줄: 원본 토글(h-9·가운데 정렬·글자 14)을 목록 줄(44 이상·왼쪽 정렬·글자 16)로 바꾼다. 선택은 회색 면 + 체크. */
const ITEM_CLASS =
  'h-auto min-h-12 w-full justify-start gap-3 rounded-md px-2 py-1.5 text-base font-medium whitespace-normal hover:bg-muted/60 hover:text-foreground data-[state=on]:bg-muted data-[state=on]:font-semibold data-[state=on]:text-foreground'

/**
 * 큰 제목 "알림 ∨"(토스 알림). 누르면 시트가 아니라 제목 아래 팝오버로 분류를 고른다(전체 / 결제 / 정산 / 공지 / 보안).
 * 고른 값은 화면 상태라 부모가 가진다(URL에 두지 않는다). 제목이 "결제 알림 ∨"로 바뀐다.
 * 접근성: 트리거는 `aria-expanded`·`aria-haspopup`(Radix), 목록은 ToggleGroup single(라디오 역할·`aria-checked`, 화살표 키 이동,
 * 열면 고른 항목에 초점). 고르면 닫히고 초점은 제목 버튼으로 돌아온다. 선택은 면 색 + 체크 아이콘 두 가지로 보인다.
 */
export function NotificationCategoryPicker({
  value,
  onChange,
}: {
  value: NotificationChoice
  onChange: (next: NotificationChoice) => void
}) {
  const t = useT()
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="group -mx-1 inline-flex max-w-full items-center gap-1 rounded-lg px-1 text-left hover:bg-muted/60 active:bg-muted">
        {t(`notification.heading.${value}`)}
        <ToolIcon
          icon={ChevronDown}
          className="text-muted-foreground transition-transform duration-200 ease-out group-data-[state=open]:rotate-180 motion-reduce:transition-none"
        />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-64 max-w-[calc(100vw-2rem)] p-2"
        aria-label={t('notification.filterLabel')}
      >
        <ToggleGroup
          type="single"
          orientation="vertical"
          value={value}
          onValueChange={(next) => {
            // 고른 항목을 다시 누르면 Radix가 빈 값을 준다: 선택은 그대로 두고 닫기만 한다.
            const found = NOTIFICATION_CHOICES.find((choice) => choice === next)
            if (found) onChange(found)
            setOpen(false)
          }}
          aria-label={t('notification.filterLabel')}
          className="w-full flex-col items-stretch gap-0.5"
        >
          {NOTIFICATION_CHOICES.map((choice) => (
            <ToggleGroupItem
              key={choice}
              value={choice}
              // 열면 지금 고른 항목에 초점(팝오버 기본은 틀 자체라 스크린리더가 선택을 바로 읽지 못한다).
              autoFocus={choice === value}
              className={ITEM_CLASS}
            >
              <IconBadge icon={NOTIFICATION_LOOK[choice].icon} tone={NOTIFICATION_LOOK[choice].tone} />
              <span className="min-w-0 flex-1 text-left">{t(`notification.category.${choice}`)}</span>
              {choice === value && <ToolIcon icon={Check} className="size-5" />}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </PopoverContent>
    </Popover>
  )
}
