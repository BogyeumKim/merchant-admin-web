import { useT } from '@/shared/i18n'
import { ChipGroup } from '@/shared/ui/chip-group'

import { useMerchantOptionsData } from '../queries/use-merchant-options-data'

const ALL = '__all__'

type MerchantPickerProps = {
  /** 없으면 전체 */
  value: string | undefined
  onChange: (merchantId: string | undefined) => void
}

/**
 * 그룹 계정의 가맹점 선택(전체/개별). 필터 시트 맨 위 섹션으로 쓴다. 값은 `merchantId` 하나만 주고받는다
 * (URL 쿼리 `merchant`). 가맹점이 한 곳이면 그리지 않는다.
 * 지금은 가맹점이 몇 곳뿐이라 칩으로 충분하다. 하위 가맹점이 많은 계정용 검색 선택기(서버 검색 API)나
 * 상단 범위 표시줄이 생기면 같은 props로 이 컴포넌트만 바꿔 끼운다(docs/pending-decisions.md "그룹 계정 가맹점 선택").
 */
export function MerchantPicker({ value, onChange }: MerchantPickerProps) {
  const t = useT()
  const { data } = useMerchantOptionsData()
  const merchants = data?.merchants ?? []
  if (merchants.length < 2) return null

  const label = t('tx.merchant.label')
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium text-muted-foreground" aria-hidden>
        {label}
      </p>
      <ChipGroup
        label={label}
        options={[
          { value: ALL, label: t('tx.merchant.all') },
          ...merchants.map((merchant) => ({ value: merchant.id, label: merchant.name })),
        ]}
        value={value ?? ALL}
        onValueChange={(next) => onChange(next === ALL ? undefined : next)}
      />
    </div>
  )
}
