import { Store } from 'lucide-react'

import { useT } from '@/shared/i18n'
import { formatNumber } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'

export type MerchantScopeBarProps = {
  /** 고른 가맹점 id. `undefined`면 전체 가맹점. 거래 목록 필터의 `merchant` 쿼리와 같은 값이다. */
  value: string | undefined
  /** 가맹점을 고르거나(id) 전체로 되돌릴 때(`undefined`). */
  onChange: (merchantId: string | undefined) => void
  /** 계정 범위 안 가맹점 수(기능 상태 summary의 totalCount). */
  merchantCount: number
}

/**
 * 그룹 계정 탭 맨 위의 범위 표시줄: "전체 가맹점 · N곳"(docs/references.md 16절).
 * TODO(가맹점 선택기 작업): 지금은 정적인 한 줄이다. 다음 작업에서 이 줄을 버튼으로 바꾸고, 누르면 가맹점 검색 시트
 * (`fetchMerchants`, 페이지 번호 방식)를 열어 `onChange`로 고른 id를 돌려준다. 고른 뒤에는 가맹점 이름을 보여 준다.
 * props(`value`, `onChange`)는 그대로 두고 안쪽만 바꾼다.
 */
export function MerchantScopeBar({ merchantCount }: MerchantScopeBarProps) {
  const t = useT()
  const locale = useLocale()
  return (
    <p className="flex min-h-11 items-center gap-2 px-1 text-base font-medium">
      <Store className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      <span>
        {t('scope.allMerchants')}
        <span className="text-muted-foreground tabular-nums">
          {' · '}
          {t('scope.count').replace('{count}', formatNumber(merchantCount, locale))}
        </span>
      </span>
    </p>
  )
}
