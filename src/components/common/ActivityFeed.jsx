import { History } from 'lucide-react';
import { EmptyState } from './States';
import Avatar from './Avatar';
import Badge from './Badge';
import { formatDateTime, relativeTime } from '@/utils/format';

const ACTION_TONES = {
  Created: 'success',
  'Payment recorded': 'success',
  Finalised: 'success',
  'Fee collected': 'success',
  Archived: 'neutral',
  Updated: 'brand',
  'Status changed': 'info',
  'Permissions changed': 'warning',
  'Watermark override': 'warning',
  'Due date overridden': 'warning',
  'Provisioning failed': 'danger',
};

/** Compact activity trail. Demo trail only, not a tamper proof audit log. */
export default function ActivityFeed({ entries = [], emptyText = 'No activity recorded yet.', limit }) {
  const rows = limit ? entries.slice(0, limit) : entries;
  if (!rows.length) return <EmptyState icon={History} title='No activity yet' description={emptyText} className='py-10' />;
  return (
    <ol className='divide-y divide-line'>
      {rows.map((e) => (
        <li key={e.id} className='flex gap-3 px-1 py-3.5'>
          <Avatar name={e.actorName} size='sm' />
          <div className='min-w-0 flex-1'>
            <div className='flex flex-wrap items-center gap-2'>
              <span className='text-sm font-semibold text-ink'>{e.actorName}</span>
              <Badge tone={ACTION_TONES[e.action] || 'neutral'}>{e.action}</Badge>
              <span className='text-xs text-ink-muted'>{e.entityType}</span>
            </div>
            <p className='mt-1 text-sm text-ink-soft'>{e.summary}</p>
            <p className='mt-1 text-xs text-ink-muted' title={formatDateTime(e.at)}>
              {e.entityLabel ? `${e.entityLabel}, ` : ''}
              {relativeTime(e.at)}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
