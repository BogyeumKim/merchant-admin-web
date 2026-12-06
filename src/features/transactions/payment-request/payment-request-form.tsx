import { useRef, useState } from 'react'

import { merchantDisplayName, type MerchantListItem } from '@/entities/merchant'
import {
  formatPhoneInput,
  isValidMobilePhone,
  maskPhone,
  PAYMENT_REQUEST_LIMITS,
  toPhoneDigits,
  useSendPaymentRequest,
  type PaymentRequestChannel,
  type SentPaymentRequest,
} from '@/entities/payment-request'
import type { ApiError } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { formatWon } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { BottomActionBar } from '@/shared/ui/bottom-action-bar'
import { Button } from '@/shared/ui/button'
import { Section } from '@/shared/ui/card'
import { PageContent } from '@/shared/ui/page'
import { TextField } from '@/shared/ui/text-field'

import { CHANNEL_CONFIG } from './channel'
import { ConfirmSendSheet } from './confirm-send-sheet'
import { HeroAmountField } from './hero-amount-field'
import { KakaoPreviewCard } from './kakao-preview'
import type { PaymentRequestPrefill } from './prefill'
import { SendingMerchantCard } from './sending-merchant-card'

type Field = 'amount' | 'productName' | 'customerName' | 'customerPhone'
type Errors = Partial<Record<Field, string>>
/** 입력 순서이자 [보내기] 때 포커스를 옮기는 순서. */
const FIELD_ORDER: readonly Field[] = ['amount', 'productName', 'customerName', 'customerPhone']

type Values = Record<Exclude<Field, 'amount'>, string> & { amount: number | null }

/** 보내는 가맹점(상호·MID만). */
export type SendingMerchant = Pick<MerchantListItem, 'merchantId' | 'merchantName'>

/** 완료 화면에 쓰는 값. 고객 성명은 담지 않고 번호는 가린 값만 담는다(어디로 보냈는지 확인용). */
export type SentSummary = { result: SentPaymentRequest; amount: number; productName: string; maskedPhone: string }

/**
 * 문자·카카오톡 결제 요청 폼. 보내는 가맹점(맨 위, 바꾸기) → 큰 금액 → 결제 정보(상품명) → 고객 정보(이름·휴대폰 번호)
 * → 하단 고정 주 버튼(iOS 키보드 위로 올라감). 입력은 네 칸뿐이다.
 * 검증은 기본만 하고(서버 검증 기준은 docs/pending-decisions.md 12번), blur 때 검사하고 고치면 바로 지운다.
 * 고객 성명·번호는 개인정보라 이 컴포넌트 상태와 요청 본문에만 둔다(로그·브리지·URL·쿼리 키 금지).
 */
export function PaymentRequestForm({
  channel,
  merchant,
  onChangeMerchant,
  onSent,
  prefill,
}: {
  channel: PaymentRequestChannel
  merchant: SendingMerchant
  /** 여러 곳 중 고른 경우 [바꾸기]. 없으면 버튼을 두지 않는다. */
  onChangeMerchant?: () => void
  onSent: (summary: SentSummary) => void
  /** 처음 채울 금액·상품명(실패한 결제에서 다시 요청). 고객 정보는 늘 비워 둔다. */
  prefill?: PaymentRequestPrefill
}) {
  const t = useT()
  const locale = useLocale()
  const config = CHANNEL_CONFIG[channel]

  const [amount, setAmount] = useState<number | null>(prefill?.amount ?? null)
  const [productName, setProductName] = useState(prefill?.productName ?? '')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [confirmOpen, setConfirmOpen] = useState(false)

  const amountRef = useRef<HTMLInputElement>(null)
  const productNameRef = useRef<HTMLInputElement>(null)
  const customerNameRef = useRef<HTMLInputElement>(null)
  const customerPhoneRef = useRef<HTMLInputElement>(null)

  // 보내기 실패는 시트 안내용으로 이 상태에만 둔다. mutation은 끝나는 즉시 reset해 성명·번호(variables)를 남기지 않는다.
  const [sendError, setSendError] = useState<ApiError | null>(null)
  const send = useSendPaymentRequest({
    onSuccess: (result) => {
      setConfirmOpen(false)
      onSent({
        result,
        amount: amount ?? 0,
        productName: productName.trim(),
        maskedPhone: maskPhone(toPhoneDigits(customerPhone)),
      })
    },
    onError: setSendError,
  })

  const validate = (field: Field, values: Values): string | undefined => {
    switch (field) {
      case 'amount':
        if (values.amount === null) return t('paylink.error.amountRequired')
        if (values.amount < PAYMENT_REQUEST_LIMITS.minAmount)
          return t('paylink.error.amountMin', { amount: formatWon(PAYMENT_REQUEST_LIMITS.minAmount, locale) })
        return undefined
      case 'productName':
        return values.productName.trim() === '' ? t('paylink.error.productRequired') : undefined
      case 'customerName': {
        const name = values.customerName.trim()
        if (name === '') return t('paylink.error.customerNameRequired')
        // 붙여넣기 등으로 maxLength를 넘는 경우를 대비해 다시 확인한다(maxLength와 같은 UTF-16 길이 기준).
        return name.length > PAYMENT_REQUEST_LIMITS.customerNameMax
          ? t('paylink.error.customerNameTooLong', { max: PAYMENT_REQUEST_LIMITS.customerNameMax })
          : undefined
      }
      case 'customerPhone': {
        const digits = toPhoneDigits(values.customerPhone)
        if (digits === '') return t('paylink.error.phoneRequired')
        return isValidMobilePhone(digits) ? undefined : t('paylink.error.phoneInvalid')
      }
    }
  }

  const values: Values = { amount, productName, customerName, customerPhone }
  const setFieldError = (field: Field, message: string | undefined) =>
    setErrors((prev) => (prev[field] === message ? prev : { ...prev, [field]: message }))
  const onBlur = (field: Field) => () => setFieldError(field, validate(field, values))

  const submit = () => {
    const next: Errors = {}
    for (const field of FIELD_ORDER) next[field] = validate(field, values)
    setErrors(next)
    const firstInvalid = FIELD_ORDER.find((field) => next[field])
    if (firstInvalid) {
      // 빠진 칸으로 옮겨 바로 고칠 수 있게 한다(버튼을 비활성으로 두지 않는다).
      const refs = {
        amount: amountRef,
        productName: productNameRef,
        customerName: customerNameRef,
        customerPhone: customerPhoneRef,
      }
      refs[firstInvalid].current?.focus()
      return
    }
    setSendError(null)
    setConfirmOpen(true)
  }

  const confirmSend = () => {
    if (send.isPending || amount === null) return
    setSendError(null)
    send.mutate(
      {
        channel,
        merchantId: merchant.merchantId,
        productName: productName.trim(),
        amount,
        customerName: customerName.trim(),
        customerPhone: toPhoneDigits(customerPhone),
      },
      // 성공·실패 모두 관찰자 상태의 variables(성명·번호 원문)를 바로 비운다(gcTime 0과 함께, 훅 주석 참고).
      { onSettled: () => send.reset() },
    )
  }

  return (
    <>
      {/* 포커스된 칸이 헤더·하단 버튼에 가리지 않게 스크롤 여백을 둔다. */}
      <PageContent className="[&_input]:scroll-mt-20 [&_input]:scroll-mb-32">
        <SendingMerchantCard merchant={merchant} onChange={onChangeMerchant} />

        <Section>
          <HeroAmountField
            ref={amountRef}
            label={t('paylink.form.amount')}
            value={amount}
            error={errors.amount}
            onValueChange={(next) => {
              setAmount(next)
              setFieldError('amount', undefined)
            }}
            onBlur={onBlur('amount')}
          />
        </Section>

        <Section title={t('paylink.form.section.payment')}>
          <TextField
            ref={productNameRef}
            label={t('paylink.form.productName')}
            placeholder={t('paylink.form.productPlaceholder')}
            value={productName}
            maxLength={PAYMENT_REQUEST_LIMITS.productNameMax}
            autoComplete="off"
            enterKeyHint="next"
            error={errors.productName}
            onChange={(event) => {
              setProductName(event.target.value)
              setFieldError('productName', undefined)
            }}
            onBlur={onBlur('productName')}
          />
        </Section>

        <Section title={t('paylink.form.section.customer')}>
          <div className="flex flex-col gap-5">
            <TextField
              ref={customerNameRef}
              label={t('paylink.form.customerName')}
              value={customerName}
              maxLength={PAYMENT_REQUEST_LIMITS.customerNameMax}
              autoComplete="off"
              enterKeyHint="next"
              error={errors.customerName}
              onChange={(event) => {
                setCustomerName(event.target.value)
                setFieldError('customerName', undefined)
              }}
              onBlur={onBlur('customerName')}
            />
            <TextField
              ref={customerPhoneRef}
              label={t('paylink.form.customerPhone')}
              type="tel"
              inputMode="tel"
              autoComplete="off"
              enterKeyHint="done"
              placeholder="010-0000-0000"
              hint={t('paylink.form.phoneHint')}
              value={customerPhone}
              error={errors.customerPhone}
              onChange={(event) => {
                setCustomerPhone(formatPhoneInput(event.target.value))
                setFieldError('customerPhone', undefined)
              }}
              onBlur={onBlur('customerPhone')}
            />
          </div>
        </Section>

        {channel === 'kakao' && (
          <Section title={t('paylink.preview.title')}>
            <KakaoPreviewCard productName={productName.trim()} amount={amount} customerName={customerName.trim()} />
          </Section>
        )}
      </PageContent>

      <BottomActionBar liftAboveKeyboard>
        <Button size="lg" className="w-full" onClick={submit}>
          {t(config.sendKey)}
        </Button>
      </BottomActionBar>

      <ConfirmSendSheet
        open={confirmOpen}
        onOpenChange={(open) => {
          // 보내는 중에는 닫지 않는다(결과를 놓치지 않게).
          if (!send.isPending) setConfirmOpen(open)
        }}
        channel={channel}
        merchantName={merchantDisplayName(merchant)}
        amount={amount ?? 0}
        productName={productName.trim()}
        customerName={customerName.trim()}
        customerPhone={customerPhone}
        isSending={send.isPending}
        error={sendError}
        onConfirm={confirmSend}
      />
    </>
  )
}
