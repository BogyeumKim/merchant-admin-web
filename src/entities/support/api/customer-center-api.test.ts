import { expect, it } from 'vitest'

import { customerCenterSchema } from './customer-center-api'

it('정해진 값만 쓰고, 틀린 번호·카카오 채널이 아닌 주소는 없는 것으로 본다', () => {
  const kakaoChannelUrl = 'https://pf.kakao.com/_test'
  expect(customerCenterSchema.parse({ phone: '0000-0000', kakaoChannelUrl })).toEqual({
    phone: '0000-0000',
    kakaoChannelUrl,
  })
  expect(customerCenterSchema.parse({})).toEqual({})
  for (const url of ['https://example.com/', 'https://pf.kakao.com.example.com/', 'javascript:alert(1)'])
    expect(customerCenterSchema.parse({ phone: '전화', kakaoChannelUrl: url })).toEqual({})
})
