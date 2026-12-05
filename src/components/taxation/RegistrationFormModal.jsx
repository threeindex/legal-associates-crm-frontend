import { useEffect, useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import Modal from '@/components/dialogs/Modal';
import Button from '@/components/common/Button';
import { Note } from '@/components/common/States';
import { FormField, applyRepoError } from '@/components/forms/FormKit';
import { useLookups } from '@/hooks/useLookups';
import { registrationRepository } from '@/services/repositories';
import { REGISTRATION_STATUSES, REGISTRATION_TYPES, STATE_OPTIONS, stateCodeOf } from '@/utils/constants';
import { today } from '@/utils/format';

const GSTIN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const schema = z
  .object({
    taxProfileId: z.string().min(1, 'Choose the client'),
    type: z.string().min(1, 'Choose a registration type'),
    registrationNumber: z.string().trim().min(1, 'Enter the registration number'),
    state: z.string().min(1, 'Choose the state'),
    registrationDate: z.string().optional(),
    status: z.string().min(1),
  })
  .superRefine((v, ctx) => {
    if (v.type.startsWith('GST') && v.registrationNumber) {
      if (!GSTIN.test(v.registrationNumber)) {
        ctx.addIssue({ code: 'custom', path: ['registrationNumber'], message: 'GSTIN must be 15 characters, for example 27ABCDE1234F1Z5' });
      } else if (v.state && v.registrationNumber.slice(0, 2) !== stateCodeOf(v.state)) {
        ctx.addIssue({ code: 'custom', path: ['state'], message: `The GSTIN starts with ${v.registrationNumber.slice(0, 2)}, which does not match this state` });
      }
    }
  });

/** Add or edit a tax registration. Pass `profile` when the client is already known, else `profiles` to pick from. */
export default function RegistrationFormModal({ open, onClose, registration, profile, profiles = [], onSaved }) {
  const lookups = useLookups({ clients: true, enabled: open });
  const { control, handleSubmit, reset, setError, setValue, getValues, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { taxProfileId: '', type: 'GST Regular', registrationNumber: '', state: '', registrationDate: today(), status: 'Active' },
  });
  const [number, type, state, taxProfileId] = useWatch({ control, name: ['registrationNumber', 'type', 'state', 'taxProfileId'] });

  useEffect(() => {
    if (open) {
      reset({
        taxProfileId: registration?.taxProfileId || profile?.id || '',
        type: registration?.type || 'GST Regular',
        registrationNumber: registration?.registrationNumber || '',
        state: registration?.state || '',
        registrationDate: registration?.registrationDate || (registration ? '' : today()),
        status: registration?.status || 'Active',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, registration?.id, profile?.id]);

  // A GSTIN starts with the state code, so suggest the state while typing.
  useEffect(() => {
    if (!open || registration || !type?.startsWith('GST') || state) return;
    const code = (number || '').slice(0, 2);
    const match = STATE_OPTIONS.find((s) => s.label.endsWith(`(${code})`));
    if (code.length === 2 && match) setValue('state', match.value);
  }, [open, registration, type, number, state, setValue]);

  const stateDirty = formState.dirtyFields.state;
  useEffect(() => {
    if (!open || registration || stateDirty) return;
    const owner = profile || profiles.find((p) => p.id === taxProfileId);
    const clientState = lookups.clientsById[owner?.clientId]?.state;
    if (clientState && getValues('state') !== clientState) setValue('state', clientState);
  }, [open, registration, stateDirty, profile, profiles, taxProfileId, lookups.clientsById, getValues, setValue]);

  const profileOptions = useMemo(
    () => profiles.map((p) => ({ value: p.id, label: lookups.clientName(p.clientId) })).sort((a, b) => a.label.localeCompare(b.label)),
    [profiles, lookups]
  );

  const submit = async (values) => {
    const owner = profile || profiles.find((p) => p.id === values.taxProfileId);
    try {
      const payload = { ...values, registrationDate: values.registrationDate || null, clientId: owner?.clientId };
      const saved = registration ? await registrationRepository.update(registration.id, payload) : await registrationRepository.create(payload);
      toast.success(registration ? 'Registration updated' : 'Registration added', { description: saved.registrationNumber });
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
      testId='registration-form'
      title={registration ? 'Edit registration' : 'Add registration'}
      description='Each registration can have its own filing schedules.'
      footer={
        <>
          <Button variant='secondary' onClick={onClose} data-testid='registration-cancel'>
            Cancel
          </Button>
          <Button data-testid='registration-save' onClick={handleSubmit(submit)} loading={formState.isSubmitting}>
            {registration ? 'Save changes' : 'Add registration'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className='space-y-4' noValidate>
        {!profile ? (
          <FormField control={control} name='taxProfileId' type='select' label='Client' required options={profileOptions} disabled={!!registration} hint='Only clients with a tax profile are listed.' />
        ) : null}
        <div className='grid gap-4 sm:grid-cols-2'>
          <FormField control={control} name='type' type='select' label='Registration type' required options={REGISTRATION_TYPES.map((t) => ({ value: t, label: t }))} />
          <FormField control={control} name='status' type='select' label='Status' options={REGISTRATION_STATUSES.map((t) => ({ value: t, label: t }))} />
        </div>
        <FormField control={control} name='registrationNumber' label='Registration number' required placeholder='27ABCDE1234F1Z5' transform={(v) => v.toUpperCase().replace(/\s/g, '')} maxLength={15} />
        <div className='grid gap-4 sm:grid-cols-2'>
          <FormField control={control} name='state' type='select' label='State' required options={STATE_OPTIONS} />
          <FormField control={control} name='registrationDate' type='date' label='Registration date' />
        </div>
        <Note tone='info'>Suspending or cancelling a registration stops new filing tasks for it. Existing tasks stay in the history.</Note>
      </form>
    </Modal>
  );
}
