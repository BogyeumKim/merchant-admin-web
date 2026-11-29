import { useT } from '@/shared/i18n'
import { BottomSheetContent, BottomSheetHeader } from '@/shared/ui/bottom-sheet'
import { Sheet, SheetDescription } from '@/shared/ui/sheet'

import { useCloseUnavailableSheet, useUnavailableSheet } from '../model/unavailable-sheet-store'
import { useBlockedText } from '../model/use-blocked-text'

import { BlockedBadge } from './blocked-badge'

/**
 * 막힌 메뉴 이유 바텀시트. 앱 루트에서 한 번만 그린다.
 * 제목은 메뉴 이름, 본문은 배지 + 사실 한두 문장. 주 동작이 없어 하단 버튼을 두지 않는다(닫기는 헤더 X·바깥 탭·Esc·뒤로가기).
 */
export function UnavailableSheetHost() {
  const t = useT()
  const text = useBlockedText()
  const sheet = useUnavailableSheet()
  const close = useCloseUnavailableSheet()

  return (
    <Sheet
      open={sheet.isOpen}
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <BottomSheetContent>
        {sheet.content && (
          <>
            <BottomSheetHeader title={t(sheet.content.titleKey)} />
            <div className="flex flex-col items-start gap-3 px-6 pb-8">
              <BlockedBadge reason={sheet.content.reason} label={text.badge(sheet.content.reason)} />
              <SheetDescription className="text-base text-foreground">
                {text.body(sheet.content.reason)}
              </SheetDescription>
            </div>
          </>
        )}
      </BottomSheetContent>
    </Sheet>
  )
}
