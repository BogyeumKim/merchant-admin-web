import { X } from 'lucide-react'

import { Button } from '@/shared/ui/button'
import { SheetClose } from '@/shared/ui/sheet'

/**
 * 시트 헤더 오른쪽 [닫기]. 원본 SheetContent의 기본 X(16px, 이름 "Close")는 `showCloseButton={false}`로 끄고
 * shadcn 문서 방식대로 `SheetClose asChild` + 아이콘 버튼(44px, 스크린리더 이름 "닫기")을 헤더 안에 둔다.
 */
export function SheetCloseButton() {
  return (
    <SheetClose asChild>
      <Button variant="ghost" size="icon" aria-label="닫기" className="-mr-2 shrink-0 text-muted-foreground">
        <X className="size-6" aria-hidden />
      </Button>
    </SheetClose>
  )
}
