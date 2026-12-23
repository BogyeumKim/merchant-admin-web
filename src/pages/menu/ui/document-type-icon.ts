import type { DocumentType } from '@/entities/document'
import { calendarIcon, clipboardTaskIcon, receiptIcon } from '@/shared/ui/color-icons'
import type { BadgeIcon } from '@/shared/ui/icon-badge'

/** 서류 종류 아이콘(목록 행). 거래·정산 탭 메뉴와 같은 그림을 써서 어떤 데이터의 서류인지 이어 보이게 한다. */
export const DOCUMENT_TYPE_ICON: Record<DocumentType, BadgeIcon> = {
  'sales-slip': receiptIcon,
  'settlement-statement': calendarIcon,
  'transaction-confirmation': clipboardTaskIcon,
}
