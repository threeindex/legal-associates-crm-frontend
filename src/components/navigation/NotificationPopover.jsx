import { Bell, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '@/components/common/States';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useAuth } from '@/app/providers/authContext';
import { notificationRepository } from '@/services/repositories';
import { cn } from '@/utils/cn';
import { relativeTime } from '@/utils/format';
import { NOTIFICATION_ICONS } from '@/utils/notificationIcons';

/** How many of the newest notifications the popover lists. The full list lives on the Notifications page. */
const LATEST_COUNT = 8;

/**
 * Popover opened from the topbar bell. It lists the newest notifications; choosing one marks it
 * read and goes to its detail, and "View all" opens the full Notifications page.
 * `children` is the bell button, used as the popover trigger.
 */
export default function NotificationPopover({ open, onOpenChange, notifications = [], unreadCount = 0, children }) {
  const auth = useAuth();
  const navigate = useNavigate();
  const unread = unreadCount;
  const latest = notifications.slice(0, LATEST_COUNT);

  const close = () => onOpenChange(false);

  const openNotification = async (n) => {
    close();
    if (!n.read) await notificationRepository.markRead(n.id, true);
    if (n.link) navigate(n.link);
  };

  const viewAll = () => {
    close();
    navigate('/notifications');
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        align='end'
        sideOffset={10}
        className='z-[70] w-[min(26rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-line bg-white p-0 shadow-pop'
      >
        <div className='flex items-center justify-between gap-3 border-b border-line px-4 py-3'>
          <div className='flex items-center gap-2'>
            <h2 className='text-sm font-semibold text-ink'>Notifications</h2>
            {unread ? (
              <span className='rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-semibold text-brand-700'>{unread} new</span>
            ) : null}
          </div>
          <button
            type='button'
            disabled={!unread}
            onClick={() => notificationRepository.markAllRead(auth.user.id)}
            className='inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-brand hover:bg-brand-50 disabled:cursor-not-allowed disabled:text-ink-faint disabled:hover:bg-transparent'
          >
            <CheckCheck size={14} /> Mark all as read
          </button>
        </div>

        {latest.length ? (
          <ul className='max-h-[min(26rem,60vh)] divide-y divide-line overflow-y-auto'>
            {latest.map((n) => {
              const Icon = NOTIFICATION_ICONS[n.category] || Bell;
              return (
                <li key={n.id}>
                  <button
                    type='button'
                    onClick={() => openNotification(n)}
                    className={cn('flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50', !n.read && 'bg-brand-50/50')}
                  >
                    <span
                      className={cn(
                        'mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                        n.read ? 'bg-slate-100 text-slate-500' : 'bg-brand-100 text-brand-700'
                      )}
                    >
                      <Icon size={16} />
                    </span>
                    <span className='min-w-0 flex-1'>
                      <span className='flex items-start justify-between gap-2'>
                        <span className={cn('text-[13px] leading-snug text-ink', !n.read && 'font-semibold')}>{n.title}</span>
                        {!n.read ? <span className='mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand' aria-label='Unread' /> : null}
                      </span>
                      <span className='mt-0.5 line-clamp-2 block text-xs text-ink-soft'>{n.body}</span>
                      <span className='mt-1 block text-[11px] text-ink-muted'>
                        {n.category} &middot; {relativeTime(n.createdAt)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState icon={Bell} title='No notifications yet' description='New reminders and assignments will show up here.' />
        )}

        <div className='border-t border-line bg-slate-50/60 p-2'>
          <button
            type='button'
            onClick={viewAll}
            className='w-full rounded-md py-2 text-center text-[13px] font-semibold text-brand hover:bg-brand-50'
          >
            View all notifications
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
