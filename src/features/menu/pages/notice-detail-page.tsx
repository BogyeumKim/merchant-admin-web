import { useEffect } from 'react'
import { FileQuestion } from 'lucide-react'
import { useParams } from 'react-router'

import { useMarkNoticeRead, useNoticeDetailData } from '@/entities/support'
import { useT } from '@/shared/i18n'
import { formatDateLabel } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Badge } from '@/shared/ui/badge'
import { Card } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { Skeleton } from '@/shared/ui/skeleton'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'

import { TextWithPhoneLink } from '../ui/customer-center'

/**
 * `/menu/notices/:noticeId`. 본문은 plain text 문단 배열을 `<p>`로만 그린다(HTML 해석 금지).
 * 제목·본문은 어절 단위로 꺾고(`break-keep`) 한 줄보다 긴 어절만 칸 안에서 끊는다(`wrap-anywhere`): 큰 글씨에서 금액·낱말이
 * 가운데서 잘리거나 카드 밖으로 넘치지 않게(알림 줄 `ListRow` 부제와 같은 쌍).
 * 이전/다음 글·첨부·이미지는 본문 형식이 정해진 뒤 붙인다(docs/pending-decisions.md).
 */
export function NoticeDetailPage() {
  const t = useT()
  const locale = useLocale()
  const { noticeId = '' } = useParams()
  const query = useNoticeDetailData(noticeId)
  const markRead = useMarkNoticeRead()

  const loaded = query.isSuccess
  useEffect(() => {
    if (loaded) markRead(noticeId)
  }, [loaded, noticeId, markRead])

  return (
    <Page>
      <PageHeader title={t('menu.notices')} backTo="/menu/notices" />
      <PageContent>
        {query.isPending ? (
          <Card>
            <div role="status" className="flex flex-col gap-3">
              <span className="sr-only">{t('common.loading')}</span>
              <Skeleton className="h-6 w-4/5" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="mt-4 h-4 w-full" />
              <Skeleton className="h-4 w-11/12" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          </Card>
        ) : query.isError && query.error.status === 404 ? (
          <Card padding="none">
            <EmptyState icon={FileQuestion} title={t('notice.notFound')} />
          </Card>
        ) : query.isError ? (
          // 못 불러와도 같은 머리 모양: 제목·날짜 자리는 "-", 머리 아래 "불러오지 못했어요 ↻".
          <Card padding="none">
            <header className="flex flex-col gap-2 p-6">
              <h2 className="text-2xl leading-snug font-bold">
                <ValueUnavailable />
              </h2>
              <p className="text-sm text-muted-foreground">
                <ValueUnavailable />
              </p>
              <RefreshStatus
                updatedAt={query.dataUpdatedAt}
                refreshing={query.isFetching}
                failed
                onRefresh={() => void query.refetch()}
              />
            </header>
          </Card>
        ) : (
          <Card padding="none">
            <article className="flex flex-col">
              <header className="flex flex-col gap-2 border-b border-separator p-6">
                {query.data.important && <Badge tone="action">{t('notice.important')}</Badge>}
                <h2 className="text-2xl leading-snug font-bold wrap-anywhere break-keep">{query.data.title}</h2>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {formatDateLabel(query.data.publishedAt, locale)}
                </p>
              </header>
              <div className="flex flex-col gap-4 p-6 text-base leading-relaxed wrap-anywhere break-keep whitespace-pre-line">
                {query.data.paragraphs.map((paragraph, index) => (
                  // 문단은 순서만 있고 id가 없다. 목록이 바뀌지 않으므로 인덱스 키로 충분하다.
                  <p key={index}>
                    <TextWithPhoneLink text={paragraph} />
                  </p>
                ))}
              </div>
            </article>
          </Card>
        )}
      </PageContent>
    </Page>
  )
}
