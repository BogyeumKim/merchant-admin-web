import { useEffect, useRef, useState, type ComponentProps, type ReactNode, type RefObject } from 'react'
import { X } from 'lucide-react'

import { useT } from '@/shared/i18n'
import { useKeyboardInset } from '@/shared/lib/use-keyboard-inset'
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
 *   앱 뒤로가기(`nav.back`)·탭 재선택은 `closeOpenBottomSheet()`로 닫는다: `BottomSheetContent`가 열려 있는 동안 스스로 등록하므로
 *   사용처는 따로 연결하지 않는다.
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

/**
 * 하단 버튼 줄(`SheetFooter`에 붙인다). 본문과 위 테두리로 나눈다.
 * 버튼은 가로로 놓고(`flex-1`·`flex-[2]` 등) 둘이 한 줄에 들어가지 않으면(좁은 화면·큰 글씨) 다음 줄로 내린다:
 * 버튼은 줄어들지 않으므로(`shrink-0`) 줄바꿈이 없으면 시트 오른쪽 밖으로 넘친다(344px·175%에서 오른쪽 끝 356px).
 * 줄을 넘긴 버튼은 각자 한 줄을 다 쓴다. 버튼 하나(`w-full`)나 둘 다 `w-full`이면 위아래로 쌓인다.
 */
export const SHEET_FOOTER_CLASS = 'flex-row flex-wrap border-t px-6'

/**
 * 시트 안 선택 토글(`ToggleGroupItem`) 모양: 회색 채움 알약, 고르면 ink 채움 + card 글자
 * (라이트 #2D3640/#FFFFFF 12.3:1, 다크 #F2F6FF/#1D2433 14.3:1). 원본의 선택색 `accent`는 tonal(#EEF1F6)이라
 * 회색 바탕과 구분되지 않아 사용처에서 ink를 준다. 빨강(action)은 주 버튼 전용이라 쓰지 않는다.
 * 높이는 고정하지 않고 최소 44(큰 글씨에서 늘어난다).
 */
export const SHEET_TOGGLE_ITEM_CLASS =
  'h-auto min-h-11 rounded-full border-0 bg-secondary px-4 py-2 text-base font-medium text-foreground shadow-none hover:bg-muted hover:text-foreground data-[state=on]:bg-ink data-[state=on]:font-semibold data-[state=on]:text-card data-[state=on]:hover:bg-ink data-[state=on]:hover:text-card'

/**
 * 지금 열린 시트의 닫기 함수. 시트는 겹쳐 열지 않으므로 보통 하나이고, 닫히는 애니메이션과 다음 시트가 잠깐 겹칠 때만 둘이다
 * (그때는 나중에 열린 것을 닫는다).
 */
const openSheetClosers: (() => void)[] = []

/**
 * 열린 바텀시트를 닫는다(앱 뒤로가기·탭 재선택·`nav.open`). 닫았으면 true, 열린 시트가 없으면 false.
 * 닫기는 X·Esc·바깥 탭과 같은 경로(`SheetClose` → 사용처 `onOpenChange(false)`)라 사용처가 닫기를 막거나(보내는 중)
 * 초안을 버리는 동작도 그대로 따른다.
 */
export function closeOpenBottomSheet(): boolean {
  const close = openSheetClosers.pop()
  close?.()
  return close !== undefined
}

/**
 * 시트 안에 숨겨 둔 `SheetClose`. 열려 있는 동안(마운트) 등록하고, 닫혀 내려가면(언마운트) 지운다.
 * 숨긴 버튼(`hidden`)은 탭 이동·스크린리더에 잡히지 않고 `click()`만 받는다.
 */
function BackCloseRegistration() {
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const close = () => ref.current?.click()
    openSheetClosers.push(close)
    return () => {
      const index = openSheetClosers.indexOf(close)
      if (index !== -1) openSheetClosers.splice(index, 1)
    }
  }, [])
  return <SheetClose ref={ref} hidden tabIndex={-1} />
}

const isTextInput = (el: EventTarget | null) => el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement

/**
 * 원본 `SheetContent`를 아래에서 올라오는 모양으로. 원본 X(16px, 이름 "Close")는 끄고 헤더의 [닫기]를 쓴다.
 *
 * 키보드: 시트 안 입력칸(input·textarea)에 포커스가 있는 동안만 키보드가 덮은 만큼 시트를 올린다(`useKeyboardInset`).
 * 시트는 화면 아래에 고정(fixed)이라 iOS처럼 키보드가 덮기만 하면 아래쪽(금액 칸, 하단 버튼)이 키보드 뒤에 남는다.
 * - `bottom`은 하단 바와 같은 `lift`(보이는 영역 아래 끝까지): 덮기만 하는 iOS에서는 보이는 영역이 레이아웃 안에서
 *   내려간 만큼(offsetTop)을 빼야 키보드 바로 위에 붙는다. WebView가 줄어드는 경우는 입력 액세서리 바만큼만 올라간다.
 * - 최대 높이는 스크롤 위치와 무관한 `covered`로 줄인다(보이는 높이 − 위 safe-area): 올린 시트의 위 끝이 화면 위
 *   safe-area 밖으로 나가지 않게. offsetTop은 높이에 쓰지 않는다(스크롤마다 시트 높이가 흔들린다).
 * - 홈 인디케이터는 키보드 뒤에 있으므로 아래 safe-area 여백은 뺀다.
 * - 올린 시트가 너무 낮아 본문에 포커스한 칸조차 보이지 않으면(큰 글씨에서 하단 버튼이 두 줄로 쌓인 경우: 344px·175%,
 *   보이는 높이 440에서 본문 49px) 키보드가 떠 있는 동안 하단 버튼 줄을 숨긴다. 완료 키로 키보드를 닫으면 다시 보인다.
 *   한 번 좁았던 시트는 닫힐 때까지 그대로 둔다(숨기면 본문이 넓어져 다시 보이는 깜빡임을 막는다).
 * 시트 밖 입력칸(화면의 폼)에 포커스가 있을 때는 올리지 않는다(그쪽은 `BottomActionBar`가 맡는다).
 */
export function BottomSheetContent({
  className,
  children,
  style,
  onFocus,
  onBlur,
  ...props
}: Omit<ComponentProps<typeof SheetContent>, 'ref'>) {
  const contentRef = useRef<HTMLDivElement>(null)
  const [editing, setEditing] = useState(false)
  const [cramped, setCramped] = useState(false)
  const { keyboardOpen, lift, covered } = useKeyboardInset()
  const raised = editing && keyboardOpen
  useKeepSheetFieldVisible(raised, contentRef, lift, setCramped)

  return (
    <SheetContent
      ref={contentRef}
      side="bottom"
      showCloseButton={false}
      className={cn(BOTTOM_SHEET_CLASS, raised && cramped && '[&>[data-slot=sheet-footer]]:hidden', className)}
      style={
        raised
          ? {
              ...style,
              bottom: lift,
              paddingBottom: 0,
              maxHeight: `min(88dvh, calc(100dvh - ${covered}px - max(env(safe-area-inset-top), 0.75rem)))`,
            }
          : style
      }
      onFocus={(event) => {
        // 시트 안에서 포커스가 옮겨 갈 때마다 다시 본다(입력칸 → 버튼이면 내린다).
        setEditing(isTextInput(event.target))
        onFocus?.(event)
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setEditing(false)
        onBlur?.(event)
      }}
      {...props}
    >
      {children}
      <BackCloseRegistration />
    </SheetContent>
  )
}

/** 포커스한 칸과 본문 스크롤 영역 끝 사이에 남길 여유(하단 바와 같음). */
const FOCUS_GAP_PX = 16

/**
 * 시트를 올린 동안 포커스한 입력칸이 시트 본문(스크롤 칸) 안에 보이게 본문만 스크롤한다. 문서·window는 스크롤하지 않는다
 * (시트는 고정 위치라 문서를 움직여도 칸이 따라오지 않고, `scrollIntoView`는 iOS에서 보이는 영역까지 움직인다).
 * 하단 바(`useKeepFocusedFieldVisible`)와 같이 사용자 스크롤을 끌어당기지 않도록 올린 순간·포커스 이동·
 * 보이는 영역/레이아웃 크기 변화 때만, 키보드 애니메이션 뒤 값이 자리 잡도록 두 프레임 뒤에 맞춘다(스크롤 이벤트에는 하지 않음).
 */
function useKeepSheetFieldVisible(
  raised: boolean,
  contentRef: RefObject<HTMLDivElement | null>,
  lift: number,
  setCramped: (cramped: true) => void,
) {
  const liftRef = useRef(lift)
  useEffect(() => {
    liftRef.current = lift
  }, [lift])
  useEffect(() => {
    const viewport = window.visualViewport
    if (!raised || !viewport) return
    let frame = 0
    let crampedOnce = false
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(reveal)
      })
    }
    function reveal() {
      const content = contentRef.current
      const field = document.activeElement
      if (!content || !isTextInput(field) || !(field instanceof HTMLElement) || !content.contains(field)) return
      // 칸을 담은 가장 가까운 스크롤 칸(시트 본문). 넘치지 않으면 움직일 것이 없다.
      let scroller = field.parentElement
      while (scroller && scroller !== content && !isScrollable(scroller)) scroller = scroller.parentElement
      if (!scroller || scroller === content) return
      const box = scroller.getBoundingClientRect()
      // 시트는 이미 보이는 영역 아래 끝(innerHeight − lift)에 붙어 있지만, 어긋난 순간값이면 그 선을 넘지 않게 한 번 더 자른다.
      const bottom = Math.min(box.bottom, window.innerHeight - liftRef.current) - FOCUS_GAP_PX
      const top = box.top + FOCUS_GAP_PX
      const rect = field.getBoundingClientRect()
      // 본문이 칸 하나도 못 담으면 하단 버튼 줄을 숨기고, 본문이 넓어진 뒤(두 프레임 뒤) 한 번만 다시 맞춘다.
      if (!crampedOnce && scroller.clientHeight < rect.height + FOCUS_GAP_PX * 2) {
        crampedOnce = true
        setCramped(true)
        schedule()
        return
      }
      if (rect.bottom > bottom) scroller.scrollTop += rect.bottom - bottom
      else if (rect.top < top) scroller.scrollTop -= top - rect.top
    }
    schedule()
    viewport.addEventListener('resize', schedule)
    window.addEventListener('resize', schedule)
    document.addEventListener('focusin', schedule)
    return () => {
      cancelAnimationFrame(frame)
      viewport.removeEventListener('resize', schedule)
      window.removeEventListener('resize', schedule)
      document.removeEventListener('focusin', schedule)
    }
  }, [raised, contentRef, setCramped])
}

function isScrollable(el: HTMLElement): boolean {
  const { overflowY } = getComputedStyle(el)
  return (overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight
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
  title: ReactNode
  /** 제목 요소 props(단계 전환 때 초점을 옮길 `ref`·`tabIndex` 등). */
  titleProps?: Omit<ComponentProps<typeof SheetTitle>, 'children'>
  /** 제목 뒤에 둘 것(주로 `<SheetDescription className="sr-only">`). */
  children?: ReactNode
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
