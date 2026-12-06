# korpay-merchant-web

가맹점 관리자 앱(`korpay-merchant-admin`, Expo)의 **거래 / 정산 / 전체메뉴 탭 안에서 WebView로 열리는** React SPA.
탭마다 WebView 하나가 자기 탭 루트(`/transactions`, `/settlement`, `/menu`)를 열고, 상세 화면은 웹 라우트로 이동한다.
상세 설명은 `README.md`.

## 명령어

```bash
npm run dev        # http://localhost:5173 (host 열림: 에뮬레이터 10.0.2.2, 실기기 <Mac IP>)
npm run typecheck  # tsc -b
npm run lint       # eslint (type-aware)
npm run build      # tsc -b && vite build
npm run format     # prettier
```

작업 완료 전에 **typecheck + lint + build**를 실행한다.

## 구조 (app → features → entities → shared, 아래로만 import)

- `app/`: 진입, 부트스트랩(브리지 구독), QueryClient, 라우터, 루트 레이아웃(화면 전환, 앱 뒤로가기/탭 재선택)
- `features/<탭>/pages`: 탭 루트·상세 화면. 다른 레이어는 feature의 `index.ts`만 쓴다(라우터의 lazy import).
- `entities/`: 여러 탭이 같이 쓰는 도메인. `menu`(정적 메뉴 정의 `MENU_CATALOG`, 막힌 메뉴 이유 시트, 기능 게이트), `merchant`(범위 데이터·기능 상태, 고른 범위 store, 가맹점 목록 API), `scoped-list`(범위로 거르는 목록 틀: 요약 줄·합계 카드·필터 시트. 거래·정산 탭 목록 공용, 종류 설정 `ListKind`는 각 feature가 가짐)
- `shared/`: 도메인 무관. `bridge`(앱 메시지), `auth`(토큰), `api`(fetch 래퍼), `i18n`, `ui`(shadcn), `lib`, `model`, `config`
- 경계는 ESLint `no-restricted-imports`가 강제한다. entity·feature 내부 파일을 직접 import하지 않는다.

## 규칙

- **토큰은 `shared/auth/session.ts` 클로저 변수에만** 둔다. localStorage/sessionStorage/IndexedDB/쿠키/window/URL/zustand/로그 금지(ESLint로 저장소 접근 차단). 개인정보·토큰을 `postToApp`·`console`에 싣지 않는다.
- 네트워크는 `shared/api/client.ts`의 `apiJson(path, schema)`만 쓴다. 성공 본문은 zod로 검증한다. 401은 재시도 없이 앱에 알리고, 403 `FORBIDDEN`은 화면 오류, 503 `MAINTENANCE`·403 `UPDATE_REQUIRED`는 앱으로 넘긴다(`api.blocking`).
- 앱 → 웹 메시지는 `shared/bridge/messages.ts` 스키마로 검증된 것만 처리한다. 메시지를 추가·변경하면 앱의 `shared/ui/web-screen`과 README의 계약 표를 같이 고친다.
- 앱이 여는 경로(`nav.open`·첫 주소)는 `resolveNavPath`(`entities/menu`, 카탈로그에서 만든 허용 목록) 하나로만 검증하고, 경로·범위 값은 console·`error.report`·쿼리 키·URL에 싣지 않는다(범위는 `scope`/`scope.select` 메시지로만).
- 첫 화면 테마·언어는 URL 쿼리(`?theme=&lang=`, 메시지 아님)로 온다. `main.tsx`가 `adoptInitialPrefsFromUrl()`로 반영·제거한 **뒤에** `getRouter()`로 라우터를 만든다(모듈 최상위에서 라우터를 만들지 않는다).
- 서버 상태는 TanStack Query(onebite-log 패턴): `api/`(요청 함수) → `queries/`(query-keys 객체, `use-<name>-data`) → `mutations/`(`use-<verb>-<noun>(callbacks?: UseMutationCallback)`). `staleTime`은 쿼리마다 정한다. 캐시를 persist하지 않는다.
- **더미 API(서버 계약 전)**: `entities/<도메인>/api/<name>-api.ts`에 zod 스키마·타입과 요청 함수를 두고, 함수 몸통은 `dummyResponse(schema, () => build(params), { signal })`(`shared/api`) 한 줄로 쓴다. 생성기는 같은 폴더 `<name>-dummy.ts`에 두고 `createSeededRandom(고정 시드)`로 전체 목록을 한 번 만든 뒤 필터 → 정렬 → `paginateDummy`로 자른다(`Math.random` 금지: 페이지가 겹치거나 빠진다). 서버가 생기면 그 한 줄을 `apiJson(\`/api/...${toQueryString({ ...filters, cursor, size })}\`, schema, { signal })`로 바꾸고 dummy 파일을 지운다. 값은 "테스트 가맹점 1호점"(대표 이름 "테스트 가맹점 본사")처럼 앱 더미와 같은 이름 계열로, 누가 봐도 가짜.
- **목록 API 규칙**: 커서 페이지네이션. 시그니처 `fetchX(filters: XFilters, page: CursorPageParams, signal?)`, 응답 `cursorPageSchema(itemSchema)` = `{ items, nextCursor: string | null }`. 날짜 필터는 한국 날짜 키 `from`/`to`(`YYYY-MM-DD`, 양 끝 포함, `shared/lib/date`의 `periodRange`). 쿼리는 `useInfiniteQuery({ queryKey: [...KEYS.list, filters], initialPageParam: null, getNextPageParam: (last) => last.nextCursor })`.
- **공용 UI**(`shared/ui`): `Page`/`PageHeader`/`PageContent`/`BottomActionBar`, `Card`/`Section`, `CardGrid`(대시보드형 카드 묶음 전용, 탭 루트는 카탈로그 `layout: 'grid'`일 때만. 메뉴·설정형 탭은 `layout: 'list'`로 넓어도 읽기 폭 한 열: 폰 1칸·펼친 폴더블 2칸·글씨가 커져 자리가 모자라면 카드가 아래로 내려감, 칸 수는 rem 최소 폭으로만 정하고(큰 글씨용 칸 수 규칙을 따로 두지 않는다) 창 폭으로 글자 크기를 바꾸지 않는다. 격자가 있으면 카드 수와 상관없이 `Page` 폭 상한이 넓어지고(탭 루트 제목 위치 고정) 카드 하나는 첫 칸에 둔다. 목록·상세·입력·시트는 1칸 그대로), `RowList`+`ListRow`(안쪽은 shadcn `Item`. 큰 글씨 줄바꿈은 ListRow의 컨테이너 쿼리가 처리하므로 행마다 우회 클래스를 두지 않는다), `MetaLine`("13:07 · *1234 · 2개월" 같은 가운뎃점 보조 줄: 토큰 단위 줄바꿈, 줄 맨 앞 점 없음. 문자열을 `' · '`로 잇지 않는다), `Amount`(음수·`canceled`는 "−" 부호, 취소는 색이 아니라 부호 + "취소" 라벨로 알린다), `Badge`(tone), `StatusMark`(상태 표기 하나: 평상 = 회색 글자, 주의 = `Badge`. 도메인이 `{ label, tone }` 표를 갖고 `tone` 없음/`null`이면 회색 글자), `Button`(위계: `default` 빨강 채움 = 화면의 주 동작 하나·시트 확정, `tonal` 연빨강 = 다음 동작·빈 상태/오류의 행동, `secondary` 회색 = 덜 중요한 동작·시트 보조 버튼, 아이콘은 `ghost`. 파랑은 강조색으로 쓰지 않는다), `IconBadge`(`tone` 없음 = 무채색: 이동·도구·설정. 메뉴·서비스는 `tone`(violet·indigo·teal·amber·green, `--category-*`) 연한 범주 면 + 범주 글리프. 범주색은 아이콘에만 쓰고 글자·링크·선택·상태 표시에는 쓰지 않는다), `ChipGroup`(안쪽은 shadcn `ToggleGroup` single), `DateGroupHeader`, `DayGroupedList`(날짜별 묶음 목록, 제네릭), `LoadMoreFooter`(무한 스크롤 하단: 미리 불러오기·추가 로딩·재시도·끝), `EmptyState`(안쪽은 shadcn `Empty`. 회색 아이콘 + 굵은 한 줄 + 필요하면 회색 보조 한 줄. 기간·필터 이름을 넣은 문장을 `title`로 넘긴다)/`ListSkeleton`, 불러오지 못하면 오류 화면으로 바꾸지 않는다(전용 오류 컴포넌트 없음): 배치를 그대로 두고 값 자리는 `ValueUnavailable`·`ValueUnavailableRows`·`<Amount unavailable />`("-", 스크린리더 "불러오지 못함"), 실패 알림·다시 불러오기는 목록·요약 화면(탭 루트·목록 위·요약 카드·리포트)이면 `RefreshStatus`("HH:mm 기준 ↻"/"불러오지 못했어요 ↻") 한 줄, 상세 화면은 "기준 ↻"를 두지 않고(토스 상세) 실패했을 때만 첫 카드 맨 아래 `LoadFailedRetry`("불러오지 못했어요" + [다시 시도] tonal) 한 자리, `Notice`(안쪽은 shadcn `Alert`), `TextField`/`AmountField`(안쪽은 shadcn `Field`+`InputGroup`), `Sheet`(shadcn 원본, 고치지 않음) + 사용처 헬퍼 `bottom-sheet.tsx`(`BottomSheetContent`/`BottomSheetHeader`/`SHEET_*_CLASS`: X 44px "닫기", 위 모서리 28, 흰 바탕, safe-area, 최대 폭 640, 그래버 없음, 겹쳐 열지 않음), `ToggleGroup`(원본, 시트 안 선택은 `SHEET_TOGGLE_ITEM_CLASS`). 아이콘: 도구·이동 아이콘(뒤로·닫기·화살표·검색 등)은 `ToolIcon`(무채색, 24px, 선 두께 2 한 곳. 글자 줄에 붙는 작은 도구 아이콘 "13:07 기준 ↻"은 `size="sm"` 18px)으로 그리고 누르는 것은 `Button size="icon"`(44px) 안에 둔다. 콘텐츠·메뉴 범주는 `IconBadge tone`. 포커스 링은 중립 ink 2px·오프셋 2px(`--ring`), 빨강(action)은 주 버튼·링크에만. 포맷은 `shared/lib/format`(Intl, 한국 시간)만 쓴다(화면 날짜 표기는 `formatDateLabel` "12월 7일 (월)"·`formatDateTimeLabel` "12월 6일 08:34", 다른 해면 연도를 붙임). 글자 크기는 `text-3xl`(28)·`2xl`(24)·`lg`(17)·`base`·`sm`·`xs`만(`index.css`에서 앱 단계로 덮어씀. 카드 맨 위 큰 금액은 `<Amount size="hero" />`: 크기를 줄이지 않고 늘 3xl이며 칸을 넘으면 다음 줄로 넘긴다(`wrap-anywhere`, "2,000,000,00 / 0,000원", 토스와 같음, 사용자 지시 2026-12-07). 카드 여백은 금액 때문에 바꾸지 않는다. 화면마다 큰 금액 클래스를 따로 만들지 않는다), 빨간 글자는 `text-action-text`(`text-primary`는 다크 대비 미달).
- **shadcn 먼저**(사용자 지시 2026-12-06): 실무 표준 컴포넌트는 직접 만들지 않고 `npx shadcn@latest add <이름>`으로 `shared/ui`에 받아 쓴다(테마는 `index.css` 토큰을 그대로 따른다). 설치됨: alert·badge·button·calendar·card·sheet·skeleton·toggle-group·tabs·textarea·input·field·input-group·separator·spinner·empty·item·label·alert·popover. 이미 고쳐 쓰는 파일(button 등)은 `--overwrite` 하지 않는다. 우리 공용 컴포넌트(`ListRow`·`EmptyState` 등)는 안쪽을 이 컴포넌트로 조립한다.
- **목록 → 상세(넓은 창 두 칸)**: `shared/ui/list-detail.tsx`의 `ListDetailLayout` 하나로 만든다. 목록 메뉴 라우트 요소가 목록 화면을 `<ListDetailLayout>`로 감싸고 상세는 자식 라우트(`:itemId`, `Outlet`)다. 어느 메뉴가 목록·상세인지는 feature의 `LIST_DETAIL` 표(`{ List, Detail({ id }) }`) 한 곳. 넓은 창 = 창 폭 840px 이상(`useIsExpandedLayout`, `matchMedia`. Android window size class처럼 글꼴 배율과 무관하고, 큰 글씨는 칸 안의 줄바꿈·카드 내려가기로 대응)이면 왼쪽 목록(창 스크롤)·오른쪽 상세 칸, 좁으면 지금처럼 한 화면씩. 주소는 그대로이고 칸 안 링크는 `ListRow`/`usePaneLink`(코드 이동은 `usePaneNavigate`)가 처리한다(목록 칸: 처음 push·그다음 replace, `state.split`, 쿼리 유지, `aria-current`. 상세 칸: 묶음 안 주소면 칸 안에서 push하고 더 들어간 화면에만 칸 안 [뒤로]). 목록 조건 변경은 `useReplaceListSearch`. **전체메뉴 탭**은 `/menu` 라우트 요소(`MenuTabPage`)가 탭 루트 메뉴 목록을 감싸고 `/menu/...` 전부가 자식이다. 넓은 창에서 고른 항목이 없으면 카탈로그 첫 화면 항목(가맹점 정보)을 `defaultDetail`로 보여 주고 주소는 `/menu` 그대로(canGoBack false). 액션·외부 항목은 오른쪽 칸을 바꾸지 않는다. 화면마다 폭·히스토리 분기를 만들지 않는다.
- UI 상태는 zustand: `combine(initial, set => ({ actions }))`, store는 export하지 않고 선택자 훅만 export, 상태는 판별 가능한 모양으로.
- 메뉴는 `entities/menu/model/catalog.ts` 한 곳에서 정의한다(서버로 받지 않음). 메뉴 목록은 데이터를 조회하지 않는다: 정적 카탈로그 + 기능 상태만으로 그리고 건수·"N곳"·가맹점 수 문구를 두지 않는다. 기능 상태(`available | unavailable | suspended | notApplicable`)는 서버가 판단하고 여러 가맹점 합치기는 `combineFeatureCounts` 한 곳. **계정 종류(userType)로 화면을 나누지 않는다**: 화면은 범위 `{ levels, merchantCount, selectable, selected }`(`useMerchantScope`)와 기능 상태(`useAccountScopeData`, `useFeatureGate`)만 본다(지금은 더미 `fetchAccountScope`, 이전 userType별 API 코드는 TODO로 남김). 고른 범위는 메모리 store(`useSelectScope`)에만 둔다. **쓸 수 없는 메뉴도 숨기지 않는다**: 글자 보통, 아이콘만 흐림, 부제 줄에 배지(미사용/이용 정지/자물쇠 이용 불가)와 이유, 오른쪽 화살표, 누르면 이유 시트(X만, 하단 버튼 없음, 사실만). disabled 하지 않는다. 순서는 카탈로그 그대로. 요청 메뉴의 발송 내역도 같은 `requires`를 둔다. 직접 URL로 연 화면은 `MenuItemGate`/`FeatureGate`. 개발 중 시나리오 전환은 `?devScenario=`(README).
- **차트 메뉴**(거래 데이터 리포트): 새 리포트 = ① 카탈로그 거래 탭 `reports` 묶음에 `{ kind: 'page', id: '<name>-report' }` 한 줄(id가 곧 `/transactions/<id>`, 쿼리 없음, 앱이 바로 열면 id 고정) ② `entities/sales-report`에 `api/<name>-report-api.ts`(zod) + `-dummy.ts` + 쿼리 훅(기간은 `reportPeriod`, 범위는 `toScopeFilter(useMerchantScope().scope?.selected)`) ③ `features/transactions/pages/<name>-report-page.tsx`를 `ScopePicker`(entities/scoped-list) + `ChipGroup`/`PeriodStepper` + `CardGrid` 안 `ChartCard`(제목·요약 한 줄·범례·표 보기)에 `BarChart`/`LineChart`(`shared/ui/chart`)를 넣어 조립하고 `transaction-detail-page.tsx`에 한 줄 연결. 차트 색은 역할(`ChartTone`) → `--chart-*` 토큰만(브랜드 빨강·상태색 금지, 새 계열 색은 dataviz 검사 스크립트로 확인 후 추가), 금액 글자는 `useAmountFormat()`(금액 숨김 따름), 요약 문장이 주인공(가장 큰 값 막대만 강조), 증감은 아이콘 + 글자(색으로만 알리지 않음), 눈금 수는 `tickStep`(컨테이너 rem 폭으로 줄어듦), 가로 스크롤 없음. 기간은 URL에 두지 않고 화면 상태로 둔다.
- 화면 문자열은 `useT()`로만. 새 키는 `en.ts`(기준)와 `ko.ts`에 함께 추가한다(빠지면 컴파일 에러). `{name}` 자리는 `t(key, { name })`로 채우고(자리 값이 빠지면 컴파일 에러), 자리에 요소(`Amount` 등)를 끼울 때는 `<Message k="..." vars={{ ... }} />`. 화면마다 `fill()` 같은 보간 함수를 만들지 않는다. 수에 따라 문장이 바뀌면(영어 단·복수) 값을 범주 객체 `{ one, other }`로 두고 `t(key, { count })`에 숫자를 넘긴다(`Intl.PluralRules`가 고르고 `{count}`는 자릿수 구분해 넣으므로 `formatNumber`하지 않는다, 한국어는 `{ other }`). "(s)" 같은 우회 문구를 쓰지 않는다.
- 큰 글씨 상태는 하나: 앱 글꼴 배율 ≥ 1.3이면 `<html data-text-size="large">`(bootstrap), CSS는 `large-text:` variant(`index.css`). 폭(rem·컨테이너 쿼리)으로 가를 수 없는 칸 안 배치에만 쓰고, 화면 배치(칸 수·두 칸)를 가르는 데는 쓰지 않는다. 화면마다 배율 기준을 따로 두지 않는다.
- 크기는 rem, 높이 고정 금지(큰 글씨), 색·간격·반경은 `src/index.css`의 CSS 변수 토큰. 다크 모드는 `dark:` variant(시스템 + `data-theme`).
- 새 링크/버튼이 이동·앱 메시지를 시작하면 `tryAcquireNavigation()`으로 연타를 막는다.
- `any`, non-null 단언, 인라인 `eslint-disable`/`@ts-ignore` 금지. 주석은 한글로 "왜"를 쓴다. 파일명 kebab-case.
- 외부 스크립트·폰트·분석/오류 리포팅 SDK를 넣지 않는다(CSP `'self'`). 오류는 코드만 `error.report`로 앱에 보낸다.
- 예제 데이터는 명백한 더미만. 실명·전화번호·이메일·계정 ID 등 개인정보 금지.
