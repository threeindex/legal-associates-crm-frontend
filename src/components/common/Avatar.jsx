import { cn } from '@/utils/cn';
import { initials } from '@/utils/format';

const PALETTE = [
  'bg-brand-100 text-brand-700',
  'bg-success-50 text-success-700',
  'bg-warning-50 text-warning-700',
  'bg-violet-50 text-violet-600',
  'bg-info-50 text-info-700',
  'bg-danger-50 text-danger-700',
];

function hash(text = '') {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

export default function Avatar({ name, size = 'md', className }) {
  const dims = { sm: 'h-7 w-7 text-[11px]', md: 'h-9 w-9 text-xs', lg: 'h-12 w-12 text-sm', xl: 'h-16 w-16 text-lg' }[size];
  return (
    <span
      aria-hidden='true'
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-bold',
        PALETTE[hash(name) % PALETTE.length],
        dims,
        className
      )}
    >
      {initials(name)}
    </span>
  );
}

export function PersonCell({ name, subtitle }) {
  return (
    <div className='flex min-w-0 items-center gap-3'>
      <Avatar name={name} size='sm' />
      <div className='min-w-0'>
        <p className='truncate text-sm font-semibold text-ink'>{name}</p>
        {subtitle ? <p className='truncate text-xs text-ink-muted'>{subtitle}</p> : null}
      </div>
    </div>
  );
}
