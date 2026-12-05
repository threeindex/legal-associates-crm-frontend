import { toast } from 'sonner';

/**
 * Runs a repository call and reports the outcome with a toast.
 * Returns { ok, result, error } so callers can decide what to do next.
 */
export async function attempt(fn, successMessage, successDescription) {
  try {
    const result = await fn();
    if (successMessage) toast.success(successMessage, successDescription ? { description: successDescription } : undefined);
    return { ok: true, result };
  } catch (error) {
    toast.error(error?.message || 'Something went wrong. Please try again.');
    return { ok: false, error };
  }
}
