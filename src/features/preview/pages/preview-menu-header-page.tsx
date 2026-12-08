import { useEffect, useState } from 'react'

import { Card, Section } from '@/shared/ui/card'
import { PageContent, PageHeader } from '@/shared/ui/page'

import {
  FRAME_WIDTH,
  HEADER_SCALES,
  HEADER_STATES,
  HEADER_VARIANTS,
  STATE_LABELS,
  VARIANT_LABELS,
  frameKey,
  frameMeasureSchema,
  useLightPreviewRoot,
  framePath,
  type FrameMeasure,
  type HeaderScale,
  type HeaderState,
  type HeaderVariant,
} from '../menu-header'

type Measures = Record<string, FrameMeasure | undefined>

/** 틀이 높이를 알려 오기 전 자리(머리 + 검색 + 카드 세 줄이 들어가는 높이). */
const FALLBACK_FRAME_HEIGHT = 480

function scaleLabel(scale: HeaderScale) {
  return `배율 ${scale.toFixed(1)}`
}

/** 응답 전(자리표시) 대비 내용 위끝 y 차이. 둘 중 하나라도 아직 재지 못했으면 null. */
function jumpOf(measures: Measures, variant: HeaderVariant, state: HeaderState, scale: HeaderScale) {
  const base = measures[frameKey(variant, 'loading', scale)]
  const current = measures[frameKey(variant, state, scale)]
  if (!base || !current) return null
  return current.contentTop - base.contentTop
}

function formatJump(jump: number | null) {
  if (jump === null) return '…'
  if (jump === 0) return '0'
  return jump > 0 ? `+${jump}` : `−${Math.abs(jump)}`
}

/**
 * `/preview/menu-header`: 전체메뉴 탭 머리 A(지금)·B(제안) 비교(개발 서버 전용, 본 머리는 바꾸지 않는다).
 * 각 칸은 411px 폰 폭 iframe이고 배율(루트 font-size)을 틀마다 따로 입힌다. 틀이 잰 "머리 아래 내용(검색칸) 위끝 y"를
 * 받아 표와 틀 아래에 적는다. 응답 전 대비 차이가 곧 응답이 왔을 때 화면이 튀는 양이다.
 */
export function PreviewMenuHeaderPage() {
  const [measures, setMeasures] = useState<Measures>({})
  useLightPreviewRoot(1)

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return
      const parsed = frameMeasureSchema.safeParse(event.data)
      if (!parsed.success) return
      const measure = parsed.data
      setMeasures((prev) => {
        const old = prev[measure.key]
        if (old?.contentTop === measure.contentTop && old.height === measure.height) return prev
        return { ...prev, [measure.key]: measure }
      })
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col">
      <PageHeader title="전체메뉴 머리 배치 비교" backTo="/preview" />
      <PageContent className="gap-8">
        <div className="flex max-w-2xl flex-col gap-3 px-1 text-base">
          <p>
            <strong>A 현재</strong>: 이름 줄 오른쪽에 “고객센터 | 설정”. 이름 길이를 응답 뒤에야 알아서, 링크가 이름
            줄에 남을지 다음 줄로 내려갈지가 응답 뒤에 정해진다. 그래서 응답이 오면 아래 내용이 위아래로 튄다.
          </p>
          <p>
            <strong>B 제안</strong>: 링크를 이름 <em>위</em> 자기 줄 오른쪽에 고정하고(토스 전체 탭의 위쪽 동작 줄),
            이름은 그 아래 전체 폭을 쓴다. 링크 자리는 이름과 상관없고, 바뀌는 것은 이름 자기 줄 수뿐이다(길이를 모르는
            서버 글자라 피할 수 없음).
          </p>
          <p className="text-sm text-muted-foreground">
            숫자는 각 틀 안에서 잰 “머리 아래 내용(검색칸) 위끝 y”(px)이고, 괄호는 응답 전(자리표시) 대비 차이 = 응답이
            왔을 때 튀는 양이다. 틀 폭 {FRAME_WIDTH}px, 밝은 테마.
          </p>
        </div>

        <Section title="잰 값: 내용 위끝 y (응답 전 대비)" padding="none">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm tabular-nums">
              <thead>
                <tr className="text-muted-foreground">
                  <th scope="col" className="px-4 py-3 font-medium">
                    상태
                  </th>
                  {HEADER_SCALES.flatMap((scale) =>
                    HEADER_VARIANTS.map((variant) => (
                      <th key={frameKey(variant, 'loading', scale)} scope="col" className="px-4 py-3 font-medium">
                        {VARIANT_LABELS[variant]} · {scaleLabel(scale)}
                      </th>
                    )),
                  )}
                </tr>
              </thead>
              <tbody>
                {HEADER_STATES.map((state) => (
                  <tr key={state} className="border-t border-border">
                    <th scope="row" className="px-4 py-3 font-medium">
                      {STATE_LABELS[state]}
                    </th>
                    {HEADER_SCALES.flatMap((scale) =>
                      HEADER_VARIANTS.map((variant) => {
                        const key = frameKey(variant, state, scale)
                        const measure = measures[key]
                        return (
                          <td key={key} data-measure={key} className="px-4 py-3">
                            {measure ? measure.contentTop : '…'}{' '}
                            <span className="text-muted-foreground">
                              ({formatJump(jumpOf(measures, variant, state, scale))})
                            </span>
                          </td>
                        )
                      }),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        {HEADER_SCALES.map((scale) => (
          <section key={scale} className="flex flex-col gap-6">
            <h2 className="px-1 text-2xl font-bold">{scaleLabel(scale)}</h2>
            {HEADER_STATES.map((state) => (
              <div key={state} className="flex flex-col gap-3">
                <h3 className="px-1 text-lg font-semibold">{STATE_LABELS[state]}</h3>
                <div className="flex flex-wrap gap-6">
                  {HEADER_VARIANTS.map((variant) => (
                    <FrameCell
                      key={variant}
                      variant={variant}
                      state={state}
                      scale={scale}
                      measure={measures[frameKey(variant, state, scale)]}
                      jump={jumpOf(measures, variant, state, scale)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </section>
        ))}
      </PageContent>
    </main>
  )
}

type FrameCellProps = {
  variant: HeaderVariant
  state: HeaderState
  scale: HeaderScale
  measure: FrameMeasure | undefined
  jump: number | null
}

function FrameCell({ variant, state, scale, measure, jump }: FrameCellProps) {
  const label = `${VARIANT_LABELS[variant]} · ${STATE_LABELS[state]} · ${scaleLabel(scale)}`
  return (
    <figure className="flex flex-col gap-2" style={{ width: FRAME_WIDTH }}>
      <figcaption className="px-1 text-sm font-semibold">{label}</figcaption>
      <Card padding="none">
        <iframe
          title={label}
          src={framePath(variant, state, scale)}
          width={FRAME_WIDTH}
          height={measure?.height ?? FALLBACK_FRAME_HEIGHT}
          className="block bg-background"
        />
      </Card>
      <p className="px-1 text-sm text-muted-foreground tabular-nums">
        내용 위끝 y = {measure ? `${measure.contentTop}px` : '…'} (응답 전 대비 {formatJump(jump)})
      </p>
    </figure>
  )
}
