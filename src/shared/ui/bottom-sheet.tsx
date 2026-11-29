import type * as React from 'react'
import { X } from 'lucide-react'

import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'

import { Button } from './button'
import { SheetClose, SheetContent, SheetHeader, SheetTitle } from './sheet'

/**
 * 바텀시트 사용처 모양 한 곳. `sheet.tsx`(shadcn new-york-v4 원본)는 고치지 않고 props·className으로만 맞춘다.
 *
 * 쓰는 법:
 * ```tsx
 * <Sheet open={open} onOpenChange={setOpen}>
 *   <BottomSheetContent>
 *     <BottomSheetHeader title="제목">
 *       <SheetDescription className="sr-only">설명</SheetDescription>
 *     </BottomSheetHeader>
 *     <div className={SHEET_BODY_CLASS}>본문(넘치면 이 칸만 스크롤)</div>
 *     <SheetFooter className={SHEET_FOOTER_CLASS}>[버튼]</SheetFooter>  // 주 동작이 있을 때만
 *   </BottomSheetContent>
 * </Sheet>
 * ```
 * - 닫기는 헤더 오른쪽 X(44px, 이름 "닫기")·바깥 탭·Esc·앱 뒤로가기. 그래버는 두지 않는다(웹은 드래그로 닫지 않음).
 * - 시트를 겹쳐 열지 않는다(시트 안에서 다른 선택이 필요하면 같은 시트 안에서 단계를 바꾼다).
 */

/**
 * 흰 바탕(card), 위 모서리 28(`rounded-t-3xl`, 앱 시트와 같음), 위 테두리 대신 부드러운 그림자,
 * 펼친 폭(폴더블·태블릿)에서 최대 640 가운데, 높이는 화면의 88%까지, 아래 safe-area 여백.
 */
export const BOTTOM_SHEET_CLASS =
  'inset-x-0 mx-auto w-full max-w-[640px] max-h-[88dvh] gap-0 rounded-t-3xl border-t-0 bg-card pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_32px_rgb(25_30_40/0.12)]'

/** 헤더: 제목 왼쪽, [닫기] 오른쪽 한 줄. */
export const SHEET_HEADER_CLASS = 'flex-row items-center gap-2 px-6 pt-5 pb-3'

/** 제목(17 굵게, 앱 시트 제목과 같은 단계). 단계 전환 때 제목에 초점을 옮길 수 있게 외곽선은 끈다. */
export const SHEET_TITLE_CLASS = 'min-w-0 flex-1 text-lg font-bold outline-none'

/** 본문: 넘치면 이 칸만 스크롤한다(헤더·하단 버튼은 고정, 큰 글씨에서도 버튼이 화면 밖으로 밀리지 않게). */
export const SHEET_BODY_CLASS = 'flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-6 pb-6'

/** 하단 버튼 줄(`SheetFooter`에 붙인다). 본문과 위 테두리로 나눈다. */
export const SHEET_FOOTER_CLASS = 'border-t px-6'

/**
 * 시트 안 선택 토글(`ToggleGroupItem`) 모양: 회색 채움 알약, 고르면 ink 채움 + card 글자
 * (라이트 #2D3640/#FFFFFF 12.3:1, 다크 #F2F6FF/#1D2433 14.3:1). 원본의 선택색 `accent`는 tonal(#EEF1F6)이라
 * 회색 바탕과 구분되지 않아 사용처에서 ink를 준다. 빨강(action)은 주 버튼 전용이라 쓰지 않는다.
 * 높이는 고정하지 않고 최소 44(큰 글씨에서 늘어난다).
 */
export const SHEET_TOGGLE_ITEM_CLASS =
  'h-auto min-h-11 rounded-full border-0 bg-secondary px-4 py-2 text-base font-medium text-foreground shadow-none hover:bg-muted hover:text-foreground data-[state=on]:bg-ink data-[state=on]:font-semibold data-[state=on]:text-card data-[state=on]:hover:bg-ink data-[state=on]:hover:text-card'

/** 원본 `SheetContent`를 아래에서 올라오는 모양으로. 원본 X(16px, 이름 "Close")는 끄고 헤더의 [닫기]를 쓴다. */
export function BottomSheetContent({ className, ...props }: React.ComponentProps<typeof SheetContent>) {
  return <SheetContent side="bottom" showCloseButton={false} className={cn(BOTTOM_SHEET_CLASS, className)} {...props} />
}

/** 헤더 오른쪽 [닫기]: shadcn 문서 방식대로 `SheetClose asChild` + 아이콘 버튼(44px, 스크린리더 이름 "닫기"). */
export function SheetCloseButton() {
  const t = useT()
  return (
    <SheetClose asChild>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t('common.close')}
        className="-mr-2 shrink-0 text-muted-foreground"
      >
        <X className="size-6" aria-hidden />
      </Button>
    </SheetClose>
  )
}

type BottomSheetHeaderProps = {
  title: React.ReactNode
  /** 제목 요소 props(단계 전환 때 초점을 옮길 `ref`·`tabIndex` 등). */
  titleProps?: Omit<React.ComponentProps<typeof SheetTitle>, 'children'>
  /** 제목 뒤에 둘 것(주로 `<SheetDescription className="sr-only">`). */
  children?: React.ReactNode
  className?: string
}

/** 제목 + [닫기] 한 줄. */
export function BottomSheetHeader({ title, titleProps, children, className }: BottomSheetHeaderProps) {
  return (
    <SheetHeader className={cn(SHEET_HEADER_CLASS, className)}>
      <SheetTitle {...titleProps} className={cn(SHEET_TITLE_CLASS, titleProps?.className)}>
        {title}
      </SheetTitle>
      <SheetCloseButton />
      {children}
    </SheetHeader>
  )
}
