import { X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { IconButton } from '@/components/common/Button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

// Size classes repeat the sm: variant because the shadcn dialog base sets sm:max-w-lg.
const SIZES = {
  sm: 'max-w-md sm:max-w-md',
  md: 'max-w-xl sm:max-w-xl',
  lg: 'max-w-3xl sm:max-w-3xl',
  xl: 'max-w-5xl sm:max-w-5xl',
};

/** Modal on the shadcn Dialog primitive. Bottom sheet on phones, centred on larger screens. */
export default function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  children,
  footer,
  className,
  testId = 'modal',
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose?.()}>
      <DialogContent
        showCloseButton={false}
        data-testid={testId}
        className={cn(
          'top-auto bottom-0 flex max-h-[92dvh] w-full translate-y-0 flex-col gap-0 rounded-t-2xl rounded-b-none border-0 bg-white p-0 shadow-pop sm:top-[50%] sm:bottom-auto sm:max-h-[90dvh] sm:translate-y-[-50%] sm:rounded-2xl',
          SIZES[size],
          className
        )}
      >
        <div className='flex justify-center pt-2.5 pb-0.5 sm:hidden'>
          <span className='h-1 w-10 rounded-full bg-slate-300' aria-hidden='true' />
        </div>
        <div className='flex items-start justify-between gap-4 border-b border-line px-4 py-3.5 sm:px-6 sm:py-4'>
          <div className='min-w-0'>
            <DialogTitle className='text-base font-semibold text-ink sm:text-lg'>{title}</DialogTitle>
            {description ? <DialogDescription className='mt-0.5 text-xs text-ink-muted sm:text-[13px]'>{description}</DialogDescription> : null}
          </div>
          <IconButton icon={X} label='Close' size='sm' onClick={onClose} />
        </div>
        <div className={cn('min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5', !footer && 'pb-[calc(1rem+var(--safe-bottom))] sm:pb-5')}>
          {children}
        </div>
        {footer ? (
          <div className='flex flex-wrap items-center justify-end gap-2 border-t border-line bg-slate-50/70 px-4 py-3 pb-[calc(0.75rem+var(--safe-bottom))] sm:rounded-b-2xl sm:px-6 sm:py-3.5'>
            {footer}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
