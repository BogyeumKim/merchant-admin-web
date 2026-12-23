import { buildingStoreIcon } from '@/shared/ui/color-icons'
import { IconBadge } from '@/shared/ui/icon-badge'
import { Skeleton, SkeletonText } from '@/shared/ui/skeleton'

/**
 * 가맹점 한 곳 화면 맨 위의 상호·MID. 가맹점 정보와 정산 계좌·수수료가 같은 모양으로 "어느 가맹점인지"를 보여 준다.
 * 상호는 말줄임하지 않는다(긴 상호는 줄바꿈). 상호가 없으면 MID를 제목으로.
 */
export function MerchantHeading({ merchantId, merchantName }: { merchantId: string; merchantName?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="mb-3">
        <IconBadge icon={buildingStoreIcon} size="lg" />
      </div>
      <h2 className="text-2xl font-bold wrap-anywhere">{merchantName ?? merchantId}</h2>
      <p className="text-sm text-muted-foreground tabular-nums">{merchantId}</p>
    </div>
  )
}

/** 같은 틀(상호 2xl · MID sm)의 글자 줄 자리표시. */
export function MerchantHeadingSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-1">
      <Skeleton className="mb-3 size-12" />
      <SkeletonText size="2xl" className="w-3/5" />
      <SkeletonText size="sm" className="w-1/3" />
    </div>
  )
}
