import { Store } from 'lucide-react'
import { useState } from 'react'
import { NavigationType, useNavigate, useNavigationType } from 'react-router'

import {
  MerchantSearch,
  merchantSearchFilters,
  useMerchantScope,
  useMerchantSearchData,
  type MerchantListItem,
} from '@/entities/merchant'
import { asApiError } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { Card } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { ListSkeleton } from '@/shared/ui/skeleton'

import { MerchantDetailContent, MerchantDetailSkeleton } from '../ui/merchant-detail-content'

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
          <MerchantList />
        ) : (
          <OnlyMerchantDetail />
        )}
      </PageContent>
    </Page>
  )
}

/**
 * 마지막 검색어(메모리). 상세에 다녀와(뒤로) 돌아오면 이어서 보여 준다. 새로고침하면 비어도 된다.
 * 새로 들어올 때(PUSH 등) 바로 비운다: 그래서 값은 "이 목록 항목에서 상세로 다녀오는 동안"만 산다. 로그아웃하면 부트스트랩이
 * 탭 루트로 되감으므로 다음 사용자는 늘 새로 들어오고(PUSH), 이전 사용자의 검색어가 화면에 다시 나올 길이 없다.
 * 주소(`?q=`)에는 두지 않는다: 검색어에 MID·상호(개인사업자 상호엔 실명이 섞일 수 있음)가 들어가고, 주소는 nav.state로
 * 앱에 전달되며 기록에도 남는다. history state(replace)는 화면을 새로 그려(location.key) 입력 중 포커스를 잃어 쓰지 않는다.
 */
let lastKeyword = ''

/** 여러 곳: 공용 가맹점 검색(서버 검색·50개씩 무한 스크롤). 행을 누르면 그 가맹점 상세로 간다. */
function MerchantList() {
  const navigate = useNavigate()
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
    void navigate(`/menu/merchant-info/${encodeURIComponent(merchant.merchantId)}`)
  }
  return (
    <MerchantSearch
      keyword={keyword}
      onKeywordChange={changeKeyword}
      onSelect={open}
      stickyClassName="top-14 bg-background"
    />
  )
}

/**
 * 1곳 범위: 범위 데이터에 MID가 없어 목록 첫 페이지에서 그 한 곳을 찾은 뒤 상세를 그린다.
 * (서버가 범위 응답에 MID를 주거나 "내 가맹점" 상세를 주면 이 단계를 뺀다. docs/pending-decisions.md)
 */
function OnlyMerchantDetail() {
  const t = useT()
  // 가맹점 검색(검색어 없음) 첫 페이지와 같은 쿼리라 캐시를 함께 쓴다.
  const query = useMerchantSearchData(merchantSearchFilters(undefined))

  if (query.isPending) return <MerchantDetailSkeleton />
  if (query.isError && !query.data) {
    return (
      <Card padding="none">
        <ErrorState error={asApiError(query.error)} onRetry={() => void query.refetch()} />
      </Card>
    )
  }
  const only = query.data.pages[0]?.items[0]
  if (!only) {
    return (
      <Card padding="none">
        <EmptyState icon={Store} title={t('merchantInfo.empty')} />
      </Card>
    )
  }
  return <MerchantDetailContent mid={only.merchantId} />
}
