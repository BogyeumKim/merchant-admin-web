import { getBridgeMode } from '@/shared/bridge'

/**
 * 가맹점 API를 실제 서버로 부를지 더미로 답할지 정하는 **유일한** 곳.
 * - 앱 안(실제 토큰): 서버(`apiJson`).
 * - 개발 mock 브리지(서명 없는 가짜 토큰이라 서버는 401)·앱 밖: 더미 시나리오(`?devScenario=`).
 */
export const isRealMerchantApi = (): boolean => getBridgeMode() === 'app'
