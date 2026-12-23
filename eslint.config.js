import js from '@eslint/js'
import pluginQuery from '@tanstack/eslint-plugin-query'
import { defineConfig, globalIgnores } from 'eslint/config'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'
import tseslint from 'typescript-eslint'

/** 레이어 의존 방향: app → pages → widgets → entities → shared (아래로만). */
// 기본 경로는 실행 중에 `<style>`을 넣어(griffel) CSP에 막힌다. 아이콘은 스타일이 없는 headless 경로에서만 가져온다.
const FLUENT_STYLED = {
  regex: '^@fluentui/react-icons(?!/headless(/svg/|$))',
  message: "아이콘은 '@fluentui/react-icons/headless/svg/<이름>'에서 가져온다(CSP).",
}
const layerRule = (patterns) => ['error', { patterns: [...patterns, FLUENT_STYLED] }]

const FROM_APP = { group: ['@/app', '@/app/*'], message: '아래 레이어는 app을 import하지 않는다.' }
const FROM_PAGES = { group: ['@/pages', '@/pages/*'], message: 'pages는 app(라우터)에서만 조립한다.' }
const FROM_WIDGETS = {
  group: ['@/widgets', '@/widgets/*'],
  message: 'widgets는 pages·app에서만 쓴다(entities·shared는 widgets를 모른다).',
}
const FROM_ENTITIES = { group: ['@/entities', '@/entities/*'], message: 'shared는 도메인(entities)을 모른다.' }
const DEEP_ENTITY = {
  group: ['@/entities/*/*'],
  message: '다른 entity는 그 entity의 index.ts(공개 API)로만 import한다.',
}
const DEEP_WIDGET = {
  group: ['@/widgets/*/*'],
  message: 'widget은 index.ts(공개 API)로만 import한다.',
}
const DEEP_PAGE = {
  group: ['@/pages/*/*'],
  message: 'page는 index.ts(공개 API)로만 import한다.',
}

export default defineConfig([
  globalIgnores(['dist', '.claude']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
      // 쿼리 키에 결과를 바꾸는 값이 빠지면 오류(exhaustive-deps) 등 TanStack 공식 권장 규칙.
      pluginQuery.configs['flat/recommended'],
      // 접근성 기본 규칙(스크린리더 이름·키보드 조작·ARIA 오용). 예외는 아래 rules에서 이유와 함께 한 곳에서만 정한다.
      jsxA11y.flatConfigs.recommended,
    ],
    languageOptions: {
      ecmaVersion: 2023,
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      // 전역·모듈 보강(Window, Register)은 interface 병합이 필요해 강제하지 않는다.
      '@typescript-eslint/consistent-type-definitions': 'off',
      '@typescript-eslint/no-confusing-void-expression': 'off',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/ban-ts-comment': ['error', { 'ts-expect-error': 'allow-with-description' }],
      // 토큰·개인정보가 브라우저 저장소에 남지 않게 막는다(토큰은 shared/auth/session.ts 클로저 전용).
      'no-restricted-globals': [
        'error',
        { name: 'localStorage', message: '브라우저 저장소를 쓰지 않는다(토큰·결제 데이터 영속 금지).' },
        { name: 'sessionStorage', message: '브라우저 저장소를 쓰지 않는다(토큰·결제 데이터 영속 금지).' },
        { name: 'indexedDB', message: '브라우저 저장소를 쓰지 않는다(토큰·결제 데이터 영속 금지).' },
        { name: 'cookieStore', message: '쿠키를 쓰지 않는다(인증은 Bearer 헤더).' },
        { name: 'caches', message: '브라우저 저장소(Cache API)를 쓰지 않는다(응답 본문 영속 금지).' },
      ],
      'no-restricted-properties': [
        'error',
        // 전역 이름뿐 아니라 window·globalThis·self를 거친 접근도 막는다.
        { object: 'window', property: 'localStorage', message: '브라우저 저장소를 쓰지 않는다.' },
        { object: 'window', property: 'sessionStorage', message: '브라우저 저장소를 쓰지 않는다.' },
        { object: 'window', property: 'indexedDB', message: '브라우저 저장소를 쓰지 않는다.' },
        { object: 'window', property: 'cookieStore', message: '쿠키를 쓰지 않는다(인증은 Bearer 헤더).' },
        { object: 'window', property: 'caches', message: '브라우저 저장소(Cache API)를 쓰지 않는다.' },
        { object: 'globalThis', property: 'localStorage', message: '브라우저 저장소를 쓰지 않는다.' },
        { object: 'globalThis', property: 'sessionStorage', message: '브라우저 저장소를 쓰지 않는다.' },
        { object: 'globalThis', property: 'indexedDB', message: '브라우저 저장소를 쓰지 않는다.' },
        { object: 'globalThis', property: 'cookieStore', message: '쿠키를 쓰지 않는다(인증은 Bearer 헤더).' },
        { object: 'globalThis', property: 'caches', message: '브라우저 저장소(Cache API)를 쓰지 않는다.' },
        { object: 'self', property: 'localStorage', message: '브라우저 저장소를 쓰지 않는다.' },
        { object: 'self', property: 'sessionStorage', message: '브라우저 저장소를 쓰지 않는다.' },
        { object: 'self', property: 'indexedDB', message: '브라우저 저장소를 쓰지 않는다.' },
        { object: 'self', property: 'cookieStore', message: '쿠키를 쓰지 않는다(인증은 Bearer 헤더).' },
        { object: 'self', property: 'caches', message: '브라우저 저장소(Cache API)를 쓰지 않는다.' },
        { object: 'document', property: 'cookie', message: '쿠키를 쓰지 않는다(인증은 Bearer 헤더).' },
        {
          object: 'AbortSignal',
          property: 'any',
          message: 'iOS 17.4부터 있다(앱 최소 16.4). shared/api의 anySignal을 쓴다.',
        },
        { object: 'navigator', property: 'storage', message: '브라우저 저장소(StorageManager·OPFS)를 쓰지 않는다.' },
      ],
      'no-console': ['error', { allow: ['warn', 'error', 'debug'] }],
      // 권장 설정 그대로에 `form`의 onKeyDown만 더한다: 폼의 키 처리는 안쪽 입력칸의 키 입력을 위임받는 것(Enter로 다음 칸)이라
      // 폼 자체가 조작 대상이 되는 것이 아니다(키보드 사용자는 입력칸에서 그대로 쓴다).
      'jsx-a11y/no-noninteractive-element-interactions': [
        'error',
        {
          handlers: ['onClick', 'onError', 'onLoad', 'onMouseDown', 'onMouseUp', 'onKeyPress', 'onKeyDown', 'onKeyUp'],
          alert: ['onKeyUp', 'onKeyDown', 'onKeyPress'],
          body: ['onError', 'onLoad'],
          dialog: ['onKeyUp', 'onKeyDown', 'onKeyPress'],
          iframe: ['onError', 'onLoad'],
          img: ['onError', 'onLoad'],
          form: ['onKeyDown'],
        },
      ],
      // 권장 설정 그대로에 이름 붙은 `region`을 더한다: 가로로 넘기는 표 영역은 키보드로 스크롤하려면 초점을 받아야 한다
      // (WCAG 2.1.1, axe scrollable-region-focusable). 이름(aria-label) 있는 region이라 초점이 가도 무엇인지 읽힌다.
      'jsx-a11y/no-noninteractive-tabindex': [
        'error',
        { tags: [], roles: ['tabpanel', 'region'], allowExpressionValues: true },
      ],
    },
  },
  // ---- 레이어 경계 ----
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': layerRule([FROM_APP, FROM_PAGES, FROM_WIDGETS, FROM_ENTITIES]) },
  },
  {
    files: ['src/entities/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': layerRule([FROM_APP, FROM_PAGES, FROM_WIDGETS, DEEP_ENTITY]) },
  },
  {
    files: ['src/widgets/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': layerRule([FROM_APP, FROM_PAGES, DEEP_WIDGET, DEEP_ENTITY]) },
  },
  {
    files: ['src/pages/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': layerRule([FROM_APP, FROM_PAGES, DEEP_WIDGET, DEEP_ENTITY]) },
  },
  {
    files: ['src/app/**/*.{ts,tsx}', 'src/main.tsx'],
    rules: { 'no-restricted-imports': layerRule([DEEP_PAGE, DEEP_WIDGET, DEEP_ENTITY]) },
  },
  // shadcn이 생성한 컴포넌트는 variants를 함께 export한다.
  {
    files: ['src/shared/ui/**/*.tsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  // shadcn 원본은 고치지 않는다. InputGroupAddon의 클릭은 마우스로 옆 입력칸에 초점을 옮겨 주는 보조 동작이고,
  // 키보드·스크린리더는 입력칸에 바로 닿으므로 같은 동작의 키보드 버전이 필요 없다.
  {
    files: ['src/shared/ui/input-group.tsx'],
    rules: {
      'jsx-a11y/click-events-have-key-events': 'off',
      'jsx-a11y/no-noninteractive-element-interactions': 'off',
    },
  },
  {
    files: ['*.config.{js,ts}'],
    languageOptions: { globals: globals.node },
  },
])
