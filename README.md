# korpay-merchant-web

가맹점 관리자 앱(`korpay-merchant-admin`, Expo)의 **거래 / 정산 / 전체메뉴** 하단 탭 안에서 `react-native-webview`로 열리는 React SPA.
로그인·OTP·하단 탭은 앱(네이티브)이 맡고, 이 웹은 데이터가 많은 화면(거래내역, 문자/카카오톡 거래 요청·발송 내역, 현금영수증, 정산 …)을 맡는다.
앱 배포 없이 웹만 다시 배포해 고칠 수 있게 하는 것이 목적이다.

## 스택

| 영역      | 선택                                                                       | 버전              |
| --------- | -------------------------------------------------------------------------- | ----------------- |
| 빌드      | Vite (Rolldown)                                                            | 8.4               |
| UI        | React                                                                      | 19.3              |
| 언어      | TypeScript strict                                                          | 6.0 (아래 참고)   |
| 라우터    | React Router (data router, `createBrowserRouter`)                          | 8.5               |
| 서버 상태 | TanStack Query                                                             | 5.108             |
| UI 상태   | zustand                                                                    | 5.1               |
| 검증      | zod                                                                        | 4.6               |
| 스타일    | Tailwind CSS v4 (`@tailwindcss/vite`) + shadcn/ui (radix-nova, `radix-ui`) | 4.3 / shadcn 4.23 |
| 린트/포맷 | ESLint 10 flat config + typescript-eslint (type-aware) + Prettier 3        |                   |

- **TypeScript 6.0을 쓰는 이유**: `create-vite`는 이제 TS 7(네이티브 컴파일러)을 기본으로 깔지만, typescript-eslint 8.74의 지원 범위가 `typescript <6.1`이라 type-aware 린트를 쓰려면 6.0이 최신이다. typescript-eslint가 TS 7을 지원하면 올린다.
- **React Router를 고른 이유**: TanStack Router는 타입 안전한 검색 파라미터가 강점이지만, 이 앱은 탭 루트 3개 + 메뉴 상세 정도의 얕은 경로이고 화면 상태는 앱이 아닌 서버가 정한다. 참고 프로젝트(onebite-log)와 같은 라우터라 팀이 바로 읽을 수 있고, `history.state.idx`·`ScrollRestoration`·`useNavigationType`으로 WebView 뒤로가기/스크롤 복원을 추가 라이브러리 없이 만들 수 있다. 라우트는 코드 기반(`src/app/router.tsx`)이며 탭(feature)별로 lazy 분할한다.
- **i18n은 작은 타입 사전**(`shared/i18n`): 언어는 앱이 정해 보내고(ko 기본, en), 복수형은 아직 없다. 보간은 `t(key, { name })`(자리 이름을 `en.ts` 문자열에서 타입으로 뽑아 값이 빠지면 컴파일 에러), 요소를 끼울 때는 `<Message>`. i18next를 넣으면 번들이 수십 KB 늘어난다. `en.ts`가 기준이고 `ko.ts`는 `Messages` 타입이라 키가 빠지면 컴파일 에러. 필요해지면 `useT()` 시그니처를 유지한 채 i18next로 바꾼다.

## 명령어

```bash
npm install
npm run dev         # http://localhost:5173, /api → http://localhost:8080 프록시
npm run typecheck
npm run lint
npm run build       # dist/
npm run preview     # http://localhost:4173 (운영 빌드 확인, 같은 /api 프록시)
npm run format
```

WebView에서 여는 주소(개발): iOS 시뮬레이터 `http://localhost:5173`, Android 에뮬레이터 `http://10.0.2.2:5173`, 실기기 `http://<Mac IP>:5173` (dev 서버는 `host: true`). 포트 8080(서버), 8081(Expo Metro)은 쓰지 않는다.

일반 브라우저로 dev 서버를 열면 **개발 전용 mock 브리지**가 서명 없는 가짜 토큰(appVersion `1.0.0`, platform `IOS`)을 돌려줘 화면이 그려진다. 운영 빌드에는 mock이 들어가지 않으며, 앱 밖에서 열면 "앱에서 열어주세요" 화면만 보인다.

### 개발용 계정 시나리오 (`?devScenario=`)

가맹점 기능 상태(메뉴 숨김·흐림, 거래 탭 첫 화면)를 결제 유형별로 보려면 개발 서버 주소에 `?devScenario=<이름>`을 붙인다. 예: `http://localhost:5173/transactions?devScenario=terminal`.

| 이름           | 계정 | 구성                                         | 거래 탭에 보이는 메뉴                                                    |
| -------------- | ---- | -------------------------------------------- | ------------------------------------------------------------------------ |
| `terminal`     | MID  | 단말기(payment_type 1)                       | 거래 실패 내역만(거래 요청·현금영수증 묶음 숨김)                         |
| `kiosk`        | MID  | 키오스크(2)                                  | `terminal`과 같음                                                        |
| `keyin`        | MID  | 키인(3), 문자·키인 사용                      | 취소 요청, 문자 요청·내역, 카드번호 결제                                 |
| `online`       | MID  | 온라인 인증결제(4), 카카오톡 사용, 키인 꺼짐 | 취소 요청, 카카오톡 요청·내역, 카드번호 결제(미사용)                     |
| `simple`       | MID  | 간편결제(6), 키인 꺼짐                       | 취소 요청, 카드번호 결제(미사용), 현금영수증                             |
| `suspended`    | MID  | 키인(3), 가맹점 정지                         | 취소 요청·문자·카드번호 결제 모두 "정지"                                 |
| `group` (기본) | GID  | 5곳: 1·3·4·6 유형 섞음, 1곳 정지             | 범위 표시줄 "전체 가맹점 · 5곳", "N곳에서 쓸 수 있어요", 카카오톡 미사용 |

- 시작할 때 한 번 읽고 주소에서 지운다(`shared/config/dev-scenario.ts`, `initial-prefs.ts`와 같은 방식). 저장소에 남기지 않으므로 새로고침하면 기본값(`group`)으로 돌아간다. 다시 보려면 쿼리를 다시 붙인다.
- 시나리오는 가맹점 더미(`entities/merchant/api/merchant-dummy.ts`, 서버 규칙 재현)와 거래 더미의 가맹점 구성, mock 브리지 가짜 토큰의 `userType` 클레임(단일 1, 그룹 2)을 함께 바꾼다.
- **개발 서버에서만** 동작한다. 운영 빌드에서는 이 코드가 빠지고 쿼리를 무시한다(더미는 늘 `group`).
- 앱 안(실제 토큰)에서는 가맹점 기능 상태를 실제 서버 API로 부른다(`entities/merchant/api/transport.ts`). 시나리오는 mock 브리지·앱 밖에서만 쓰인다.

## 구조

FSD(Feature-Sliced Design)의 레이어 개념만 가져온 **가벼운 feature-first** 구조다. FSD 6레이어(app/pages/widgets/features/entities/shared)는 지금 규모(탭 3개, 메뉴 목록 + 상세)에는 과하다. `pages`와 `widgets`는 두지 않고 화면은 feature 안의 `pages/`에 둔다. 앱 저장소(`app → core → features → shared`)와 같은 방향 규칙을 쓴다.

```
src/
  main.tsx                  # bootstrap() 후 렌더
  index.css                 # Tailwind v4 + 디자인 토큰(CSS 변수) + 다크 모드
  app/                      # 조립: 진입, 브리지 구독, QueryClient, 라우터, 루트 레이아웃
    bootstrap.ts            #   앱 메시지 → 토큰/설정/캐시, 브리지 시작
    query-client.ts
    router.tsx              #   /transactions, /settlement, /menu (+ /:menuId), feature별 lazy
    layouts/root-layout.tsx #   화면 전환, ScrollRestoration, 미사용 시트 호스트
    layouts/use-bridge-navigation.ts  # nav.state / nav.back / tab.reselect
  features/                 # 탭 단위 화면
    transactions/pages/     #   거래 탭 루트, 상세(placeholder)
    settlement/pages/
    menu/pages/             #   전체메뉴(설정 → nav.openNative, 로그아웃 → auth.signOutRequest)
  entities/                 # 여러 탭이 쓰는 도메인
    menu/                   #   MENU_CATALOG(정적 메뉴 정의), 사용 여부 정렬, 미사용 시트, 메뉴 행/목록
    merchant/               #   가맹점 기능 상태(available | unavailable | suspended | notApplicable), 계정 단위 판단, 범위 표시줄
  shared/                   # 도메인 무관
    bridge/                 #   앱 ↔ 웹 메시지(zod), 전송, dev mock, useAppMessage
    auth/                   #   토큰 클로저 + 인증 상태 store
    api/                    #   fetch 래퍼, ApiError, session.activity 스로틀
    i18n/ ui/ lib/ model/ config/
```

- 레이어는 아래로만 import한다: `app → features → entities → shared`. entity·feature는 `index.ts`(공개 API)로만 import한다. ESLint `no-restricted-imports`가 강제한다.
- 데이터 패턴(onebite-log): `api/*.ts`(React 없음) → `queries/query-keys.ts`(객체) + `queries/use-<name>-data.ts` → `mutations/use-<verb>-<noun>.ts`(`UseMutationCallback`). 화면 동작(토스트·이동)은 UI가 콜백으로 넘기고 훅은 캐시만 다룬다.

## 앱 ↔ 웹 브리지 (version 1)

형태: `{ type, version: 1, id?, payload }` (JSON 문자열). 웹은 `window.ReactNativeWebView.postMessage`로 보내고, `window`(iOS)와 `document`(Android)의 `message` 이벤트로 받는다. 받은 메시지는 zod로 검증하며 모르는 메시지는 버린다. 정의: `src/shared/bridge/messages.ts`.

### 앱 → 웹

| type           | payload                                                                                                                            | 웹의 동작                                                                                                                                                                                                     |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth.token`   | `{ token, gen, reason: 'initial'\|'rotated', locale: 'ko'\|'en', appVersion: 'x.y.z'\|null, appPlatform: 'IOS'\|'ANDROID'\|null }` | 토큰을 클로저에 보관, 대기 중 요청 재개. `gen`이 더 낮으면 무시. `appVersion`·`appPlatform`은 둘 다 있거나 둘 다 `null`                                                                                       |
| `auth.cleared` | `{}`                                                                                                                               | 토큰 폐기, 요청 취소, QueryClient `clear()`, 빈 화면                                                                                                                                                          |
| `nav.back`     | `{}` (`id` 권장)                                                                                                                   | 열린 시트 닫기 → 웹 히스토리 뒤로. 더 갈 곳이 없으면 같은 `id`로 `nav.state { canGoBack: false }` 응답                                                                                                        |
| `tab.reselect` | `{}`                                                                                                                               | 탭 루트면 맨 위로 스크롤, 아니면 탭 루트로 되감기                                                                                                                                                             |
| `prefs`        | `{ hideAmounts, fontScale?, colorScheme?: 'light'\|'dark'\|null, locale? }`                                                        | 금액 숨김, 루트 글꼴 배율(iOS만 보낼 것, Android는 WebView `textZoom`), 테마, 언어. 앱은 `auth.token` 다음 항상 한 번(`colorScheme`은 실제 적용 값), 이후 바뀔 때마다 보낸다. `null`·생략이면 시스템을 따른다 |

### 초기 표시값 (URL 쿼리, 메시지 아님)

앱은 WebView를 열 때 `?theme=light|dark&lang=ko|en`을 붙인다(예: `/transactions?theme=dark&lang=en`). 웹은 라우터·React보다 먼저 이 값을 prefs에 넣고(`shared/model/initial-prefs.ts`, 허용 목록 밖 값은 무시) `history.replaceState`로 주소에서 `theme`·`lang`만 지운다(경로·다른 쿼리·hash 유지). 첫 화면부터 테마·언어를 맞추기 위한 힌트일 뿐이고, 이후 `auth.token.locale`·`prefs`가 오면 그 값이 우선한다. 토큰은 URL로 받지 않는다. 브라우저 개발 시 `?lang=en`을 붙이면 mock 브리지도 그 언어로 `auth.token`을 보낸다.

### 웹 → 앱 (토큰·개인정보를 싣지 않는다)

| type                  | payload                                                                                      | 언제                                                                                                                        |
| --------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `bridge.ready`        | `{ webVersion }`                                                                             | 시작 직후 1회                                                                                                               |
| `auth.request`        | `{}`                                                                                         | 시작 직후 1회(앱은 `auth.token`으로 답한다)                                                                                 |
| `auth.unauthorized`   | `{ code, gen }`                                                                              | API 401(재시도 없음). `code`는 앱과 같은 `ErrorCode`(`UNAUTHORIZED`는 `TOKEN_EXPIRED`로 매핑). 같은 세대에 한 번            |
| `auth.signOutRequest` | `{}`                                                                                         | 전체메뉴 로그아웃. 앱이 확인 → `POST /api/auth/logout` → `auth.cleared`                                                     |
| `session.activity`    | `{ at }` (epoch ms)                                                                          | API 성공 후, 1분에 최대 1번(마지막 활동은 구간 끝에 한 번 더)                                                               |
| `nav.state`           | `{ path, canGoBack }` (+`id`)                                                                | 경로가 바뀔 때마다. Android는 pushState를 앱이 안정적으로 감지하지 못하므로 웹이 알린다                                     |
| `nav.openNative`      | `{ screen: 'settings' }`                                                                     | 전체메뉴 설정. 앱이 네이티브 설정 화면(비밀번호 변경, 알림 설정)을 연다. `screen`은 허용 목록이고 앱은 모르는 값을 무시한다 |
| `api.blocking`        | `{ code: 'MAINTENANCE'\|'UPDATE_REQUIRED', data?: { startedAt?, endsAt?, minAppVersion? } }` | 503 `MAINTENANCE`(envelope 없는 503 포함), 403 `UPDATE_REQUIRED`. 웹은 그리지 않고 앱 차단 화면으로 넘긴다                  |
| `error.report`        | `{ code: 'RENDER_ERROR'\|'UNHANDLED_ERROR'\|'UNHANDLED_REJECTION' }`                         | 오류(코드별 10초 스로틀). 메시지·스택·URL은 보내지 않는다                                                                   |

## 인증과 API

- 토큰은 `shared/auth/session.ts`의 **모듈 클로저 변수에만** 있다. localStorage/sessionStorage/IndexedDB/쿠키/window/URL/zustand/로그에 두지 않는다(ESLint가 저장소 접근을 막는다). `getToken()`은 `auth.token`이 올 때까지 기다리는 promise다.
- `apiJson(path, schema, { signal })`(`shared/api/client.ts`): 기준 주소(`VITE_API_BASE_URL`, 기본 같은 출처) + `/api/...`, 헤더 `Authorization: Bearer`, `Accept-Language`, `X-App-Version`/`X-App-Platform`(앱이 준 값, 없으면 둘 다 생략), 10초 타임아웃(본문 포함), `credentials: 'omit'`.
- 성공(200)은 envelope 없는 DTO를 zod로 검증(200 외 2xx·불일치는 `INVALID_RESPONSE`). 실패는 `{ code, message, data? }` → `ApiError`(`message`는 화면에 쓰지 않는다).
- 401: 재시도 없이 세션 종료(요청 취소, 캐시 비움, 빈 화면) + `auth.unauthorized`. 403 `FORBIDDEN`: 화면 오류(`ErrorState`), 로그아웃 없음. 503 `SESSION_STORE_UNAVAILABLE`: 토큰 유지, 재시도.
- TanStack Query: persist 없음, 4xx(429 제외)·점검·`INVALID_RESPONSE`는 재시도 안 함, 그 외 최대 2번. `refetchOnWindowFocus: false`. `staleTime`은 쿼리마다 정한다.

## 메뉴와 기능 사용 여부

- 메뉴는 `entities/menu/model/catalog.ts`의 정적 정의(`MENU_CATALOG`)다. 항목마다 `id`(URL 조각), 제목 키, 아이콘, 따르는 기능(`requires`), 대시보드 표시(`placement: 'dashboard'`: 목록에서 빼고 탭 첫 화면 카드가 대신 그림, 경로는 그대로). 바꾸면 웹을 다시 배포한다.
- 기능 키: `smsRequest`, `kakaoRequest`, `keyinRequest`, `cashReceipt`, `cancelRequest`. 상태: `available | unavailable | suspended | notApplicable`. **판단은 서버가 하고 웹은 그리기만 한다**(서버 규칙: notApplicable → suspended → unavailable → available 순, 문자 유형 3·카카오톡 유형 4(sms_flg), 키인 1·2 제외(keyin_flg), 현금영수증 6, 취소 요청 3·4·6).
- API: MID 계정 `GET /api/merchants/me/features`(가맹점 하나의 상태), 그룹 계정 `GET /api/merchants/features/summary`(기능별 상태별 가맹점 수). 어느 쪽을 부를지는 `fetchAccountFeatureSource` 한 곳에서 정한다. **사용자 유형은 액세스 토큰(JWT)의 `userType` 클레임에서 읽는다**(`shared/auth/user-type.ts`, 서명 미검증, 화면 분기용일 뿐 권한은 서버가 판단). 1이면 me/features, 다른 값이면 summary, 클레임이 없으면 me/features부터. 고른 쪽이 403 `FORBIDDEN`이면 반대쪽으로 한 번만 넘어간다(정상 분기, 오류 보고 없음).
- 계정 단위 상태는 `resolveAccountFeature` 한 곳: 단일 가맹점은 서버 값 그대로, 그룹은 available ≥ 1이면 available(+ "N곳에서 쓸 수 있어요"), 전부 notApplicable이면 notApplicable, 미사용 없이 정지만 있으면 suspended, 그 밖은 unavailable.
- 노출: **notApplicable은 숨긴다**(요청 메뉴에 딸린 발송 내역도 같은 `requires`라 함께 숨고, 묶음이 비면 묶음 제목도 숨긴다). **unavailable·suspended는 흐리게** + 배지("미사용"/"정지") + 안내 시트(영업담당자 문의, 신청 버튼 없이 닫기 하나). 누를 수 있다(disabled 아님), 스크린리더 라벨 "제목, 미사용". 순서는 카탈로그 그대로. 기능과 무관한 조회(거래내역·실패 내역·정산)는 늘 보인다.
- URL로 직접 연 화면은 `MenuItemGate`/`FeatureGate`가 같은 상태로 막는다. notApplicable이면 "이 가맹점에서는 쓰지 않는 메뉴예요".
- 거래 탭 첫 화면은 대시보드형이다: (그룹 계정) 범위 표시줄 "전체 가맹점 · N곳" → 오늘 거래(순매출·승인/취소 건수·어제 대비, 누르면 거래내역 오늘) → 최근 거래 5건 + [전체 거래내역 보기] → 메뉴 묶음.
- 클라이언트 판단은 표시용이다. 실제 허용은 서버가 토큰으로 판단한다.

## 화면 이동 (배민 기술블로그 글과 Stackflow 검토)

참고로 받은 글(https://techblog.woowahan.com/27864/)은 실제로는 **WebView 탭 내비게이션이 아니라 로딩 성능** 글이다("critical-script": HTML 인라인 스크립트로 번들 실행 전에 API를 먼저 요청해 LCP를 약 30% 줄임, 8KB 상한 Vite 플러그인, 앱 브리지로 인셋·배경색을 일찍 설정). 탭 매핑·뒤로가기·재선택 내용은 없다. 여기서 가져온 것:

- **워터폴을 병렬로**: 브리지 구독과 `bridge.ready`/`auth.request`를 React 렌더 전에 보낸다. 라우터는 토큰을 기다리는 동안 해당 탭 chunk를 미리 받는다. 탭(feature)별 lazy 분할로 거래 탭 WebView는 정산 코드를 받지 않는다. 라이브러리는 `react`/`vendor` chunk로 나눠 웹만 재배포해도 캐시를 재사용한다.
- **번들 전에 보이는 것**: 배경색·다크 모드는 JS 없이 CSS(`prefers-color-scheme`, `<meta name="color-scheme">`)로 맞추고, 인셋은 `env(safe-area-inset-*)`로 처리해 흰 화면 깜빡임을 없앤다.
- **적용하지 않은 것**: 인라인 critical-script. 토큰이 브리지로 늦게 오고(헤더 인증이라 먼저 요청할 수 없음) CSP가 인라인 스크립트를 막는다. 나중에 인증 없는 API가 생기면 해시 기반 CSP와 함께 검토한다.

화면 전환은 **Stackflow(@stackflow/react)를 쓰지 않고** React Router + CSS로 만들었다. Stackflow는 하이브리드 앱용 스택(스크롤 유지, 스와이프 뒤로가기, history-sync 플러그인)을 잘 지원하지만 URL 라우팅과 별개의 activity 모델을 들여와 두 개의 이동 모델을 맞춰야 한다. 이 앱은 탭마다 WebView가 따로 있고 깊이가 1~2단계이며, 스와이프·하드웨어 뒤로가기는 앱이 받아 `nav.back`으로 넘긴다. 그래서:

- 들어오는 화면만 220ms 미끄러진다(PUSH는 오른쪽, POP은 왼쪽, REPLACE·첫 화면은 없음). `prefers-reduced-motion`이면 0ms.
- `ScrollRestoration`이 화면별 스크롤을 되돌린다(스택처럼 느껴지게).
- `history.state.idx`로 `canGoBack`을 계산해 경로가 바뀔 때마다 `nav.state`를 보낸다. `tab.reselect`는 `navigate(-idx)`로 히스토리를 쌓지 않고 루트로 되감는다.

## 보안

- 운영 빌드의 `index.html`에 CSP meta를 넣는다(`vite.config.ts`의 `cspPlugin`): `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' [API 출처]; object-src 'none'; base-uri 'self'; form-action 'self'`. `style-src`의 `'unsafe-inline'`은 Radix Dialog 스크롤 잠금이 `<style>`을 넣기 때문이다(스크립트 인라인은 허용하지 않음). 외부 스크립트·폰트·분석·오류 리포팅 SDK는 없다.
- `VITE_API_BASE_URL`을 다른 주소로 바꾸면 그 출처가 `connect-src`에 자동으로 더해진다. 이때 서버에 CORS(Authorization 헤더 preflight) 설정이 필요하다.
- **운영 서빙 방식은 미정**이다(서버가 `dist/`를 직접 서빙하거나 별도 주소). 어느 쪽이든 **서빙하는 쪽**이 다음 헤더를 붙인다:
  - CSP 응답 헤더(meta와 같은 값 + meta로는 안 되는 `frame-ancestors 'none'`)
  - `index.html`: `Cache-Control: no-cache` (매번 재검증해 새 배포를 바로 받는다)
  - `/assets/*`(파일명에 해시): `Cache-Control: public, max-age=31536000, immutable`
  - SPA fallback: 모르는 경로는 `index.html`을 돌려준다(`/transactions/history` 같은 딥링크)
  - 권장: `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`
- 소스맵은 운영 빌드에 넣지 않는다.

## 앱 쪽에서 구현할 것 (korpay-merchant-admin)

1. `shared/ui/web-screen`: `react-native-webview` 호스트 하나. `originWhitelist`/`onShouldStartLoadWithRequest`로 웹 출처만 허용, `onError`/`onHttpError`는 네이티브 오류 화면 + 재시도, 탭별 URL(`/transactions`, `/settlement`, `/menu`)에 초기 표시값 쿼리(13번)를 붙인다.
2. `onMessage`: 문자열을 JSON 파싱 → 스키마 검증(위 웹 → 앱 표), 모르는 메시지 버림. 출처는 보장되지 않으므로 신뢰하지 않는다.
3. 토큰 전달: `bridge.ready`/`auth.request`를 받으면 `webViewRef.postMessage(JSON.stringify({ type: 'auth.token', version: 1, payload: { token, gen, reason, locale, appVersion, appPlatform } }))`. `appVersion`/`appPlatform`은 `APP_VERSION_HEADERS`와 같은 값(없으면 둘 다 `null`). 토큰이 바뀌면 `reason: 'rotated'`와 올린 `gen`으로 다시 보낸다. 로그아웃하면 모든 WebView에 `auth.cleared`. URL·`injectedJavaScript`로 토큰을 넣지 않는다.
4. 뒤로가기: Android 하드웨어 뒤로가기(와 iOS 필요 시)에서 `nav.back { id }`를 보내고, 같은 `id`의 `nav.state { canGoBack: false }`가 오면 네이티브 뒤로가기. 마지막 `nav.state.canGoBack`을 보관해 iOS 스와이프 허용 여부에 쓸 수 있다.
5. 탭 재선택: `NativeTabs`의 같은 탭 다시 누름 → `tab.reselect`.
6. `session.activity`: 앱의 유휴 타이머(15분)를 갱신.
7. `auth.unauthorized { code, gen }`: 현재 세대면 `notifyUnauthorized(code)`와 같은 로그아웃 처리. 이전 세대면 무시.
8. `auth.signOutRequest`: 기존 로그아웃 확인 대화상자 → `signOut()` → `auth.cleared`.
9. `api.blocking`: `routeBlockingError`와 같은 차단 화면 흐름(점검/필수 업데이트).
10. `prefs`: `bridge.ready`를 받으면 `auth.token` 다음에 **항상 한 번** 보낸다. `colorScheme`에는 실제 적용 중인 값(`useColorScheme()` 결과, `'light'|'dark'`)을 넣는다. 이후 금액 숨김·테마·언어·글꼴 배율이 바뀔 때마다 **열려 있는 모든 탭 WebView**에 다시 보낸다. 글꼴 배율은 iOS만 `fontScale`, Android는 `textZoom`.
11. `error.report`: 앱의 오류 로그로 남긴다(코드만).
12. `nav.openNative { screen }`: `settings`면 `router.push('/settings')`(비밀번호 변경, 알림 설정). 모르는 `screen`은 무시한다.
13. 초기 표시값: WebView URL에 `?theme=<light|dark>&lang=<ko|en>`을 붙인다(예: `/transactions?theme=dark&lang=en`). 언어는 앱 안 설정 → OS 언어 → `'ko'` 순, 테마는 OS(`useColorScheme`). `auth.token.locale`도 같은 값이어야 한다.
14. WebView `backgroundColor`를 canvas 색(라이트 `#F2F4F8`, 다크 `#0B0F19`)으로 정해 웹이 뜨기 전 흰 화면을 없앤다.
