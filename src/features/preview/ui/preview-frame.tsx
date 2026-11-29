import { useLayoutEffect, type ReactNode } from 'react'
import { House, LayoutGrid, ReceiptText, Wallet, type LucideIcon } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { create } from 'zustand'
import { combine } from 'zustand/middleware'

import { cn } from '@/shared/lib/utils'
import { getPrefs } from '@/shared/model/prefs-store'
import { ChipGroup } from '@/shared/ui/chip-group'

import { SCENARIOS, previewPath, type PreviewScreen, type Scenario } from '../scenarios'

/**
 * 시안 안에서만 쓰는 보기 설정(라이트·다크, 글자 크기). 앱 prefs·URL·저장소에 남기지 않는다.
 * 화면 전환마다 페이지가 다시 그려지므로 모듈 store에 둬서 시안 화면끼리 이어지게 한다.
 */
type ViewState = { theme: 'light' | 'dark'; text: '100' | '175' }
const INITIAL_VIEW: ViewState = { theme: 'light', text: '100' }

const useViewStore = create(
  combine(INITIAL_VIEW, (set) => ({
    setTheme: (theme: 'light' | 'dark') => set({ theme }),
    setText: (text: '100' | '175') => set({ text }),
  })),
)

const THEME_OPTIONS = [
  { value: 'light', label: '라이트' },
  { value: 'dark', label: '다크' },
] as const
const TEXT_OPTIONS = [
  { value: '100', label: '글자 100%' },
  { value: '175', label: '글자 175%' },
] as const

type TabKey = 'home' | 'transactions' | 'settlement' | 'menu'
const TABS: { key: TabKey; label: string; icon: LucideIcon }[] = [
  { key: 'home', label: '홈', icon: House },
  { key: 'transactions', label: '거래', icon: ReceiptText },
  { key: 'settlement', label: '정산', icon: Wallet },
  { key: 'menu', label: '전체', icon: LayoutGrid },
]
const TAB_OF_SCREEN: Record<PreviewScreen, TabKey> = {
  home: 'home',
  transactions: 'transactions',
  picker: 'transactions',
  scope: 'transactions',
  menu: 'menu',
  merchant: 'menu',
}

type PreviewFrameProps = { screen: PreviewScreen; scenario: Scenario; children: ReactNode }

/** 시안 화면 틀: 위 보기 설정 바 → 화면 → 정적 앱 하단 탭. */
export function PreviewFrame({ screen, scenario, children }: PreviewFrameProps) {
  const theme = useViewStore((state) => state.theme)
  const text = useViewStore((state) => state.text)
  const setTheme = useViewStore((state) => state.setTheme)
  const setText = useViewStore((state) => state.setText)
  const navigate = useNavigate()

  // <html>에 시안 보기 설정을 입히고, 시안을 떠나면 앱 prefs 값으로 되돌린다.
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    root.style.fontSize = text === '175' ? '175%' : ''
    return () => {
      const prefs = getPrefs()
      if (prefs.colorScheme) root.dataset.theme = prefs.colorScheme
      else delete root.dataset.theme
      root.style.fontSize = prefs.fontScale === 1 ? '' : `${prefs.fontScale * 100}%`
    }
  }, [theme, text])

  const activeTab = TAB_OF_SCREEN[screen]

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col">
      <div className="flex flex-col gap-3 border-b-2 border-dashed border-input bg-card px-gutter py-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Link
            to="/preview"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-action-text underline-offset-4 hover:underline"
          >
            시안 목록
          </Link>
          <label className="flex min-w-[min(100%,14rem)] flex-1 items-center gap-2 text-sm font-semibold">
            <span className="shrink-0">시나리오</span>
            <select
              value={scenario.id}
              onChange={(event) => void navigate(previewPath(screen, event.target.value), { replace: true })}
              className="min-h-11 min-w-0 flex-1 rounded-md border border-input bg-field px-3 text-base font-normal"
            >
              {SCENARIOS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <ChipGroup label="색 모드" size="compact" options={THEME_OPTIONS} value={theme} onValueChange={setTheme} />
          <ChipGroup label="글자 크기" size="compact" options={TEXT_OPTIONS} value={text} onValueChange={setText} />
        </div>
      </div>

      <div className="flex flex-1 flex-col">{children}</div>

      {/* 앱이 그리는 하단 탭을 짐작하게 하는 정적 그림. 누를 수 없고 스크린리더에서도 숨긴다. */}
      <div aria-hidden className="grid grid-cols-4 border-t border-border bg-card pt-2 pb-3">
        {TABS.map(({ key, label, icon: Icon }) => (
          <span
            key={key}
            className={cn(
              'flex flex-col items-center gap-1 text-xs font-semibold',
              key === activeTab ? 'text-foreground' : 'text-muted-foreground',
            )}
          >
            <Icon className="size-6" strokeWidth={key === activeTab ? 2.25 : 1.75} />
            {label}
          </span>
        ))}
      </div>
    </div>
  )
}
