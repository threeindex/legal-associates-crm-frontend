import { X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { IconButton } from '@/components/common/Button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';

// Width classes repeat the sm: variant because the shadcn sheet base sets sm:max-w-sm.
const WIDTHS = {
  sm: 'max-w-md sm:max-w-md',
  md: 'max-w-xl sm:max-w-xl',
  lg: 'max-w-2xl sm:max-w-2xl',
  xl: 'max-w-4xl sm:max-w-4xl',
};

/** Side drawer on the shadcn Sheet primitive. */
export default function Drawer({
  open,
  onClose,
  title,
  description,
  width = 'md',
  children,
  footer,
  testId = 'drawer',
}) {
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose?.()}>
      <SheetContent
        side='right'
        showCloseButton={false}
        data-testid={testId}
        className={cn(
          'w-full gap-0 border-0 bg-white p-0 shadow-drawer safe-top',
          WIDTHS[width]
        )}
      >
        <div className='flex items-start justify-between gap-4 border-b border-line px-4 py-3.5 sm:px-6 sm:py-4'>
          <div className='min-w-0'>
            <SheetTitle className='text-base font-semibold text-ink sm:text-lg'>{title}</SheetTitle>
            {description ? <SheetDescription className='mt-0.5 text-xs text-ink-muted sm:text-[13px]'>{description}</SheetDescription> : null}
          </div>
          <IconButton icon={X} label='Close' size='sm' onClick={onClose} />
        </div>
        <div className={cn('min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5', !footer && 'pb-[calc(1rem+var(--safe-bottom))] sm:pb-5')}>
          {children}
        </div>
        {footer ? (
          <div className='flex flex-wrap items-center justify-end gap-2 border-t border-line bg-slate-50/70 px-4 py-3 pb-[calc(0.75rem+var(--safe-bottom))] sm:px-6 sm:py-3.5'>
            {footer}
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
