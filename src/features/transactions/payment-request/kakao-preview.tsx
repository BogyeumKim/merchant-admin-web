import { useT } from '@/shared/i18n'
import { Amount } from '@/shared/ui/amount'

import { fill } from './channel'

/**
 * 고객이 받을 카카오톡 메시지 미리보기. 실제 문구는 결제 서버·카카오 템플릿이 정한다(지금은 예시).
 * 입력 전에는 자리 표시 글자를 보여 준다. 성명은 화면에만 그리고 저장하지 않는다.
 */
export function KakaoPreviewCard({
  productName,
  amount,
  customerName,
}: {
  productName: string
  amount: number | null
  customerName: string
}) {
  const t = useT()
  const empty = t('paylink.preview.empty')
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{t('paylink.preview.hint')}</p>
      <div className="overflow-hidden rounded-xl border border-border bg-background">
        <p className="bg-secondary px-4 py-2 text-sm font-semibold">{t('paylink.preview.header')}</p>
        <div className="flex flex-col gap-3 p-4">
          <p className="text-base font-semibold break-words">
            {fill(t('paylink.preview.greeting'), { name: customerName || empty })}
          </p>
          <dl className="flex flex-col gap-1 text-sm">
            <div className="flex flex-wrap gap-x-2">
              <dt className="text-muted-foreground">{t('paylink.form.productName')}</dt>
              <dd className="break-words">{productName || empty}</dd>
            </div>
            <div className="flex flex-wrap gap-x-2">
              <dt className="text-muted-foreground">{t('paylink.form.amount')}</dt>
              <dd>{amount === null ? empty : <Amount value={amount} hideable={false} />}</dd>
            </div>
          </dl>
          {/* 메시지 안 버튼 모양일 뿐 누를 수 없다. */}
          <span className="rounded-md bg-secondary px-4 py-2.5 text-center text-sm font-semibold">
            {t('paylink.preview.payButton')}
          </span>
        </div>
      </div>
    </div>
  )
}
