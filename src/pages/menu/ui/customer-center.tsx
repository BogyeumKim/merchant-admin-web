import type { MouseEvent } from 'react'
import { Call24Regular } from '@fluentui/react-icons/headless/svg/call'

import { useT } from '@/shared/i18n'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { Button } from '@/shared/ui/button'
import { Section } from '@/shared/ui/card'
import { headsetIcon } from '@/shared/ui/color-icons'
import { IconBadge } from '@/shared/ui/icon-badge'
import { ToolIcon } from '@/shared/ui/tool-icon'

/**
 * 고객센터 전화번호: 실제 번호가 정해지지 않아 누가 봐도 예시인 값. 화면은 이 상수 하나만 쓴다
 * (FAQ 고객센터 줄, 공지 본문 안 번호). 서버가 번호를 주면 여기만 바꾼다.
 */
export const CUSTOMER_CENTER_PHONE = '1588-0000'

/** `tel:`에는 숫자만 싣는다(구분 기호는 화면용). */
const TEL_HREF = `tel:${CUSTOMER_CENTER_PHONE.replace(/\D/g, '')}`

/** 전화 앱으로 넘어가므로 다른 이동과 같이 연타를 막는다. WebView가 `tel:`을 OS 전화 앱으로 넘긴다(앱 허용 목록). */
const guard = (event: MouseEvent) => {
  if (!tryAcquireNavigation()) event.preventDefault()
}

/**
 * 고객센터 묶음(FAQ 맨 아래): 아이콘 + 이름·운영 시간 → [전화 걸기 1588-0000]. 토스·당근 고객센터처럼 전화는 버튼 하나로 둔다.
 * 번호는 끊기지 않는 한 덩이(nowrap)라 큰 글씨에서는 버튼 안 줄 단위로 내려간다(가로로 넘치지 않게 버튼은 줄바꿈 허용).
 */
export function CustomerCenterSection() {
  const t = useT()
  return (
    <Section title={t('support.center.question')}>
      {/* 좁으면(큰 글씨) 아이콘을 숨겨 글자가 줄 전체 폭을 쓴다(`ListRow`와 같은 `row-narrow` 기준). */}
      <div className="@container flex items-center gap-4">
        <span className="shrink-0 row-narrow:hidden">
          <IconBadge icon={headsetIcon} />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-base font-medium">{t('support.center.title')}</p>
          {import.meta.env.PROD ? (
            // 아직 예시 번호뿐이라 실제 사용자가 걸지 못하게 한다.
            <p className="text-sm text-muted-foreground">{t('common.notReady')}</p>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">{t('support.center.hours')}</p>
              <p className="text-xs text-muted-foreground">{t('support.center.sampleNote')}</p>
            </>
          )}
        </div>
      </div>
      {!import.meta.env.PROD && (
        <Button
          asChild
          variant="tonal"
          size="lg"
          className="h-auto min-h-12 w-full flex-wrap gap-x-2 gap-y-0 py-3 whitespace-normal"
        >
          <a href={TEL_HREF} onClick={guard}>
            <ToolIcon icon={Call24Regular} />
            <span>{t('support.center.call')}</span>
            {/* 전화번호 한 덩이는 가운데서 꺾지 않는다. */}
            <span className="whitespace-nowrap tabular-nums">{CUSTOMER_CENTER_PHONE}</span>
          </a>
        </Button>
      )}
    </Section>
  )
}

/**
 * 글 안의 고객센터 번호만 전화 링크로 바꾼다(공지 본문). 아무 숫자나 링크로 만들지 않고 이 상수와 같은 글자만 찾는다.
 * 본문은 plain text로 그대로 두고(HTML 해석 없음) 번호 자리만 `<a href="tel:">`다.
 */
export function TextWithPhoneLink({ text }: { text: string }) {
  const parts = import.meta.env.PROD ? [text] : text.split(CUSTOMER_CENTER_PHONE)
  return parts.map((part, index) => (
    // 나눈 순서가 바뀌지 않는 고정 조각이라 순번 키로 충분하다.
    <span key={index}>
      {part}
      {index < parts.length - 1 && (
        <a
          href={TEL_HREF}
          onClick={guard}
          className="font-medium whitespace-nowrap text-action-text tabular-nums underline underline-offset-4"
        >
          {CUSTOMER_CENTER_PHONE}
        </a>
      )}
    </span>
  ))
}
