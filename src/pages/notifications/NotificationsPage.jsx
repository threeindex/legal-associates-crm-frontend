import { Bell, CheckCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import { Segmented } from '@/components/common/Tabs';
import Badge from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { EmptyState, Note } from '@/components/common/States';
import QueryBoundary from '@/components/common/QueryBoundary';
import { Select } from '@/components/forms/Select';
import { useAuth } from '@/app/providers/authContext';
import { useQuery } from '@/hooks/useQuery';
import { notificationRepository } from '@/services/repositories';
import { cn } from '@/utils/cn';
import { relativeTime } from '@/utils/format';
import { NOTIFICATION_ICONS } from '@/utils/notificationIcons';

export default function NotificationsPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [view, setView] = useState('all');
  const [category, setCategory] = useState('');
  const query = useQuery(() => notificationRepository.listForUser(auth.user.id), [auth.user.id]);

  const rows = useMemo(() => (query.data || []).filter((n) => (view === 'all' || !n.read) && (!category || n.category === category)), [query.data, view, category]);
  const categories = [...new Set((query.data || []).map((n) => n.category))];
  const unread = (query.data || []).filter((n) => !n.read).length;

  const open = async (n) => {
    if (!n.read) await notificationRepository.markRead(n.id, true);
    if (n.link) navigate(n.link);
  };

  return (
    <div data-testid='notifications-page'>
      <PageHeader
        title='Notifications'
        subtitle='Reminders, assignments and updates for you.'
        actions={
          <Button variant='secondary' icon={CheckCheck} disabled={!unread} onClick={() => notificationRepository.markAllRead(auth.user.id)}>
            Mark all as read
          </Button>
        }
      />
      <Note tone='info' className='mb-5'>
        Notifications appear here for reminders, assignments and updates.
      </Note>
      <div className='mb-4 flex flex-wrap items-center gap-3'>
        <Segmented
          value={view}
          onChange={setView}
          options={[
            { value: 'all', label: 'All' },
            { value: 'unread', label: `Unread${unread ? ` (${unread})` : ''}` },
          ]}
        />
        <div className='w-48'>
          <Select value={category} onChange={setCategory} allowClear placeholder='All categories' options={categories.map((c) => ({ value: c, label: c }))} />
        </div>
      </div>
      <QueryBoundary query={query}>
        {() => (
          <Card className='overflow-hidden'>
            {rows.length ? (
              <ul className='divide-y divide-line'>
                {rows.map((n) => {
                  const Icon = NOTIFICATION_ICONS[n.category] || Bell;
                  return (
                    <li key={n.id}>
                      <button type='button' onClick={() => open(n)} className={cn('flex w-full items-start gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50', !n.read && 'bg-brand-50/40')}>
                        <span className={cn('mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full', n.read ? 'bg-slate-100 text-slate-500' : 'bg-brand-100 text-brand-700')}>
                          <Icon size={18} />
                        </span>
                        <span className='min-w-0 flex-1'>
                          <span className='flex flex-wrap items-center gap-2'>
                            <span className={cn('text-sm text-ink', !n.read && 'font-semibold')}>{n.title}</span>
                            <Badge tone='neutral'>{n.category}</Badge>
                            {!n.read ? <span className='h-2 w-2 rounded-full bg-brand' aria-label='Unread' /> : null}
                          </span>
                          <span className='mt-0.5 block text-[13px] text-ink-soft'>{n.body}</span>
                          <span className='mt-1 block text-xs text-ink-muted'>{relativeTime(n.createdAt)}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState icon={Bell} title={view === 'unread' ? 'You are all caught up' : 'No notifications yet'} description='New reminders and assignments will show up here.' />
            )}
          </Card>
        )}
      </QueryBoundary>
    </div>
  );
}
