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
- [ ] **SPA fallback**: `/web/**` 중 없는 경로는 `dist/index.html`. `/web/assets/**`·`/api/**`에는 걸지 않는다(없는 자산은 404).
- [ ] **헤더 상속 주의**: nginx는 하위 `location`에 `add_header`가 하나라도 있으면 위 블록의 `add_header`를 물려받지 않는다. 보안 헤더 묶음을 파일 하나로 두고 `location`마다 `include`한다.
- [ ] **이전 배포 자산 남기기**(사용자 결정 2026-12-20): 배포할 때 `/web/assets`를 지우지 않고(`rsync --delete` 금지) 새 파일을 더한 뒤 `index.html`을 마지막에 바꾼다. 7일 지난 자산은 cron 없이 **배포 스크립트 마지막 단계**에서 지운다(`find <root>/web/assets -type f -mtime +7 -delete`). 이번 배포 결과물(`dist/assets`에 있는 이름)은 날짜와 상관없이 지우지 않는다. 주의: 수정 시각은 빌드 시각이라, 배포 간격이 7일보다 길면 바로 전 배포 파일이 이번 배포 때 곧바로 지워진다. 이번 배포에서 빠진 파일의 수정 시각을 배포 시각으로 바꾸고(`touch`) 지우면 "새 배포에서 빠진 지 7일" 기준이 된다. 오래 열린 앱 WebView가 옛 화면 파일을 요청해도 404가 나지 않게 하려는 것이다(7일이 지나 지워진 뒤에는 웹이 "새 버전이 나왔어요 [다시 불러오기]"를 보인다).

## 반영 뒤 확인(웹)

```bash
curl -sI https://<운영 도메인>/web/ | grep -iE 'content-security|strict-transport|permissions-policy|x-content-type|referrer-policy|x-frame|cross-origin-opener|cache-control'
curl -sI https://<운영 도메인>/web/assets/<빌드된 파일 하나>.js | grep -i cache-control
curl -sI https://<운영 도메인>/web/assets/없는파일.js | head -1   # 404여야 한다
curl -sI https://<운영 도메인>/web/transactions/history | head -1 # 200(index.html)
```
