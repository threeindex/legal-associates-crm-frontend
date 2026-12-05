import { useEffect, useState } from 'react';
import Modal from '@/components/dialogs/Modal';
import Button from '@/components/common/Button';
import { Select } from '@/components/forms/Select';
import { Field } from '@/components/forms/Inputs';
import { activeOptions } from '@/utils/constants';
import { documentRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';

export default function AssignDocumentModal({ document, users, onClose }) {
  const [userId, setUserId] = useState('');
  useEffect(() => setUserId(document?.assignedTo || ''), [document]);
  if (!document) return null;
  const save = async () => {
    const res = await attempt(() => documentRepository.assign(document.id, userId), 'Document reassigned', document.documentNumber);
    if (res.ok) onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      testId='assign-document-modal'
      size='sm'
      title='Reassign document'
      description={`${document.documentNumber}, ${document.title}`}
      footer={
        <>
          <Button variant='secondary' onClick={onClose} data-testid='assign-document-cancel'>
            Cancel
          </Button>
          <Button data-testid='assign-document-save' onClick={save} disabled={!userId || userId === document.assignedTo}>
            Reassign
          </Button>
        </>
      }
    >
      <Field label='Assigned to' htmlFor='assign-doc-user' hint='The new owner receives an in app notification.'>
        <Select id='assign-doc-user' data-testid='assign-document-user' value={userId} onChange={setUserId} options={activeOptions(users)} />
      </Field>
    </Modal>
  );
}
