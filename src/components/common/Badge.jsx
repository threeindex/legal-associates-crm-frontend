import { cn } from '@/utils/cn';
import { STATUS_TONES } from '@/utils/status';
import { Badge as UiBadge } from '@/components/ui/badge';

const TONES = {
  neutral: 'bg-slate-100 text-slate-700',
  brand: 'bg-brand-100 text-brand-700',
  success: 'bg-success-50 text-success-700',
  warning: 'bg-warning-50 text-warning-700',
  danger: 'bg-danger-50 text-danger-700',
  info: 'bg-info-50 text-info-700',
  violet: 'bg-violet-50 text-violet-600',
  dark: 'bg-navy text-white',
};

const DOTS = {
  neutral: 'bg-slate-400',
  brand: 'bg-brand',
  success: 'bg-success-600',
  warning: 'bg-warning-600',
  danger: 'bg-danger-600',
  info: 'bg-info-600',
  violet: 'bg-violet-600',
  dark: 'bg-white',
};

/** Status pill on the shadcn Badge primitive. tone sets the palette, dot adds a leading dot. */
export default function Badge({ tone = 'neutral', dot = false, className, children }) {
  return (
    <UiBadge className={cn('gap-1.5 px-2.5 py-0.5 text-xs font-semibold', TONES[tone], className)}>
      {dot ? <span className={cn('h-1.5 w-1.5 rounded-full', DOTS[tone])} /> : null}
      {children}
    </UiBadge>
  );
}

export function StatusBadge({ status, className }) {
  if (!status) return null;
  return (
    <Badge tone={STATUS_TONES[status] || 'neutral'} dot className={className}>
      {status}
    </Badge>
  );
}
