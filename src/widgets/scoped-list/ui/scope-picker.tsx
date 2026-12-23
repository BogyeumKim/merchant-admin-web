import { useRef, useState } from 'react'
import { BuildingShop24Regular } from '@fluentui/react-icons/headless/svg/building-shop'
import { ChevronDown24Regular } from '@fluentui/react-icons/headless/svg/chevron-down'

import { useMerchantScope, useSelectScope, type ScopeLevel } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { BottomSheetContent } from '@/shared/ui/bottom-sheet'
import { Sheet } from '@/shared/ui/sheet'
import { ToolIcon } from '@/shared/ui/tool-icon'

import { ScopeStep } from './scope-step'

type ScopePickerProps = {
  /**
   * 이 화면에서 고를 수 있는 단계. 없으면 계정 범위의 단계 그대로(전체 포함).
   * 주면 그 단계만 고르게 한다: `['mid']`면 단계 탭 없이 가맹점 검색만(신고 단위가 사업자인 부가세 신고 자료).
   * 지금 고른 범위가 그 단계가 아니면(전체·상위 단계) 알약 글자가 "가맹점 고르기"다.
   */
  levels?: readonly ScopeLevel[]
}

/**
 * 기간·상태 필터가 없는 화면(리포트처럼 기간을 넘겨 보는 화면)의 가맹점 범위 고르기.
 * 목록 필터 시트의 가맹점 단계(`ScopeStep`)를 시트 하나로 그대로 쓴다: 고른 값은 같은 메모리 store라 목록 화면과 이어진다.
 * 고를 수 없는 계정(1곳)이면 아무것도 그리지 않는다.
 */
export function ScopePicker({ levels }: ScopePickerProps) {
  const t = useT()
  const { scope } = useMerchantScope()
  const selectScope = useSelectScope()
  const [open, setOpen] = useState(false)
  const titleRef = useRef<HTMLHeadingElement>(null)

  if (!scope?.selectable) return null
  // 고를 단계가 정해진 화면에서 아직 그 단계를 못 골랐으면 알약이 곧 "가맹점 고르기" 버튼이다.
  const picking = levels !== undefined && !levels.some((level) => level === scope.selected?.level)
  const name = scope.selected?.name ?? t('txList.scope.all')

  return (
    <>
      {/* 목록 화면의 [필터] 알약과 같은 모양. 이름이 길면 알약 안에서 줄바꿈한다(큰 글씨에서 가로로 넘치지 않게). */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={picking ? t('txList.scope.pickOne') : t('txList.scope.pick', { name })}
        className="inline-flex min-h-11 w-fit max-w-full items-center gap-2 self-start rounded-full bg-card px-4 py-2 text-left text-sm font-semibold shadow-[0_1px_2px_rgb(25_30_40/0.08)] transition-colors outline-none hover:bg-card/60 active:bg-muted"
      >
        {/* 알약 안 두 아이콘(가맹점·∨)은 같은 도구 아이콘 규격(24, 무채색)으로 맞춘다. */}
        <ToolIcon icon={BuildingShop24Regular} className="text-muted-foreground" />
        <span className="min-w-0 break-words">{picking ? t('txList.scope.pickOne') : name}</span>
        <ToolIcon icon={ChevronDown24Regular} className="text-muted-foreground" />
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <BottomSheetContent>
          <ScopeStep
            levels={levels ?? scope.levels}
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
