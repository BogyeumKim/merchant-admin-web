import type { ReactNode } from 'react'
import { Navigate, useParams, useSearchParams } from 'react-router'

import { useScopePath } from '../model/preview-store'
import { PREVIEW_SCREENS, findScenario, type PreviewScreen, type Scenario } from '../scenarios'
import { resolveScope, type ScopeData } from '../scope'
import { HomeScreen } from '../screens/home-screen'
import { ListScreen } from '../screens/list-screen'
import { MenuScreen } from '../screens/menu-screen'
import { MerchantScreen } from '../screens/merchant-screen'
import { PickerScreen } from '../screens/picker-screen'
import { TransactionsScreen } from '../screens/transactions-screen'
import { TxFilterScreen } from '../screens/tx-filter-screen'
import { PreviewFrame } from '../ui/preview-frame'

/** 모든 화면이 같은 입력(시나리오 + 범위 데이터)을 받는다. */
const SCREENS: Record<PreviewScreen, (props: { scenario: Scenario; scope: ScopeData }) => ReactNode> = {
  home: HomeScreen,
  transactions: TransactionsScreen,
  list: ListScreen,
  picker: PickerScreen,
  menu: MenuScreen,
  merchant: MerchantScreen,
  'tx-filter': TxFilterScreen,
}

const isScreen = (value: string | undefined): value is PreviewScreen =>
  PREVIEW_SCREENS.some((screen) => screen === value)

/** `/preview/:screen?scenario=…` 시안 화면 하나(개발 서버 전용). */
export function PreviewScreenPage() {
  const { screen } = useParams()
  const [params] = useSearchParams()
  const scenario = findScenario(params.get('scenario'))
  const path = useScopePath(scenario.id)
  if (!isScreen(screen)) return <Navigate to="/preview" replace />

  const Screen = SCREENS[screen]
  return (
    <PreviewFrame screen={screen} scenario={scenario}>
      <Screen scenario={scenario} scope={resolveScope(scenario, path)} />
    </PreviewFrame>
  )
}
