import { TabMenuList } from '@/entities/menu'
import { useT } from '@/shared/i18n'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

/**
 * 거래 탭 첫 화면: 메뉴 리스트(조회 / 결제 받기 / 발송·발행 내역). 토스 혜택 탭처럼 리스트에서 상세로 들어간다.
 * 데이터를 조회하지 않는다(요약 카드·건수 없음). 범위 표시줄도 두지 않는다: 범위는 목록 화면의 필터 시트에서 고른다.
 * 가맹점 기능이 꺼진 메뉴는 배지 + 이유 시트로, 계정이 쓸 수 없는 메뉴는 빼고 보여 준다(`TabMenuList`).
 */
export function TransactionsPage() {
  const t = useT()

  return (
    <Page>
      <PageHeader title={t('tab.transactions')} />
      <PageContent>
        <TabMenuList tab="transactions" />
      </PageContent>
    </Page>
  )
}
