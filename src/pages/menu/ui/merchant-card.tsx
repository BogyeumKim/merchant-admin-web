import { ChevronRight24Regular } from '@fluentui/react-icons/headless/svg/chevron-right'
import { Link } from 'react-router'

import { useMerchantScope } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { Card } from '@/shared/ui/card'
import { buildingStoreIcon } from '@/shared/ui/color-icons'
import { IconBadge } from '@/shared/ui/icon-badge'
import { usePaneLink } from '@/shared/ui/list-detail'
import { SkeletonText } from '@/shared/ui/skeleton'
import { ToolIcon } from '@/shared/ui/tool-icon'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'

/**
 * 전체메뉴 맨 위 가맹점 카드: 계정 표시 이름(범위 데이터 `displayName`, 없으면 "전체 가맹점")과 가맹점 정보로 가는 길. 고른 범위와 상관없이
 * "누구의 계정인지"를 보인다. 응답 전은 이름 한 줄 자리표시, 못 받았으면 "-"이고 카드는 그대로 누를 수 있다.
 */
export function MerchantCard() {
  const t = useT()
  const link = usePaneLink('/menu/merchant-info')
  const { scope, error } = useMerchantScope()
  return (
    <Card padding="none">
      <Link
        {...link}
        // 넓은 창에서 이 카드가 상세 칸을 연 상태(현재 페이지)는 아래 메뉴 칸이 표시한다.
        aria-current={undefined}
        className="flex items-center gap-4 rounded-lg p-6 transition-colors outline-none hover:bg-muted/60 active:bg-muted"
      >
        <IconBadge icon={buildingStoreIcon} size="lg" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-lg font-bold wrap-anywhere">
            {scope ? (
              (scope.displayName ?? t('doc.allMerchants'))
            ) : error ? (
              <ValueUnavailable />
            ) : (
              <SkeletonText size="lg" className="w-40 max-w-full" />
            )}
          </span>
          <span className="text-sm text-muted-foreground">{t('menuTab.merchantCard')}</span>
        </span>
        <ToolIcon icon={ChevronRight24Regular} className="text-muted-foreground" />
      </Link>
    </Card>
  )
}
