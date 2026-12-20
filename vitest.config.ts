import path from 'node:path'

import { defineConfig } from 'vitest/config'

// 날짜 계산이 실행 기기 시간대에 기대지 않는지 보려고, 한국과 다르고 서머타임이 있는 시간대로 고정한다.
// 설정을 읽을 때 정하면 테스트 작업자 프로세스가 이 값을 물려받는다.
process.env.TZ = 'America/New_York'

export default defineConfig({
  // 앱 코드가 쓰는 빌드 상수(`vite.config.ts`와 같은 이름). 테스트에서는 값이 의미 없어 고정 문자열을 둔다.
  define: {
    __WEB_VERSION__: JSON.stringify('0.0.0-test'),
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    // 순수 함수 테스트는 node 환경(기본)에서 돈다. DOM·React가 필요한 파일만 맨 위에 `// @vitest-environment jsdom`을 둔다.
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
