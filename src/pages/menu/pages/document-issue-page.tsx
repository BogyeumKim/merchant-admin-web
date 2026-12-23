import { useRef, useState, type ReactNode } from 'react'
import { CheckmarkCircle24Regular } from '@fluentui/react-icons/headless/svg/checkmark-circle'
import { useNavigate, useParams } from 'react-router'

import {
  DOCUMENT_TYPES,
  isDocumentType,
  useIssueDocument,
  type DocumentType,
  type IssueDocumentInput,
  type IssuedDocument,
} from '@/entities/document'
import { toScopeFilter, useMerchantScope, type ScopeSelection } from '@/entities/merchant'
import { isNotReady, type ApiError } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { monthKeyOf, monthRange, recentMonthKeys, todayKey } from '@/shared/lib/date'
import { formatDate, formatDateTime, formatYearMonth } from '@/shared/lib/format'
import { canGoBackInHistory } from '@/shared/lib/history'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { useLocale } from '@/shared/model/prefs-store'
import { BottomActionBar } from '@/shared/ui/bottom-action-bar'
import { Button } from '@/shared/ui/button'
import { Card, Section } from '@/shared/ui/card'
import { ChipGroup } from '@/shared/ui/chip-group'
import { magnifyingGlassIcon } from '@/shared/ui/color-icons'
import { DetailList } from '@/shared/ui/detail-list'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { useDocumentScopeLabel } from '../model/use-document-scope-label'
import { DocumentMerchantSheet } from '../ui/document-merchant-sheet'

const LIST_PATH = '/menu/documents'

/** 고를 수 있는 달 수(이번 달 포함). 정산·부가세 확인에 보통 지난 두 분기면 충분하다. */
const MONTH_COUNT = 6

/**
 * `/menu/documents/:docType`: 서류 종류·기간(달)·가맹점을 고르고 발급한다. 발급하면 같은 화면이 "발급 완료" 미리보기로 바뀐다.
 * 주소의 종류는 처음 값일 뿐이고 화면 안에서 바꿀 수 있다(주소는 그대로: 뒤로가기가 종류 변경을 되감지 않게).
 */
export function DocumentIssuePage() {
  const { docType } = useParams()
  if (!isDocumentType(docType)) return <UnknownDocumentType />
  // 다른 종류 주소로 바로 열리면(`nav.open`) 고르던 값을 버리고 새로 시작한다.
  return <DocumentIssue key={docType} initialType={docType} />
}

function DocumentIssue({ initialType }: { initialType: DocumentType }) {
  const t = useT()
  const mutation = useIssueDocument()
  // 연타로 발급 요청이 두 번 가지 않게 하는 잠금. `mutation.isPending`은 다음 렌더에야 바뀌어 같은 틱의 두 번째 누름을 막지 못한다.
  const issuingRef = useRef(false)
  const issue = (input: IssueDocumentInput) => {
    if (issuingRef.current) return
    issuingRef.current = true
    mutation.mutate(input, {
      onSettled: () => {
        issuingRef.current = false
      },
    })
  }

  return (
    <Page>
      <PageHeader title={t('menu.documents')} backTo={LIST_PATH} />
      {mutation.data ? (
        <IssuedView document={mutation.data} />
      ) : (
        <IssueForm initialType={initialType} pending={mutation.isPending} error={mutation.error} onSubmit={issue} />
      )}
    </Page>
  )
}

type IssueFormProps = {
  initialType: DocumentType
  pending: boolean
  error: ApiError | null
  onSubmit: (input: IssueDocumentInput) => void
}

/**
 * 고르는 값은 셋뿐이라 모두 한 화면에 펼쳐 둔다(단계 나누기 없음). 기본값만으로 바로 발급할 수 있게:
 * 기간은 지난달(마감된 달이 보통 필요한 달), 가맹점은 목록에서 고른 가맹점이 있으면 그 가맹점, 없으면 전체.
 * 가맹점이 1곳인 범위는 고를 것이 없어 가맹점 칸을 두지 않는다(필터 시트와 같은 규칙).
 */
function IssueForm({ initialType, pending, error, onSubmit }: IssueFormProps) {
  const t = useT()
  const locale = useLocale()
  const { scope } = useMerchantScope()
  const months = recentMonthKeys(MONTH_COUNT)
  const [type, setType] = useState(initialType)
  const [month, setMonth] = useState(() => months.at(1) ?? monthKeyOf(todayKey()))
  const [merchant, setMerchant] = useState<ScopeSelection | null>(() =>
    scope?.selected?.level === 'mid' ? scope.selected : null,
  )
  const [sheetOpen, setSheetOpen] = useState(false)
  const range = monthRange(month)
  const merchantName = merchant?.name ?? t('doc.allMerchants')

  return (
    <>
      <PageContent>
        <FormSection title={t('doc.form.type')}>
          <ChipGroup<DocumentType>
            label={t('doc.form.type')}
            options={DOCUMENT_TYPES.map((value) => ({ value, label: t(`doc.type.${value}`) }))}
            value={type}
            onValueChange={setType}
          />
          <p className="px-1 text-sm text-muted-foreground">{t(`doc.typeHint.${type}`)}</p>
        </FormSection>

        <FormSection title={t('doc.form.month')}>
          <ChipGroup
            label={t('doc.form.month')}
            options={months.map((value) => ({ value, label: formatYearMonth(value, locale) }))}
            value={month}
            onValueChange={setMonth}
          />
          {/* 진행 중인 달은 오늘까지만 담긴다. 칩 글자만으로는 알 수 없어 실제 날짜를 늘 보여 준다. */}
          <p className="px-1 text-sm text-muted-foreground tabular-nums" aria-live="polite">
            {t('txList.period.range', { from: formatDate(range.from, locale), to: formatDate(range.to, locale) })}
          </p>
        </FormSection>

        {scope?.selectable && (
          <FormSection title={t('doc.form.merchant')}>
            <Card padding="list">
              <RowList inset="none">
                <li>
                  <ListRow
                    title={<span className="break-words">{merchantName}</span>}
                    onClick={() => setSheetOpen(true)}
                    chevron
                    aria-haspopup="dialog"
                    aria-label={t('doc.form.merchantPick', { name: merchantName })}
                  />
                </li>
              </RowList>
            </Card>
            <DocumentMerchantSheet
              open={sheetOpen}
              onOpenChange={setSheetOpen}
              value={merchant}
              onChange={setMerchant}
            />
          </FormSection>
        )}
      </PageContent>

      <BottomActionBar>
        {error && (
          <Notice tone={isNotReady(error) ? 'info' : 'danger'} role="alert">
            {t(isNotReady(error) ? 'doc.form.notReady' : 'doc.form.error')}
          </Notice>
        )}
        <Button
          size="lg"
          className="w-full"
          disabled={pending}
          onClick={() => onSubmit({ type, ...range, scope: toScopeFilter(merchant) })}
        >
          {pending ? t('doc.form.submitting') : t('doc.form.submit')}
        </Button>
      </BottomActionBar>
    </>
  )
}

function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="px-1 text-base font-bold">{title}</h2>
      {children}
    </section>
  )
}

/**
 * 발급 완료: 무엇이 발급됐는지(종류·번호·기간·가맹점)를 서류 미리보기처럼 보여 준다. 값은 모두 서버 응답 기준이다.
 * 저장·공유 버튼은 두지 않는다: WebView는 내려받을 수 없고 앱 공유 시트 연결(브리지)이 없다. "준비 중" 시트를 여는 버튼은
 * 눌러 봐야 안 되는 것을 아는 막다른 길이라, 엑셀 내보내기 때와 같이 동작하지 않는 버튼은 빼고 한 줄로 알린다.
 */
function IssuedView({ document }: { document: IssuedDocument }) {
  const t = useT()
  const locale = useLocale()
  const navigate = useNavigate()
  const scopeLabel = useDocumentScopeLabel()
  const done = () => {
    if (!tryAcquireNavigation()) return
    if (canGoBackInHistory()) void navigate(-1)
    else void navigate(LIST_PATH, { replace: true })
  }

  return (
    <>
      <PageContent>
        <Card className="items-center gap-2 text-center" role="status">
          <CheckmarkCircle24Regular className="size-10 text-success" aria-hidden />
          <p className="text-2xl font-bold">{t('doc.done.title')}</p>
          <p className="text-base text-muted-foreground">{t(`doc.type.${document.type}`)}</p>
        </Card>

        <Section padding="list">
          <DetailList
            items={[
              { label: t('doc.done.number'), value: document.documentNumber },
              {
                label: t('doc.done.period'),
                value: formatYearMonth(monthKeyOf(document.from), locale),
                hint: t('txList.period.range', {
                  from: formatDate(document.from, locale),
                  to: formatDate(document.to, locale),
                }),
              },
              { label: t('doc.done.merchant'), value: scopeLabel(document.scopeName) },
              { label: t('doc.done.issuedAt'), value: formatDateTime(document.issuedAt, locale) },
            ]}
          />
        </Section>

        <Notice tone="warning" title={t('doc.sample.title')}>
          {t('doc.sample.body')} {t('doc.done.noFile')}
        </Notice>
      </PageContent>

      <BottomActionBar>
        <Button size="lg" className="w-full" onClick={done}>
          {t('doc.done.confirm')}
        </Button>
      </BottomActionBar>
    </>
  )
}

function UnknownDocumentType() {
  const t = useT()
  return (
    <Page>
      <PageHeader title={t('menu.documents')} backTo={LIST_PATH} />
      <PageContent>
        <Card padding="none">
          <EmptyState icon={magnifyingGlassIcon} title={t('doc.notFound')} />
        </Card>
      </PageContent>
    </Page>
  )
}
