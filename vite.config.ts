import { readFileSync } from 'node:fs'
import path from 'node:path'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

import { openSourceLicensesPlugin } from './vite-plugins/open-source-licenses.ts'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

/**
 * 운영 빌드에만 CSP meta 태그를 넣는다(개발 서버는 HMR 인라인 스크립트가 필요해 넣지 않는다).
 * - 외부 스크립트·분석 도구 없음: script-src 'self'
 * - API는 같은 출처가 기본. `VITE_API_BASE_URL`로 다른 주소를 쓰면 그 출처만 connect-src에 더한다.
 * - style-src 'unsafe-inline': Radix Dialog(시트)의 스크롤 잠금이 <style> 요소를 넣는다. 스크립트는 인라인을 허용하지 않는다.
 * - frame-ancestors 등 meta로 안 되는 지시어는 서빙하는 쪽 응답 헤더로 보낸다(README).
 */
function cspPlugin(apiBaseUrl: string): Plugin {
  const apiOrigin = apiBaseUrl ? new URL(apiBaseUrl).origin : ''
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src 'self'${apiOrigin ? ` ${apiOrigin}` : ''}`,
    "object-src 'none'",
    // 웹은 iframe을 쓰지 않는다. 다른 창이 브리지 메시지를 흉내 낼 틀을 아예 만들지 못하게 한다.
    "frame-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')

  return {
    name: 'korpay-csp',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: csp }, injectTo: 'head-prepend' },
    ],
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, 'VITE_')

  return {
    // worktree들이 node_modules를 심링크로 공유하면 의존성 캐시(.vite)도 공유돼 서로 덮어쓴다(React 두 벌 → Invalid hook call).
    // 보조 개발 서버는 VITE_CACHE_DIR로 캐시를 따로 쓴다. 지정이 없으면 Vite 기본값.
    cacheDir: process.env.VITE_CACHE_DIR ?? undefined,
    plugins: [
      react(),
      tailwindcss(),
      cspPlugin(env.VITE_API_BASE_URL || ''),
      openSourceLicensesPlugin(import.meta.dirname),
    ],
    define: {
      __WEB_VERSION__: JSON.stringify(pkg.version),
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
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
      sourcemap: false,
      // WebView는 modulepreload를 지원한다. 폴리필도 넣지 않는다.
      modulePreload: { polyfill: false },
      rolldownOptions: {
        output: {
          // 자주 안 바뀌는 라이브러리를 따로 묶어, 웹만 다시 배포해도 WebView 캐시(immutable)를 재사용하게 한다.
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/ },
              { name: 'vendor', test: /node_modules[\\/]/ },
            ],
          },
        },
      },
    },
  }
})
