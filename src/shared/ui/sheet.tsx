import type * as React from 'react'
import { Dialog as SheetPrimitive } from 'radix-ui'

import { cn } from '@/shared/lib/utils'

/**
 * 바텀시트(Radix Dialog). 앱의 시트와 맞춘다: 윗모서리 28, 장식용 핸들, 넓은 창에서는 가운데 최대 폭,
 * 홈 인디케이터만큼 아래 여백. 닫기는 바깥 탭·앱 뒤로가기(`nav.back`)·시트 안 버튼으로 한다.
 * 기본 X 버튼은 두지 않는다(번역되지 않는 라벨). 드래그로 닫기는 지원하지 않으므로 핸들은 장식이다.
 */
function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({ ...props }: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({ ...props }: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetOverlay({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        'fixed inset-0 z-50 bg-black/40 duration-200 motion-reduce:duration-0 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0',
        className,
      )}
      {...props}
    />
  )
}

function SheetContent({ className, children, ...props }: React.ComponentProps<typeof SheetPrimitive.Content>) {
  return (
    <SheetPrimitive.Portal data-slot="sheet-portal">
      <SheetOverlay />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        className={cn(
          'fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[calc(100dvh-4.5rem)] w-full max-w-2xl flex-col overflow-y-auto overscroll-contain rounded-t-3xl bg-popover pb-[max(1rem,env(safe-area-inset-bottom))] text-popover-foreground outline-none',
          'duration-250 ease-out motion-reduce:duration-0 data-open:animate-in data-open:slide-in-from-bottom data-closed:animate-out data-closed:duration-200 data-closed:slide-out-to-bottom',
          className,
        )}
        {...props}
      >
        <div aria-hidden className="mx-auto mt-3 h-1 w-9 shrink-0 rounded-full bg-sheet-handle" />
        {children}
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  )
}

/** 위 여백 16, 좌우 24(카드와 같음). */
function SheetHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="sheet-header" className={cn('flex flex-col gap-2 px-6 pt-4 pb-2', className)} {...props} />
}

/** 버튼 줄. 주 버튼은 `<Button size="lg" className="w-full">`. */
function SheetFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="sheet-footer" className={cn('mt-auto flex flex-col gap-2 px-6 pt-6', className)} {...props} />
}

function SheetTitle({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn('text-lg font-bold text-foreground', className)}
      {...props}
    />
  )
}

function SheetDescription({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn('text-base text-muted-foreground', className)}
      {...props}
    />
  )
}

export { Sheet, SheetTrigger, SheetClose, SheetContent, SheetHeader, SheetFooter, SheetTitle, SheetDescription }
