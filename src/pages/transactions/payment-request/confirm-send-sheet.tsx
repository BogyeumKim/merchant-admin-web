import type { ReactNode } from 'react'

import type { PaymentRequestChannel } from '@/entities/payment-request'
import type { ApiError } from '@/shared/api'
import { useT, type MessageKey } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { Amount } from '@/shared/ui/amount'
import { Button } from '@/shared/ui/button'
import { Notice } from '@/shared/ui/notice'
import { BottomSheetContent, BottomSheetHeader, SHEET_BODY_CLASS, SHEET_FOOTER_CLASS } from '@/shared/ui/bottom-sheet'
import { Sheet, SheetDescription, SheetFooter } from '@/shared/ui/sheet'

import { CHANNEL_CONFIG } from './channel'

/**
 * 서버가 거절 이유를 확실히 알려 준 오류(400: 가맹점 범위·기능 상태 재검증). 이때는 전달되지 않은 것이 확실하므로
 * "보내지 못했어요" + 이유를 보여 주고 [수정하기][보내기]를 그대로 둔다.
 * 그 밖의 오류(10초 시간 초과·서버 오류·연결 끊김)는 "서버에 문제가 생겼어요. 잠시 후 다시 시도해 주세요."로만 알리고
 * 하단은 [닫기] 하나다(다시 보내기 버튼 없음, 사용자 결정 2026-12-13): 바로 다시 누르게 하지 않는다.
 */
const SEND_ERROR_BODY: Partial<Record<ApiError['code'], MessageKey>> = {
  MERCHANT_NOT_FOUND: 'error.MERCHANT_NOT_FOUND',
  MERCHANT_FEATURE_UNAVAILABLE: 'error.MERCHANT_FEATURE_UNAVAILABLE',
  // 칸을 짚지 않은 입력 오류(칸을 짚으면 폼이 시트를 닫고 그 칸에 알린다).
  BAD_REQUEST: 'paylink.error.badRequest',
}

type ConfirmSendSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  channel: PaymentRequestChannel
  /** 보내는 가맹점 상호(여러 곳 중 고른 경우 잘못 고르지 않았는지 다시 보게). */
  merchantName: string
  amount: number
  productName: string
  /** 잘못 보내는 일을 막으려고 확인 단계에서는 성명·번호를 가리지 않는다(화면에만, 저장하지 않음). */
  customerName: string
  /** 하이픈 포함 전체 번호 */
  customerPhone: string
  isSending: boolean
  error: ApiError | null
  onConfirm: () => void
}

/**
 * 보내기 전 확인(공용 바텀시트: X 닫기, 하단 [수정하기][보내기], 이유를 모르는 실패 뒤에는 [닫기]). 열릴 때 초점은 공용 헬퍼가 정한다(사용처에서 옮기지 않는다). 보내는 가맹점과 입력한 네 항목을 다시 보여 준 뒤 보낸다.
 * 실패하면 시트 안에 안내하고 다시 보낼 수 있다. 보내는 중에는 닫지 않는다(부르는 쪽이 `onOpenChange`를 막는다).
 */
export function ConfirmSendSheet({
  open,
  onOpenChange,
  channel,
  merchantName,
  amount,
  productName,
  customerName,
  customerPhone,
  isSending,
  error,
  onConfirm,
}: ConfirmSendSheetProps) {
  const t = useT()
  const config = CHANNEL_CONFIG[channel]
  const knownErrorBody = error ? SEND_ERROR_BODY[error.code] : undefined
  const serverProblem = error !== null && knownErrorBody === undefined
  const close = () => onOpenChange(false)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <BottomSheetContent>
        <BottomSheetHeader title={t('paylink.confirm.title')} />

        <div className={SHEET_BODY_CLASS}>
          <SheetDescription className="text-base text-muted-foreground">
            {t('paylink.confirm.description')}
          </SheetDescription>
          <dl className="mt-4 flex flex-col gap-3 rounded-lg bg-muted p-4">
            {/* 위 안내가 번호를 다시 보라고 하므로 맨 앞에 둔다: 낮은 화면에서 마지막 줄은 스크롤해야 보인다. */}
            <Row label={t('paylink.form.customerPhone')}>
              <span className="text-lg font-bold tracking-wide tabular-nums">{customerPhone}</span>
            </Row>
            <Row label={t('paylink.form.merchant')}>{merchantName}</Row>
            <Row label={t('paylink.form.amount')}>
              {/* 사용자가 방금 입력한 값이라 금액 숨김을 따르지 않는다(확인이 목적). */}
              <Amount value={amount} hideable={false} className="text-lg font-bold" />
            </Row>
            <Row label={t('paylink.form.productName')}>{productName}</Row>
            <Row label={t('paylink.form.customerName')}>{customerName}</Row>
          </dl>

          {error && (
            <div className="mt-4">
              <Notice
                tone="danger"
                role="alert"
                title={t(serverProblem ? 'paylink.sendError.serverTitle' : 'paylink.sendError.title')}
              >
                {t(knownErrorBody ?? 'paylink.sendError.serverBody')}
              </Notice>
            </div>
          )}
        </div>

        {/*
          필터 시트 [초기화][조회]와 같은 가로 배치(약 1:2): 보조 동작 왼쪽(회색), 주 동작 오른쪽(빨강, 엄지가 닿는 쪽).
          보조가 회색(secondary)인 것은 공용 버튼 위계(시트 보조 버튼 = secondary) 때문이다: 연빨강(tonal)이면 빨간 버튼이 둘로 보인다.
          "문자 보내기"는 [조회]보다 길어 아주 큰 글씨(360px·200%)에서는 한 줄에 들어가지 않는다: 그때만 줄을 나눠
          [보내기]가 아래 줄 전체 폭이 된다(낱말 중간에서 꺾이거나 화면 밖으로 넘치지 않게, 칸 폭은 글자 폭에서 시작).
        */}
        <SheetFooter className={cn(SHEET_FOOTER_CLASS, 'flex-row flex-wrap')}>
          {serverProblem ? (
            <Button size="lg" variant="secondary" className={cn(FOOTER_BUTTON_CLASS, 'flex-1')} onClick={close}>
              {t('common.close')}
            </Button>
          ) : (
            <>
              <Button
                size="lg"
                variant="secondary"
                className={cn(FOOTER_BUTTON_CLASS, 'flex-[1_1_auto]')}
                onClick={close}
                disabled={isSending}
              >
                {t('paylink.confirm.edit')}
              </Button>
              <Button
                size="lg"
                className={cn(FOOTER_BUTTON_CLASS, 'flex-[2_1_auto]')}
                onClick={onConfirm}
                disabled={isSending}
                aria-busy={isSending}
              >
                {isSending ? t('paylink.confirm.sending') : t(config.sendKey)}
              </Button>
            </>
          )}
        </SheetFooter>
      </BottomSheetContent>
    </Sheet>
  )
}

const FOOTER_BUTTON_CLASS = 'h-auto px-3 whitespace-normal'

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-base font-medium wrap-anywhere">{children}</dd>
    </div>
  )
}
