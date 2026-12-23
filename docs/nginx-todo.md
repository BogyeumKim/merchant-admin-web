# nginx 반영 할 일 (웹 `/web/**` 서빙)

운영에서 웹(`dist/`)은 Spring 서버가 아니라 같은 도메인 앞단 nginx가 서빙한다(2026-12-10 결정). 아래 설정은 nginx 담당(사내 시스템관리자·배포 담당)이 넣는다.
값의 근거는 README 「보안」 절이고, 서버 세션이 같은 내용을 nginx 적용 지침으로 들고 있다. 반영되면 맨 아래 확인 명령으로 웹이 확인하고 항목에 체크한다.

## 할 일

- [ ] **CSP 응답 헤더**(`/web/` 응답에만): README 「보안」의 값과 글자 그대로 같게. 끝의 `frame-ancestors 'none'`은 meta로는 적용되지 않아 헤더로만 된다(다른 사이트가 이 웹을 iframe으로 싸지 못하게).
- [ ] **HSTS**: `Strict-Transport-Security: max-age=31536000; includeSubDomains`. HTTPS(443) server 블록에만 넣는다.
- [ ] **Permissions-Policy**: `camera=(), microphone=(), geolocation=(), payment=(), usb=()`
- [ ] **그 밖의 보안 헤더**: `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin`
- [ ] **캐시**
  - `index.html`(딥링크 fallback 응답 포함): `Cache-Control: no-cache`
  - `/web/assets/*`(파일명에 해시): `Cache-Control: public, max-age=31536000, immutable`
  - 해시 없는 파일(`/web/open-source-licenses.json`, `/web/favicon.svg`): `Cache-Control: no-cache`
- [ ] **압축**(정적 파일만): 기본 nginx는 HTML만 압축해 JS·CSS가 원본 크기로 나간다. 첫 화면이 탭마다 약 1MB인데 gzip이면 약 0.3MB다. `/web/` location에 아래를 넣는다. `/api/` 응답에는 켜지 않는다(인증된 응답 압축은 BREACH 공격 대상).
  ```nginx
  gzip on;
  gzip_vary on;
  gzip_proxied any;
  gzip_min_length 1024;
  gzip_types text/css text/javascript application/javascript application/json image/svg+xml;
  ```
- [ ] **SPA fallback**: `/web/**` 중 없는 경로는 `dist/index.html`. `/web/assets/**`·`/api/**`에는 걸지 않는다(없는 자산은 404).
- [ ] **접근 로그에서 검색어 제외**(`/api/` 요청): 거래·가맹점 검색어와 범위 ID가 GET 쿼리로 가므로, 기본 로그 형식(`$request`)이면 로그에 그대로 남는다. `log_format`에서 `$request`·`$request_uri` 대신 쿼리가 없는 `$uri`를 쓴다(예: `"$request_method $uri $server_protocol" $status`). `$http_referer`도 빼거나 쿼리 없이 남긴다. 오류 로그(`error_log`)에는 형식을 바꿀 수 없어 요청 줄이 남을 수 있으니 보관 기간과 열람 권한을 제한한다.
- [ ] **헤더 상속 주의**: nginx는 하위 `location`에 `add_header`가 하나라도 있으면 위 블록의 `add_header`를 물려받지 않는다. 보안 헤더 묶음을 파일 하나로 두고 `location`마다 `include`한다.
- [ ] **배포**(사용자 결정 2026-12-20, 이전 자산 7일 보관은 취소): 새 `dist`로 덮어쓰기만 한다(지난 자산을 남기거나 정리하는 단계 없음). 배포 직후 열려 있던 앱 WebView가 옛 해시 파일을 요청하면 404가 나고, 웹은 그 실패를 보고 바로 "새 버전이 나왔어요 [다시 불러오기]"를 보인다. 그래서 `/web/assets/**`의 없는 파일은 반드시 404여야 한다(`index.html`로 대신 돌려주면 웹이 실패를 알아채지 못한다).

## 반영 뒤 확인(웹)

```bash
curl -sI https://<운영 도메인>/web/ | grep -iE 'content-security|strict-transport|permissions-policy|x-content-type|referrer-policy|x-frame|cross-origin-opener|cache-control'
curl -sI https://<운영 도메인>/web/assets/<빌드된 파일 하나>.js | grep -i cache-control
curl -sI -H 'Accept-Encoding: gzip' https://<운영 도메인>/web/assets/<빌드된 파일 하나>.js | grep -i content-encoding # gzip
curl -sI https://<운영 도메인>/web/assets/없는파일.js | head -1   # 404여야 한다
curl -sI https://<운영 도메인>/web/transactions/history | head -1 # 200(index.html)
```

접근 로그는 웹에서 볼 수 없다. nginx 담당이 앱에서 거래를 한 번 검색한 뒤, 접근 로그의 `/api/transactions` 줄에 `?` 뒤 내용이 없는지 확인한다.
