import { useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { NumberFormatBase } from 'react-number-format'
import { z } from 'zod'

import { merchantDisplayName, type MerchantListItem } from '@/entities/merchant'
import {
  formatPhoneInput,
  isValidMobilePhone,
  maskPhone,
  PAYMENT_REQUEST_LIMITS,
  paymentRequestRejectedFields,
  type PaymentRequestField,
  toPhoneDigits,
  useSendPaymentRequest,
  type PaymentRequestChannel,
  type SentPaymentRequest,
} from '@/entities/payment-request'
import type { ApiError } from '@/shared/api'
import type { Locale } from '@/shared/bridge'
import { useT, type MessageKey, type Translate } from '@/shared/i18n'
import { formatWon } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { HeroAmountField } from '@/shared/ui/amount-field'
import { Button } from '@/shared/ui/button'
import { Section } from '@/shared/ui/card'
import { PageContent } from '@/shared/ui/page'
import { KeyboardScrollSpace } from '@/shared/ui/keyboard-scroll-space'
import { TextField, type TextFieldProps } from '@/shared/ui/text-field'

import { CHANNEL_CONFIG } from './channel'
import { ConfirmSendSheet } from './confirm-send-sheet'
import { KakaoPreviewCard } from './kakao-preview'
import type { PaymentRequestPrefill } from './prefill'
import { SendingMerchantCard } from './sending-merchant-card'

/** 검증 규칙(문구 포함). 기본만 확인하고 서버가 다시 검증한다(docs/pending-decisions.md 12번). */
function paymentRequestSchema(t: Translate, locale: Locale) {
  return z.object({
    amount: z
      .number()
      .nullable()
      .superRefine((amount, ctx) => {
        if (amount === null) ctx.addIssue({ code: 'custom', message: t('paylink.error.amountRequired') })
        else if (amount < PAYMENT_REQUEST_LIMITS.minAmount)
          ctx.addIssue({
            code: 'custom',
            message: t('paylink.error.amountMin', { amount: formatWon(PAYMENT_REQUEST_LIMITS.minAmount, locale) }),
          })
        // 입력칸은 상한을 넘는 입력을 받지 않지만(`max`), 앱이 미리 채운 값 등 다른 길로 들어온 값도 같은 규칙으로 막는다.
        else if (amount > PAYMENT_REQUEST_LIMITS.maxAmount)
          ctx.addIssue({
            code: 'custom',
            message: t('paylink.error.amountMax', { amount: formatWon(PAYMENT_REQUEST_LIMITS.maxAmount, locale) }),
          })
      }),
    productName: z
      .string()
      .trim()
      .min(1, t('paylink.error.productRequired'))
      // 붙여넣기 등으로 maxLength를 넘는 경우를 대비해 다시 확인한다(입력칸 maxLength와 같은 UTF-16 길이 기준).
      .max(
        PAYMENT_REQUEST_LIMITS.productNameMax,
        t('paylink.error.productNameTooLong', { max: PAYMENT_REQUEST_LIMITS.productNameMax }),
      ),
    customerName: z
      .string()
      .trim()
      .min(1, t('paylink.error.customerNameRequired'))
      // 붙여넣기 등으로 maxLength를 넘는 경우를 대비해 다시 확인한다(maxLength와 같은 UTF-16 길이 기준).
      .max(
        PAYMENT_REQUEST_LIMITS.customerNameMax,
        t('paylink.error.customerNameTooLong', { max: PAYMENT_REQUEST_LIMITS.customerNameMax }),
      ),
    customerPhone: z.string().superRefine((phone, ctx) => {
      const digits = toPhoneDigits(phone)
      if (digits === '') ctx.addIssue({ code: 'custom', message: t('paylink.error.phoneRequired') })
      else if (!isValidMobilePhone(digits)) ctx.addIssue({ code: 'custom', message: t('paylink.error.phoneInvalid') })
    }),
  })
}

type FormValues = z.input<ReturnType<typeof paymentRequestSchema>>

/**
 * 입력 순서이자 [보내기] 때 포커스를 옮기는 순서. RHF `shouldFocusError`는 칸이 마운트(등록)된 순서를 따르는데
 * Controller 칸(금액·번호)은 등록이 늦어 화면 순서와 어긋나므로 이 순서로 직접 옮긴다.
 */
/**
 * 서버가 칸을 짚어 거절했을 때(400 BAD_REQUEST `fieldErrors`) 그 칸에 보일 문구. 서버 `reason`은 쓰지 않고 칸별로 정한다:
 * 웹 검증을 통과한 뒤의 거절이라 글자 칸은 주로 링크·제어 문자, 금액·번호는 서버 범위·형식이다.
 */
const REJECTED_FIELD_MESSAGE: Record<PaymentRequestField, MessageKey> = {
  amount: 'paylink.error.amountRejected',
  productName: 'paylink.error.textRejected',
  customerName: 'paylink.error.textRejected',
  customerPhone: 'paylink.error.phoneRejected',
}

const FIELD_ORDER = [
  'amount',
  'productName',
  'customerName',
  'customerPhone',
] as const satisfies readonly (keyof FormValues)[]

/** 보내는 가맹점(상호·MID만). */
export type SendingMerchant = Pick<MerchantListItem, 'merchantId' | 'merchantName'>

/** 완료 화면에 쓰는 값. 고객 성명은 담지 않고 번호는 가린 값만 담는다(어디로 보냈는지 확인용). */
export type SentSummary = { result: SentPaymentRequest; amount: number; productName: string; maskedPhone: string }

/**
 * 문자·카카오톡 결제 요청 폼. 보내는 가맹점(맨 위, 바꾸기) → 큰 금액 → 결제 정보(상품명) → 고객 정보(이름·휴대폰 번호)
 * → 주 버튼. 입력은 네 칸뿐이다.
 * 버튼은 하단에 고정하지 않고 내용 끝(흐름)에 둔다: 아래로 긴 입력 폼이라 고정 바가 칸(고객 이름 등)을 가렸다
 * (토스·당근 송금/요청 폼과 같음, 2026-12-07 기기 점검). 키보드 대응은 `KeyboardScrollSpace`.
 * 진짜 `<form>`이라 키보드 Enter: 앞 칸은 다음 칸으로(`focusNextOnEnter`), 마지막 칸(휴대폰 번호)은 제출(= 버튼).
 * 폼은 react-hook-form + zod(`paymentRequestSchema`). 오류는 [보내기]를 누른 뒤에만 보이고 그 뒤로는 입력마다 다시 검사한다
 * (onSubmit + reValidateMode onChange).
 * 고객 성명·번호는 개인정보라 폼 메모리와 요청 본문에만 둔다(로그·브리지·URL·쿼리 키·저장소 금지).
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

  const schema = useMemo(() => paymentRequestSchema(t, locale), [t, locale])
  // onSubmit: 칸을 거쳐 가기만 해도(금액 → 상품명) 오류가 뜨지 않게 [보내기] 전에는 검사하지 않는다(2026-12-07 기기 점검).
  // 제출을 한 번 시도한 뒤에는 입력할 때마다 다시 검사한다(reValidateMode onChange, 고치면 바로 지워짐).
  // 값은 RHF 메모리(control)에만 있다. 개인정보라 저장소·URL·로그·브리지에 싣지 않는다.
  const { control, register, handleSubmit, getValues, setError, setFocus, formState } = useForm<FormValues>({
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    resolver: zodResolver(schema),
    defaultValues: {
      amount: prefill?.amount ?? null,
      productName: prefill?.productName ?? '',
      customerName: '',
      customerPhone: '',
    },
    shouldFocusError: false,
  })
  const { errors } = formState
  // 카카오 미리보기·확인 시트가 쓰는 현재 값.
  const [amount, productName, customerName, customerPhone] = useWatch({
    control,
    name: ['amount', 'productName', 'customerName', 'customerPhone'],
  })
  const [confirmOpen, setConfirmOpen] = useState(false)

  // 연타로 같은 요청이 두 번 가지 않게 하는 잠금. `send.isPending`은 다음 렌더에야 바뀌어 같은 틱의 두 번째 누름을 막지 못한다.
  const sendingRef = useRef(false)
  // 보내기 실패는 시트 안내용으로 이 상태에만 둔다. mutation은 끝나는 즉시 reset해 성명·번호(variables)를 남기지 않는다.
  const [sendError, setSendError] = useState<ApiError | null>(null)
  const send = useSendPaymentRequest({
    onSuccess: (result) => {
      setConfirmOpen(false)
      const values = getValues()
      onSent({
        result,
        amount: values.amount ?? 0,
        productName: values.productName.trim(),
        maskedPhone: maskPhone(toPhoneDigits(values.customerPhone)),
      })
    },
    onError: (error) => {
      // 서버가 칸을 짚어 거절하면(주로 상품명·성명의 링크·제어 문자) 시트를 닫고 그 칸에 알린다. 그 밖은 시트 안에서 안내.
      const rejected = paymentRequestRejectedFields(error)
      const [first] = rejected
      if (first === undefined) {
        setSendError(error)
        return
      }
      setConfirmOpen(false)
      for (const field of rejected) setError(field, { message: t(REJECTED_FIELD_MESSAGE[field]) })
      setFocus(first)
    },
  })

  const submit = handleSubmit(
    () => {
      setSendError(null)
      setConfirmOpen(true)
    },
    (invalid) => {
      // 빠진 칸(입력 순서상 첫 칸)으로 옮겨 바로 고칠 수 있게 한다(버튼을 비활성으로 두지 않는다).
      const first = FIELD_ORDER.find((field) => invalid[field])
      if (first) setFocus(first)
    },
  )

  // Enter(iOS "다음"): 폼 안 다음 입력칸으로 옮긴다. 마지막 칸이면 막지 않아 폼 제출(= [보내기])이 된다.
  // 한글 조합 중 Enter는 글자 확정이므로 옮기지 않는다.
  const focusNextOnEnter = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || !(event.target instanceof HTMLInputElement)) return
    const inputs = [...event.currentTarget.querySelectorAll('input')]
    const next = inputs[inputs.indexOf(event.target) + 1]
    if (!next) return
    event.preventDefault()
    next.focus()
  }

  const confirmSend = () => {
    const values = getValues()
    if (sendingRef.current || values.amount === null) return
    sendingRef.current = true
    setSendError(null)
    send.mutate(
      {
        channel,
        merchantId: merchant.merchantId,
        productName: values.productName.trim(),
        amount: values.amount,
        customerName: values.customerName.trim(),
        customerPhone: toPhoneDigits(values.customerPhone),
      },
      // 성공·실패 모두 관찰자 상태의 variables(성명·번호 원문)를 바로 비운다(gcTime 0과 함께, 훅 주석 참고).
      {
        onSettled: () => {
          sendingRef.current = false
          send.reset()
        },
      },
    )
  }

  return (
    <>
      {/* noValidate: 검사는 zod가 하고 문구도 화면이 그린다(브라우저 기본 말풍선을 띄우지 않는다). */}
      <form
        noValidate
        onKeyDown={focusNextOnEnter}
        onSubmit={(event) => void submit(event)}
        className="flex flex-1 flex-col"
      >
        {/* 포커스된 칸이 위에 붙는 헤더에 가리지 않게 한다. */}
        <PageContent className="[&_input]:scroll-mt-20">
          <SendingMerchantCard merchant={merchant} onChange={onChangeMerchant} />

          <Section>
            <Controller
              control={control}
              name="amount"
              render={({ field }) => (
                <HeroAmountField
                  ref={field.ref}
                  label={t('paylink.form.amount')}
                  value={field.value}
                  error={errors.amount?.message}
                  onValueChange={field.onChange}
                  onBlur={field.onBlur}
                  max={PAYMENT_REQUEST_LIMITS.maxAmount}
                  enterKeyHint="next"
                />
              )}
            />
          </Section>

          <Section title={t('paylink.form.section.payment')}>
            <TextField
              {...register('productName')}
              label={t('paylink.form.productName')}
              placeholder={t('paylink.form.productPlaceholder')}
              maxLength={PAYMENT_REQUEST_LIMITS.productNameMax}
              autoComplete="off"
              enterKeyHint="next"
              error={errors.productName?.message}
            />
          </Section>

          <Section title={t('paylink.form.section.customer')}>
            <div className="flex flex-col gap-5">
              <TextField
                {...register('customerName')}
                label={t('paylink.form.customerName')}
                placeholder={t('paylink.form.customerNamePlaceholder')}
                maxLength={PAYMENT_REQUEST_LIMITS.customerNameMax}
                autoComplete="off"
                enterKeyHint="next"
                error={errors.customerName?.message}
              />
              <Controller
                control={control}
                name="customerPhone"
                render={({ field }) => (
                  // 자동 하이픈은 `NumberFormatBase`가 넣고 빼며 커서 자리를 지킨다(가운데 숫자를 고쳐도 커서가 끝으로 튀지 않음).
                  // 하이픈 자리가 번호 길이에 따라 바뀌어(010 3-4-4, 01X 10자리 3-3-4) 고정 틀(`PatternFormat`)로는 그릴 수 없다.
                  // 값은 하이픈 포함 표시 문자열 그대로 폼에 두고 검사·전송 때 `toPhoneDigits`로 숫자만 쓴다(+82 붙여넣기도 여기서 바뀐다).
                  <NumberFormatBase<TextFieldProps>
                    getInputRef={field.ref}
                    name={field.name}
                    label={t('paylink.form.customerPhone')}
                    type="tel"
                    inputMode="tel"
                    autoComplete="off"
                    enterKeyHint="done"
                    placeholder="010-0000-0000"
                    hint={t('paylink.form.phoneHint')}
                    value={field.value}
                    format={formatPhoneInput}
                    removeFormatting={toPhoneDigits}
                    onValueChange={({ formattedValue }) => field.onChange(formattedValue)}
                    error={errors.customerPhone?.message}
                    onBlur={field.onBlur}
                    customInput={TextField}
                  />
                )}
              />
            </div>
          </Section>

          {config.messagePreview && (
            <Section title={t('paylink.preview.title')}>
              <KakaoPreviewCard productName={productName.trim()} amount={amount} customerName={customerName.trim()} />
            </Section>
          )}

          <Button type="submit" size="lg" className="w-full">
            {t(config.sendKey)}
          </Button>
        </PageContent>
        <KeyboardScrollSpace />
      </form>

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
