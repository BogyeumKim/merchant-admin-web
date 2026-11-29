import type { ComponentProps, ReactNode, Ref } from 'react'
import { X } from 'lucide-react'
import { Dialog } from 'radix-ui'

import { NEUTRAL_RING } from './neutral-ring'

/**
 * 시안 전용 바텀시트(앱 합의안). 공용 `SheetContent`는 손잡이를 늘 그리므로 시안 안에서 Radix Dialog로 직접 조합한다.
 * - 손잡이 없음. 대신 제목 줄 오른쪽 끝에 [닫기](X, 44px). 앱 네이티브 시트의 X와 같은 자리.
 * - 위 모서리 28(M3 바텀시트), 펼친 폭에서는 최대 640px 가운데(공용은 672px라 시안에서 맞춤).
 * - 바깥 탭·Esc·뒤로가기로 닫히는 동작은 Radix 그대로. 포커스 링은 중립(ink).
 * 구성: `<PreviewSheet><PreviewSheetScroll><PreviewSheetHeader />…</PreviewSheetScroll><PreviewSheetFooter /></PreviewSheet>`
 * 안쪽 상태는 열릴 때마다 새로 시작한다(닫히면 내용이 사라짐).
 */
type PreviewSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 설명(`PreviewSheetHeader`의 description)이 없으면 false로 둬 describedby를 비운다. */
  described?: boolean
  children: ReactNode
} & Pick<ComponentProps<typeof Dialog.Content>, 'onOpenAutoFocus'>

export function PreviewSheet({ open, onOpenChange, described = true, onOpenAutoFocus, children }: PreviewSheetProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 duration-200 motion-reduce:duration-0 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <Dialog.Content
          style={NEUTRAL_RING}
          onOpenAutoFocus={onOpenAutoFocus}
          {...(!described && { 'aria-describedby': undefined })}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[calc(100dvh-4.5rem)] w-full max-w-[40rem] flex-col overflow-hidden rounded-t-[1.75rem] bg-popover pb-[max(1rem,env(safe-area-inset-bottom))] text-popover-foreground duration-250 ease-out outline-none motion-reduce:duration-0 data-open:animate-in data-open:slide-in-from-bottom data-closed:animate-out data-closed:duration-200 data-closed:slide-out-to-bottom"
        >
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** 머리와 본문을 함께 스크롤하는 영역(큰 글씨에서도 본문이 0 높이가 되지 않게). 하단 버튼만 고정. */
export function PreviewSheetScroll({ children }: { children: ReactNode }) {
  return <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
}

type HeaderProps = {
  title: ReactNode
  description?: ReactNode
  /** 제목 위 작은 요소(상태 배지 등). */
  eyebrow?: ReactNode
  /** 열 때 포커스를 줄 제목(검색칸 자동 포커스로 키보드가 올라오지 않게). */
  titleRef?: Ref<HTMLHeadingElement>
}

/** 제목 줄: [제목·설명] [X]. X는 늘 오른쪽 위(44px, 이름 "닫기"). */
export function PreviewSheetHeader({ title, description, eyebrow, titleRef }: HeaderProps) {
  return (
    <div className="flex items-start gap-2 pt-4 pr-3 pb-2 pl-6">
      <div className="flex min-w-0 flex-1 flex-col gap-2 pt-2">
        {eyebrow}
        <Dialog.Title ref={titleRef} tabIndex={-1} className="text-lg font-bold text-foreground outline-none">
          {title}
        </Dialog.Title>
        {description !== undefined && (
          <Dialog.Description className="text-sm text-muted-foreground tabular-nums">{description}</Dialog.Description>
        )}
      </div>
      <Dialog.Close
        aria-label="닫기"
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-foreground outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-muted"
      >
        <X className="size-6" aria-hidden />
      </Dialog.Close>
    </div>
  )
}

/** 하단 고정 주 동작 줄. 주 동작이 없는 시트는 두지 않는다(닫기는 X·바깥 탭·뒤로가기). */
export function PreviewSheetFooter({ children }: { children: ReactNode }) {
  return <div className="flex shrink-0 gap-2 border-t border-border px-6 pt-3">{children}</div>
}
