import { useQuery } from '@tanstack/react-query'
import { Store } from 'lucide-react'

import { fetchMerchants, MERCHANT_QUERY_KEYS, useMerchantScope, type MerchantListItem } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { Badge } from '@/shared/ui/badge'
import { Card } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { ListSkeleton } from '@/shared/ui/skeleton'

import { MerchantDetailContent, MerchantDetailSkeleton } from '../ui/merchant-detail-content'

/** 임시 목록이 한 번에 그리는 최대 수(서버 목록 API의 한 페이지 최대값). */
const TEMP_LIST_SIZE = 50

/**
 * `/menu/merchant-info`(앱 홈 "내 가맹점" 카드의 `nav.open` 대상).
 * 범위로만 나눈다(계정 종류를 보지 않는다): 고를 수 없는 범위(1곳)면 바로 상세, 여러 곳이면 목록 → `/menu/merchant-info/:mid`.
 * 하위 화면이라 범위 표시줄은 두지 않는다.
 */
export function MerchantInfoPage() {
  const t = useT()
  const { scope, error, refetch } = useMerchantScope()

  return (
    <Page>
      <PageHeader title={t('menu.merchantInfo')} backTo="/menu" />
      <PageContent>
        {error ? (
          <Card padding="none">
            <ErrorState error={error} onRetry={refetch} />
          </Card>
        ) : !scope ? (
          <ListSkeleton rows={3} icon={false} />
        ) : scope.selectable ? (
          <MerchantListTemp />
        ) : (
          <OnlyMerchantDetail />
        )}
      </PageContent>
    </Page>
  )
}

/**
 * TODO: MerchantSearch로 교체(impl-payreq가 만드는 공용 가맹점 검색: 디바운스 300ms·커서 50개 무한 스크롤·로딩/빈/오류/끝 상태).
 * 그때까지 같은 자리에 첫 50곳만 그리는 임시 목록을 둔다. 파일 충돌을 피하려고 이 화면 안에만 둔다.
 */
function useMerchantListTemp() {
  return useQuery({
    queryKey: [...MERCHANT_QUERY_KEYS.list, 'merchant-info-temp', TEMP_LIST_SIZE],
    queryFn: ({ signal }) => fetchMerchants({}, { cursor: null, size: TEMP_LIST_SIZE }, signal),
    staleTime: 60_000,
  })
}

function MerchantListTemp() {
  const t = useT()
  const query = useMerchantListTemp()

  if (query.isPending) return <ListSkeleton icon={false} />
  if (query.isError) {
    return (
      <Card padding="none">
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </Card>
    )
  }
  if (query.data.items.length === 0) {
    return (
      <Card padding="none">
        <EmptyState icon={Store} title={t('merchantInfo.empty')} />
      </Card>
    )
  }
  return (
    <Card padding="list">
      <RowList inset="none">
        {query.data.items.map((merchant) => (
          <li key={merchant.merchantId}>
            <MerchantRow merchant={merchant} />
          </li>
        ))}
      </RowList>
    </Card>
  )
}

function MerchantRow({ merchant }: { merchant: MerchantListItem }) {
  const t = useT()
  return (
    <ListRow
      to={`/menu/merchant-info/${encodeURIComponent(merchant.merchantId)}`}
      // 상호는 말줄임하지 않는다(줄바꿈).
      title={<span className="break-words">{merchant.merchantName ?? merchant.merchantId}</span>}
      badge={merchant.status === 'suspended' && <Badge tone="warning">{t('merchantInfo.status.suspended')}</Badge>}
      description={<span className="tabular-nums">{merchant.merchantId}</span>}
    />
  )
}

/**
 * 1곳 범위: 범위 데이터에 MID가 없어 목록 첫 페이지에서 그 한 곳을 찾은 뒤 상세를 그린다.
 * (서버가 범위 응답에 MID를 주거나 "내 가맹점" 상세를 주면 이 단계를 뺀다. docs/pending-decisions.md)
 */
function OnlyMerchantDetail() {
  const t = useT()
  const query = useMerchantListTemp()

  if (query.isPending) return <MerchantDetailSkeleton />
  if (query.isError) {
    return (
      <Card padding="none">
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </Card>
    )
  }
  const [only] = query.data.items
  if (!only) {
    return (
      <Card padding="none">
        <EmptyState icon={Store} title={t('merchantInfo.empty')} />
      </Card>
    )
  }
  return <MerchantDetailContent mid={only.merchantId} />
}
