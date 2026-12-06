import { useRef, useState } from 'react'
import { ChevronDown, Store } from 'lucide-react'

import { useMerchantScope, useSelectScope } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { BottomSheetContent } from '@/shared/ui/bottom-sheet'
import { Sheet } from '@/shared/ui/sheet'
import { ToolIcon } from '@/shared/ui/tool-icon'

import { ScopeStep } from './scope-step'

/**
 * 기간·상태 필터가 없는 화면(정산 달력처럼 달을 넘겨 보는 화면)의 가맹점 범위 고르기.
 * 목록 필터 시트의 가맹점 단계(`ScopeStep`)를 시트 하나로 그대로 쓴다: 고른 값은 같은 메모리 store라 목록 화면과 이어진다.
 * 고를 수 없는 계정(1곳)이면 아무것도 그리지 않는다.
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
      {/* 목록 화면의 [필터] 알약과 같은 모양. 이름이 길면 알약 안에서 줄바꿈한다(큰 글씨에서 가로로 넘치지 않게). */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={t('txList.scope.pick', { name })}
        className="inline-flex min-h-11 w-fit max-w-full items-center gap-2 self-start rounded-full bg-card px-4 py-2 text-left text-sm font-semibold shadow-[0_1px_2px_rgb(25_30_40/0.08)] transition-colors outline-none hover:bg-card/60 active:bg-muted"
      >
        <Store className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="min-w-0 break-words">{name}</span>
        <ToolIcon icon={ChevronDown} className="text-muted-foreground" />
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
              // 범위를 바꾸면 앱에 `scope.select`를 보낸다: 연타로 메시지가 겹치지 않게 잠근다.
              if (!tryAcquireNavigation()) return
              selectScope(next)
              setOpen(false)
            }}
          />
        </BottomSheetContent>
      </Sheet>
    </>
  )
}
