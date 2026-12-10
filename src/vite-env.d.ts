/// <reference types="vite/client" />

/** `vite.config.ts`의 `define`이 빌드 때 package.json `version`으로 바꾼다. */
declare const __WEB_VERSION__: string

interface ImportMetaEnv {
  /** 카카오톡 상담 채널 주소(`https://pf.kakao.com/`으로 시작). 비우면 전체메뉴의 "카카오톡 상담" 행이 비활성 안내가 된다. */
  readonly VITE_KAKAO_CHANNEL_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

interface Window {
  /** react-native-webview가 문서 시작 시 주입한다. 없으면 앱 밖(일반 브라우저)이다. */
  ReactNativeWebView?: { postMessage: (message: string) => void }
}
