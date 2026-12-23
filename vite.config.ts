import { readFileSync } from 'node:fs'
import path from 'node:path'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

import { openSourceLicensesPlugin } from './vite-plugins/open-source-licenses.ts'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

/**
 * 운영 빌드에만 CSP meta 태그를 넣는다(개발 서버는 Vite가 HMR용 인라인 스크립트·`<style>`을 넣어 걸 수 없다).
 * 서빙하는 쪽 응답 헤더는 이 값 + `frame-ancestors 'none'`이다(README "보안"). meta로는 `frame-ancestors`·`report-uri`·
 * `sandbox`가 무시된다(CSP3 §3.3 https://www.w3.org/TR/CSP3/#meta-element).
 * - script-src 'self': 인라인 스크립트·eval 없음. zod의 eval 시험은 `shared/config/zod-jitless.ts`가 끈다.
 * - style-src 'self'('unsafe-inline' 없음): React `style` prop은 CSSOM이라 허용된다. `<style>` 요소·style 속성 문자열은 막힌다.
 *   shadcn 차트의 `ChartStyle`은 빈 설정으로 그리지 않고(`chart-tone.ts`), 시트 스크롤 잠금은 `<style>`을 넣지 않는 부품으로
 *   바꾼다(아래 `react-remove-scroll-bar` alias, 규칙은 `index.css`).
 * - API는 같은 출처 `/api`뿐이라 connect-src 'self'. 폼은 서버로 제출하지 않지만 혹시 생겨도 같은 출처만.
 * - base-uri 'none': `<base>`를 쓰지 않는다(상대 주소를 다른 출처로 돌리는 주입 차단).
 * - Trusted Types: 문자열을 DOM XSS 싱크(innerHTML 등)에 넣지 못하게 하고 정책도 만들지 않는다('none').
 *   운영 빌드를 헤드리스 Chrome으로 모든 화면 종류에서 돌려 위반 0건을 확인했다(React·라우터·Radix·recharts 포함).
 */
function cspPlugin(): Plugin {
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    // 웹은 iframe을 쓰지 않는다. 다른 출처 틀이 브리지 메시지를 흉내 낼 자리를 아예 만들지 못하게 한다.
    "frame-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "require-trusted-types-for 'script'",
    "trusted-types 'none'",
  ].join('; ')

  return {
    name: 'korpay-csp',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: csp }, injectTo: 'head-prepend' },
    ],
  }
}

/**
 * 운영 빌드에서 예시 자료 생성 파일(`*-dummy.ts`)의 내용을 뺀다. 함수는 부르면 오류가 나는 빈 껍데기만 남으므로,
 * `dummyResponse`를 거치지 않고 부르는 곳이 생겨도 가짜 값이 화면에 나오지 않는다.
 */
function sampleDataPlugin(): Plugin {
  return {
    name: 'korpay-no-sample-data',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('-dummy.ts')) return null
      const names = [...code.matchAll(/^export (?:const|function) (\w+)/gm)].map((match) => match[1])
      return names.map((name) => `export const ${name} = () => { throw new Error('sample data') }`).join('\n')
    },
  }
}

/**
 * 차트 라이브러리(recharts와 그것만 쓰는 의존성). 리포트 화면만 쓰므로 첫 화면 청크(vendor)에 넣지 않는다.
 * recharts 의존성이 바뀌면 빌드 뒤 index·vendor 청크가 charts 청크를 import하지 않는지 확인한다.
 */
const CHART_LIBS = String.raw`recharts|victory-vendor|d3-[^\\/]+|internmap|@reduxjs|redux|redux-thunk|react-redux|reselect|immer|decimal\.js-light|es-toolkit|eventemitter3|tiny-invariant|use-sync-external-store`

/**
 * 일부 화면만 쓰는 라이브러리(결제 요청 폼, 목록 필터의 달력·금액 칸). vendor에 넣지 않고 쓰는 화면의 청크에 맡겨
 * 전체메뉴 탭처럼 쓰지 않는 WebView가 받지 않게 한다.
 */
const SCREEN_LIBS = String.raw`react-hook-form|@hookform|react-day-picker|react-number-format`

// https://vite.dev/config/
export default defineConfig(() => {
  return {
    // 웹은 같은 도메인의 `/web/` 아래에서 서빙된다(API는 루트 `/api`). 개발·미리보기 서버도 `/web/`에서 연다.
    // 라우터 basename·정적 파일 주소는 `import.meta.env.BASE_URL`(= 이 값)에서 읽는다.
    base: '/web/',
    // worktree들이 node_modules를 심링크로 공유하면 의존성 캐시(.vite)도 공유돼 서로 덮어쓴다(React 두 벌 → Invalid hook call).
    // 보조 개발 서버는 VITE_CACHE_DIR로 캐시를 따로 쓴다. 지정이 없으면 Vite 기본값.
    cacheDir: process.env.VITE_CACHE_DIR ?? undefined,
    plugins: [react(), tailwindcss(), cspPlugin(), sampleDataPlugin(), openSourceLicensesPlugin(import.meta.dirname)],
    define: {
      __WEB_VERSION__: JSON.stringify(pkg.version),
    },
    resolve: {
      alias: [
        { find: '@', replacement: path.resolve(import.meta.dirname, './src') },
        {
          find: /^react-remove-scroll-bar$/,
          replacement: path.resolve(import.meta.dirname, './src/shared/lib/remove-scroll-bar.ts'),
        },
      ],
    },
    // 위 alias 파일이 개발 서버의 미리 묶음(`radix-ui.js`)에 들어가면 고쳐도 `--force`로 다시 켜기 전까지 옛 코드가 나간다.
    optimizeDeps: { exclude: ['react-remove-scroll-bar'] },
    server: {
      port: 5173,
      strictPort: true,
      // 시뮬레이터·에뮬레이터(10.0.2.2)·실기기(<Mac IP>)의 WebView가 접속할 수 있게 연다.
      host: true,
      // 같은 출처 `/api`만 로컬 서버로 넘긴다(CORS 없음). 8080은 서버, 8081은 Expo Metro.
      proxy: {
        '/api': 'http://localhost:8080',
      },
    },
    preview: {
      port: 4173,
      strictPort: true,
      host: true,
      proxy: {
        '/api': 'http://localhost:8080',
      },
    },
    build: {
      // 앱이 설치되는 가장 낮은 iOS(16.4)와 Tailwind 4가 요구하는 Chrome 111. Vite 기본값도 지금은 같지만 Vite를 올리면 함께 올라간다.
      target: ['ios16.4', 'chrome111'],
      sourcemap: false,
      // WebView는 modulepreload를 지원한다. 폴리필도 넣지 않는다.
      modulePreload: { polyfill: false },
      rolldownOptions: {
        output: {
          // 자주 안 바뀌는 라이브러리를 따로 묶어, 웹만 다시 배포해도 WebView 캐시(immutable)를 재사용하게 한다.
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/ },
              // 차트 라이브러리는 vendor에서 빼서 따로 묶는다(리포트 청크만 부른다). vendor가 먼저 와야 recharts와 같이 쓰는
              // 의존성(clsx 등)이 vendor에 남는다: charts가 먼저면 의존성까지 끌고 가 vendor → charts 참조가 생겨 첫 화면이 받는다.
              // zod 설정(`zod-jitless.ts`)도 vendor에 넣는다: zod는 객체 스키마를 **만들 때** eval 가능 여부를 시험하는데,
              // 스키마를 만드는 공용 청크가 진입 청크보다 먼저 실행되므로 진입에 두면 늦다. vendor는 그 청크들보다 먼저 실행된다.
              {
                name: 'vendor',
                test: new RegExp(
                  String.raw`node_modules[\\/](?!(?:${CHART_LIBS}|${SCREEN_LIBS})[\\/])|src[\\/]shared[\\/]config[\\/]zod-jitless\.ts$`,
                ),
              },
              // 차트 색 역할표와 구성 막대의 줄(`ShareChart`)은 라이브러리를 쓰지 않는다. 따로 묶지 않으면 recharts를 부르는 차트 청크에 섞여, 구성 막대의
              // 이름·금액 줄만 먼저 그리는 정산 탭 첫 화면이 라이브러리까지 받는다.
              { name: 'share-chart', test: /src[\\/]shared[\\/]ui[\\/]chart[\\/](chart-tone\.ts|share-chart\.tsx)$/ },
              { name: 'charts', test: new RegExp(String.raw`node_modules[\\/](?:${CHART_LIBS})[\\/]`) },
            ],
          },
        },
      },
    },
  }
})
