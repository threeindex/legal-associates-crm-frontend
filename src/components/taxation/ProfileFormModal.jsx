import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import Modal from '@/components/dialogs/Modal';
import Button from '@/components/common/Button';
import { FormField, applyRepoError } from '@/components/forms/FormKit';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { taxProfileRepository } from '@/services/repositories';

const schema = z.object({
  businessType: z.string().trim().min(2, 'Describe the business, for example Wholesale trading'),
  ownerName: z.string().trim().optional(),
  assignedTo: z.string().optional(),
  status: z.string().min(1),
  notes: z.string().optional(),
});

/** Creates or edits the tax profile of a client from the shared Client Master. */
export default function ProfileFormModal({ open, onClose, client, profile, onSaved }) {
  const auth = useAuth();
  const lookups = useLookups({ enabled: open });
  const { control, handleSubmit, reset, setError, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { businessType: '', ownerName: '', assignedTo: '', status: 'Active', notes: '' },
  });

  useEffect(() => {
    if (open) {
      reset({
        businessType: profile?.businessType || '',
        ownerName: profile?.ownerName ?? client?.contactPerson ?? '',
        assignedTo: profile?.assignedTo || (profile ? '' : auth.user?.id || ''),
        status: profile?.status || 'Active',
        notes: profile?.notes || '',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, profile?.id, client?.id]);

  const submit = async (values) => {
    try {
      const payload = { ...values, assignedTo: values.assignedTo || null };
      const saved = profile ? await taxProfileRepository.update(profile.id, payload) : await taxProfileRepository.create({ ...payload, clientId: client.id });
      toast.success(profile ? 'Tax profile updated' : 'Tax profile created', { description: client?.name });
      onSaved?.(saved);
      onClose();
    } catch (error) {
      toast.error(applyRepoError(error, setError));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      testId='profile-form'
      title={profile ? 'Edit tax profile' : 'Set up tax profile'}
      description={client ? `${client.name}. Identity details stay in the Client Master.` : undefined}
      footer={
        <>
          <Button variant='secondary' onClick={onClose} data-testid='profile-cancel'>
            Cancel
          </Button>
          <Button data-testid='profile-save' onClick={handleSubmit(submit)} loading={formState.isSubmitting}>
            {profile ? 'Save changes' : 'Create profile'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className='space-y-4' noValidate>
        <FormField control={control} name='businessType' label='Nature of business' required placeholder='Wholesale trading' />
        <div className='grid gap-4 sm:grid-cols-2'>
          <FormField control={control} name='ownerName' label='Proprietor or authorised signatory' />
          <FormField
            control={control}
            name='assignedTo'
            type='select'
            label='Responsible team member'
            allowClear
            placeholder='Unassigned'
            options={lookups.users.filter((u) => u.status === 'Active').map((u) => ({ value: u.id, label: u.name }))}
          />
        </div>
        {profile ? (
          <FormField control={control} name='status' type='select' label='Profile status' options={['Active', 'Inactive'].map((s) => ({ value: s, label: s }))} />
        ) : null}
        <FormField control={control} name='notes' type='textarea' rows={3} label='Working notes' placeholder='Files monthly. Needs input credit reconciliation.' />
      </form>
    </Modal>
  );
}
