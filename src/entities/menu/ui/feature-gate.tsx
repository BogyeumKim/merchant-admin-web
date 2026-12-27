import type { ReactNode } from 'react'

import { useFeatureGate, type AccessRule, type FeatureStatus } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { Card } from '@/shared/ui/card'
import { lockClosedIcon, warningIcon, wrenchScrewdriverIcon } from '@/shared/ui/color-icons'
import { EmptyState } from '@/shared/ui/empty-state'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { ListSkeleton } from '@/shared/ui/skeleton'
import { ValueUnavailableRows } from '@/shared/ui/value-unavailable'

import { blockedReason, isConditional, type BlockedReason } from '../model/availability'
import { findPageMenuItem, tabRootPath, type TabId } from '../model/catalog'
import { useBlockedText } from '../model/use-blocked-text'

import { AccountNotAllowedNotice } from './account-not-allowed-notice'

const ICON: Record<BlockedReason, string> = {
  unavailable: lockClosedIcon,
  suspended: warningIcon,
  notApplicable: lockClosedIcon,
}

/**
 * 쓸 수 없는 기능 안내(인라인). 막힌 메뉴를 URL로 직접 열었을 때 화면 안에 그린다.
 * 본문은 메뉴 이유 시트와 같은 문구(`useBlockedText`)다.
 */
export function FeatureUnavailableNotice({ status }: { status: FeatureStatus }) {
  const t = useT()
  const text = useBlockedText()
  const reason = blockedReason(status)
  if (!reason) return null
  return (
    <Card padding="none">
      <EmptyState icon={ICON[reason]} title={t(`unavailable.${reason}.title`)} description={text.body(reason)} />
    </Card>
  )
}

type FeatureGateProps = AccessRule & {
  /** 사용할 수 있을 때만 그린다(막힌 계정에는 폼·목록이 보이지 않게). */
  children: ReactNode
  /** 로딩·오류·안내를 감쌀 틀(예: `PageContent`, 화면 전체 틀). `children`이 자기 틀을 가질 때 쓴다. */
  frame?: (content: ReactNode) => ReactNode
}

/**
 * 화면 본문을 기능 상태로 감싼다. 메뉴에서는 막힌 행이 이유 시트를 열지만 URL로 바로 들어오는 경우를 위해
 * 화면 안에서도 같은 판단(`useFeatureGate`)을 한다.
 * 기능 상태를 못 받았으면 쓸 수 있는지 모르므로 본문을 열지 않는다. 오류 화면 대신 같은 틀에 "불러오지 못했어요 ↻" 줄과
 * 값 자리 "-"만 두고, ↻로 다시 받으면 그때 판단한다.
 */
export function FeatureGate({ children, frame = (content) => content, ...rule }: FeatureGateProps) {
  const t = useT()
  const gate = useFeatureGate(rule)

  if (gate.error) {
    return frame(
      <>
        <RefreshStatus
          className="-mb-2 px-1"
          updatedAt={gate.updatedAt}
          refreshing={gate.refreshing}
          failed
          onRefresh={gate.refetch}
        />
        <ValueUnavailableRows />
      </>,
    )
  }
  if (gate.status === null) return frame(<ListSkeleton rows={3} />)
  if (gate.status === 'notLaunched') {
    return frame(
      <Card padding="none">
        <EmptyState icon={wrenchScrewdriverIcon} title={t('common.preparing')} />
      </Card>,
    )
  }
  if (gate.status === 'accountNotAllowed')
    return frame(rule.permission && <AccountNotAllowedNotice permission={rule.permission} />)
  if (!gate.available) return frame(<FeatureUnavailableNotice status={gate.status} />)
  return <>{children}</>
}

/**
 * 메뉴 항목(`/<tab>/<menuId>` 또는 그 아래 항목 상세)을 카탈로그의 조건(`AccessRule`)으로 감싼다.
 * 막혔으면 그 메뉴 제목의 화면 틀 안에 안내를 그리고, 기능 조건이 없는 메뉴는 그대로 통과한다.
 * 화면 파일마다 게이트를 다는 대신 탭의 화면 선택 함수에서 한 번 감싼다.
 */
export function MenuItemGate({
  tab,
  menuId,
  backTo = tabRootPath(tab),
  children,
}: {
  tab: TabId
  menuId: string | undefined
  /** 막혔을 때 뒤로 갈 곳(히스토리가 없을 때). 기본은 탭 루트. */
  backTo?: string
  children: ReactNode
}) {
  const t = useT()
  const item = findPageMenuItem(tab, menuId)
  if (!item || !isConditional(item)) return <>{children}</>
  return (
    <FeatureGate
      requires={item.requires}
      permission={item.permission}
      launch={item.launch}
      frame={(content) => (
        <Page>
          <PageHeader title={t(item.titleKey)} backTo={backTo} />
          <PageContent>{content}</PageContent>
        </Page>
      )}
    >
      {children}
    </FeatureGate>
  )
}
