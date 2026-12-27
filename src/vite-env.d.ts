/// <reference types="vite/client" />

/** `vite.config.ts`의 `define`이 빌드 때 package.json `version`으로 바꾼다. */
declare const __WEB_VERSION__: string

interface Window {
  /** react-native-webview가 문서 시작 시 주입한다. 없으면 앱 밖(일반 브라우저)이다. */
  ReactNativeWebView?: { postMessage: (message: string) => void }
}
