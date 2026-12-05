import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import Modal from '@/components/dialogs/Modal';
import Button from '@/components/common/Button';
import { Note } from '@/components/common/States';
import { FormField, applyRepoError } from '@/components/forms/FormKit';
import { referralRepository } from '@/services/repositories';
import { REFERRAL_TYPES } from '@/utils/constants';
import { normaliseMobile } from '@/utils/format';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter the referral name'),
  mobile: z.string().trim().regex(/^\d{10}$/, 'Enter a 10 digit mobile number'),
  type: z.string().min(1, 'Choose a type'),
  notes: z.string().optional(),
});

export default function ReferralFormModal({ open, onClose, referral, defaults, onSaved }) {
  const { control, handleSubmit, reset, setError, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', mobile: '', type: 'Broker', notes: '' },
  });
  const [duplicates, setDuplicates] = useState([]);
  const [name, mobile] = useWatch({ control, name: ['name', 'mobile'] });

  useEffect(() => {
    if (open) {
      reset({
        name: referral?.name || defaults?.name || '',
        mobile: referral?.mobile || '',
        type: referral?.type || 'Broker',
        notes: referral?.notes || '',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, referral?.id]);

  useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    const timer = setTimeout(async () => {
      const found = await referralRepository.findDuplicates({ name, mobile: normaliseMobile(mobile || '').length === 10 ? mobile : '' }, referral?.id);
      if (alive) setDuplicates(found);
    }, 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [open, name, mobile, referral?.id]);

  const strong = duplicates.filter((d) => d.level === 'strong');
  const possible = duplicates.filter((d) => d.level !== 'strong');

  const submit = async (values) => {
    try {
      const saved = referral ? await referralRepository.update(referral.id, values) : await referralRepository.create(values);
      toast.success(referral ? 'Referral updated' : 'Referral added', { description: saved.name });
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
      testId='referral-form'
      title={referral ? 'Edit referral' : 'Add referral'}
      description='People and firms who bring you clients. Referrals are kept separate from the client master.'
      footer={
        <>
          <Button variant='secondary' onClick={onClose} data-testid='referral-cancel'>
            Cancel
          </Button>
          <Button data-testid='referral-save' onClick={handleSubmit(submit)} loading={formState.isSubmitting} disabled={strong.length > 0} disabledReason='Fix the duplicate mobile number first'>
            {referral ? 'Save changes' : 'Add referral'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className='space-y-4' noValidate>
        {strong.length ? (
          <Note tone='danger' title='This mobile number already belongs to a referral'>
            {strong.map((d) => (
              <Link key={d.referral.id} to={`/referrals/${d.referral.id}`} onClick={onClose} className='font-semibold underline'>
                {d.referral.name}
              </Link>
            ))}
          </Note>
        ) : possible.length ? (
          <Note tone='warning' title='A referral with a similar name exists'>
            {possible.map((d) => d.referral.name).join(', ')}. You can still continue if this is a different person.
          </Note>
        ) : null}
        <FormField control={control} name='name' label='Name' required placeholder='Mahesh Kulkarni' />
        <div className='grid gap-4 sm:grid-cols-2'>
          <FormField control={control} name='mobile' type='tel' label='Mobile' required placeholder='9876543210' transform={(v) => v.replace(/\D/g, '').slice(0, 10)} />
          <FormField control={control} name='type' type='select' label='Type' options={REFERRAL_TYPES.map((t) => ({ value: t, label: t }))} required />
        </div>
        <FormField control={control} name='notes' type='textarea' rows={3} label='Notes' placeholder='How this person works with the firm' />
      </form>
    </Modal>
  );
}
