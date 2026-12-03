import { Skeleton } from '@/shared/ui/skeleton'

/**
 * 가맹점 한 곳 화면 맨 위의 상호·MID. 가맹점 정보와 정산 계좌·수수료가 같은 모양으로 "어느 가맹점인지"를 보여 준다.
 * 상호는 말줄임하지 않는다(긴 상호는 줄바꿈). 상호가 없으면 MID를 제목으로.
 */
export function MerchantHeading({ merchantId, merchantName }: { merchantId: string; merchantName?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-2xl font-bold break-words">{merchantName ?? merchantId}</h2>
      <p className="text-sm text-muted-foreground tabular-nums">{merchantId}</p>
    </div>
  )
}

export function MerchantHeadingSkeleton() {
  return (
    <>
      <Skeleton className="h-7 w-3/5" />
      <Skeleton className="h-4 w-1/3" />
    </>
  )
}
