/** 되돌리기를 멈추는 상한. 이 시간을 기다려서 고치는 것이 아니라, 그 뒤의 스크롤은 건드리지 않겠다는 끝이다. */
const HOLD_MS = 500

/**
 * 맨 위에서 시작한 새 화면을 iOS가 이전 화면의 위치로 되돌리면 다시 맨 위로 올린다.
 * iOS WebKit은 `scrollTo(0, 0)` 뒤 몇 프레임 안에 이전 위치를 새 화면 높이로 잘라 되살릴 때가 있다
 * (SE 기록: 881에서 옮긴 뒤 0 → 528 = 1126 − 598). Remix가 같은 문제를 고친 방식을 따른다(remix-run/remix#12011).
 * 이전 위치이거나 새 화면의 끝(이전 위치가 잘린 값)일 때만 되돌리고 다른 위치는 그대로 둔다.
 * 사용자가 누르거나 굴리거나 키를 누르면, 다음 이동이 있으면, 늦어도 `HOLD_MS` 뒤에는 끝난다(VoiceOver 스크롤은 입력 이벤트가 없다).
 */
export function keepAtTop(previousY: number): () => void {
  const controller = new AbortController()
  const { signal } = controller
  const stop = () => controller.abort()
  const restored = new Set([previousY])
  // 화면이 scroll 이벤트보다 먼저 길어질 수 있어 지금까지의 끝을 모두 기억한다.
  const rememberBottom = () => {
    const bottom = document.documentElement.scrollHeight - window.innerHeight
    if (bottom > 0 && bottom < previousY) restored.add(bottom)
  }
  rememberBottom()
  window.addEventListener(
    'scroll',
    () => {
      rememberBottom()
      if ([...restored].some((y) => Math.abs(window.scrollY - y) < 1)) window.scrollTo(0, 0)
    },
    { signal },
  )
  for (const type of ['pointerdown', 'wheel', 'keydown'])
    window.addEventListener(type, stop, { capture: true, passive: true, signal })
  const timer = window.setTimeout(stop, HOLD_MS)
  signal.addEventListener('abort', () => window.clearTimeout(timer))
  return stop
}
