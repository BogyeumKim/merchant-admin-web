import { merchantDisplayName, type MerchantListItem } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { buildingStoreIcon } from '@/shared/ui/color-icons'
import { IconBadge } from '@/shared/ui/icon-badge'

/**
 * 폼 맨 위 "보내는 가맹점" 카드. 여러 곳 중 고른 경우에만 [바꾸기]가 있다(쓸 수 있는 가맹점이 1곳이면 바꿀 곳이 없다).
 * 큰 글씨로 좁아지면(`row-narrow`, 목록 행과 같은 기준) 아이콘을 숨기고 [바꾸기]를 아래 줄로 내린다(상호가 한 글자씩 꺾이지 않게, 상호는 말줄임하지 않는다).
 */
export function SendingMerchantCard({
  merchant,
  onChange,
}: {
  merchant: Pick<MerchantListItem, 'merchantId' | 'merchantName'>
  onChange?: () => void
}) {
  const t = useT()
  const name = merchantDisplayName(merchant)

  return (
    <Card padding="none" className="@container flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
      <span className="flex row-narrow:hidden">
        <IconBadge icon={buildingStoreIcon} />
      </span>
      <div className="flex min-w-0 flex-1 basis-[10rem] flex-col">
        <span className="text-xs text-muted-foreground">{t('paylink.form.merchant')}</span>
        <span className="text-lg font-bold break-words">{name}</span>
        <span className="text-sm text-muted-foreground tabular-nums">{merchant.merchantId}</span>
      </div>
      {onChange && (
        <Button
          // 폼(`<form>`) 안이라 type을 정한다: 기본(submit)이면 칸에서 Enter를 누를 때 이 버튼이 눌린다.
          type="button"
          variant="secondary"
          size="sm"
          className="min-h-11 rounded-full px-4"
          onClick={onChange}
          aria-label={t('paylink.form.changeMerchantLabel', { name })}
        >
          {t('paylink.form.changeMerchant')}
        </Button>
      )}
    </Card>
  )
}
