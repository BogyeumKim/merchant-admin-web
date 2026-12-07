import { z } from 'zod'

import { staticJson } from '@/shared/api'

export const openSourceLicenseSchema = z.object({
  name: z.string(),
  version: z.string(),
  /** SPDX 식(예: "MIT", "Apache-2.0"). 패키지가 적지 않았으면 "UNKNOWN". */
  license: z.string(),
  /** LICENSE 파일의 저작권 줄(없으면 package.json author 이름). 연락처는 빌드 때 뺐다. */
  copyright: z.array(z.string()),
})
export type OpenSourceLicense = z.infer<typeof openSourceLicenseSchema>

const openSourceLicensesSchema = z.array(openSourceLicenseSchema)

/**
 * 번들에 들어간 오픈소스 목록. 빌드(`vite-plugins/open-source-licenses.ts`)가 산출물에 쓴 같은 출처 정적 파일이다
 * (서버 API 아님, CSP connect-src 'self'). 개발 서버는 마지막 빌드 결과를, 없으면 빈 목록을 준다.
 */
export function fetchOpenSourceLicenses(signal?: AbortSignal): Promise<OpenSourceLicense[]> {
  return staticJson('open-source-licenses.json', openSourceLicensesSchema, signal)
}
