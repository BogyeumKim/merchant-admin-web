import type { MessageKey, Translate } from '@/shared/i18n'

/**
 * 은행 코드 → 화면 이름. 서버는 은행을 코드(금융결제원 3자리)로 주고 이름은 앱 언어에 맞춰 여기서 붙인다
 * (서버가 한국어 은행명을 주면 영어 화면에도 한국어가 보인다). 새 은행 코드는 이 표와 `en.ts`·`ko.ts`에 함께 더한다.
 */
const BANK_NAME_KEYS = {
  SAMPLE: 'bank.sample',
  '002': 'bank.002',
  '003': 'bank.003',
  '004': 'bank.004',
  '007': 'bank.007',
  '011': 'bank.011',
  '012': 'bank.012',
  '020': 'bank.020',
  '023': 'bank.023',
  '027': 'bank.027',
  '031': 'bank.031',
  '032': 'bank.032',
  '034': 'bank.034',
  '035': 'bank.035',
  '037': 'bank.037',
  '039': 'bank.039',
  '045': 'bank.045',
  '048': 'bank.048',
  '050': 'bank.050',
  '064': 'bank.064',
  '071': 'bank.071',
  '081': 'bank.081',
  '088': 'bank.088',
  '089': 'bank.089',
  '090': 'bank.090',
  '092': 'bank.092',
} as const satisfies Record<string, MessageKey>

type BankNameKey = (typeof BANK_NAME_KEYS)[keyof typeof BANK_NAME_KEYS]

const KEY_BY_CODE: ReadonlyMap<string, BankNameKey> = new Map(Object.entries(BANK_NAME_KEYS))

/** 모르는 코드면 일반 이름("은행")으로 보인다: 코드 원문은 사용자가 읽을 수 없다. */
export function bankName(code: string, t: Translate): string {
  const key = KEY_BY_CODE.get(code)
  return key === undefined ? t('bank.unknown') : t(key)
}
