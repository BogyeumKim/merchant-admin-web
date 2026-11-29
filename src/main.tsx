import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from '@/app/app'
import { bootstrap } from '@/app/bootstrap'

import './index.css'

const container = document.getElementById('root')
if (!container) throw new Error('#root not found')

// 브리지 구독을 React보다 먼저 건다(첫 auth.token을 놓치지 않게).
void bootstrap().then((mode) => {
  createRoot(container).render(
    <StrictMode>
      <App bridgeAvailable={mode !== 'none'} />
    </StrictMode>,
  )
})
