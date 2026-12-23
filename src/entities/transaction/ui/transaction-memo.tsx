import { useId, useState } from 'react'

import { isNotReady } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { BottomSheetContent, BottomSheetHeader, SHEET_BODY_CLASS, SHEET_FOOTER_CLASS } from '@/shared/ui/bottom-sheet'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/shared/ui/field'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Sheet, SheetDescription, SheetFooter } from '@/shared/ui/sheet'
import { SkeletonText } from '@/shared/ui/skeleton'
import { Spinner } from '@/shared/ui/spinner'
import { Textarea } from '@/shared/ui/textarea'

import { TRANSACTION_MEMO_MAX_LENGTH } from '../api/transaction-memo-api'
import { useSaveTransactionMemo } from '../mutations/use-save-transaction-memo'
import { useTransactionMemoData } from '../queries/use-transaction-memo-data'

/**
 * 거래 상세의 메모 줄(토스 "메모 남기기", SOL 상세 메모). 누르면 입력 시트가 열리고 [저장]하면 메모 줄이 바로 바뀐다.
 * 지금은 메모리 더미에만 저장한다(새로고침하면 사라짐). 메모 원문은 로그·주소·앱 메시지에 싣지 않는다.
 */
export function TransactionMemoCard({ transactionId }: { transactionId: string }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const query = useTransactionMemoData(transactionId)
  const memo = query.data?.memo ?? ''
  const notReady = isNotReady(query.error)

  const description = query.isPending ? (
    <SkeletonText size="sm" className="w-32" />
  ) : notReady ? (
    t('common.notReady')
  ) : query.isError ? (
    t('tx.memo.loadError')
  ) : memo === '' ? (
    t('tx.memo.placeholder')
  ) : (
    // 남긴 메모는 보조 글자가 아니라 내용이라 본문 색으로 둔다. 길면 낱말 단위로 줄바꿈한다(말줄임 없음).
    <span className="break-words whitespace-pre-wrap text-foreground">{memo}</span>
  )

  return (
    <Card padding="list">
      <RowList inset="none">
        <li>
          <ListRow
            title={t('tx.memo.title')}
            description={description}
            chevron={!notReady}
            aria-haspopup={query.isError ? undefined : 'dialog'}
            // 불러오지 못했으면 시트 대신 다시 받는다(빈 칸으로 열어 저장하면 기존 메모를 지울 수 있다).
            onClick={
              notReady
                ? undefined
                : query.isError
                  ? () => void query.refetch()
                  : query.data
                    ? () => setOpen(true)
                    : undefined
            }
          />
        </li>
      </RowList>
      <Sheet open={open} onOpenChange={setOpen}>
        <BottomSheetContent>
          {/* 닫히면 안쪽이 내려가 다음에 열 때 저장된 값으로 새로 시작한다(쓰다 만 초안은 버린다). */}
          <MemoForm transactionId={transactionId} initial={memo} onDone={() => setOpen(false)} />
        </BottomSheetContent>
      </Sheet>
    </Card>
  )
}

function MemoForm({ transactionId, initial, onDone }: { transactionId: string; initial: string; onDone: () => void }) {
  const t = useT()
  const id = useId()
  const [draft, setDraft] = useState(initial)
  const [failed, setFailed] = useState(false)
  // 오류에는 코드만 남는다: 메모 원문을 담은 `variables`는 넘기지 않는다.
  const save = useSaveTransactionMemo({ onSuccess: onDone, onError: () => setFailed(true) })
  const unchanged = draft.trim() === initial

  return (
    <>
      <BottomSheetHeader title={t('tx.memo.title')}>
        <SheetDescription className="sr-only">{t('tx.memo.sheetDescription')}</SheetDescription>
      </BottomSheetHeader>
      <div className={cn(SHEET_BODY_CLASS, 'pt-1')}>
        <Field data-invalid={failed || undefined}>
          <FieldLabel htmlFor={id} className="sr-only">
            {t('tx.memo.title')}
          </FieldLabel>
          <Textarea
            id={id}
            value={draft}
            maxLength={TRANSACTION_MEMO_MAX_LENGTH}
            placeholder={t('tx.memo.inputPlaceholder')}
            aria-invalid={failed || undefined}
            aria-describedby={`${id}-count`}
            onChange={(event) => {
              setDraft(event.target.value)
              setFailed(false)
            }}
            className="min-h-28 rounded-2xl bg-secondary px-4 py-3 text-base md:text-base"
          />
          <FieldDescription id={`${id}-count`} className="text-right tabular-nums">
            {t('tx.memo.count', { length: draft.length, max: TRANSACTION_MEMO_MAX_LENGTH })}
          </FieldDescription>
          {failed && <FieldError>{t('tx.memo.saveError')}</FieldError>}
        </Field>
      </div>
      <SheetFooter className={SHEET_FOOTER_CLASS}>
        <Button
          size="lg"
          className="w-full"
          disabled={unchanged || save.isPending}
          aria-busy={save.isPending}
          // 앞뒤 공백은 저장하지 않는다(`unchanged` 비교와 같은 기준이라 공백만 바꾼 메모는 저장 버튼이 켜지지 않는다).
          onClick={() => save.mutate({ transactionId, memo: draft.trim() })}
        >
          {save.isPending && <Spinner aria-hidden />}
          {t('tx.memo.save')}
        </Button>
      </SheetFooter>
    </>
  )
}
