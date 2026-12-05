import { useEffect, useState } from 'react';
import Modal from '@/components/dialogs/Modal';
import Button from '@/components/common/Button';
import { Select } from '@/components/forms/Select';
import { Field } from '@/components/forms/Inputs';
import { activeOptions } from '@/utils/constants';
import { clientRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';

export default function AssignClientModal({ client, users, onClose }) {
  const [userId, setUserId] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => setUserId(client?.assignedTo || ''), [client]);
  if (!client) return null;
  const save = async () => {
    setBusy(true);
    const res = await attempt(() => clientRepository.assign(client.id, userId), 'Client reassigned', client.name);
    setBusy(false);
    if (res.ok) onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      size='sm'
      title='Reassign client'
      description={client.name}
      footer={
        <>
          <Button variant='secondary' onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} loading={busy} disabled={!userId || userId === client.assignedTo}>
            Reassign
          </Button>
        </>
      }
    >
      <Field label='Looked after by' htmlFor='assign-user'>
        <Select id='assign-user' value={userId} onChange={setUserId} options={activeOptions(users)} />
      </Field>
    </Modal>
  );
}
