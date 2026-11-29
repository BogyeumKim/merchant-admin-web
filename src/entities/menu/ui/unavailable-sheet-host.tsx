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
      <SheetContent>
        {sheet.content && (
          <>
            <SheetHeader>
              <p className="text-sm text-muted-foreground">{t(sheet.content.titleKey)}</p>
              <SheetTitle>{t(`unavailable.${sheet.content.reason}.title`)}</SheetTitle>
              <SheetDescription>{t(`unavailable.${sheet.content.reason}.body`)}</SheetDescription>
            </SheetHeader>
            <SheetFooter>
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
