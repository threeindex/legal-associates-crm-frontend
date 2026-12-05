import { cn } from '@/utils/cn';

const TONES = { brand: 'bg-brand', success: 'bg-success-600', warning: 'bg-warning-600', danger: 'bg-danger-600', violet: 'bg-violet-600', info: 'bg-info-600' };

/** Horizontal bar list for simple distributions. items: [{ label, value, display?, tone? }] */
export default function BarList({ items, empty = 'No data yet.', tone = 'brand' }) {
  if (!items.length) return <p className='py-6 text-center text-sm text-ink-muted'>{empty}</p>;
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className='space-y-3.5'>
      {items.map((i) => (
        <li key={i.label}>
          <div className='mb-1 flex items-center justify-between gap-3 text-sm'>
            <span className='min-w-0 truncate font-medium text-ink'>{i.label}</span>
            <span className='shrink-0 font-semibold text-ink-soft'>{i.display ?? i.value}</span>
          </div>
          <div className='h-2 overflow-hidden rounded-full bg-slate-100'>
            <div className={cn('h-full rounded-full transition-all', TONES[i.tone || tone])} style={{ width: `${Math.max((i.value / max) * 100, i.value ? 3 : 0)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
