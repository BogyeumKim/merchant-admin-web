import { useNavigate } from 'react-router'

import type { AccountPermission } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { lockClosedIcon } from '@/shared/ui/color-icons'
import { EmptyState } from '@/shared/ui/empty-state'

/** 대신 볼 수 있는 화면. */
const INSTEAD: Record<AccountPermission, string> = {
  paymentRequestAllowed: '/transactions/history',
  prepayAllowed: '/settlement/history',
}

/** 계정이 쓸 수 없는 메뉴를 주소로 직접 열었을 때의 안내. 누가 쓸 수 있는지와 지금 계정으로 볼 수 있는 것만 알린다. */
export function AccountNotAllowedNotice({ permission }: { permission: AccountPermission }) {
  const t = useT()
  const navigate = useNavigate()
  return (
    <Card padding="none">
      <EmptyState
        icon={lockClosedIcon}
        title={t(`noAccess.${permission}.title`)}
        description={t(`noAccess.${permission}.body`)}
        action={
          <Button
            variant="secondary"
            onClick={() => {
              // 뒤로 갔을 때 이 안내로 돌아오지 않게 바꿔 끼운다.
              if (tryAcquireNavigation()) void navigate(INSTEAD[permission], { replace: true })
            }}
          >
            {t(`noAccess.${permission}.action`)}
          </Button>
        }
      />
    </Card>
  )
}
