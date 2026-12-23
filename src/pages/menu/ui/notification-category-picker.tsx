import { useRef, useState, type Ref } from 'react'
import { Checkmark24Filled } from '@fluentui/react-icons/headless/svg/checkmark'
import { ChevronDown24Regular } from '@fluentui/react-icons/headless/svg/chevron-down'

import { useT } from '@/shared/i18n'
import { IconBadge } from '@/shared/ui/icon-badge'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/toggle-group'
import { ToolIcon } from '@/shared/ui/tool-icon'

import { NOTIFICATION_CHOICES, NOTIFICATION_ICON, type NotificationChoice } from './notification-icon'

/** 팝오버 안 선택 줄: 원본 토글(h-9·가운데 정렬·글자 14)을 목록 줄(44 이상·왼쪽 정렬·글자 16)로 바꾼다. 선택은 회색 면 + 체크. */
const ITEM_CLASS =
  'h-auto min-h-12 w-full justify-start gap-3 rounded-md px-2 py-1.5 text-base font-medium whitespace-normal hover:bg-muted/60 hover:text-foreground data-[state=on]:bg-muted data-[state=on]:font-semibold data-[state=on]:text-foreground'

/**
 * 알림 분류 고르기 "전체 ∨"(토스 알림). 화면 머리("알림") 아래 첫 줄에 두고, 누르면 시트가 아니라 바로 아래 팝오버로 고른다
 * (전체 / 결제 / 정산 / 공지 / 보안). 고른 값은 화면 상태라 부모가 가진다(URL에 두지 않는다). 글자가 "결제 ∨"로 바뀐다.
 * 이름은 "알림 분류, 전체"(보이는 글자를 담는다: 음성 명령으로 "전체"를 불러도 찾는다).
 * 접근성: 트리거는 `aria-expanded`·`aria-haspopup`(Radix), 목록은 ToggleGroup single(라디오 역할·`aria-checked`, 화살표 키 이동,
 * 열면 고른 항목에 초점). 고르면 닫히고 초점은 제목 버튼으로 돌아온다. 선택은 면 색 + 체크 아이콘 두 가지로 보인다.
 */
export function NotificationCategoryPicker({
  value,
  onChange,
  ref,
}: {
  value: NotificationChoice
  onChange: (next: NotificationChoice) => void
  /** 트리거 버튼. 화면이 포커스를 여기로 옮긴다(알림 화면: [모두 읽음]이 사라진 뒤). */
  ref?: Ref<HTMLButtonElement>
}) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const selectedRef = useRef<HTMLButtonElement>(null)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        ref={ref}
        aria-label={`${t('notification.filterLabel')}, ${t(`notification.category.${value}`)}`}
        className="group -mx-1 inline-flex min-h-11 max-w-full items-center gap-1 rounded-lg px-1 text-left text-lg font-bold hover:bg-muted/60 active:bg-muted"
      >
        {t(`notification.category.${value}`)}
        <ToolIcon
          icon={ChevronDown24Regular}
          className="text-muted-foreground transition-transform duration-200 ease-out group-data-[state=open]:rotate-180 motion-reduce:transition-none"
        />
      </PopoverTrigger>
      {/* 폭 상한 = Radix가 잰 남은 폭: 큰 글씨에서 16rem이 창보다 넓어도 화면 밖으로 나가지 않는다(창 폭 `100vw`로 폭을 정하지 않는다). */}
      <PopoverContent
        align="start"
        className="w-[16rem] max-w-[min(16rem,calc(var(--radix-popover-content-available-width)-var(--gutter)))] p-2"
        aria-label={t('notification.filterLabel')}
        // 열면 지금 고른 항목에 초점(팝오버 기본은 틀 자체라 스크린리더가 선택을 바로 읽지 못한다).
        // `autoFocus` 대신 Radix가 여는 순간 부르는 자리에서 옮긴다: 팝오버가 열릴 때만 한 번 움직인다.
        onOpenAutoFocus={(event) => {
          if (!selectedRef.current) return
          event.preventDefault()
          selectedRef.current.focus()
        }}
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
              ref={choice === value ? selectedRef : undefined}
              className={ITEM_CLASS}
            >
              <IconBadge icon={NOTIFICATION_ICON[choice]} />
              <span className="min-w-0 flex-1 text-left">{t(`notification.category.${choice}`)}</span>
              {choice === value && <ToolIcon icon={Checkmark24Filled} />}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </PopoverContent>
    </Popover>
  )
}
