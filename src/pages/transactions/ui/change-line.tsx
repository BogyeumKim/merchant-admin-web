import type { FluentIcon } from '@fluentui/react-icons/headless'
import { ArrowTrending24Regular } from '@fluentui/react-icons/headless/svg/arrow-trending'
import { ArrowTrendingDown24Regular } from '@fluentui/react-icons/headless/svg/arrow-trending-down'
import { EqualCircle24Regular } from '@fluentui/react-icons/headless/svg/equal-circle'

import type { SalesChange } from '@/entities/sales-report'
import { Message, useT } from '@/shared/i18n'
import { Percent } from '@/shared/ui/amount'

const CHANGE_ICON: Record<SalesChange['type'], FluentIcon | null> = {
  up: ArrowTrending24Regular,
  down: ArrowTrendingDown24Regular,
  same: EqualCircle24Regular,
  noPrevious: null,
}

/**
 * 증감 한 줄: [아이콘] "전주 같은 기간 대비 12.3% 늘었어요". 아이콘은 글자 흐름 안의 첫 글자처럼 두어(내어쓰기 없음)
 * 큰 글씨에서 문장이 꺾여도 둘째 줄이 카드 왼쪽 끝에서 시작하고, 수치("23.9%")는 한 덩어리로 묶어 중간에서 떨어지지 않는다.
 * 방향은 아이콘 모양과 글자로 알린다(색 없음):
 * 국내 금융 관습(빨강 = 상승)과 앱 색 의미(빨강 = 오류·주 버튼)가 반대라 색을 쓰면 어느 쪽으로든 오해가 생긴다.
 */
export function ChangeLine({ change, basis }: { change: SalesChange; basis: string }) {
  const t = useT()
  const Icon = CHANGE_ICON[change.type]

  return (
    <p className="text-sm text-muted-foreground tabular-nums">
      {Icon && <Icon className="mr-1.5 inline-block size-icon-16 align-[-0.1875rem] text-foreground" aria-hidden />}
      <span>
        {change.type === 'up' || change.type === 'down' ? (
          <Message
            k={`report.change.${change.type}`}
            vars={{
              basis,
              percent: (
                <span className="font-semibold text-foreground">
                  <Percent value={change.ratio} />
                </span>
              ),
            }}
          />
        ) : change.type === 'same' ? (
          t('report.change.same', { basis })
        ) : (
          t('report.change.noPrevious')
        )}
      </span>
    </p>
  )
}
