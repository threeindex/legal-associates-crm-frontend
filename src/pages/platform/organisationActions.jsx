import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import { organisationRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';

export function StatusConfirm({ confirm, onClose }) {
  if (!confirm) return null;
  const { org, next } = confirm;
  const activating = next === 'Active';
  return (
    <ConfirmDialog
      open
      onClose={onClose}
      tone={activating ? 'primary' : 'danger'}
      title={activating ? `Activate ${org.name}?` : `Deactivate ${org.name}?`}
      description={
        activating
          ? 'Users of this organisation will be able to sign in again.'
          : 'New sign ins and business access will be blocked for every user in this organisation. The database and all records are kept.'
      }
      confirmLabel={activating ? 'Activate' : 'Deactivate'}
      onConfirm={async () => {
        await attempt(() => organisationRepository.setStatus(org.id, next), activating ? 'Organisation activated' : 'Organisation deactivated');
      }}
    />
  );
}

