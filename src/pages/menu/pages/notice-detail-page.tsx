import { useParams } from 'react-router'

import { useNoticeDetailData } from '@/entities/support'
import { useT } from '@/shared/i18n'
import { formatDateLabel } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { CARD_DIVIDER_CLASS, Card } from '@/shared/ui/card'
import { questionCircleIcon } from '@/shared/ui/color-icons'
import { EmptyState } from '@/shared/ui/empty-state'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { RichText } from '@/shared/ui/rich-text'
import { LoadFailedRetry } from '@/shared/ui/load-failed-retry'
import { SkeletonText } from '@/shared/ui/skeleton'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'

import { TextWithPhoneLink } from '../ui/customer-center'

/**
 * `/menu/notices/:noticeId`. 본문은 서버가 준 글 트리(`RichText`)로 그리고, 트리가 없으면 `body` 글자를 빈 줄로 나눠 `<p>`로 그린다.
 * 제목·본문 글자는 기본 흐름을 따르고, 한 줄보다 긴 끊김 없는 글자만 칸 안에서 끊는다(`wrap-anywhere`): 큰 글씨에서
 * 긴 글자가 카드 밖으로 넘치지 않게(알림 줄 `ListRow` 부제와 같음).
 * 계약의 `image`는 CSP `img-src`를 정한 뒤 그린다. 그때까지 사진이 있다는 것을 글로 알린다(본문 없이 사진만 있는 공지가 빈 글로 보이지 않게). 이전/다음 글·첨부는 계약에 없다.
 */
export function NoticeDetailPage() {
  const t = useT()
  const locale = useLocale()
  const { noticeId = '' } = useParams()
  const query = useNoticeDetailData(noticeId)

  return (
    <Page>
      <PageHeader title={t('menu.notices')} backTo="/menu/notices" />
      <PageContent>
        {query.isPending ? (
          // 실제 글과 같은 틀(머리: 제목 2xl·날짜 sm, 구분선 아래 본문 base)에 글자 줄 자리표시를 둔다.
          <Card padding="none">
            <div role="status">
              <span className="sr-only">{t('common.loading')}</span>
              <div className="flex flex-col gap-2 p-6">
                <SkeletonText size="2xl" className="w-4/5 leading-snug" />
                <SkeletonText size="sm" className="w-1/3" />
              </div>
              <div className={cn(CARD_DIVIDER_CLASS, 'p-6')}>
                <SkeletonText className="w-full leading-relaxed" />
                <SkeletonText className="w-11/12 leading-relaxed" />
                <SkeletonText className="w-2/3 leading-relaxed" />
              </div>
            </div>
          </Card>
        ) : query.isError && query.error.code === 'NOTICE_NOT_FOUND' ? (
          <Card padding="none">
            <EmptyState icon={questionCircleIcon} title={t('notice.notFound')} />
          </Card>
        ) : query.isError ? (
          // 못 불러와도 같은 머리 모양: 제목·날짜 자리는 "-", 머리 아래 "불러오지 못했어요 [다시 시도]".
          <Card padding="none">
            <header className="flex flex-col gap-2 p-6">
              <h2 className="text-2xl leading-snug font-bold">
                <ValueUnavailable />
              </h2>
              <p className="text-sm text-muted-foreground">
                <ValueUnavailable />
              </p>
              <LoadFailedRetry className="pt-2" retrying={query.isFetching} onRetry={() => void query.refetch()} />
            </header>
          </Card>
        ) : (
          <Card padding="none">
            <article className="flex flex-col">
              <header className="flex flex-col gap-2 p-6">
                <h2 className="text-2xl leading-snug font-bold wrap-anywhere">{query.data.title}</h2>
                <p className="text-sm text-muted-foreground tabular-nums">{formatDateLabel(query.data.date, locale)}</p>
              </header>
              <div
                className={cn(
                  CARD_DIVIDER_CLASS,
                  'flex flex-col gap-4 p-6 text-base leading-relaxed wrap-anywhere whitespace-pre-line',
                )}
              >
                {query.data.image && <p className="text-muted-foreground">{t('notice.imageUnsupported')}</p>}
                {query.data.bodyNodes?.length ? (
                  <RichText nodes={query.data.bodyNodes} />
                ) : (
                  query.data.body.split(/\n{2,}/).map((paragraph, index) => (
                    // 문단은 순서만 있고 id가 없다. 목록이 바뀌지 않으므로 인덱스 키로 충분하다.
                    <p key={index}>
                      <TextWithPhoneLink text={paragraph} />
                    </p>
                  ))
                )}
              </div>
            </article>
          </Card>
        )}
      </PageContent>
    </Page>
  )
}
