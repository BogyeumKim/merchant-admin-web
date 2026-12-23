import type { ReactNode } from 'react'

import { useT } from '@/shared/i18n'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import type { RichTextElement, RichTextNode } from '@/shared/lib/rich-text'

/** 이 태그 바로 아래의 글자는 원본 HTML의 줄바꿈·빈칸뿐이다(그대로 그리면 잘못된 DOM이 된다). */
const NO_TEXT_INSIDE: ReadonlySet<string> = new Set(['table', 'thead', 'tbody', 'tr', 'ul', 'ol'])

/** 한 칸이 한 글자 폭까지 줄지 않게 최소 폭을 둔다. 칸이 많은 표는 그만큼 넓어져 표만 가로로 스크롤된다. */
const CELL_CLASS = 'min-w-[5rem] border border-border px-3 py-2 text-left align-top wrap-break-word'

/** 서버가 준 글 트리(`richTextSchema`)를 그린다. 글자 크기·줄 높이는 사용처를 따른다. */
export function RichText({ nodes }: { nodes: readonly RichTextNode[] }) {
  return <div className="flex flex-col gap-4 wrap-anywhere">{renderNodes(nodes)}</div>
}

// 받은 글은 화면에서 순서가 바뀌지 않으므로 순번 키로 충분하다.
const renderNodes = (nodes: readonly RichTextNode[]): ReactNode =>
  nodes.map((node, index) => (typeof node === 'string' ? node : <RichElement key={index} element={node} />))

function RichElement({ element }: { element: RichTextElement }) {
  const t = useT()
  const { tag, href, colSpan, rowSpan } = element
  const children = renderNodes(
    NO_TEXT_INSIDE.has(tag) ? element.children.filter((child) => typeof child !== 'string') : element.children,
  )
  switch (tag) {
    case 'br':
      return <br />
    case 'h3':
      return <h3 className="text-lg font-bold">{children}</h3>
    case 'ul':
      return <ul className="flex list-disc flex-col gap-1 pl-5">{children}</ul>
    case 'ol':
      return <ol className="flex list-decimal flex-col gap-1 pl-5">{children}</ol>
    case 's':
      // 화면 읽기 프로그램은 취소선을 대개 읽지 않아 "3% 2%"처럼 옛 값이 지금 값으로 들린다.
      return (
        <s>
          <span className="sr-only">{t('richText.struck')} </span>
          {children}
        </s>
      )
    case 'a':
      if (href === undefined) return children
      return (
        <a
          href={href}
          rel="noreferrer"
          onClick={(event) => {
            if (!tryAcquireNavigation()) event.preventDefault()
          }}
          className="font-medium text-action-text underline underline-offset-4"
        >
          {children}
        </a>
      )
    case 'table':
      return (
        // 키보드로도 가로로 밀 수 있게 스크롤 칸이 초점을 받는다.
        <div role="region" aria-label={t('richText.table')} tabIndex={0} className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">{children}</table>
        </div>
      )
    case 'th':
      return (
        <th colSpan={colSpan} rowSpan={rowSpan} className={`${CELL_CLASS} bg-muted font-semibold`}>
          {children}
        </th>
      )
    case 'td':
      return (
        <td colSpan={colSpan} rowSpan={rowSpan} className={CELL_CLASS}>
          {children}
        </td>
      )
    default: {
      const Tag = tag
      return <Tag>{children}</Tag>
    }
  }
}
