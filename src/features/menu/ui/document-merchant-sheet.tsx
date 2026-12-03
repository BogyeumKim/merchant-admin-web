import { useRef } from 'react'
import { Check } from 'lucide-react'

import { MerchantSearch, merchantDisplayName, type ScopeSelection } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { BottomSheetContent, BottomSheetHeader, SHEET_BODY_CLASS } from '@/shared/ui/bottom-sheet'
import { ListRow } from '@/shared/ui/list-row'
import { Sheet, SheetDescription } from '@/shared/ui/sheet'

type DocumentMerchantSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 지금 고른 가맹점. `null`이면 전체 가맹점. */
  value: ScopeSelection | null
  onChange: (value: ScopeSelection | null) => void
}

/**
 * 서류의 가맹점 고르기: "전체 가맹점" + 공용 가맹점 검색. 서류는 사업자(가맹점) 단위 증빙이라 중간 단계(총판·딜러·그룹)는
 * 고르지 않고 가맹점 하나 또는 전체 합산만 받는다. 고르면 바로 닫는다(하단 버튼 없음, 행 하나가 곧 결정).
 */
export function DocumentMerchantSheet({ open, onOpenChange, value, onChange }: DocumentMerchantSheetProps) {
  const t = useT()
  const titleRef = useRef<HTMLHeadingElement>(null)
  // 무한 스크롤은 화면이 아니라 시트 본문 스크롤 기준으로 미리 불러온다.
  const bodyRef = useRef<HTMLDivElement>(null)
  const choose = (next: ScopeSelection | null) => {
    onChange(next)
    onOpenChange(false)
  }
  const allSelected = value === null

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <BottomSheetContent
        // 검색칸이 자동 포커스되면 키보드가 올라와 목록을 가린다. 제목에 포커스를 둔다.
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          titleRef.current?.focus()
        }}
      >
        <BottomSheetHeader title={t('doc.form.merchantSheetTitle')} titleProps={{ ref: titleRef, tabIndex: -1 }}>
          <SheetDescription className="sr-only">{t('doc.form.merchantSheetDescription')}</SheetDescription>
        </BottomSheetHeader>
        <div ref={bodyRef} className={SHEET_BODY_CLASS}>
          <MerchantSearch
            selectedId={value?.id ?? null}
            onSelect={(merchant) =>
              choose({ level: 'mid', id: merchant.merchantId, name: merchantDisplayName(merchant) })
            }
            scrollRoot={bodyRef}
            leadingRow={
              <li>
                <ListRow
                  title={<span className={allSelected ? 'font-bold' : undefined}>{t('doc.allMerchants')}</span>}
                  onClick={() => choose(null)}
                  aria-label={[t('doc.allMerchants'), allSelected ? t('doc.form.selected') : null]
                    .filter(Boolean)
                    .join(', ')}
                  trailing={
                    allSelected ? (
                      <Check className="size-5 shrink-0 text-foreground" strokeWidth={2.5} aria-hidden />
                    ) : undefined
                  }
                />
              </li>
            }
          />
        </div>
      </BottomSheetContent>
    </Sheet>
  )
}
