import { useState, type ComponentType } from 'react'
import { NavigationType, useNavigationType, useParams } from 'react-router'

import {
  MerchantSearch,
  merchantSearchFilters,
  useMerchantScope,
  useMerchantSearchData,
  type MerchantListItem,
} from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { Card } from '@/shared/ui/card'
import { buildingStoreIcon } from '@/shared/ui/color-icons'
import { EmptyState } from '@/shared/ui/empty-state'
import { BELOW_PAGE_HEADER_CLASS, Page, PageContent, PageHeader } from '@/shared/ui/page'
import { usePaneNavigate } from '@/shared/ui/list-detail'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { ListSkeleton } from '@/shared/ui/skeleton'
import { ValueUnavailableRows } from '@/shared/ui/value-unavailable'

/**
 * "가맹점 한 곳의 정보" 화면 틀(가맹점 정보, 정산 계좌·수수료). 화면마다 다른 것은 제목·주소·상세 본문뿐이라
 * 범위에 따른 갈래(1곳이면 바로 상세, 여러 곳이면 목록 → 상세)는 여기 한 곳에만 둔다(계정 종류를 보지 않는다).
 * 하위 화면이라 범위 표시줄은 두지 않는다.
 */
type MerchantScopedPageProps = {
  title: string
  /** 이 화면의 주소(`/menu/<id>`). 목록에서 고르면 `<basePath>/<mid>`로 간다. */
  basePath: string
  /** 가맹점 한 곳의 본문(헤더 아래). 로딩·오류도 스스로 그린다. */
  Detail: ComponentType<{ mid: string }>
  /** 1곳 범위에서 그 가맹점을 찾는 동안 보일 모양(본문 스켈레톤과 같게 해 자리가 흔들리지 않게). */
  DetailSkeleton: ComponentType
}

export function MerchantScopedPage({ title, basePath, Detail, DetailSkeleton }: MerchantScopedPageProps) {
  const { scope, error, updatedAt, refreshing, refetch } = useMerchantScope()

  return (
    <Page>
      <PageHeader title={title} backTo="/menu" />
      <PageContent>
        {error ? (
          <Unavailable updatedAt={updatedAt} refreshing={refreshing} onRefresh={refetch} />
        ) : !scope ? (
          <ListSkeleton rows={3} icon={false} value={false} />
        ) : scope.selectable ? (
          <MerchantList basePath={basePath} />
        ) : (
          <OnlyMerchant Detail={Detail} DetailSkeleton={DetailSkeleton} />
        )}
      </PageContent>
    </Page>
  )
}

/**
 * `<basePath>/:mid`: 여러 곳 범위의 목록에서 고른 가맹점. 1곳 범위에서 이 주소로 바로 들어오면 목록이 없으므로
 * 뒤로 가기는 전체메뉴로 보낸다.
 */
export function MerchantScopedDetailPage({ title, basePath, Detail }: Omit<MerchantScopedPageProps, 'DetailSkeleton'>) {
  const { mid = '' } = useParams()
  const { scope } = useMerchantScope()
  return (
    <Page>
      <PageHeader title={title} backTo={scope?.selectable === false ? '/menu' : basePath} />
      <PageContent>
        <Detail mid={mid} />
      </PageContent>
    </Page>
  )
}

/**
 * 마지막 검색어(메모리). 상세에 다녀와(뒤로) 돌아오면 이어서 보여 준다. 새로고침하면 비어도 된다.
 * 새로 들어올 때(PUSH 등) 바로 비운다: 그래서 값은 "이 목록에서 상세로 다녀오는 동안"만 산다(목록 화면이 여럿이어도
 * 새로 들어간 목록이 비우므로 다른 목록의 검색어가 이어지지 않는다). 로그아웃하면 부트스트랩이 탭 루트로 되감으므로
 * 다음 사용자는 늘 새로 들어오고(PUSH), 이전 사용자의 검색어가 화면에 다시 나올 길이 없다.
 * 주소(`?q=`)에는 두지 않는다: 검색어에 MID·상호(개인사업자 상호엔 실명이 섞일 수 있음)가 들어가고, 주소는 nav.state로
 * 앱에 전달되며 기록에도 남는다. history state(replace)는 화면을 새로 그려(location.key) 입력 중 포커스를 잃어 쓰지 않는다.
 */
let lastKeyword = ''

/** 여러 곳: 공용 가맹점 검색(서버 검색·50개씩 무한 스크롤). 행을 누르면 그 가맹점 상세로 간다. */
function MerchantList({ basePath }: { basePath: string }) {
  // 넓은 창 전체메뉴에서는 오른쪽 칸 안에서 넘어간다(왼쪽 메뉴 목록 유지).
  const navigate = usePaneNavigate()
  // 뒤로가기(POP)로 돌아왔을 때만 이전 검색어를 잇는다. 메뉴에서 새로 들어오면(PUSH) 빈 검색칸.
  const navigationType = useNavigationType()
  const [keyword, setKeyword] = useState(() => {
    if (navigationType !== NavigationType.Pop) lastKeyword = ''
    return lastKeyword
  })
  const changeKeyword = (next: string) => {
    lastKeyword = next
    setKeyword(next)
  }
  const open = (merchant: MerchantListItem) => {
    if (!tryAcquireNavigation()) return
    navigate(`${basePath}/${encodeURIComponent(merchant.merchantId)}`)
  }
  return (
    <MerchantSearch
      keyword={keyword}
      onKeywordChange={changeKeyword}
      onSelect={open}
      stickyClassName={`${BELOW_PAGE_HEADER_CLASS} bg-background`}
    />
  )
}

/**
 * 1곳 범위: 범위 데이터에 MID가 없어 목록 첫 페이지에서 그 한 곳을 찾은 뒤 상세를 그린다.
 * (서버가 범위 응답에 MID를 주거나 "내 가맹점" 상세를 주면 이 단계를 뺀다. docs/pending-decisions.md)
 */
function OnlyMerchant({ Detail, DetailSkeleton }: Pick<MerchantScopedPageProps, 'Detail' | 'DetailSkeleton'>) {
  const t = useT()
  // 가맹점 검색(검색어 없음) 첫 페이지와 같은 쿼리라 캐시를 함께 쓴다.
  const query = useMerchantSearchData(merchantSearchFilters(undefined))

  if (query.isPending) return <DetailSkeleton />
  if (query.isError && !query.data) {
    return (
      <Unavailable
        updatedAt={query.dataUpdatedAt}
        refreshing={query.isFetching}
        onRefresh={() => void query.refetch()}
      />
    )
  }
  const only = query.data.pages[0]?.items[0]
  if (!only) {
    return (
      <Card padding="none">
        <EmptyState icon={buildingStoreIcon} title={t('merchantInfo.empty')} />
      </Card>
    )
  }
  return <Detail mid={only.merchantId} />
}

/**
 * 범위나 그 한 곳을 못 불러왔을 때: 목록인지 상세인지도 아직 모르므로 오류 화면 대신 목록 자리 모양에 "-"만 채우고
 * 위에 "불러오지 못했어요 ↻" 한 줄(목록 화면의 상태 줄 자리)을 둔다.
 */
function Unavailable({
  updatedAt,
  refreshing,
  onRefresh,
}: {
  updatedAt: number
  refreshing: boolean
  onRefresh: () => void
}) {
  return (
    <>
      <RefreshStatus
        className="-mb-2 px-1"
        updatedAt={updatedAt}
        refreshing={refreshing}
        failed
        onRefresh={onRefresh}
      />
      <ValueUnavailableRows />
    </>
  )
}
