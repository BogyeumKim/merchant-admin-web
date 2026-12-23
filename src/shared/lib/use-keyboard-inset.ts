import { useEffect, useState } from 'react'

/** 주소창·툴바 높이 변화 같은 작은 흔들림은 "WebView가 줄었다"로 보지 않는다(키보드는 이보다 훨씬 크다). */
const RESIZE_TOLERANCE_PX = 80

/**
 * WebView가 줄어든 뒤 남는 차이는 액세서리 바 정도(실측 60px)다. 레이아웃 높이의 절반을 넘으면 키보드를 두 번 센
 * 비정상 값(애니메이션 중 순간값 등)으로 보고 올리지 않는다: 덜 올라가 조금 덮이는 편이 버튼이 화면 위로 튀는 것보다 낫다.
 */
const MAX_RESIZED_LIFT_RATIO = 0.5

const isEditing = () => {
  const el = document.activeElement
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement
}

export type KeyboardInset = {
  /** 화면 키보드가 떠 있다(입력칸에 포커스가 가며 보이는 영역이 줄었고, 아직 되돌아오지 않았다). */
  keyboardOpen: boolean
  /**
   * `sticky bottom-0` 요소를 보이는 영역 아래 끝(키보드와 iOS 입력 액세서리 바 위)으로 올릴 px.
   * iOS 오버레이에서는 보이는 영역이 스크롤에 따라 레이아웃 안에서 움직이므로(`offsetTop`) 스크롤마다 바뀐다.
   */
  lift: number
  /**
   * 키보드(와 액세서리 바)가 레이아웃 높이에서 덮은 px(`innerHeight − visualViewport.height`). 스크롤 위치와 무관하다.
   * 맨 아래 칸까지 스크롤할 길이를 늘리는 데 쓴다: `lift`처럼 스크롤마다 바뀌는 값을 쓰면 스크롤할 때마다 문서 높이가
   * 바뀌어 스크롤이 튀거나 막힌다(iOS 시뮬레이터: offsetTop 85에서 scrollY가 331에 멈춤).
   */
  covered: number
  /**
   * 키보드 위로 보이는 높이 px(`innerHeight − covered`, 레이아웃 높이와 같은 기준). 스크롤 위치와 무관하다.
   * `lift`만큼 올린 요소의 최대 높이로 쓰면 위 끝이 보이는 영역 위로 나가지 않는다: 덮기만 하는 iOS는
   * 위 끝 = offsetTop(≥ 0), WebView가 줄어든 경우는 0. CSS `dvh`는 키보드 애니메이션 중 `innerHeight`와 어긋날 수 있어
   * (실기기: 보이는 높이 601에서 시트 위 끝 −54) 같은 기준의 이 값을 쓴다.
   */
  visibleHeight: number
}

const CLOSED: KeyboardInset = { keyboardOpen: false, lift: 0, covered: 0, visibleHeight: 0 }

/**
 * 화면 키보드 상태. 플랫폼 감지 없이 여기 한 곳에서 판단한다.
 * - WebView가 줄어드는 경우(Android adjustResize, iOS WKWebView 실기기: `innerHeight`가 669→401처럼 준다):
 *   레이아웃은 이미 키보드 위로 올라왔다. 다만 iOS는 줄어든 레이아웃이 입력 액세서리 바(∧ ∨ ✓, 반투명) 뒤까지 포함해
 *   보이는 영역(`visualViewport.height` 341)이 그만큼(약 60px) 작고, 맨 아래 버튼이 액세서리 바에 덮인다(실기기 측정).
 *   그래서 `lift` = `innerHeight − visualViewport.height`로 그 차이만 올린다. 이 상태의 `offsetTop`(277: 277+341 > 401)은
 *   어긋난 값이라 쓰지 않는다. Android는 줄어든 WebView에서 두 값이 같아 `lift` 0.
 * - WebView는 그대로이고 visualViewport만 줄어드는 경우(iOS 오버레이): `sticky bottom-0` 버튼이 키보드 뒤로 숨으므로
 *   보이는 영역 아래 끝까지의 차이(`innerHeight − height − offsetTop`)만큼 올린다. 이때 덮인 높이(`covered`)는
 *   `innerHeight − height`로 따로 둔다(`offsetTop`은 보이는 영역이 레이아웃 안에서 내려간 만큼이라 바 위치에만 쓴다).
 * 키보드가 열린 채 둘 사이를 오가도(iOS가 줄였던 WebView를 되돌림: 401→669) window `resize`에서 다시 판정한다.
 * 어느 쪽이든 키보드가 열려 있으면 `keyboardOpen`.
 * "줄었다"는 지금 폭에서 본 가장 큰 `innerHeight`보다 지금 값이 작다는 뜻이다. 핀치 확대(scale > 1)도
 * visualViewport를 줄이므로 입력칸에 포커스가 있고 확대하지 않았을 때만 키보드가 열렸다고 본다.
 * 닫힘은 포커스가 아니라 크기로 본다: 버튼을 누르면 키보드가 내려가기 전에 포커스가 먼저 빠지는데, 그때 닫힌 것으로 보면
 * 올려 둔 버튼이 손가락 밑에서 내려가 누름이 사라진다(iOS는 mousedown에 포커스를 빼고 같은 자리에 click을 보낸다).
 * 보통은 직접 쓰지 않고 `<KeyboardScrollSpace>`(긴 입력 폼)나 바텀시트(`BottomSheetContent`)로 쓴다.
 */
export function useKeyboardInset(): KeyboardInset {
  const [state, setState] = useState(CLOSED)
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    let fullHeight = window.innerHeight
    // 핀치 확대에 바뀌지 않는 레이아웃 폭.
    const layoutWidth = () => document.documentElement.clientWidth
    let width = layoutWidth()
    let open = false
    const update = () => {
      // 폭이 바뀌면(회전·폴더블 펼침) 기준을 새로 잡고, 아니면 지금까지 본 가장 큰 높이를 기준으로 둔다
      // (입력칸 사이를 옮길 때 잠깐 포커스가 빠져도 줄어든 높이를 기준으로 삼지 않게).
      const widthChanged = layoutWidth() !== width
      if (widthChanged || window.innerHeight > fullHeight) {
        width = layoutWidth()
        fullHeight = window.innerHeight
      }
      // 키보드가 뜬 채 폭이 바뀌면 줄어든 높이가 기준이 돼 키보드를 두 번 센다(접는 iPhone: 시트가 100px로 줄었다).
      // 새 폭의 원래 높이는 키보드가 닫혀야 알 수 있으므로 닫는다. 입력한 값은 그대로 남는다.
      if (widthChanged && open) {
        open = false
        if (isEditing() && document.activeElement instanceof HTMLElement) document.activeElement.blur()
      }
      const resized = window.innerHeight < fullHeight - RESIZE_TOLERANCE_PX
      const covered = resized ? resizedLift(viewport) : Math.max(0, Math.round(window.innerHeight - viewport.height))
      // 줄어든 WebView의 offsetTop은 어긋나므로 쓰지 않는다(덮인 만큼이 곧 올릴 만큼).
      const lift = resized ? covered : Math.max(0, covered - Math.round(viewport.offsetTop))
      open = viewport.scale <= 1.01 && (resized || covered > 0) && (open || isEditing())
      const next = open
        ? { keyboardOpen: true, lift, covered, visibleHeight: Math.round(window.innerHeight) - covered }
        : CLOSED
      // 스크롤마다 불리므로 값이 같으면 이전 객체를 그대로 둬 다시 그리지 않는다.
      setState((prev) =>
        prev.keyboardOpen === next.keyboardOpen &&
        prev.lift === next.lift &&
        prev.covered === next.covered &&
        prev.visibleHeight === next.visibleHeight
          ? prev
          : next,
      )
    }
    update()
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    window.addEventListener('resize', update)
    document.addEventListener('focusin', update)
    document.addEventListener('focusout', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      document.removeEventListener('focusin', update)
      document.removeEventListener('focusout', update)
    }
  }, [])
  return state
}

/** WebView가 줄어든 상태에서 보이는 영역이 레이아웃보다 작은 만큼(iOS 액세서리 바). `offsetTop`은 어긋나므로 쓰지 않는다. */
function resizedLift(viewport: VisualViewport): number {
  const lift = Math.max(0, Math.round(window.innerHeight - viewport.height))
  return lift > window.innerHeight * MAX_RESIZED_LIFT_RATIO ? 0 : lift
}
