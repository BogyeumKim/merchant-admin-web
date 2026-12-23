// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'

import { richTextSchema } from '@/shared/lib/rich-text'

import { RichText } from './rich-text'

afterEach(cleanup)

const show = (body: unknown) => render(<RichText nodes={richTextSchema.parse(body)} />)

it('병합 칸이 있는 표를 그리고, 표 사이 빈칸 글자는 버린다', () => {
  show([
    {
      tag: 'table',
      children: [
        '\n',
        { tag: 'tbody', children: [{ tag: 'tr', children: ['\n', { tag: 'td', colSpan: 2, children: ['예시'] }] }] },
      ],
    },
  ])
  const cell = screen.getByRole('cell', { name: '예시' })
  expect(cell.getAttribute('colspan')).toBe('2')
  expect(cell.parentElement?.childNodes).toHaveLength(1)
})

it('https·tel이 아닌 주소는 링크로 만들지 않고 글자만 남긴다', () => {
  show([
    { tag: 'a', href: 'javascript:alert(1)', children: ['위험'] },
    { tag: 'a', href: 'https://example.com', children: ['안전'] },
  ])
  expect(screen.getByText('위험', { exact: false }).querySelector('a[href^="javascript"]')).toBeNull()
  expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(['안전'])
})

it('모르는 태그는 받지 않는다', () => {
  expect(richTextSchema.safeParse([{ tag: 'script', children: ['x'] }]).success).toBe(false)
})

it('취소선 글은 옛 값임을 화면 읽기 프로그램에도 알린다', () => {
  render(<RichText nodes={richTextSchema.parse([{ tag: 'p', children: [{ tag: 's', children: ['3%'] }, ' 2%'] }])} />)
  expect(screen.getByText('3%', { selector: 's' }).textContent).toBe('취소선: 3%')
})
