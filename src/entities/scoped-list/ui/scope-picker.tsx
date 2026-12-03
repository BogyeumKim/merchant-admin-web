import { useRef, useState } from 'react'
import { ChevronDown, Store } from 'lucide-react'

import { useMerchantScope, useSelectScope } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { BottomSheetContent } from '@/shared/ui/bottom-sheet'
import { Sheet } from '@/shared/ui/sheet'

import { ScopeStep } from './scope-step'

/**
 * 목록이 아닌 화면(리포트 등)의 범위 고르기: [가게 아이콘 범위 이름 ▾] 한 줄 + 범위 시트(필터 시트의 가맹점 단계와 같은 내용).
 * 고른 범위는 목록과 같은 메모리 store라 거래·정산 목록과 서로 이어진다(앱을 거쳐 다른 탭도 맞춘다).
 * 목록 필터 시트와 달리 [적용] 단계가 없다: 범위 하나만 고르므로 [완료]가 곧 적용이다.
 * 고를 수 없는 범위(가맹점 1곳)면 아무것도 그리지 않는다(계정 종류를 보지 않고 `selectable`만 본다).
 * 이미 같은 값이면 `useSelectScope`가 앱에 다시 보내지 않으므로 [완료] 연타로 메시지가 겹치지 않는다.
 */
export function ScopePicker() {
  const t = useT()
  const { scope } = useMerchantScope()
  const selectScope = useSelectScope()
  const [open, setOpen] = useState(false)
  const titleRef = useRef<HTMLHeadingElement>(null)

  if (!scope?.selectable) return null
  const name = scope.selected?.name ?? t('txList.scope.all')

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={t('txList.scope.pick', { name })}
        // 목록 요약 줄과 같은 바탕 위 한 줄 버튼(카드보다 한 단계 아래 위계). 이름은 말줄임하지 않고 줄바꿈한다.
        className="-mx-1 flex min-h-12 items-center gap-2 self-start rounded-2xl px-2 py-1 text-left text-base font-semibold transition-colors outline-none hover:bg-card/60 active:bg-card"
      >
        <Store className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        <span className="min-w-0 break-words">{name}</span>
        <ChevronDown className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <BottomSheetContent
          // 검색칸이 자동 포커스되면 키보드가 올라와 목록을 가린다. 제목에 포커스를 둔다.
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            titleRef.current?.focus()
          }}
        >
          <ScopeStep
            levels={scope.levels}
            value={scope.selected}
            titleRef={titleRef}
            onDone={(next) => {
              selectScope(next)
              setOpen(false)
            }}
          />
        </BottomSheetContent>
      </Sheet>
    </>
  )
}
