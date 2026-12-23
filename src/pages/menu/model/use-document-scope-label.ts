import { useMerchantScope } from '@/entities/merchant'
import { useT } from '@/shared/i18n'

/**
 * 서류의 가맹점 칸 글자. 서버가 준 이름(`scopeName`)이 없으면 범위 전체라는 뜻인데,
 * 범위가 1곳이면 "전체 가맹점"이 아니라 그 가맹점 이름(범위 표시 이름 = 그 상호)을 보여 준다.
 * 계정 종류가 아니라 범위의 가맹점 수로만 가른다.
 */
export function useDocumentScopeLabel(): (scopeName: string | null) => string {
  const t = useT()
  const { scope } = useMerchantScope()
  const onlyName = scope?.merchantCount === 1 ? scope.displayName : null
  const wholeScope = onlyName ?? t('doc.allMerchants')
  return (scopeName) => scopeName ?? wholeScope
}
