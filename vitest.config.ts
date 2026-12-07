import path from 'node:path'

import { defineConfig } from 'vitest/config'

// 날짜 계산이 실행 기기 시간대에 기대지 않는지 보려고, 한국과 다르고 서머타임이 있는 시간대로 고정한다.
// 설정을 읽을 때 정하면 테스트 작업자 프로세스가 이 값을 물려받는다.
process.env.TZ = 'America/New_York'

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
})
