import { Navigate, useParams, useSearchParams } from 'react-router'

import { PREVIEW_SCREENS, findScenario, type PreviewScreen, type Scenario } from '../scenarios'
import { HomeScreen } from '../screens/home-screen'
import { MenuScreen } from '../screens/menu-screen'
import { MerchantScreen } from '../screens/merchant-screen'
import { PickerScreen } from '../screens/picker-screen'
import { ScopeScreen } from '../screens/scope-screen'
import { TransactionsScreen } from '../screens/transactions-screen'
import { PreviewFrame } from '../ui/preview-frame'

const SCREENS: Record<PreviewScreen, (props: { scenario: Scenario }) => React.ReactNode> = {
  home: HomeScreen,
  transactions: TransactionsScreen,
  picker: PickerScreen,
  scope: ScopeScreen,
  menu: MenuScreen,
  merchant: MerchantScreen,
}

const isScreen = (value: string | undefined): value is PreviewScreen =>
  PREVIEW_SCREENS.some((screen) => screen === value)

/** `/preview/:screen?scenario=…` 시안 화면 하나(개발 서버 전용). */
export function PreviewScreenPage() {
  const { screen } = useParams()
  const [params] = useSearchParams()
  if (!isScreen(screen)) return <Navigate to="/preview" replace />

  const scenario = findScenario(params.get('scenario'))
  const Screen = SCREENS[screen]
  return (
    <PreviewFrame screen={screen} scenario={scenario}>
      <Screen scenario={scenario} />
    </PreviewFrame>
  )
}
