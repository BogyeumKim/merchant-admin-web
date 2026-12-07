import { useState } from 'react'

import { TabMenuList } from '@/entities/menu'
import { useMerchantScope } from '@/entities/merchant'
import { postToApp } from '@/shared/bridge'
import { useT } from '@/shared/i18n'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { Page, PageContent } from '@/shared/ui/page'
import { SearchField } from '@/shared/ui/search-field'

import { MenuTabHeader, MenuTabHeaderSkeleton } from '../ui/menu-tab-header'

/**
 * 전체메뉴 탭 루트(토스 전체 탭 구성): 머리(범위 이름 + "고객센터 | 설정") → 메뉴 검색 → 묶음 카드.
 * 액션 메뉴는 앱에 요청만 한다.
 * - 설정: 비밀번호 변경·알림 설정은 앱 네이티브 화면이라 `nav.openNative`로 열어 달라고 한다(머리 링크와 계정 묶음 행이 같은 동작).
 * - 로그아웃: 앱이 확인 대화상자 → 서버 로그아웃 → `auth.cleared`.
 * 검색은 이 탭 메뉴만 찾는다: 다른 탭(거래·정산) 화면은 그 탭 WebView가 열어야 하는데, 웹이 앱에 "다른 탭으로 가서 이 경로를 열어 달라"고
 * 할 메시지가 없다(`nav.open`은 앱 → 웹, 같은 탭 경로만 받는다). 그런 브리지 메시지가 생기면 여기서 탭 목록만 넓힌다.
 * 검색어는 이 화면 상태(메모리)에만 둔다: URL·nav.state·로그·저장소에 넣지 않는다. 화면을 떠나면 비워진다.
 * 묶음 수가 셋이고 항목이 열 개 남짓이라 SOL식 고정 섹션 탭은 두지 않는다(한 화면 반이면 다 보이고 검색이 있다).
 * 첫 로딩: 머리 이름(범위 응답)이 오기 전에는 머리·검색·목록을 통째로 자리표시로 두고 응답과 함께 바꾼다. 이름 길이에 따라
 * 머리 높이가 달라져(이름 줄 수, 링크가 다음 줄로 내려감) 검색·목록을 먼저 그리면 이름이 올 때 아래로 밀렸다(Android 실기기 36px).
 */
export function MenuPage() {
  const t = useT()
  const [query, setQuery] = useState('')
  const { scope, error } = useMerchantScope()

  const openSettings = () => {
    if (!tryAcquireNavigation()) return
    postToApp('nav.openNative', { screen: 'settings' })
  }

  // 자리표시와 실제 화면은 다른 `key`로 통째로 바꾼다: 같은 자리의 본문(`PageContent`)을 다시 쓰면 그 상자가 머리 높이만큼 움직인다.
  if (scope === undefined && !error) {
    return (
      <Page key="loading">
        <MenuTabHeaderSkeleton />
        <PageContent>
          {/* 범위 응답 전이라 목록도 자기 스켈레톤을 그린다(같은 응답을 기다림). */}
          <TabMenuList tab="menu" />
        </PageContent>
      </Page>
    )
  }

  return (
    <Page key="ready">
      <MenuTabHeader onOpenSettings={openSettings} />
      <PageContent>
        <div role="search">
          <SearchField
            value={query}
            onValueChange={setQuery}
            label={t('menuSearch.label')}
            placeholder={t('menuSearch.placeholder')}
            clearLabel={t('menuSearch.clear')}
          />
        </div>
        <TabMenuList
          tab="menu"
          query={query}
          onAction={(action) => {
            switch (action) {
              case 'openSettings':
                openSettings()
                return
              case 'signOut':
                if (!tryAcquireNavigation()) return
                postToApp('auth.signOutRequest', {})
                return
              default: {
                // 카탈로그에 액션이 늘었는데 여기서 다루지 않으면 컴파일 에러가 나게 한다.
                const unhandled: never = action
                return unhandled
              }
            }
          }}
        />
      </PageContent>
    </Page>
  )
}
