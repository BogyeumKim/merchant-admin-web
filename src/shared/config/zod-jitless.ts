import { z } from 'zod'

/**
 * zod 4는 객체 검증을 빠르게 하려고 처음 검증할 때 `new Function('')`으로 eval이 되는지 시험한다(`allowsEval`).
 * 우리 CSP는 `script-src 'self'`('unsafe-eval' 없음)라 시험은 실패하고 zod는 일반 경로로 돌지만, 브라우저는 그 시도를
 * `securitypolicyviolation`(script-src, blocked "eval")으로 보고한다. `jitless`면 시험 자체를 건너뛰어 위반이 생기지 않는다.
 * zod는 이 시험을 객체 스키마를 **만들 때**(모듈 최상위) 하므로, 어떤 스키마보다 먼저 실행돼야 한다:
 * 진입(`main.tsx`)이 가장 먼저 import하고(개발 서버), 운영 빌드는 이 파일을 vendor 청크에 넣는다(`vite.config.ts`).
 * 진입 청크는 자기가 import하는 공용 청크(스키마를 만드는 곳)보다 늦게 실행되기 때문이다.
 * https://zod.dev/compile (CSP·no-eval 환경), zod 소스 `allowsEval` 주석과 테스트 `jitless-allows-eval.test.ts`도 같은 이유다.
 */
z.config({ jitless: true })
