import { cn } from 'cn'
import { SpinnerIos20Regular } from '@fluentui/react-icons/headless/svg/spinner-ios'

function Spinner({ className, ...props }: React.ComponentProps<'svg'>) {
  return (
    <SpinnerIos20Regular
      data-slot="spinner"
      role="status"
      aria-label="Loading"
      className={cn('size-4 animate-spin', className)}
      {...props}
    />
  )
}

export { Spinner }
