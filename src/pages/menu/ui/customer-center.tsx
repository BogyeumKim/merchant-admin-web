import type { MouseEvent } from 'react'

import { useCustomerCenterData } from '@/entities/support'
import { useT } from '@/shared/i18n'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { Button } from '@/shared/ui/button'
import { Section } from '@/shared/ui/card'
import { callIcon, headsetIcon } from '@/shared/ui/color-icons'
import { IconBadge } from '@/shared/ui/icon-badge'

/** `tel:`에는 숫자만 싣는다(구분 기호는 화면용). */
const telHref = (phone: string) => `tel:${phone.replace(/\D/g, '')}`

/** 전화 앱으로 넘어가므로 다른 이동과 같이 연타를 막는다. WebView가 `tel:`을 OS 전화 앱으로 넘긴다(앱 허용 목록). */
const guard = (event: MouseEvent) => {
  if (!tryAcquireNavigation()) event.preventDefault()
}

/**
 * 고객센터 묶음(FAQ 맨 아래): 아이콘 + 이름·운영 시간 → [전화 걸기]. 토스·당근 고객센터처럼 전화는 버튼 하나로 둔다.
 * 번호가 없으면(정해지기 전·응답 전·실패) 묶음째 숨긴다.
 */
export function CustomerCenterSection() {
  const t = useT()
  const { phone, hours } = useCustomerCenterData().data ?? {}
  if (!phone) return null
  return (
    <Section title={t('support.center.question')}>
      <div className="flex items-center gap-4">
        <IconBadge icon={headsetIcon} />
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-base font-medium">{t('support.center.title')}</p>
          {hours && <p className="text-sm text-muted-foreground">{hours}</p>}
        </div>
      </div>
      <Button
        asChild
        variant="tonal"
        size="lg"
        className="h-auto min-h-12 w-full flex-wrap gap-x-2 gap-y-0 py-3 whitespace-normal"
      >
        <a href={telHref(phone)} onClick={guard}>
          <img src={callIcon} alt="" className="size-6 shrink-0" />
          <span>{t('support.center.call')}</span>
          <span className="tabular-nums">{phone}</span>
        </a>
      </Button>
    </Section>
  )
}

/**
 * 글 안의 고객센터 번호만 전화 링크로 바꾼다(공지 본문). 아무 숫자나 링크로 만들지 않고 서버가 준 번호와 같은 글자만 찾는다.
 * 본문은 plain text로 그대로 두고(HTML 해석 없음) 번호 자리만 `<a href="tel:">`다.
 */
export function TextWithPhoneLink({ text }: { text: string }) {
  const phone = useCustomerCenterData().data?.phone
  if (!phone) return text
  const parts = text.split(phone)
  return parts.map((part, index) => (
    // 나눈 순서가 바뀌지 않는 고정 조각이라 순번 키로 충분하다.
    <span key={index}>
      {part}
      {index < parts.length - 1 && (
        <a
          href={telHref(phone)}
          onClick={guard}
          className="font-medium text-action-text tabular-nums underline underline-offset-4"
        >
          {phone}
        </a>
      )}
    </span>
  ))
}
