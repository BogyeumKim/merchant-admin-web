import type { ReactNode } from 'react'
import { BuildingShop24Regular } from '@fluentui/react-icons/headless/svg/building-shop'
import { Checkmark24Filled } from '@fluentui/react-icons/headless/svg/checkmark'

import { useDebouncedValue } from '@/shared/lib/use-debounced-value'
import { cn } from '@/shared/lib/utils'
import { Card } from '@/shared/ui/card'
import { magnifyingGlassIcon } from '@/shared/ui/color-icons'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { LoadMoreFooter } from '@/shared/ui/load-more-footer'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { ListSkeleton } from '@/shared/ui/skeleton'
import { TextField } from '@/shared/ui/text-field'
import { ValueUnavailableRows } from '@/shared/ui/value-unavailable'

import type { PreviewMerchant, PreviewMerchantFilters } from '../api/preview-merchant-api'
import { usePreviewMerchantsData } from '../queries/use-preview-merchants-data'

/** 입력이 멈추고 이만큼 뒤에 검색한다. */
const SEARCH_DEBOUNCE_MS = 300

/** 검색칸. 라벨은 늘 보이고, placeholder는 형식 힌트만. */
export function MerchantSearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <TextField
      label="가맹점 검색"
      type="search"
      enterKeyHint="search"
      autoComplete="off"
      placeholder="상호 일부 또는 MID 앞자리"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}

/** 행을 누르면: 이동(결제 요청 고르기) 또는 고르기(필터 시트, 고른 행에 체크). */
export type MerchantRowAction =
  | { kind: 'link'; to: (merchant: PreviewMerchant) => string }
  | { kind: 'select'; selectedMid: string | null; onSelect: (merchant: PreviewMerchant) => void }

type MerchantResultsProps = {
  filters: Omit<PreviewMerchantFilters, 'keyword'>
  /** 입력 중인 검색어(그대로). 디바운스·앞뒤 공백 제거는 여기서 한다. */
  keyword: string
  action: MerchantRowAction
  /** 결과 목록 맨 위에 붙일 행(예: 필터 시트의 "전체 가맹점"). 검색 중에는 보이지 않는다. */
  leadingRow?: ReactNode
}

/**
 * 가맹점 검색 결과(서버 검색 + 무한 스크롤). 상태: 첫 로딩 스켈레톤 → 결과 수 → 목록(50개씩) → 하단(추가 로딩·재시도·끝).
 * 결과 없음·첫 목록 실패(배치 유지 + "-")는 이 부품이 그린다. 입력 중에는 이전 결과를 흐리게 남겨 둔다(keepPreviousData).
 *
 * 가상 스크롤은 쓰지 않는다: 50개씩 쌓이고 보통은 검색으로 좁히므로 행 수가 수백을 넘기 어렵다. 대신 화면 밖 행은
 * `content-visibility: auto`로 그리기를 건너뛴다(끝까지 내려도 1,284행 정도, 행마다 요소 10개 안쪽).
 */
export function MerchantResults({ filters, keyword, action, leadingRow }: MerchantResultsProps) {
  const debounced = useDebouncedValue(keyword.trim(), SEARCH_DEBOUNCE_MS)
  const query = usePreviewMerchantsData({ ...filters, keyword: debounced })
  const searching = debounced !== ''

  if (query.isPending) return <ListSkeleton rows={6} />
  if (query.isError && !query.data) {
    // 실제 화면(entities/merchant의 MerchantResults)과 같은 실패 모양: 배치는 그대로, "N곳" 줄 자리에 "불러오지 못했어요 ↻" + 줄 모양에 "-".
    return (
      <div className="flex flex-col gap-3">
        <RefreshStatus
          className="-my-2 px-1"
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
  // 입력이 디바운스를 기다리는 동안과 새 결과를 받는 동안은 같은 "갱신 중"으로 본다.
  const busy = query.isPlaceholderData || debounced !== keyword.trim()

  return (
    <div className="flex flex-col gap-3">
      <p className="px-1 text-sm text-muted-foreground tabular-nums" aria-live="polite" aria-atomic>
        {searching ? '검색 결과 ' : '전체 '}
        <strong className="font-semibold text-foreground">{total.toLocaleString('ko-KR')}곳</strong>
      </p>

      {total === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={magnifyingGlassIcon}
            title={searching ? `‘${debounced}’에 맞는 가맹점이 없어요` : '고를 수 있는 가맹점이 없어요'}
            description={
              searching
                ? '상호 일부나 MID 앞자리로 다시 찾아 주세요. 이 기능을 쓸 수 없는 가맹점은 목록에 나오지 않아요.'
                : '위 단계에서 다른 범위를 골라 주세요.'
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
              <li key={merchant.mid} className="[contain-intrinsic-size:auto_4.5rem] [content-visibility:auto]">
                <MerchantRow merchant={merchant} keyword={debounced} action={action} />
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
          onLoadMore={() => void query.fetchNextPage()}
          endLabel={`${total.toLocaleString('ko-KR')}곳을 모두 불러왔어요`}
          skeletonIcon
        />
      )}
    </div>
  )
}

function MerchantRow({
  merchant,
  keyword,
  action,
}: {
  merchant: PreviewMerchant
  keyword: string
  action: MerchantRowAction
}) {
  const title = <Highlight text={merchant.name} part={keyword} />
  const description = (
    <>
      <Highlight text={merchant.mid} part={keyword.toUpperCase()} prefixOnly /> · {merchant.paymentType}
    </>
  )

  if (action.kind === 'link') {
    return <ListRow icon={BuildingShop24Regular} title={title} description={description} to={action.to(merchant)} />
  }
  const selected = action.selectedMid === merchant.mid
  return (
    <ListRow
      icon={BuildingShop24Regular}
      title={title}
      description={description}
      onClick={() => action.onSelect(merchant)}
      aria-label={`${merchant.name}, ${merchant.mid}${selected ? ', 선택됨' : ''}`}
      trailing={selected ? <Checkmark24Filled className="size-5 shrink-0 text-foreground" aria-hidden /> : undefined}
    />
  )
}

/** 검색어와 맞는 부분을 굵게(색이 아닌 굵기로). MID는 앞부분 일치만 표시한다. */
function Highlight({ text, part, prefixOnly = false }: { text: string; part: string; prefixOnly?: boolean }) {
  const at = part === '' ? -1 : text.indexOf(part)
  if (at < 0 || (prefixOnly && at !== 0)) return text
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-transparent font-bold text-foreground">{text.slice(at, at + part.length)}</mark>
      {text.slice(at + part.length)}
    </>
  )
}
