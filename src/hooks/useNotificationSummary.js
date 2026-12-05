import { useAuth } from '@/app/providers/authContext';
import { notificationRepository } from '@/services/repositories';
import { useQuery } from './useQuery';

const EMPTY = { latest: [], unreadCount: 0 };

/**
 * Newest notifications and the unread count for the bell and the mobile bar.
 * Both use this hook, and the GET cache turns their calls into one pair of requests.
 * Platform users have no notifications, so nothing is fetched for them.
 */
export function useNotificationSummary({ platform = false } = {}) {
  const auth = useAuth();
  const userId = auth.user?.id;
  const { data } = useQuery(() => notificationRepository.summary(), [userId], { enabled: !platform && !!userId });
  return data || EMPTY;
}
