import { useT } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/shared/ui/sheet'

import { useCloseUnavailableSheet, useUnavailableSheet } from '../model/unavailable-sheet-store'

/** 미사용 메뉴 안내 바텀시트. 앱 루트에서 한 번만 그린다. */
export function UnavailableSheetHost() {
  const t = useT()
  const sheet = useUnavailableSheet()
  const close = useCloseUnavailableSheet()

  return (
    <Sheet
      open={sheet.isOpen}
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <SheetContent
        side="bottom"
        // 기본 X 버튼은 영어 고정 라벨이라 쓰지 않고, 아래 [닫기] 버튼과 바깥 탭·뒤로가기로 닫는다.
        showCloseButton={false}
        className="mx-auto max-w-2xl rounded-t-2xl pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        {sheet.content && (
          <>
            <SheetHeader className="px-gutter pt-6 text-left">
              <p className="text-sm text-muted-foreground">{t(sheet.content.titleKey)}</p>
              <SheetTitle className="text-lg">{t(`unavailable.${sheet.content.reason}.title`)}</SheetTitle>
              <SheetDescription className="text-base">{t(`unavailable.${sheet.content.reason}.body`)}</SheetDescription>
            </SheetHeader>
            <SheetFooter className="px-gutter">
              <Button size="lg" className="w-full" onClick={close}>
                {t('common.close')}
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
