# korpay-merchant-web

가맹점 관리자 앱(`korpay-merchant-admin`, Expo)의 **거래 / 정산 / 전체메뉴** 하단 탭 안에서 `react-native-webview`로 열리는 React SPA.
로그인·OTP·하단 탭은 앱(네이티브)이 맡고, 이 웹은 데이터가 많은 화면(거래내역, 문자/카카오톡 거래 요청·발송 내역, 현금영수증, 정산 …)을 맡는다.
앱 배포 없이 웹만 다시 배포해 고칠 수 있게 하는 것이 목적이다.

## 스택

| 영역      | 선택                                                                           | 버전              |
| --------- | ------------------------------------------------------------------------------ | ----------------- |
| 빌드      | Vite (Rolldown)                                                                | 8.4               |
| UI        | React                                                                          | 19.3              |
| 언어      | TypeScript strict                                                              | 6.0 (아래 참고)   |
| 라우터    | React Router (data router, `createBrowserRouter`)                              | 8.5               |
| 서버 상태 | TanStack Query                                                                 | 5.108             |
| UI 상태   | zustand                                                                        | 5.1               |
| 검증      | zod                                                                            | 4.6               |
| 스타일    | Tailwind CSS v4 (`@tailwindcss/vite`) + shadcn/ui (radix-nova, `radix-ui`)     | 4.3 / shadcn 4.24 |
| 린트/포맷 | ESLint 10 flat config + typescript-eslint (type-aware) + jsx-a11y + Prettier 3 |                   |
| 테스트    | Vitest (node 기본, DOM이 필요한 파일만 jsdom) + Testing Library (React)        |                   |

- **TypeScript 6.0을 쓰는 이유**: `create-vite`는 이제 TS 7(네이티브 컴파일러)을 기본으로 깔지만, typescript-eslint 8.76의 지원 범위가 `typescript <6.1`이라 type-aware 린트를 쓰려면 6.0이 최신이다. typescript-eslint가 TS 7을 지원하면 올린다.
- **React Router를 고른 이유**: TanStack Router는 타입 안전한 검색 파라미터가 강점이지만, 이 앱은 탭 루트 3개 + 메뉴 상세 정도의 얕은 경로이고 화면 상태는 앱이 아닌 서버가 정한다. 참고 프로젝트(onebite-log)와 같은 라우터라 팀이 바로 읽을 수 있고, `history.state.idx`·`ScrollRestoration`·`useNavigationType`으로 WebView 뒤로가기/스크롤 복원을 추가 라이브러리 없이 만들 수 있다. 라우트는 코드 기반(`src/app/router.tsx`)이며 탭(page)별로 lazy 분할한다.
- **jsx-a11y를 ESLint 10에서 쓰는 방법**: `eslint-plugin-jsx-a11y` 6.10의 peer 범위가 ESLint 9까지라 `package.json` `overrides`로 지금 ESLint를 peer로 맞춘다(플러그인은 ESLint 10에서 없어진 `context.getScope` 등을 쓰지 않는다). 권장 설정에서 바꾼 것(폼의 onKeyDown 위임, 이름 붙은 스크롤 region의 tabIndex, shadcn 원본 `input-group.tsx`)은 `eslint.config.js` 한 곳에 이유와 함께 둔다. 플러그인이 ESLint 10을 공식 지원하면 overrides를 지운다.
- **i18n은 작은 타입 사전**(`shared/i18n`): 언어는 앱이 정해 보내고(ko 기본, en). 보간은 `t(key, { name })`(자리 이름을 `en.ts` 문자열에서 타입으로 뽑아 값이 빠지면 컴파일 에러), 요소를 끼울 때는 `<Message>`. 수에 따라 문장이 바뀌면(영어 단·복수) 값을 범주 객체 `{ one, other }`로 두고 `t(key, { count })`에 숫자를 넘긴다: `Intl.PluralRules`가 범주를 고르고(없는 범주는 `other`, 한국어는 `{ other }`만) `{count}`는 자릿수 구분해 넣는다. i18next를 넣으면 번들이 수십 KB 늘어난다. `en.ts`가 기준이고 `ko.ts`는 `Messages` 타입이라 키가 빠지면 컴파일 에러. 필요해지면 `useT()` 시그니처를 유지한 채 i18next로 바꾼다.

## 명령어

```bash
npm install
npm run dev         # http://localhost:5173/web/, /api → http://localhost:8080 프록시
npm run typecheck
npm run lint
npm run test        # vitest run (src/**/*.test.{ts,tsx}: 순수 함수는 node, DOM·React는 파일 맨 위 `// @vitest-environment jsdom`)
npm run build       # dist/
npm run preview     # http://localhost:4173/web/ (운영 빌드 확인, 같은 /api 프록시)
npm run format
```

### 주소 구조 (`/web/` 접두, 서버 결정 bca70a5)

웹과 API는 한 도메인에서 경로로 나뉜다: 웹은 `/web/` 아래(Vite `base: '/web/'`), API는 같은 출처 루트의 `/api/**`(접두 없음, 웹 접두 밖). API 주소 환경 변수는 없고 다른 출처로 보내지 않는다(CSP `connect-src 'self'`). 서버는 GET·POST·DELETE만 받는다(그 밖은 405).

- 첫 주소: `<origin>/web/<탭 루트>?theme=&lang=` (예: `https://<도메인>/web/transactions?theme=dark&lang=ko`, 상세로 바로 열 때 `/web/transactions/history?period=today&theme=dark&lang=ko`).
- 앱 ↔ 웹 메시지(`nav.open`·`nav.openTab`·`nav.state`)의 경로, 라우트, `resolveNavPath`는 접두 없는 **라우트 경로**(`/menu/faq`)다. 앱은 메시지에 `/web`을 붙이지 않고 웹도 붙여 보내지 않는다. 접두는 첫 주소(WebView URL)에만 붙는다.
- 웹 코드는 문서 주소와 라우트 경로를 `shared/lib/app-path.ts`(`toAppPath`·`toDocumentPath`·`currentAppPathname`·`routerBasename`) 한 곳에서 바꾼다. 라우터는 `basename: '/web'`.

WebView에서 여는 주소(개발): iOS 시뮬레이터 `http://localhost:5173/web/<탭 루트>`, Android 에뮬레이터 `http://10.0.2.2:5173/web/<탭 루트>`, 실기기 `http://<Mac IP>:5173/web/<탭 루트>` (dev 서버는 `host: true`). 포트 8080(서버), 8081(Expo Metro)은 쓰지 않는다.

일반 브라우저로 dev 서버를 열면 **개발 전용 mock 브리지**가 서명 없는 가짜 토큰(appVersion `1.0.0`, platform `IOS`)을 돌려줘 화면이 그려진다. 운영 빌드에는 mock이 들어가지 않으며, 앱 밖에서 열면 "앱에서 열어주세요" 화면만 보인다.

### 개발용 계정 시나리오 (`?devScenario=`)

메뉴의 기능 상태(사용/미사용/이용 정지/이용 불가)를 계정 범위별로 보려면 개발 서버 주소에 `?devScenario=<이름>`을 붙인다. 예: `http://localhost:5173/web/transactions?devScenario=terminal`.

| 이름           | 범위(levels · 가맹점 수)           | 구성                                  | 거래 탭 메뉴(막힌 행은 배지)                        |
| -------------- | ---------------------------------- | ------------------------------------- | --------------------------------------------------- |
| `terminal`     | mid · 1곳                          | 단말기(payment_type 1)                | 조회 2개 외 모두 "이용 불가"                        |
| `kiosk`        | mid · 1곳                          | 키오스크(2)                           | `terminal`과 같음                                   |
| `keyin`        | mid · 1곳                          | 키인(3), 문자·키인 사용               | 카카오톡 요청·내역, 현금영수증 "이용 불가"          |
| `online`       | mid · 1곳                          | 온라인(4), 카카오톡 사용, 키인 꺼짐   | 카드번호 결제 "미사용", 문자·현금영수증 "이용 불가" |
| `easy`         | mid · 1곳                          | 간편결제(6), 키인 꺼짐                | 카드번호 결제 "미사용", 문자·카카오톡 "이용 불가"   |
| `unused`       | mid · 1곳                          | 키인(3), 문자 꺼짐                    | 문자 요청·내역 "미사용"                             |
| `suspended`    | mid · 1곳                          | 키인(3), 가맹점 정지                  | 취소 요청·문자·카드번호 결제 "이용 정지"            |
| `group` (기본) | gid › mid · 22곳                   | 1·2·3·4·6 유형 섞음, 플래그 일부 꺼짐 | 모두 사용(한 곳이라도 쓰면 사용)                    |
| `dealer`       | l3 › gid › mid · 86곳              | 딜러 계정, `group`과 같은 섞임        | 모두 사용                                           |
| `branch`       | l2 › l3 › gid › mid · 342곳        | 대리점 계정, `group`과 같은 섞임      | 모두 사용                                           |
| `agency`       | l1 › l2 › l3 › gid › mid · 1,284곳 | 총판 계정, `group`과 같은 섞임        | 모두 사용                                           |

- 여러 곳 시나리오의 단계는 계정 자기 단계부터 아래만이고 gid가 늘 들어 있다(모든 가맹점은 그룹에 속함). 더미 계층은 단계마다 2갈래라 mid → gid → l3 → l2 → l1이 늘 이어진다.
- 시작할 때 한 번 읽고 주소에서 지운다(`shared/config/dev-scenario.ts`, `initial-prefs.ts`와 같은 방식). 저장소에 남기지 않는다. 대신 지금 기록 항목의 `history.state`(`__devScenario`, 라우터 키와 겹치지 않음)에 덧붙여 두어 vite 새로고침 뒤에도 같은 시나리오로 열린다(라우터가 이동할 때마다 다시 덧붙인다). 새 탭이나 쿼리 없이 새로 연 주소는 기본값(`group`)이다.
- 시나리오 표와 더미 범위 계산은 `entities/merchant/api/merchant-dummy.ts`(서버 기능 규칙 재현)에 있다. 취소 요청·알림 더미의 가맹점 구성(앞 30곳)과 mock 브리지 가짜 토큰의 `userType` 클레임도 함께 바뀐다(화면은 userType을 보지 않는다).
- **개발 서버에서만** 동작한다. 운영 빌드에서는 이 코드가 빠지고 쿼리를 무시한다.
- 앱 안의 계정 범위(`fetchAccountScope`)는 탐색 단계(`levels`)만 더미이고 나머지는 실제 서버 값이다. 운영 빌드의 단계는 가맹점 하나뿐이다(실제 가맹점 검색으로 고른다).
- **운영 빌드에는 예시 자료가 없다**: `dummyResponse`가 `NOT_READY`로 끝나 화면은 배치 그대로 "-"와 "준비 중"(다시 시도 없음)을 보이고, `vite.config.ts`의 `sampleDataPlugin`이 `*-dummy.ts` 내용을 번들에서 뺀다. 개발 서버와 테스트는 예시 자료를 그대로 쓴다. 이전 계약(userType별 API) 호출 코드는 TODO와 함께 남아 있다(`merchant-features-api.ts`).
- 401: 재시도 없이 세션 종료(요청 취소, 캐시 비움, 빈 화면) + `auth.unauthorized`. 403 `FORBIDDEN`: 화면 오류(배치는 그대로, 값 자리 "-" + 목록·요약은 `RefreshStatus` "불러오지 못했어요 ↻", 상세는 `LoadFailedRetry` [다시 시도]), 로그아웃 없음. 503 `SESSION_STORE_UNAVAILABLE`: 토큰 유지, 재시도.
- TanStack Query: persist 없음, 4xx(429 제외)·점검·`INVALID_RESPONSE`는 재시도 안 함, 그 외 최대 2번. `refetchOnWindowFocus: false`. `staleTime`은 쿼리마다 정한다. 금액은 화면을 새로 열 때(`staleTime`이 지났으면)와 사용자가 새로고침할 때만 새로 받는다: "HH:mm 기준 ↻"(`RefreshStatus`, 받은 날이 오늘이 아니면 날짜도)와, 거래·정산의 첫 화면·목록·리포트는 맨 위에서 끌어당기기(`<Page pullToRefresh>`, 그 화면의 ↻를 모두 부른다).

## 앱 ↔ 웹 브리지 (version 1)

형태: `{ type, version: 1, id?, payload }` (JSON 문자열). 웹은 `window.ReactNativeWebView.postMessage`로 보내고, `window`(iOS)와 `document`(Android)의 `message` 이벤트로 받는다. 받은 메시지는 zod로 검증하며 모르는 메시지·형식이 틀린 메시지는 버린다. 16,384자(`INBOUND_MESSAGE_MAX_LENGTH`)를 넘는 문자열은 파싱하지 않고 버린다(가장 긴 `auth.token`도 토큰 4096자 + 수백 자라 충분히 들어간다). 정의: `src/shared/bridge/messages.ts`. 버전은 올리지 않고 하위 호환으로만 넓힌다(`nav.open`·`scope`·`scope.select`는 2026-11-29 추가).

### 앱 → 웹

| type           | payload                                                                                                                            | 웹의 동작                                                                                                                                                                                                                 |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth.token`   | `{ token, gen, reason: 'initial'\|'rotated', locale: 'ko'\|'en', appVersion: 'x.y.z'\|null, appPlatform: 'IOS'\|'ANDROID'\|null }` | 토큰을 클로저에 보관, 대기 중 요청 재개. `gen`이 더 낮으면 무시하고, 세션이 끝난 뒤(`auth.cleared`·401)에는 같은 `gen`도 무시(더 높은 `gen`만 새 세션). `appVersion`·`appPlatform`은 둘 다 있거나 둘 다 `null`            |
| `auth.cleared` | `{}`                                                                                                                               | 토큰 폐기, 요청 취소, QueryClient `clear()`, 고른 범위·보관한 `nav.open` 지움, 빈 화면                                                                                                                                    |
| `nav.back`     | `{}` (`id` 권장)                                                                                                                   | 열린 시트 닫기 → 웹 히스토리 뒤로. 더 갈 곳이 없으면 같은 `id`로 `nav.state { canGoBack: false }` 응답                                                                                                                    |
| `tab.reselect` | `{}`                                                                                                                               | 탭 루트면 맨 위로 스크롤, 아니면 탭 루트로 되감기                                                                                                                                                                         |
| `prefs`        | `{ hideAmounts, fontScale?, colorScheme?: 'light'\|'dark'\|null, locale? }`                                                        | 금액 숨김, 루트 글꼴 배율(iOS·Android 모두. Android WebView `textZoom`은 100 고정), 테마, 언어. 앱은 `auth.token` 다음 항상 한 번(`colorScheme`은 실제 적용 값), 이후 바뀔 때마다 보낸다. `null`·생략이면 시스템을 따른다 |
| `nav.open`     | `{ path }` (512자 이하, RFC 3986 문자만)                                                                                           | 아래 "nav.open 규칙"으로 검증한 뒤 열린 시트를 닫고 연타 잠금을 풀고 연다. 거부하면 아무것도 하지 않고 응답·로그도 없다                                                                                                   |
| `scope`        | `{ path }` (`"all"` 또는 `"<단계>:<ID>"`, 128자 이하, `[A-Za-z0-9_\-:]`)                                                           | 고른 범위 store에 반영(다시 보내지 않음). 지금 값과 같거나 모르는 단계·ID면 무시. 받은 적 없으면 기본 `"all"`                                                                                                             |

#### nav.open 규칙 (`entities/menu/model/nav-path.ts`의 `resolveNavPath`, 첫 주소에도 같은 함수)

- 이 WebView의 탭 루트(첫 주소의 첫 조각: `/transactions`·`/settlement`·`/menu`) 아래만 받는다. 다른 탭 경로는 거부.
- 허용 모양은 메뉴 카탈로그(`MENU_CATALOG`)에서 자동으로 나온다: `/<tab>`, `/<tab>/<menuId>`, `/<tab>/<menuId>/<itemId>`. menuId는 그 탭의 화면 메뉴(설정·로그아웃 같은 동작 메뉴 제외), itemId는 `[A-Za-z0-9_-]{1,64}`. 메뉴를 카탈로그에 추가하면 바로 열 수 있다.
- 상세보다 한 단계 더 들어간 화면은 열 수 없다(웹 안에서만 이동): 거래 상세의 웹 영수증 `/transactions/history/<id>/receipt`(2026-12-07)는 상세의 [매출전표]로만 들어간다. 앱이 이 주소를 보내면 거부한다.
- 합쳐서 없어진 메뉴의 옛 id는 카탈로그 `aliases`로 지금 메뉴 id로 바꿔 연다: `/settlement/calendar`(정산 달력) → `/settlement/history`(정산 달력을 합친 정산 내역, 2026-12-06). 상세 `/settlement/calendar/<id>`도 `/settlement/history/<id>`로.
- 512자 이하, RFC 3986 문자만. `//`, `#`, `\`, 공백·제어 문자, 점 세그먼트, 인코딩 우회(`%2e`·`%2f`·`%5c`·`%25`·`%00`~`%1f`·`%7f`, 대소문자 무시)는 거부. 경로 부분에는 `%`·`.`를 받지 않는다.
- 쿼리는 `period=today|week|month`와 `status=<영문 소문자로 시작하는 영문 32자 이하>`만 이 순서로 남기고 나머지 키는 버린다(범위는 URL이 아니라 `scope`로만 온다). 같은 키가 여러 번이면 첫 값(`URLSearchParams.get`, `shared/lib/query`의 `takeQueryParams`), 통과한 값만 다시 조립한다. `status`는 모양만 보고, 그 목록의 상태 값인지는 목록 화면이 다시 걸러 모르는 값은 무시한다(예: `/transactions/cancel-requests?status=processing`). 매출 리포트는 `period=month`만 읽어 이번 달부터 열고(`/transactions/sales-report?period=month`, 앱 홈 "이번 달 매출"), 없거나 다른 값이면 이번 주부터 연다.
- 받으면: 열린 시트를 닫고 연타 잠금을 푼다 → 지금 경로와 같으면 replace, 아니면 탭 루트까지 되감은 뒤 push(어디서 열었든 뒤로가기 한 번이면 탭 루트). 라우터가 준비되기 전(토큰 대기 중)에 오면 마지막 하나만 보관했다가 실행한다.
- 경로는 console·`error.report`·쿼리 키 어디에도 남기지 않는다.

### 초기 표시값과 첫 경로 (URL, 메시지 아님)

앱은 WebView를 열 때 `?theme=light|dark&lang=ko|en`을 붙인다(예: `/web/transactions?theme=dark&lang=en`, 상세로 바로 열 때는 `/web/transactions/history?period=today&theme=dark&lang=en`). 웹은 라우터·React보다 먼저 이 값을 prefs에 넣고(`shared/model/initial-prefs.ts`, 허용 목록 밖 값은 무시) `history.replaceState`로 주소에서 `theme`·`lang`만 지운다. 첫 화면부터 테마·언어를 맞추기 위한 힌트일 뿐이고, 이후 `auth.token.locale`·`prefs`가 오면 그 값이 우선한다. 토큰은 URL로 받지 않는다. 브라우저 개발 시 `?lang=en`을 붙이면 mock 브리지도 그 언어로 `auth.token`을 보낸다.

그 다음 첫 경로를 `nav.open`과 같은 함수로 검증한다(`app/nav-open.ts`의 `adoptInitialPathFromUrl`). 통과하지 못하면 탭 루트로 replace, 상세 경로로 통과하면 히스토리 맨 아래에 탭 루트를 하나 넣어 뒤로가기가 탭 루트로 가게 한다(`nav.state.canGoBack = true`).

### 웹 → 앱 (토큰·개인정보를 싣지 않는다)

| type                  | payload                                                                                                                                                                                                                                | 언제                                                                                                                                                                                                                                                                                                   |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `bridge.ready`        | `{ webVersion }`                                                                                                                                                                                                                       | 시작 직후 1회                                                                                                                                                                                                                                                                                          |
| `auth.request`        | `{}`                                                                                                                                                                                                                                   | 시작 직후 1회(앱은 `auth.token`으로 답한다)                                                                                                                                                                                                                                                            |
| `auth.unauthorized`   | `{ code, gen }`                                                                                                                                                                                                                        | API 401(재시도 없음). `code`는 서버 값 그대로(`TOKEN_EXPIRED`·`SESSION_EXPIRED`·`SESSION_REPLACED`·`UNAUTHORIZED`). 같은 세대에 한 번                                                                                                                                                                  |
| `auth.signOutRequest` | `{}`                                                                                                                                                                                                                                   | 전체메뉴 로그아웃. 앱이 확인 → `POST /api/auth/logout` → `auth.cleared`                                                                                                                                                                                                                                |
| `session.activity`    | `{ at }` (epoch ms)                                                                                                                                                                                                                    | API 성공 후, 1분에 최대 1번(마지막 활동은 구간 끝에 한 번 더)                                                                                                                                                                                                                                          |
| `nav.state`           | `{ path, canGoBack }` (+`id`)                                                                                                                                                                                                          | 경로가 바뀔 때마다. Android는 pushState를 앱이 안정적으로 감지하지 못하므로 웹이 알린다                                                                                                                                                                                                                |
| `nav.openNative`      | `{ screen: 'settings' }`                                                                                                                                                                                                               | 전체메뉴 설정. 앱이 네이티브 설정 화면(비밀번호 변경, 알림 설정)을 연다. `screen`은 허용 목록이고 앱은 모르는 값을 무시한다                                                                                                                                                                            |
| `nav.openTab`         | `{ tab: 'transactions'\|'settlement'\|'menu', path }`                                                                                                                                                                                  | 다른 탭 화면 열기(예: 알림 → 거래·정산 상세). 웹이 대상 탭 기준 `resolveNavPath`로 검증해 다시 조립한 경로만 보내고, 통과 못 하면 보내지 않는다. 앱은 `tab` 허용 목록·`path`가 그 탭 아래인지(`nav.open`과 같은 검사) 보고 틀리면 조용히 버린 뒤 그 탭으로 바꿔 `nav.open`으로 넘긴다. 앱 구현 e01fb31 |
| `api.blocking`        | `{ code: 'MAINTENANCE'\|'UPDATE_REQUIRED', data?: { startedAt?, endsAt?, minAppVersion? } }`                                                                                                                                           | 503 `MAINTENANCE`(envelope 없는 503 포함), 403 `UPDATE_REQUIRED`. 웹은 그리지 않고 앱 차단 화면으로 넘긴다                                                                                                                                                                                             |
| `error.report`        | `{ code, webVersion, apiStatus?, apiCode? }`. `code`: `RENDER_ERROR`\|`UNHANDLED_ERROR`\|`UNHANDLED_REJECTION`\|`CHUNK_LOAD_ERROR`(배포 뒤 옛 화면 파일)\|`API_ERROR`(5xx·점검 제외, `INVALID_RESPONSE`. 이때만 `apiStatus`·`apiCode`) | 오류(같은 오류 10초 스로틀). 앱이 Sentry로 보낸다. 메시지·스택·URL·경로는 보내지 않는다. 새 `code`는 앱 계약(`z.enum`)도 같이 바꾼다                                                                                                                                                                   |
| `scope.select`        | `{ path }` (`scope`와 같은 형식)                                                                                                                                                                                                       | 화면에서 범위를 골랐을 때(`useSelectScope`, 값이 바뀐 때만). 앱은 메모리에 두고 열린 모든 탭(보낸 탭 포함)에 `scope`로 보낸다                                                                                                                                                                          |

## 메뉴와 기능 사용 여부

- 메뉴는 `entities/menu/model/catalog.ts`의 정적 정의(`MENU_CATALOG`)다. 항목마다 `id`(URL 조각), 제목 키, 아이콘, 여는 조건(`requires` 가맹점 기능, `permission` 계정 권한, `launch` 출시 스위치). 바꾸면 웹을 다시 배포한다.
- **출시 스위치**: 실제 자료를 줄 수 없는 기능은 서버 설정(`launchFeatures`, 두 기능 응답의 최상위)이 `true`일 때만 나온다. 값이 없거나 못 받으면 숨긴다. 판단은 `accessStatus`(`entities/merchant`) 한 곳이고 메뉴·메뉴 검색·버튼·가맹점 정보의 서비스 줄이 함께 따른다. 주소로 열면 "준비 중" 안내다. 가맹점이 기능을 꺼 둔 것(`requires`)은 지금처럼 숨기지 않고 배지로 보인다.
- **메뉴 목록은 데이터를 조회하지 않는다**: 정적 카탈로그 + 기능 상태만으로 그린다. 건수·"N곳에서 쓸 수 있어요"·가맹점 수 같은 데이터 문구를 메뉴에 두지 않는다.
- 기능 키: `smsRequest`, `kakaoRequest`, `keyinRequest`, `cashReceipt`, `cancelRequest`. 상태: `available | unavailable | suspended | notApplicable`. **판단은 서버가 하고 웹은 그리기만 한다**(서버 규칙: notApplicable → suspended → unavailable → available 순, 문자 유형 3·카카오톡 유형 4(sms_flg), 키인 1·2 제외(keyin_flg), 현금영수증 6, 취소 요청 3·4·6).
- **범위(scope)**: 화면은 계정 종류(userType)로 나뉘지 않고 범위 데이터 `{ levels, merchantCount, selectable, selected }`(`useMerchantScope`)와 기능 상태(`useAccountScopeData().data.features`, `useFeatureGate`)만 본다. 가맹점 1곳 계정은 "1곳인 범위"라 `selectable = false`. 여러 가맹점 상태 합치기는 `combineFeatureCounts` 한 곳(하나라도 사용 → 사용, 전부 notApplicable → notApplicable, 미사용 없이 정지만 → suspended, 그 밖 → unavailable). 메뉴 상태는 계정 전체 기준이다(범위는 목록 화면의 필터 시트에서 고른다). 고른 범위는 거래 탭 목록과 정산 탭 목록(정산내역·선지급 내역, 공용 틀 `widgets/scoped-list`)에 함께 적용되고, 가맹점 정보 목록은 범위와 상관없이 계정 전체에서 찾는다.
- 고른 범위(`useScopeSelection`/`useSelectScope`)는 메모리 store에만 둔다(저장소·URL·로그 금지). 탭끼리는 앱을 거쳐 맞춘다: 고르면 `scope.select`, 앱이 보낸 `scope`는 `applyScopeFromApp`으로 반영(같은 값 무시), `auth.cleared`면 지운다(`entities/merchant/model/scope-store.ts`). 받은 경로에는 이름이 없어 서버에서 찾는다: 가맹점은 `GET /api/merchants/{mid}`(볼 수 없는 가맹점이면 버림), 상위 단계는 `GET /api/merchants/scope-nodes` 앞 50개(50개를 넘는 단계인데 그 안에 없으면 ID를 이름으로 쓴다).
- 지금 API는 더미 `fetchAccountScope`다. 이전 계약(MID `GET /api/merchants/me/features`, 그룹 `GET /api/merchants/features/summary`, JWT `userType`으로 고르고 403이면 반대쪽 한 번: `fetchAccountFeatureSource`)에서는 계정 권한(`paymentRequestAllowed`·`prepayAllowed`)과 이름·가맹점 수·기능 상태·결제 유형을 실제 값으로 읽는다. 탐색 단계(`levels`)만 서버 계약이 정해질 때까지 더미다.
- 노출(계정 권한): 결제 요청(문자·카카오톡·키인 요청, 문자·카카오톡 발송 내역)은 `paymentRequestAllowed`, 선지급 내역은 `prepayAllowed`가 false면 메뉴에서 빼고 빈 묶음은 제목도 뺀다(카탈로그 `permission`). 주소로 열면 자료를 부르지 않고 누가 쓸 수 있는지 안내한다(`AccountNotAllowedNotice`). 두 값은 서버가 정하므로 서버 설정만 바꾸면 웹 배포 없이 다시 보인다. 값을 못 받으면 그 항목을 빼고 목록 아래에 "일부 메뉴를 불러오지 못했어요"와 [다시 시도]를 둔다.
- 노출(가맹점 기능 상태): **가맹점 설정으로 쓸 수 없는 메뉴는 숨기지 않는다**. 글자는 보통 색, 아이콘만 흐리게, 부제 줄에 배지("미사용" / "이용 정지" / 자물쇠 "이용 불가")와 이유(미사용 "영업담당자에게 문의하면 사용할 수 있어요", 이용 정지 "가맹점 이용이 정지됐어요"), 오른쪽 화살표. 누르면 이유 시트(제목 = 메뉴 이름, 배지 + 사실만 쓴 본문, X만 있고 하단 버튼 없음). 이용 불가 본문은 범위의 결제 유형으로 "단말기 가맹점은 쓸 수 없어요." 누를 수 있다(disabled 아님), 스크린리더 라벨 "제목, 배지, 이유". 순서는 카탈로그 그대로.
- 발송 내역(문자·카카오톡)은 요청 기능이 꺼져도(미사용·이용 정지·이용 불가) 목록과 상세를 연다(사용자 결정 2026-12-23: 이미 보낸 요청의 결제·취소를 확인해야 한다). 막는 것은 새로 보내기뿐이다.
- URL로 직접 연 화면은 `MenuItemGate`/`FeatureGate`가 같은 상태·문구로 막는다.
- 거래 탭 첫 화면은 이번 달 매출 카드(`GET /api/home/summary`) → 최근 거래 5건(최근 7일, 거래내역 화면의 처음 조건과 같은 조회) → 메뉴 두 묶음[조회(거래내역·거래 실패 내역·취소 요청 내역·현금영수증 내역·매출 리포트) / 결제 받기(문자·카카오톡 결제 요청, 카드번호로 결제, 문자·카카오톡 발송 내역)]이다. 넓은 창은 [최근 거래 | 메뉴] 두 칸. 매출 리포트(`/transactions/sales-report`: 주간·월간 합계와 전 기간 대비 증감, 시간대별·요일별 막대, 전 기간 누적 비교 선. 공용 차트 부품 `shared/ui/chart`, 만드는 법은 AGENTS.md "차트 메뉴"). 범위 표시줄은 두지 않는다. 금액 숨김이면 금액과 함께 비율·증감률(`Percent`)도 가리고 차트는 모두 같은 높이의 중립색으로 그린다(`ChartFormat.hidden`).
- 거래내역(`/transactions/history`)은 서버 API에 연결돼 있다(같은 출처 `apiJson`, `entities/transaction/api/transaction-api.ts`). 결제 한 건 = 한 줄, 상태는 지금 상태(완료 회색 글자 / 취소·부분 취소 배지), 줄 제목은 상품명 → 카드 "신한카드 *1234"(카드사 키 `cardIssuer`로 이름을 붙이고 `other`면 서버 이름) → 페이 이름(`easyPayProviderName`, 회사를 모르는 간편결제는 "간편결제") → 결제 유형 중 처음 있는 값이고(`transactionRowText`), 보조 줄은 시각 · 페이 이름 · 카드 · 단말기 번호(상품명이 없을 때) · 할부에서 제목에 쓴 값을 뺀 것이다. 상품명이 단말기 번호일 뿐인지는 서버가 등록된 번호와 비교해 판단한다. 줄 시각·날짜 묶음은 마지막 상태 시각(`transactedAt`). 부분 취소 줄은 남은 금액과 보조 줄 "결제 ○원 · 취소 ○원".
  - 목록 `GET /api/transactions?from&to&status&scopeLevel&scopeId&cardIssuer&minAmount&maxAmount&q&sort&cursor&size` → `{ items, nextCursor? }`(전체 건수 없음, 짧거나 빈 페이지에 커서가 있으면 이어 부른다). 상태는 여러 개를 쉼표로(`status=canceled,partiallyCanceled`), 날짜 기준은 서버 기본(결제·취소일)만 쓴다(`dateType` 안 보냄). 검색어 `q`는 앞뒤 공백을 뺀 2~50자만 보낸다(1자는 서버 400이라 보내지 않고 칸 아래 "2글자 이상 입력해 주세요"). 금액 조건은 처음 결제한 금액 기준이다. 카드 끝 4자리 검색은 서버가 지원하지 않는다.
  - 합계 카드 `GET /api/transactions/summary`(같은 조건, 정렬·커서·상태·금액 없음. 상태나 금액 조건을 걸면 부르지 않고 합계 카드 대신 안내 한 줄) → 이 기간 승인 − 취소(`netAmount`, 사건 기준) + "승인 N건 · 취소 N건".
  - 상세 `GET /api/transactions/{id}` → 결제·취소 내역(`events`), 주문번호·단말기 번호. 마스킹 구매자 정보는 받지 않는다(스키마에 없음). 400 `TRANSACTION_NOT_FOUND`는 "찾을 수 없어요", 503 `TRANSACTION_SEARCH_UNAVAILABLE`은 보통 불러오기 실패("불러오지 못했어요 ↻", 점검 화면으로 넘기지 않음).
  - 매출전표(영수증)는 `GET /api/transactions/{id}/receipt`다(공급가액·부가세·봉사료는 서버가 준 값만 쓰고 계산해 채우지 않는다). 메모는 아직 더미다. 취소 요청 내역, 알림의 결제 대상 id도 더미라 그 원거래 링크는 서버에서 "찾을 수 없어요"가 된다.
- 정산 탭 정산 내역(`/settlement/history`)은 정산 달력을 합친 화면이다(2026-12-06): [보류 안내 한 줄 → 지급보류 내역] → "◀ 12월 ▶" + 주간/월 달력(아래에 고른 날 한 줄 "12월 7일 · 정산 예정 2,940,000원") → [전체 | 정산 예정 | 정산 완료] 탭(스크롤해도 위 바 아래에 붙음, 글자는 꺾지 않고 모자라면 가로 스크롤) → 요약 라벨 "12월 · 최신순 ∨"(목록 공용 시트: 가맹점·기간 [월별 | 직접 설정]·정렬·금액. 상태는 탭이 고르므로 시트·요약 줄에 없다: `ListKind.statusInTabs`) → 합계 카드 → 날짜별 목록(월별 보기면 날짜 머리에 그날 입금 합계, 고른 탭 기준, 금액 조건을 걸면 뺌). 직접 설정 기간이면 달력을 내리고 그 기간 목록만 보인다. ▶는 이번 달과 "입금 예정이 있는 가장 늦은 날"(달력 응답 `scheduledUntil`, 서버 판단)이 든 달 중 늦은 쪽까지 열린다(월말에 다음 달 초 입금 예정을 볼 수 있게).
- **목록 조건이 사는 곳**: 목록 조건(기간 프리셋·직접 설정 기간 `period=custom&from=&to=`·상태(여러 개면 쉼표 `status=a,b`, 시트에서 여러 개 고르고 안 고르면 전체)·결제수단·금액(받는 목록만, `ListKind.amountRange`)·정렬)은 **URL 쿼리**에 둔다(상세에 갔다 뒤로 와도 그대로). 예외는 둘뿐이다: **정산 내역 월별 보기의 달**은 화면 메모리(`useRememberedMonth`, 주소에 없음), 가맹점 범위는 메모리 store(`scope`, URL 금지). 검색어도 화면 메모리다(개인정보일 수 있음).
- 지급보류 내역(`/settlement/payout-holds`)은 정산과 따로 있는 기록이라 상세가 없다. 안내 한 줄 + [지급보류 자세히 보기](시트) → 범위 → [지급보류 | 해제됨] → 금액 합계 → 보류한 날별 목록. 기간 조건을 두지 않는다(오래된 미해제 보류가 빠지지 않게). 금액이 음수면 다음 입금에서 빼는 금액이다. 상태 표시는 정산 탭 전체가 "평상 = 회색 글자, 주의(지급보류) = warning 배지" 하나다.
- 정산 API는 실제 서버(`/api/settlements/**`)다. 상태는 예정·정산 완료 둘뿐이고(입금일 기준) 실제 이체 결과가 없어 "입금 완료"라고 쓰지 않는다. 정산은 새벽에 전날 거래까지 만들어지므로 오늘 거래는 예정 금액에 없다(대표 카드의 "12월 22일 거래까지 반영했어요" = 달력 응답 `salesThrough`). `salesThrough`가 어제보다 이전이면 금액이 있어도 대표 카드는 "정산 준비 중이에요"이고 예정 합계(입금 리포트의 같은 카드도)와 달력의 오늘부터는 "-"다(앱 홈과 같은 규칙, `isSettlementPreparing`). 정산 내역도 같아서 예정이 든 합계·날짜 머리·예정 줄이 "-"이고 그 줄은 상세로 보내지 않는다. 목록 줄은 결제(매출 − 취소)와 수수료(부가세 포함)를 함께 보이고, 선지급·기타 차감은 있는 줄에만 더한다. 입금액은 계산하지 않고 `amount`를 쓴다.
- 선지급 내역(`/settlement/prepayments`)은 원본 자료가 아직 없어 "준비 중" 화면이다(사용자 결정 2026-12-23). 실제로 빠진 선지급 금액·이용료는 정산 상세에 있다.
- 거래 실패 내역(`GET /api/transactions/failed`)의 사유는 결제사 문구를 그대로 보인다(사유 묶음·사유 필터 없음). 조건은 거래내역과 같은 카드사·금액이고 합계도 같은 조건을 받는다. 결제 요청 발송 내역은 `GET /api/payment-requests`(+`/summary`, `/{id}`)다.
- 옛 메뉴 주소(`/settlement/calendar`, `/settlement/calendar/<id>`)를 브라우저 기록으로 다시 열면 `resolveNavPath`의 별칭으로 지금 주소에 replace한다(항목 id·쿼리 유지).
- 입금 리포트(`/settlement/deposit-report`)는 월별 입금 추이 차트다(2026-12-06): [범위] → [6개월 | 12개월](화면 상태) → 합계 카드(지난 N개월 합계·월 평균·지난달 증감) → 월별 입금 막대(가장 큰 달만 강조, 요약 문장 "지난 6개월 중 11월 입금이 가장 많았어요", 표 보기). 끝난 달(지난달까지)만 담는다. `GET /api/deposits/monthly`→ `{ months: [{ month, depositAmount, depositCount }] }`(합계·평균·증감은 웹이 계산).
- 부가세 신고 자료(`/settlement/vat-report`)는 사업자 단위라 여러 곳 계정은 가맹점(mid) 하나를 고르기 전까지 "가맹점을 골라 주세요" 안내와 고르기 알약(`ScopePicker`)만 보인다. 1곳 계정은 바로 보인다. `GET /api/reports/vat?merchantId&year&half`(셋 다 필수): 끝난 달까지만(`through`), 승인일 기준, 취소는 취소한 달에서 뺀다. 카드/간편결제/기타로 나누고 합계 = 공급가액 + 부가세 + 봉사료.
- 매출 리포트 맨 아래 가맹점 매출 순위(`GET /api/reports/merchant-ranking?period=today|month`, 상위 10곳)는 여러 가맹점을 볼 때만 둔다(한 곳 계정·가맹점 하나를 고르면 없음).
- 가맹점 정보 상세는 `GET /api/merchants/{mid}`(단말기 번호·업종·최대 할부·가린 사업자등록번호와 대표자)와 가맹점 검색(결제 서비스 상태)을 함께 부른다. 전화·이메일·주소는 받지 않는다.
- 전체메뉴: 가맹점(가맹점 정보, 정산 계좌·수수료) / 고객지원(알림, 공지사항, 무이자 할부, 자주 묻는 질문, 카카오톡 상담, 약관(서버 API가 생길 때까지 숨김, 카탈로그 `launch: false`)) / 계정(설정, 앱 정보, 로그아웃).
  - 알림(`/menu/notifications`): 앱 홈 종 아이콘이 `nav.open`(또는 전체메뉴 탭 첫 주소)으로 연다. 토스 알림 패턴: 큰 제목 "알림 ∨"을 누르면 팝오버로 분류(전체·결제·정산·공지·보안)를 고르고(화면 상태, URL에 두지 않음) 최신순 평평한 목록에 "결제 · 51분 전"(하루 지나면 "12월 4일", 한국 시간) + 제목 + 본문. 안 읽은 줄은 연빨강 면 + 점 + 스크린리더 "읽지 않음", 누르면 읽음 처리. 공지 알림은 이 탭의 공지 상세로, 결제 알림은 `/transactions/history/<id>`, 정산 알림은 `/settlement/history/<id>`로 `nav.openTab`(`entities/menu`의 `openInTab`)을 보내 앱이 그 탭에서 연다. 제목 줄 오른쪽 "모두 읽음"(고른 분류만, 안 읽은 게 없으면 숨김). 머리 오른쪽 톱니("알림 설정")는 `nav.openNative { screen: 'settings' }`로 앱 설정을 연다. 서버 계약(`GET /api/notifications?category=&cursor=&size=` → `{ items, nextCursor?, hasNext }`, `GET /api/notifications/unread-count`, `POST /api/notifications/{id}/read`, `POST /api/notifications/read-all { category?, upToId }`, 보관 90일, 400 `NOTIFICATION_NOT_FOUND`)에 맞춘 더미(`entities/notification`)를 쓴다. `createdAt`은 오프셋 없는 한국 시각이라 `shared/lib/format`의 `toDate`가 +09:00으로 읽는다.
  - 정산 계좌·수수료(`/menu/settlement-account`)는 보기 전용이고 변경은 고객센터 안내만 둔다. 가맹점마다 달라 가맹점 정보와 같은 틀(`pages/menu/ui/merchant-scoped-page.tsx`: 1곳이면 바로, 여러 곳이면 목록 → `/:mid`)을 쓴다. `GET /api/merchants/{mid}/settlement-info`가 은행 코드와 계좌 끝 4자리만 주고, 계좌·주기·수수료는 없을 수 있다(없으면 고객센터 안내).
  - 앱 정보(`/menu/app-info`): 웹 버전과 오픈소스 라이선스(`/menu/app-info/licenses`: 빌드 때 `rollup-plugin-license`가 번들에 실제로 들어간 패키지(+ `index.css`가 `@import`한 CSS 패키지)만 모아 `dist/open-source-licenses.json`으로 쓰고(이메일·주소는 지움, `vite-plugins/open-source-licenses.ts`) 화면이 같은 출처에서 받는다. 개발 서버는 마지막 `npm run build` 결과를, 없으면 빈 목록을 준다). 앱 버전·알림 설정은 앱 네이티브 설정에 있다.

## 바텀시트

- `shared/ui/sheet.tsx`는 shadcn new-york-v4 원본 그대로다(고치지 않는다). 모양은 사용처 헬퍼 `shared/ui/bottom-sheet.tsx` 한 곳에서 맞춘다: `BottomSheetContent`(side="bottom", 흰 바탕, 위 모서리 28, 최대 폭 640, 높이 88%), `BottomSheetHeader`(제목 + X 44px "닫기"), `SHEET_BODY_CLASS`(본문만 스크롤), `SHEET_FOOTER_CLASS`, `SHEET_TOGGLE_ITEM_CLASS`(ToggleGroup 알약, 선택 ink 채움).
- 그래버는 두지 않는다(웹은 드래그로 닫지 않음). 닫기는 X·바깥 탭·Esc·앱 뒤로가기. 주 동작이 없는 안내 시트에는 하단 버튼을 두지 않는다. 시트를 겹쳐 열지 않는다.
- 포커스 링은 중립 ink 2px + 오프셋 2px(`--ring`, `index.css`의 `:focus-visible` 규칙). 브랜드 빨강(action)은 주 버튼·링크에만 쓴다.
- 클라이언트 판단은 표시용이다. 실제 허용은 서버가 토큰으로 판단한다.

## 화면 이동 (배민 기술블로그 글과 Stackflow 검토)

참고로 받은 글(https://techblog.woowahan.com/27864/)은 실제로는 **WebView 탭 내비게이션이 아니라 로딩 성능** 글이다("critical-script": HTML 인라인 스크립트로 번들 실행 전에 API를 먼저 요청해 LCP를 약 30% 줄임, 8KB 상한 Vite 플러그인, 앱 브리지로 인셋·배경색을 일찍 설정). 탭 매핑·뒤로가기·재선택 내용은 없다. 여기서 가져온 것:

- **워터폴을 병렬로**: 브리지 구독과 `bridge.ready`/`auth.request`를 React 렌더 전에 보낸다. 라우터는 토큰을 기다리는 동안 해당 탭 chunk를 미리 받는다. 탭(page)별 lazy 분할로 거래 탭 WebView는 정산 코드를 받지 않는다. 라이브러리는 `react`/`vendor` chunk로 나눠 웹만 재배포해도 캐시를 재사용한다.
- **번들 전에 보이는 것**: 배경색·다크 모드는 JS 없이 CSS(`prefers-color-scheme`, `<meta name="color-scheme">`)로 맞춰 흰 화면 깜빡임을 없앤다. safe area(상태 표시줄·탭 바·홈 인디케이터)는 앱이 WebView 바깥에서 맡으므로 웹은 `viewport-fit=cover`·`env(safe-area-inset-*)`를 쓰지 않는다(쓰면 앱이 비운 자리를 한 번 더 비워 짧은 화면이 스크롤되고 iOS 하단 버튼이 뜬다).
- **적용하지 않은 것**: 인라인 critical-script. 토큰이 브리지로 늦게 오고(헤더 인증이라 먼저 요청할 수 없음) CSP가 인라인 스크립트를 막는다. 나중에 인증 없는 API가 생기면 해시 기반 CSP와 함께 검토한다.

화면 전환은 **Stackflow(@stackflow/react)를 쓰지 않고** React Router + CSS로 만들었다. Stackflow는 하이브리드 앱용 스택(스크롤 유지, 스와이프 뒤로가기, history-sync 플러그인)을 잘 지원하지만 URL 라우팅과 별개의 activity 모델을 들여와 두 개의 이동 모델을 맞춰야 한다. 이 앱은 탭마다 WebView가 따로 있고 깊이가 1~2단계이며, 스와이프·하드웨어 뒤로가기는 앱이 받아 `nav.back`으로 넘긴다. 그래서:

- 들어오는 화면만 220ms 미끄러진다(PUSH는 오른쪽, POP은 왼쪽, REPLACE·첫 화면은 없음). `prefers-reduced-motion`이면 0ms.
- `ScrollRestoration`이 화면별 스크롤을 되돌린다(스택처럼 느껴지게). 키는 `app/layouts/scroll-key.ts`의 `scrollKeyOf` = 세대 + 배치(넓은/좁은 창) + 화면 키: 접기·펼치기 전 배치에서 잰 위치는 되살리지 않고, `tab.reselect`로 되감은 루트는 세대를 올려 맨 위에서 보여 준다. 이동 없이 배치만 바뀌어 다른 화면이 되면(묶음 ↔ 좁은 창 상세) `RootLayout`이 맨 위로 둔다.
- **넓은 창 목록 → 상세(두 칸)**: 창 폭이 840px(Material 3 Expanded 840dp, 글꼴 배율과 무관, `matchMedia`) 이상이면 거래·정산 탭의 목록 메뉴(거래내역·실패·취소 요청·현금영수증·문자/카카오톡 발송 내역·정산내역)와 전체메뉴 탭을 왼쪽 목록 + 오른쪽 상세 칸으로 그린다(`shared/ui/list-detail.tsx`). 좁은 창은 예전과 같다.
  - 주소는 바뀌지 않는다: 목록 `/<tab>/<menuId>`, 상세 `/<tab>/<menuId>/<itemId>`(메뉴 라우트의 자식). 딥링크(`nav.open`·첫 주소)·`resolveNavPath`·`nav.state`·`nav.back`·`tab.reselect`는 그대로 동작한다.
  - 목록에서 처음 고르면 push, 상세가 열린 채 다른 항목을 고르면 replace(뒤로가기 = 상세 닫기 → 한 번 더 = 탭 루트). 목록 칸의 [뒤로]는 묶음 밖(탭 루트)으로 나간다. 상세 칸에는 [뒤로]가 없다.
  - 묶음 안 이동은 `history.state.usr.split = { key, depth }`(라우터가 만든 키, 경로 없음)로 표시한다. `RootLayout`은 화면 키(`screenKeyOf`)로 다시 그려 목록을 다시 마운트하지 않고(스크롤·필터·무한 목록 유지) 전체를 미끄러뜨리지 않는다. 상세 칸만 옅게 나타난다. `ScrollRestoration`도 같은 키를 쓴다.
  - 목록 조건(쿼리)은 상세 주소에 이어 붙고, 두 칸에서 조건을 바꾸면 상세를 닫고 목록 항목으로 되감은 뒤 바꾼다.
  - 접기·펼치기·회전은 주소를 그대로 두고 배치만 바꾼다(전환 효과 없음).
  - **전체메뉴 탭**도 같은 틀이다(Android 12L 설정 두 칸): 탭 루트 `/menu`의 메뉴 목록이 왼쪽, 메뉴 화면이 오른쪽. `/menu/...` 라우트는 모두 `/menu`의 자식이라 칸 안에서 더 들어가는 화면(공지 → 공지 상세, 가맹점 목록 → `/:mid`)도 오른쪽 칸 안에서 열리고 칸 안 [뒤로]·앱 뒤로가기로 한 칸씩 돌아간다.
    - 아무것도 고르지 않은 `/menu`는 카탈로그 첫 화면 항목(가맹점 정보)을 오른쪽에 보여 주고 그 행을 선택 표시한다. 주소는 `/menu` 그대로라 `nav.state`는 `canGoBack: false`다. 그 행을 다시 눌러도 히스토리를 쌓지 않는다.
    - 기본 상태에서 처음 고르면 push, 다른 항목으로 바꾸면 replace(칸 안에서 더 들어가 있었으면 항목 첫 화면까지 되감은 뒤). 그래서 뒤로가기는 칸 안 화면 → 기본 상태(`/menu`) → 앱 순서다.
    - 설정(`nav.openNative`)·로그아웃(`auth.signOutRequest`)·카카오톡 상담(외부 링크)은 목록에서 바로 실행되고 오른쪽 칸을 바꾸지 않는다.
- `history.state.idx`로 `canGoBack`을 계산해 경로가 바뀔 때마다 `nav.state`를 보낸다. `tab.reselect`는 `navigate(-idx)`로 히스토리를 쌓지 않고 루트로 되감고(루트는 맨 위), 이미 루트면 맨 위로 부드럽게 스크롤한다(동작 줄이기 설정이면 바로).

## 보안

- **CSP**: 운영 빌드의 `index.html`에 meta를 넣는다(`vite.config.ts`의 `cspPlugin`, 개발 서버에는 넣지 않음):
  `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'self'; require-trusted-types-for 'script'; trusted-types 'none'`
  - 인라인 스크립트·eval·`new Function` 없음. zod의 eval 시험(`allowsEval`)은 `shared/config/zod-jitless.ts`(`z.config({ jitless: true })`)로 끈다. 이 파일은 스키마를 만드는 어떤 청크보다 먼저 실행돼야 해서 vendor 청크에 넣는다.
  - `style-src`에 `'unsafe-inline'`이 없다. React `style` prop은 CSSOM이라 허용되고, `<style>` 요소·style 속성 문자열은 막힌다(MDN style-src). 그래서 shadcn 차트 `ChartStyle`(`<style>`)은 빈 설정으로 그리지 않고 계열 색은 `--chart-*` 토큰을 SVG에 바로 넣는다(`shared/ui/chart/chart-tone.ts`). 시트(Radix Dialog)의 스크롤 잠금은 원래 `<style>`을 넣지만, 속성만 다는 부품으로 바꿔(`shared/lib/remove-scroll-bar.ts`, `vite.config.ts` alias) 위반이 없다. 규칙은 `index.css`의 `body[data-scroll-locked]`가 맡는다.
  - Trusted Types(`require-trusted-types-for 'script'; trusted-types 'none'`): 문자열을 DOM XSS 싱크(innerHTML 등)에 넣으면 막힌다. 정책을 만들지 않는다. 운영 빌드를 헤드리스 Chrome으로 모든 화면 종류에서 돌려 위반 0건을 확인했다. 지원하지 않는 WebView는 이 지시어를 무시한다(깨지지 않음).
  - 서버 글자(공지 본문·FAQ·알림·약관)는 React 요소로만 그린다(표·목록·링크는 서버가 허용 태그만 남긴 트리 `shared/lib/rich-text` → `RichText`). `dangerouslySetInnerHTML`·`innerHTML`·`target="_blank"`·`window.open`을 쓰지 않고, 데이터로 만든 `href`는 환경 변수(카카오 채널, 접두 검사), 고정 `tel:`, 글 트리의 링크(`https`·`tel`만)뿐이다.
  - 외부 스크립트·폰트·분석·오류 리포팅 SDK는 없다.
- API는 같은 출처 `/api/**`뿐이다(API 주소 환경 변수 없음). CORS 설정이 필요 없다.
- **번들에 비밀 없음**: `VITE_*`는 번들에 그대로 들어간다(Vite 문서). 지금 `VITE_*`는 없고 `define`은 웹 버전뿐이다. 운영 빌드에는 dev mock(가짜 토큰)·개발 시나리오가 들어가지 않는다. 소스맵은 만들지 않는다(`build.sourcemap: false`).
- 고객센터 전화·운영 시간·카카오톡 상담 주소는 서버 값이다(`GET /api/customer-center`). 없는 값은 화면에서 숨긴다. 상담 주소는 `https://pf.kakao.com/`으로 시작할 때만 쓴다. 일반 링크(target 없음)라 앱 WebView가 이 호스트를 외부로 열어야 한다.
- **표시와 권한**: 메뉴 배지·막힌 화면 안내·범위 고르기는 서버가 준 범위·기능 상태(`fetchAccountScope`)로 **표시만** 바꾼다. 계정 종류(토큰 userType)로 화면을 나누지 않고, 권한은 서버가 요청마다 판단한다(`useFeatureGate` 주석).
- **운영 서빙**: API 서버와 같은 도메인의 `/web/` 아래에 `dist/`를 둔다(`dist/index.html` = `/web/`, 자산 = `/web/assets/*`, 정적 파일 = `/web/open-source-licenses.json`·`/web/favicon.svg`). 서빙하는 쪽이 다음을 맡는다:
  - **CSP 응답 헤더**(meta와 같은 값 + meta로는 무시되는 `frame-ancestors 'none'`, CSP3 §3.3). **배포 TODO**: 서빙 방식이 정해지면 반드시 넣는다(다른 사이트가 이 웹을 iframe으로 싸서 브리지를 흉내 내지 못하게):
    `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'self'; require-trusted-types-for 'script'; trusted-types 'none'; frame-ancestors 'none'`
  - `index.html`(SPA fallback으로 돌려주는 응답 포함): `Cache-Control: no-cache`. 저장은 하되 쓸 때마다 재검증해 새 배포의 새 자산 주소를 바로 받는다(MDN Cache-Control, RFC 9111 §5.2.2.4).
  - `/web/assets/*`(파일명에 내용 해시): `Cache-Control: public, max-age=31536000, immutable`(RFC 8246). 내용이 바뀌면 이름이 바뀌므로 다시 물을 필요가 없다. **해시 없는 파일에는 `immutable`을 걸지 않는다.**
  - `/web/open-source-licenses.json`(해시 없음, 배포마다 내용이 바뀜): `Cache-Control: no-cache`. 짧은 TTL(`max-age=300` 등)도 가능하지만 그동안 지난 배포 목록이 보이고, 파일이 작고(약 10KB, ETag 재검증은 304) 앱 정보 화면에서만 받으므로 `no-cache`로 한다. `/web/favicon.svg`도 같다
  - SPA fallback: `/web/**` 중 파일이 없는 경로는 `dist/index.html`을 돌려준다(`/web/transactions/history` 같은 딥링크). `/web/assets/**`와 `/api/**`에는 fallback을 걸지 않는다(없는 자산은 404: HTML을 JS로 받지 않게)
  - 권장: `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`
  - nginx 반영 할 일·확인 명령: `docs/nginx-todo.md`
  - 출시 전 받아야 할 자료·결정: `docs/launch-todo.md`

## 앱 쪽에서 구현할 것 (korpay-merchant-admin)

1. `shared/ui/web-screen`: `react-native-webview` 호스트 하나. `originWhitelist`/`onShouldStartLoadWithRequest`로 웹 출처만 허용, `onError`/`onHttpError`는 네이티브 오류 화면 + 재시도, 탭별 URL(`<origin>/web/transactions`, `/web/settlement`, `/web/menu`)에 초기 표시값 쿼리(13번)를 붙인다. 메시지 경로에는 `/web`을 붙이지 않는다.
2. `onMessage`: 문자열을 JSON 파싱 → 스키마 검증(위 웹 → 앱 표), 모르는 메시지 버림. 출처는 보장되지 않으므로 신뢰하지 않는다.
3. 토큰 전달: `bridge.ready`/`auth.request`를 받으면 `webViewRef.postMessage(JSON.stringify({ type: 'auth.token', version: 1, payload: { token, gen, reason, locale, appVersion, appPlatform } }))`. `appVersion`/`appPlatform`은 `APP_VERSION_HEADERS`와 같은 값(없으면 둘 다 `null`). 토큰이 바뀌면 `reason: 'rotated'`와 올린 `gen`으로 다시 보낸다. 로그아웃하면 모든 WebView에 `auth.cleared`. URL·`injectedJavaScript`로 토큰을 넣지 않는다.
4. 뒤로가기: Android 하드웨어 뒤로가기(와 iOS 필요 시)에서 `nav.back { id }`를 보내고, 같은 `id`의 `nav.state { canGoBack: false }`가 오면 네이티브 뒤로가기. 마지막 `nav.state.canGoBack`을 보관해 iOS 스와이프 허용 여부에 쓸 수 있다.
5. 탭 재선택: `NativeTabs`의 같은 탭 다시 누름 → `tab.reselect`.
6. `session.activity`: 앱의 유휴 타이머(15분)를 갱신.
7. `auth.unauthorized { code, gen }`: 현재 세대면 `notifyUnauthorized(code)`와 같은 로그아웃 처리. 이전 세대면 무시.
8. `auth.signOutRequest`: 기존 로그아웃 확인 대화상자 → `signOut()` → `auth.cleared`.
9. `api.blocking`: `routeBlockingError`와 같은 차단 화면 흐름(점검/필수 업데이트).
10. `prefs`: `bridge.ready`를 받으면 `auth.token` 다음에 **항상 한 번** 보낸다. `colorScheme`에는 실제 적용 중인 값(`useColorScheme()` 결과, `'light'|'dark'`)을 넣는다. 이후 금액 숨김·테마·언어·글꼴 배율이 바뀔 때마다 **열려 있는 모든 탭 WebView**에 다시 보낸다. 글꼴 배율은 두 플랫폼 모두 `fontScale`(Android `textZoom`은 100 고정: 글자만 키우면 rem·격자 기준이 그대로라 큰 글꼴에서도 2칸이 된다).
11. `error.report`: Sentry로 보낸다(`captureMessage('web <code>')`, tags `web_version`·`web_code`·`api_status`·`api_code`·`web_tab`, 기존 정리 규칙 통과).
12. `nav.openNative { screen }`: `settings`면 `router.push('/settings')`(비밀번호 변경, 알림 설정). 모르는 `screen`은 무시한다.
13. 초기 표시값: WebView URL에 `?theme=<light|dark>&lang=<ko|en>`을 붙인다(예: `<origin>/web/transactions?theme=dark&lang=en`). 언어는 앱 안 설정 → OS 언어 → `'ko'` 순, 테마는 OS(`useColorScheme`). `auth.token.locale`도 같은 값이어야 한다.
14. WebView `backgroundColor`를 canvas 색(라이트 `#F2F4F8`, 다크 `#0B0F19`)으로 정해 웹이 뜨기 전 흰 화면을 없앤다.
15. `nav.open { path }`(앱 홈 바로가기 등): `path`는 웹 메뉴 카탈로그에 있는 경로(WEB_PATHS)만, 해당 탭 WebView에만 보낸다. 쿼리는 `period=today|week|month`와 목록 상태 `status`(예: `status=processing`)만, 범위 ID(`merchant` 등)는 URL에 넣지 않는다. 시점: 그 탭 WebView가 없으면 메시지 대신 첫 주소로 연다(`<origin>/web` + `<path>` + 13번 쿼리, 예: `/web/transactions/history?period=today&theme=dark&lang=ko`). 웹이 준비 전이면 `bridge.ready` 뒤 `auth.token` → `prefs` → `scope` 다음에 보낸다. 준비됐으면 바로 보낸다. 웹이 거부해도 응답이 없으니 기다리지 않는다. 경로를 앱 로그에 남기지 않는다.
16. `scope.select { path }` / `scope { path }`: 받은 `path`를 같은 형식(`"all"` 또는 `"<단계>:<ID>"`, 128자 이하, `[A-Za-z0-9_\-:]`)으로 검증하고 틀리면 버린다. 메모리에만 두고 열린 모든 탭 WebView(보낸 탭 포함)에 `scope`로 보낸다. `bridge.ready` 때는 `auth.token` → `prefs` → `scope`(값이 있을 때만) 순. `auth.cleared`·로그아웃·재실행 때 지운다. URL·로그·기기 저장소에 넣지 않는다. 앱 홈은 늘 계정 전체(범위 미적용), 범위 이름표는 "전체 가맹점" / 상호.
17. `nav.openTab { tab, path }`(2026-12-06, 앱 구현 e01fb31): `tab`이 허용 목록(`transactions`·`settlement`·`menu`) 안이고 `path`가 그 탭 아래(`nav.open`과 같은 검사)일 때만 그 탭으로 바꾸고 그 탭 WebView에 `nav.open { path }`(WebView가 없으면 첫 주소)로 넘긴다. 틀린 메시지는 조용히 버린다. 경로는 로그에 남기지 않는다.
18. `tel:` 링크(고객센터 전화, 2026-12-06, 앱 구현 e01fb31): WebView `originWhitelist`에 `tel:*`를 두고 `Linking.openURL`로 OS 전화 앱을 연다. 웹은 서버가 준 고객센터 번호(`GET /api/customer-center`)만 `tel:`로 건다.
