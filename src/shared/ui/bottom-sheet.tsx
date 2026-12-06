import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { X } from 'lucide-react'

import { useT } from '@/shared/i18n'
import { useKeepFocusedFieldVisible } from '@/shared/lib/use-keep-focused-field-visible'
import { useKeyboardInset } from '@/shared/lib/use-keyboard-inset'
import { cn } from '@/shared/lib/utils'

import { Button } from './button'
import { SheetClose, SheetContent, SheetHeader, SheetTitle } from './sheet'
import { ToolIcon } from './tool-icon'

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
 * - 열리면 초점은 늘 제목이다(`BottomSheetContent`가 한다). 사용처는 `onOpenAutoFocus`를 따로 두지 않는다.
 */

/**
 * 흰 바탕(card), 위 모서리 28(`rounded-t-3xl`, 앱 시트와 같음), 위 테두리 대신 부드러운 그림자,
 * 펼친 폭(폴더블·태블릿)에서 최대 640 가운데, 높이는 화면의 88%까지, 아래 safe-area 여백.
 */
export const BOTTOM_SHEET_CLASS =
  'inset-x-0 mx-auto w-full max-w-[640px] max-h-[88dvh] gap-0 rounded-t-3xl border-t-0 bg-card pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_32px_rgb(25_30_40/0.12)]'

/**
 * 시트의 세로 여백(머리 위아래·본문 아래·하단 줄 위아래)은 rem으로 두되 기본 글자(16px)의 px를 넘지 않게 한다
 * (`min(Nrem, Npx)`): 큰 글씨(200% 이상)에서 여백까지 커지면 머리·하단 줄이 시트를 차지해 키보드를 띄웠을 때
 * 본문이 칸 하나보다 낮아진다. 100% 글자에서는 지금과 같다.
 * 같은 이유로 머리의 아이콘 버튼([닫기]·[뒤로])은 44px, 하단 버튼은 최소 높이 56px·세로 여백 14px에서 멈춘다
 * (터치 영역 44px 이상 유지). 글자와 아이콘 글리프는 그대로 커지고, 버튼 높이는 글자 줄만큼 자연히 늘어난다.
 */

/** 헤더: 제목 왼쪽, [닫기] 오른쪽 한 줄. */
export const SHEET_HEADER_CLASS =
  'flex-row items-center gap-2 px-6 pt-[min(1.25rem,20px)] pb-[min(0.75rem,12px)] [&>button]:size-[min(2.75rem,44px)]'

/**
 * 제목(17 굵게, 앱 시트 제목과 같은 단계). 열릴 때·단계 전환 때 초점을 받는 자리라 외곽선은 끈다
 * (누를 수 있는 요소가 아니어서 링이 있으면 버튼처럼 보인다).
 */
export const SHEET_TITLE_CLASS = 'min-w-0 flex-1 text-lg font-bold outline-none'

/** 본문: 넘치면 이 칸만 스크롤한다(헤더·하단 버튼은 고정, 큰 글씨에서도 버튼이 화면 밖으로 밀리지 않게). */
export const SHEET_BODY_CLASS =
  'flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-6 pb-[min(1.5rem,24px)]'

/** 하단 버튼 줄(`SheetFooter`에 붙인다). 본문과 위 테두리로 나눈다(세로 여백은 원본 p-4를 상한 있는 값으로 덮는다). */
export const SHEET_FOOTER_CLASS =
  'border-t px-6 py-[min(1rem,16px)] [&>button]:min-h-[min(3.5rem,56px)] [&>button]:py-[min(0.875rem,14px)]'

/**
 * 시트 안 선택 토글(`ToggleGroupItem`) 모양: 회색 채움 알약, 고르면 ink 채움 + card 글자
 * (라이트 #2D3640/#FFFFFF 12.3:1, 다크 #F2F6FF/#1D2433 14.3:1). 원본의 선택색 `accent`는 tonal(#EEF1F6)이라
 * 회색 바탕과 구분되지 않아 사용처에서 ink를 준다. 빨강(action)은 주 버튼 전용이라 쓰지 않는다.
 * 높이는 고정하지 않고 최소 44(큰 글씨에서 늘어난다).
 * 넘치면 묶음(`flex-wrap`)이 먼저 다음 줄로 내리고, 한 줄을 혼자 차지해도 넘치는 긴 이름(큰 글씨의 영어
 * "Canceled (incl. partial)", 320px·175%에서 55px 넘침 실측)만 알약 안에서 줄바꿈한다(`max-w-full whitespace-normal`).
 */
export const SHEET_TOGGLE_ITEM_CLASS =
  'h-auto min-h-11 max-w-full rounded-full whitespace-normal border-0 bg-secondary px-4 py-2 text-base font-medium text-foreground shadow-none hover:bg-muted hover:text-foreground data-[state=on]:bg-ink data-[state=on]:font-semibold data-[state=on]:text-card data-[state=on]:hover:bg-ink data-[state=on]:hover:text-card'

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

/** 올린 시트 위 끝과 화면 위 사이에 남길 여백(위 safe-area, 없으면 12px). */
const SAFE_TOP = 'max(env(safe-area-inset-top), 0.75rem)'

const isTextInput = (el: EventTarget | null) => el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement

/**
 * 원본 `SheetContent`를 아래에서 올라오는 모양으로. 원본 X(16px, 이름 "Close")는 끄고 헤더의 [닫기]를 쓴다.
 *
 * 키보드: 시트 안 입력칸(input·textarea)에 포커스가 있는 동안만 키보드가 덮은 만큼 시트를 올린다(`useKeyboardInset`).
 * 시트는 화면 아래에 고정(fixed)이라 iOS처럼 키보드가 덮기만 하면 아래쪽(금액 칸, 하단 버튼)이 키보드 뒤에 남는다.
 * - `bottom`은 하단 바와 같은 `lift`(보이는 영역 아래 끝까지): 덮기만 하는 iOS에서는 보이는 영역이 레이아웃 안에서
 *   내려간 만큼(offsetTop)을 빼야 키보드 바로 위에 붙는다. WebView가 줄어드는 경우는 입력 액세서리 바만큼만 올라간다.
 * - 최대 높이 = 셋 중 가장 작은 값. offsetTop은 높이에 쓰지 않는다(스크롤마다 시트 높이가 흔들린다, 30b5c33).
 *   1) `88%`: 평소 상한(키보드 없을 때의 `max-h-[88dvh]`와 같은 크기).
 *   2) `visibleHeight − 위 여백`: 위 끝이 보이는 영역 위 끝 아래에 있게(덮기만 하는 iOS는 보이는 영역이 offsetTop만큼 내려가 있다).
 *      평소에는 이 항이 가장 작다.
 *   3) `100% − lift − 위 여백`: 프레임 안전 상한. WebView가 줄어든 프레임에 React 상태(`lift`·`visibleHeight`)는 다음 커밋까지
 *      옛 값이라 위 끝이 화면 밖으로 나갔다(헤드리스 740→401 한 프레임 −91, 실기기 −99·−169·−208). %는 고정 위치 요소의
 *      기준 상자(레이아웃 뷰포트, 시트 조상에 transform 없음) 높이라 레이아웃과 같은 프레임에 다시 계산되고, 옛 `lift`가
 *      크면 높이만 작아질 뿐이라 위 끝 = 100% − lift − 높이 ≥ 위 여백. dvh는 실기기에서 한 프레임 늦어 쓰지 않는다.
 *      평소에는 100% − lift = 보이는 높이 + offsetTop ≥ 2)라 2)가 이긴다.
 * - 홈 인디케이터는 키보드 뒤에 있으므로 아래 safe-area 여백은 뺀다.
 * 시트 밖 입력칸(화면의 폼)에 포커스가 있을 때는 올리지 않는다(그쪽은 `BottomActionBar`가 맡는다).
 */
export function BottomSheetContent({
  className,
  children,
  style,
  onFocus,
  onBlur,
  onOpenAutoFocus,
  ...props
}: Omit<ComponentProps<typeof SheetContent>, 'ref'>) {
  const contentRef = useRef<HTMLDivElement>(null)
  const [editing, setEditing] = useState(false)
  const { keyboardOpen, lift, visibleHeight } = useKeyboardInset()
  const raised = editing && keyboardOpen
  // 포커스한 칸이 시트 본문(가장 가까운 스크롤 칸) 안에 보이게 본문만 스크롤한다. 문서·window는 스크롤하지 않는다
  // (시트는 고정 위치라 문서를 움직여도 칸이 따라오지 않고, `scrollIntoView`는 iOS에서 보이는 영역까지 움직인다).
  useKeepFocusedFieldVisible(raised, (field) => {
    const content = contentRef.current
    if (!content?.contains(field)) return null
    let scroller = field.parentElement
    while (scroller && scroller !== content && !isScrollable(scroller)) scroller = scroller.parentElement
    if (!scroller || scroller === content) return null
    const box = scroller.getBoundingClientRect()
    const target = scroller
    return {
      top: box.top,
      // 시트는 이미 보이는 영역 아래 끝(innerHeight − lift)에 붙어 있지만, 어긋난 순간값이면 그 선을 넘지 않게 한 번 더 자른다.
      bottom: Math.min(box.bottom, window.innerHeight - lift),
      scrollBy: (dy) => {
        target.scrollTop += dy
      },
    }
  })

  return (
    <SheetContent
      ref={contentRef}
      side="bottom"
      showCloseButton={false}
      className={cn(BOTTOM_SHEET_CLASS, className)}
      style={
        raised
          ? {
              ...style,
              bottom: lift,
              paddingBottom: 0,
              maxHeight: `min(88%, calc(${visibleHeight}px - ${SAFE_TOP}), calc(100% - ${lift}px - ${SAFE_TOP}))`,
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
      // 열리면 늘 제목에 초점을 둔다(아래 `focusSheetTitle`). 사용처가 직접 정하면(`preventDefault`) 그것을 따른다.
      onOpenAutoFocus={(event) => {
        onOpenAutoFocus?.(event)
        if (event.defaultPrevented) return
        event.preventDefault()
        focusSheetTitle(contentRef.current)
      }}
      {...props}
    >
      {children}
      <BackCloseRegistration />
    </SheetContent>
  )
}

/**
 * 시트가 열릴 때 초점 자리 한 곳: 제목(`SheetTitle`, `tabIndex -1`, 링 없음).
 * Radix 기본은 첫 초점 요소라 시트마다 달랐다: 검색칸이면 키보드가 올라와 목록을 가리고, [보내기]면 Enter 한 번에 보내지고,
 * [닫기]면 스크린리더가 제목보다 "닫기"를 먼저 읽는다. 제목이면 무엇이 열렸는지 먼저 읽고 Tab으로 내용에 들어간다.
 * 제목이 없으면(사용처가 직접 그린 시트) 시트 자체에 둔다(Radix 콘텐츠는 `tabIndex -1`).
 */
function focusSheetTitle(content: HTMLElement | null) {
  const target = content?.querySelector<HTMLElement>('[data-slot="sheet-title"]') ?? content
  target?.focus({ preventScroll: true })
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
        <ToolIcon icon={X} />
      </Button>
    </SheetClose>
  )
}

type BottomSheetHeaderProps = {
  title: ReactNode
  /** 제목 요소 props(단계 전환 때 초점을 옮길 `ref` 등). `tabIndex`는 기본 -1(열릴 때 초점 자리). */
  titleProps?: Omit<ComponentProps<typeof SheetTitle>, 'children'>
  /** 제목 뒤에 둘 것(주로 `<SheetDescription className="sr-only">`). */
  children?: ReactNode
  className?: string
}

/** 제목 + [닫기] 한 줄. */
export function BottomSheetHeader({ title, titleProps, children, className }: BottomSheetHeaderProps) {
  return (
    <SheetHeader className={cn(SHEET_HEADER_CLASS, className)}>
      <SheetTitle tabIndex={-1} {...titleProps} className={cn(SHEET_TITLE_CLASS, titleProps?.className)}>
        {title}
      </SheetTitle>
      <SheetCloseButton />
      {children}
    </SheetHeader>
  )
}
