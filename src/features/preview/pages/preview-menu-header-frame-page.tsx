import { useLayoutEffect, useRef, useState } from 'react'
import { FolderOpen, Store, University } from 'lucide-react'
import { useSearchParams } from 'react-router'

import { useT } from '@/shared/i18n'
import { Section } from '@/shared/ui/card'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Page, PageContent } from '@/shared/ui/page'
import { SearchField } from '@/shared/ui/search-field'

import { frameKey, parseFrameParams, useLightPreviewRoot, type FrameMeasure } from '../menu-header'
import { MenuHeaderVariant } from '../ui/menu-header-variants'

/**
 * `/preview/menu-header/frame?variant=&state=&scale=`: 비교 화면이 iframe으로 여는 머리 한 벌(개발 서버 전용).
 * 글자 배율은 루트 font-size로만 정해지므로(앱과 같음) 틀마다 문서를 따로 둬야 배율을 달리 보일 수 있다.
 * 머리 + 메뉴 검색칸 + 첫 메뉴 카드만 그리고, 검색칸 위끝 y(= 머리 높이)를 재어 부모에 보낸다.
 */
export function PreviewMenuHeaderFramePage() {
  const t = useT()
  const [params] = useSearchParams()
  const { variant, state, scale } = parseFrameParams(params)
  const [query, setQuery] = useState('')
  const contentRef = useRef<HTMLDivElement>(null)

  useLightPreviewRoot(scale)

  // 글꼴이 늦게 와 줄 수가 바뀔 수 있어 크기가 바뀔 때마다 다시 잰다.
  // 틀 높이는 문서 scrollHeight가 아니라 화면 틀(`main`) 끝으로 잰다: scrollHeight는 틀(iframe) 높이보다 작아지지 않아 줄지 않는다.
  useLayoutEffect(() => {
    const content = contentRef.current
    const page = content?.closest('main')
    if (!content || !page || window.parent === window) return
    const key = frameKey(variant, state, scale)
    const report = () => {
      const message: FrameMeasure = {
        type: 'menu-header-preview.measure',
        key,
        contentTop: Math.round(content.getBoundingClientRect().top + window.scrollY),
        height: Math.ceil(page.getBoundingClientRect().bottom + window.scrollY),
      }
      window.parent.postMessage(message, window.location.origin)
    }
    report()
    const observer = new ResizeObserver(report)
    observer.observe(document.body)
    return () => observer.disconnect()
  }, [variant, state, scale])

  return (
    <Page className="min-h-0">
      <MenuHeaderVariant variant={variant} state={state} />
      <PageContent>
        <div role="search" ref={contentRef}>
          <SearchField
            value={query}
            onValueChange={setQuery}
            label={t('menuSearch.label')}
            placeholder={t('menuSearch.placeholder')}
            clearLabel={t('menuSearch.clear')}
          />
        </div>
        <Section title={t('section.merchant')} padding="list">
          <RowList>
            <li>
              <ListRow icon={Store} iconTone="violet" title={t('menu.merchantInfo')} chevron />
            </li>
            <li>
              <ListRow icon={University} iconTone="indigo" title={t('menu.settlementAccount')} chevron />
            </li>
            <li>
              <ListRow icon={FolderOpen} iconTone="teal" title={t('menu.documents')} chevron />
            </li>
          </RowList>
        </Section>
      </PageContent>
    </Page>
  )
}
