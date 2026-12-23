import { useState, type ReactNode, type RefObject } from 'react'
import { Checkmark24Filled } from '@fluentui/react-icons/headless/svg/checkmark'

import { Message, useT } from '@/shared/i18n'
import { formatNumber } from '@/shared/lib/format'
import { useDebouncedValue } from '@/shared/lib/use-debounced-value'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Badge } from '@/shared/ui/badge'
import { Card } from '@/shared/ui/card'
import { buildingStoreIcon, magnifyingGlassIcon } from '@/shared/ui/color-icons'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { LoadMoreFooter } from '@/shared/ui/load-more-footer'
import { MetaLine } from '@/shared/ui/meta-line'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { SearchField } from '@/shared/ui/search-field'
import { ListSkeleton } from '@/shared/ui/skeleton'
import { ToolIcon } from '@/shared/ui/tool-icon'
import { ValueUnavailableRows } from '@/shared/ui/value-unavailable'

import type { MerchantListItem } from '../api/merchant-list-api'
import { isPaymentTypeCode, type FeatureKey } from '../model/feature-status'
import { merchantDisplayName, merchantSearchFilters } from '../model/merchant-search'
import { PAY_TYPE_LABEL_KEY } from '../model/payment-type'
import { useMerchantSearchData } from '../queries/use-merchant-search-data'

/** 입력이 멈추고 이만큼 뒤에 검색한다. */
const SEARCH_DEBOUNCE_MS = 300

export type MerchantSearchProps = {
  /** 이 기능을 쓸 수 있는(`available`) 가맹점만 보여 준다. 없으면 범위 안 전체. */
  feature?: FeatureKey
  /** 행을 누르면 그 가맹점 행(서버 응답 그대로)을 넘긴다. 이동·시트 닫기는 부르는 쪽이 한다. */
  onSelect: (merchant: MerchantListItem) => void
  /**
   * 넘기면(`null` 포함) "고르기" 모양: 고른 행에 체크, 화살표 없음(필터 시트 등).
   * 생략하면 "골라서 넘어가기" 모양: 행마다 오른쪽 화살표(결제 요청의 가맹점 고르기 화면 등).
   */
  selectedId?: string | null
  /** 검색어가 없을 때 결과 목록 맨 위에 붙일 행(예: 필터 시트의 "전체 가맹점" `<li>`). */
  leadingRow?: ReactNode
  /**
   * 검색칸을 붙일 위치와 바탕. 검색칸은 목록을 내려도 위에 붙어 있다(긴 목록에서 다시 찾기 쉽게).
   * 기본 `top-0 bg-card`(시트 본문). 상세 화면 헤더 아래면 `${BELOW_PAGE_HEADER_CLASS} bg-background`(`shared/ui/page`, 바 높이를 따른다).
   */
  stickyClassName?: string
  /** 시트 본문처럼 자기 스크롤 칸 안에 둘 때 그 칸(무한 스크롤 미리 불러오기 기준). 화면 스크롤이면 생략. */
  scrollRoot?: RefObject<Element | null>
  /**
   * 검색어를 부르는 쪽이 가질 때(예: 상세에 다녀와도 남도록 메모리에 둠. 검색어는 주소에 넣지 않는다). 둘 다 넘긴다. 생략하면 안에서 가진다.
   */
  keyword?: string
  onKeywordChange?: (keyword: string) => void
}

/**
 * 가맹점 검색(서버 검색 + 무한 스크롤). 검색칸과 결과 목록을 함께 그린다. 페이지 본문·시트 본문 어디에나 끼워 쓴다.
 * - 검색: 입력이 300ms 멈추면 앞뒤 공백을 뺀 검색어로 서버에 묻는다. MID처럼 보이면 MID 앞부분 일치, 아니면 상호 부분 일치
 *   (판단은 서버). 검색어가 바뀌면 이전 요청은 취소되고(signal), 새 결과가 올 때까지 이전 목록을 흐리게 남긴다.
 * - 상태: 첫 로딩 스켈레톤 → "전체/검색 결과 N곳" → 목록(50개씩) → 하단(추가 로딩·재시도·끝). 결과 없음·전체 실패도 여기서 그린다.
 * - 일치한 글자는 굵게(색이 아닌 굵기로) 보여 준다.
 *
 * 예(페이지): `<MerchantSearch feature="smsRequest" stickyClassName={`${BELOW_PAGE_HEADER_CLASS} bg-background`} onSelect={(m) => go(m.merchantId)} />`
 * 예(시트):  `<MerchantSearch selectedId={value} onSelect={setValue} scrollRoot={bodyRef} leadingRow={allRow} />`
 *
 * 가상 스크롤은 쓰지 않는다: 50개씩 쌓이고 보통은 검색으로 좁히므로 행 수가 수백을 넘기 어렵다. 대신 화면 밖 행은
 * `content-visibility: auto`로 그리기를 건너뛴다.
 */
export function MerchantSearch({
  feature,
  onSelect,
  selectedId,
  leadingRow,
  stickyClassName = 'top-0 bg-card',
  scrollRoot,
  keyword: keywordProp,
  onKeywordChange,
}: MerchantSearchProps) {
  const [ownKeyword, setOwnKeyword] = useState('')
  const keyword = keywordProp ?? ownKeyword
  const setKeyword = onKeywordChange ?? setOwnKeyword

  return (
    <div className="flex flex-col gap-3">
      <div className={cn('sticky z-[5] -mx-gutter px-gutter pt-1 pb-2', stickyClassName)}>
        <MerchantSearchField value={keyword} onChange={setKeyword} />
      </div>
      <MerchantResults
        feature={feature}
        keyword={keyword}
        onSelect={onSelect}
        selectedId={selectedId}
        leadingRow={leadingRow}
        scrollRoot={scrollRoot}
      />
    </div>
  )
}

/**
 * 검색칸만. 검색칸 옆에 다른 고정 요소(필터 시트의 단계 탭 등)를 함께 붙여야 할 때 `MerchantResults`와 나눠 쓴다.
 * 검색어 상태는 부르는 쪽이 가진다(입력 그대로 넘기면 디바운스·공백 제거는 `MerchantResults`가 한다).
 * 모양은 앱 전체 검색칸(`SearchField`: 알약 + 돋보기 + 지우기)과 같다. 칸 이름은 스크린리더 라벨로만 둔다.
 * 시트(흰 바탕) 안에서는 흰 알약이 바탕에 묻히므로 회색 면으로 둔다(바탕에 따라 CSS가 고른다, 부르는 쪽 분기 없음).
 */
export function MerchantSearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const t = useT()
  return (
    <SearchField
      label={t('merchant.search.label')}
      placeholder={t('merchant.search.placeholder')}
      clearLabel={t('menuSearch.clear')}
      value={value}
      onValueChange={onChange}
      className="in-data-[slot=sheet-content]:bg-muted dark:in-data-[slot=sheet-content]:bg-muted"
    />
  )
}

export type MerchantResultsProps = Omit<MerchantSearchProps, 'stickyClassName' | 'keyword' | 'onKeywordChange'> & {
  /** 입력 중인 검색어(그대로). 디바운스·앞뒤 공백 제거는 여기서 한다. */
  keyword: string
  /** "전체/검색 결과 N곳" 줄의 좌우 여백. 기본 `px-1`(페이지 본문). 시트처럼 머리 글자 위치가 다르면 맞춘다(예: `px-2`). */
  countClassName?: string
}

/** 검색 결과 목록만(상태·무한 스크롤 포함). 보통은 `MerchantSearch`를 쓰고, 검색칸을 따로 둘 때만 직접 쓴다. */
export function MerchantResults({
  feature,
  keyword,
  onSelect,
  selectedId,
  leadingRow,
  scrollRoot,
  countClassName,
}: MerchantResultsProps) {
  const t = useT()
  const locale = useLocale()
  const trimmed = keyword.trim()
  const debounced = useDebouncedValue(trimmed, SEARCH_DEBOUNCE_MS)
  const query = useMerchantSearchData(merchantSearchFilters(feature, debounced))
  // 지금 보이는 목록이 어느 검색어의 결과인지. 새 결과를 받는 동안(placeholder)은 이전 목록이 남으므로 "전체/검색 결과 N곳" 줄·
  // 빈 상태 문장·글자 강조는 입력값이 아니라 보이는 목록을 따른다(검색 전 "전체 22곳"이 "검색 결과 22곳"으로 잠깐 바뀌어 읽히지 않게).
  const [shownKeyword, setShownKeyword] = useState(debounced)
  if (query.data && !query.isPlaceholderData && shownKeyword !== debounced) setShownKeyword(debounced)
  const searching = shownKeyword !== ''

  if (query.isPending) return <ListSkeleton rows={6} value={false} />
  if (query.isError && !query.data) {
    // 못 불러와도 목록 자리는 그대로: "N곳" 줄 자리에 "불러오지 못했어요 ↻" + 줄 모양에 "-".
    return (
      <div className="flex flex-col gap-3">
        <RefreshStatus
          className={cn('-my-2 px-1', countClassName)}
          updatedAt={query.dataUpdatedAt}
          refreshing={query.isFetching}
          failed
          onRefresh={() => void query.refetch()}
        />
        <ValueUnavailableRows />
      </div>
    )
  }

  const merchants = query.data.pages.flatMap((page) => page.items)
  const total = query.data.pages[0]?.totalCount ?? 0
  const count = formatNumber(total, locale)
  // 입력이 디바운스를 기다리는 동안과 새 결과를 받는 동안은 같은 "갱신 중"으로 본다.
  const busy = query.isPlaceholderData || debounced !== trimmed

  return (
    <div className="flex flex-col gap-3">
      <p
        className={cn('px-1 text-sm text-muted-foreground tabular-nums', countClassName)}
        aria-live="polite"
        aria-atomic
      >
        <Message
          k={searching ? 'merchant.search.resultCount' : 'merchant.search.totalCount'}
          vars={{ count: <strong className="font-semibold text-foreground">{count}</strong> }}
        />
      </p>

      {total === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={magnifyingGlassIcon}
            title={
              searching ? t('merchant.search.noMatch', { keyword: shownKeyword }) : t('merchant.search.emptyTitle')
            }
            description={
              searching ? t(feature ? 'merchant.search.noMatchFeatureHint' : 'merchant.search.noMatchHint') : undefined
            }
          />
        </Card>
      ) : (
        <Card
          padding="list"
          aria-busy={busy}
          className={cn('transition-opacity motion-reduce:transition-none', busy && 'opacity-60')}
        >
          <RowList>
            {!searching && leadingRow}
            {merchants.map((merchant) => (
              // 화면 밖 행은 그리기를 건너뛴다(행 높이 기억: auto). 큰 글씨에서도 실제 높이로 다시 잰다.
              <li key={merchant.merchantId} className="[contain-intrinsic-size:auto_4.5rem] [content-visibility:auto]">
                <MerchantRow
                  merchant={merchant}
                  keyword={shownKeyword}
                  selectedId={selectedId}
                  onSelect={() => onSelect(merchant)}
                />
              </li>
            ))}
          </RowList>
        </Card>
      )}

      {total > 0 && (
        <LoadMoreFooter
          hasNextPage={query.hasNextPage}
          isFetchingNextPage={query.isFetchingNextPage}
          isFetchNextPageError={query.isFetchNextPageError}
          pageCount={query.data.pages.length}
          onLoadMore={() => void query.fetchNextPage()}
          endLabel={t('merchant.search.end', { count: total })}
          skeletonIcon
          scrollRoot={scrollRoot}
        />
      )}
    </div>
  )
}

function MerchantRow({
  merchant,
  keyword,
  selectedId,
  onSelect,
}: {
  merchant: MerchantListItem
  keyword: string
  selectedId: string | null | undefined
  onSelect: () => void
}) {
  const t = useT()
  const name = merchantDisplayName(merchant)
  const typeLabel = isPaymentTypeCode(merchant.paymentType) ? t(PAY_TYPE_LABEL_KEY[merchant.paymentType]) : null
  const selectMode = selectedId !== undefined
  const selected = selectMode && selectedId === merchant.merchantId

  return (
    <ListRow
      icon={buildingStoreIcon}
      title={<Highlight text={name} part={keyword} />}
      // 상태 배지는 예외(이용 정지)에만 단다.
      badge={merchant.status === 'suspended' && <Badge tone="warning">{t('merchant.status.suspended')}</Badge>}
      // 큰 글씨에서 "TESTMID0001 ·" 뒤에서 꺾이지 않게 토큰 단위로 내린다(MetaLine).
      description={
        <MetaLine
          items={[
            <Highlight key="mid" text={merchant.merchantId} part={keyword.toUpperCase()} prefixOnly />,
            typeLabel,
          ]}
        />
      }
      onClick={onSelect}
      chevron={!selectMode}
      aria-label={[name, merchant.merchantId, typeLabel, selected ? t('merchant.search.selected') : null]
        .filter(Boolean)
        .join(', ')}
      trailing={selected ? <ToolIcon icon={Checkmark24Filled} className="text-foreground" /> : undefined}
    />
  )
}

/** 검색어와 맞는 부분을 굵게(색이 아닌 굵기로). MID는 앞부분 일치만 표시한다. */
function Highlight({ text, part, prefixOnly = false }: { text: string; part: string; prefixOnly?: boolean }) {
  const at = part === '' ? -1 : prefixOnly ? (text.toUpperCase().startsWith(part) ? 0 : -1) : text.indexOf(part)
  if (at < 0) return text
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-transparent font-bold text-foreground">{text.slice(at, at + part.length)}</mark>
      {text.slice(at + part.length)}
    </>
  )
}
