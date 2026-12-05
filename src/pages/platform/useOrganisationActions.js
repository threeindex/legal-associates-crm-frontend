import { useState } from 'react';
import { organisationRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';

export function useOrganisationActions() {
  const [confirm, setConfirm] = useState(null);
  const retry = (org) => attempt(() => organisationRepository.retryProvisioning(org.id), 'Provisioning completed', `${org.name} is ready and active.`);
  const resetPassword = (org) =>
    attempt(() => organisationRepository.initiatePasswordReset(org.id), 'Password reset initiated', 'Demo only. No email was sent and no password was shown.');
  return { confirm, setConfirm, retry, resetPassword };
}
