import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import Modal from '@/components/dialogs/Modal';
import Button from '@/components/common/Button';
import { Note } from '@/components/common/States';
import { FormField, applyRepoError } from '@/components/forms/FormKit';
import { useQuery } from '@/hooks/useQuery';
import { useLookups } from '@/hooks/useLookups';
import { filingTypeRepository, scheduleRepository } from '@/services/repositories';
import { FREQUENCIES } from '@/utils/filingEngine';
import { today } from '@/utils/format';

const schema = z
  .object({
    filingTypeId: z.string().min(1, 'Choose the filing'),
    frequency: z.string().min(1, 'Choose how often it repeats'),
    customMonths: z.union([z.string(), z.number()]).optional(),
    assignedTo: z.string().optional(),
    effectiveFrom: z.string().min(1, 'Choose the start date'),
  })
  .superRefine((v, ctx) => {
    if (v.frequency === 'Custom' && !(Number(v.customMonths) >= 1 && Number(v.customMonths) <= 24)) {
      ctx.addIssue({ code: 'custom', path: ['customMonths'], message: 'Enter a cycle between 1 and 24 months' });
    }
  });

/** Creates a recurring filing schedule for a registration and generates the upcoming tasks. */
export default function ScheduleFormModal({ open, onClose, registration, defaultAssignee, onSaved }) {
  const lookups = useLookups({ enabled: open });
  const types = useQuery(() => filingTypeRepository.list(), [], { enabled: open });
  const { control, handleSubmit, reset, setError, setValue, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { filingTypeId: '', frequency: 'Monthly', customMonths: '', assignedTo: '', effectiveFrom: today() },
  });
  const [filingTypeId, frequency] = useWatch({ control, name: ['filingTypeId', 'frequency'] });
  const type = (types.data || []).find((t) => t.id === filingTypeId);

  useEffect(() => {
    if (open) reset({ filingTypeId: '', frequency: 'Monthly', customMonths: '', assignedTo: defaultAssignee || '', effectiveFrom: today() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, registration?.id]);

  useEffect(() => {
    if (type?.defaultFrequency) setValue('frequency', type.defaultFrequency);
  }, [type?.id, type?.defaultFrequency, setValue]);

  const submit = async (values) => {
    try {
      const saved = await scheduleRepository.create({
        registrationId: registration.id,
        filingTypeId: values.filingTypeId,
        frequency: values.frequency,
        customMonths: values.frequency === 'Custom' ? Number(values.customMonths) : undefined,
        assignedTo: values.assignedTo || null,
        effectiveFrom: values.effectiveFrom,
      });
      toast.success('Filing schedule added', { description: `${saved.generated} task(s) created for the coming weeks.` });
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
      testId='schedule-form'
      title='Add filing schedule'
      description={registration ? `For registration ${registration.registrationNumber}` : undefined}
      footer={
        <>
          <Button variant='secondary' onClick={onClose} data-testid='schedule-cancel'>
            Cancel
          </Button>
          <Button data-testid='schedule-save' onClick={handleSubmit(submit)} loading={formState.isSubmitting}>
            Add schedule
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className='space-y-4' noValidate>
        <FormField
          control={control}
          name='filingTypeId'
          type='select'
          label='Filing'
          required
          options={(types.data || []).filter((t) => t.status === 'Active').map((t) => ({ value: t.id, label: t.name, description: t.description }))}
        />
        <div className='grid gap-4 sm:grid-cols-2'>
          <FormField control={control} name='frequency' type='select' label='Repeats' required options={FREQUENCIES.map((f) => ({ value: f, label: f }))} />
          {frequency === 'Custom' ? <FormField control={control} name='customMonths' type='number' label='Cycle in months' required min='1' max='24' /> : <div />}
        </div>
        <div className='grid gap-4 sm:grid-cols-2'>
          <FormField
            control={control}
            name='assignedTo'
            type='select'
            label='Assigned to'
            allowClear
            placeholder='Unassigned'
            options={lookups.users.filter((u) => u.status === 'Active').map((u) => ({ value: u.id, label: u.name }))}
          />
          <FormField control={control} name='effectiveFrom' type='date' label='Starts from' required />
        </div>
        {type ? (
          <Note tone='info'>
            {type.name} falls due {type.dueMonthsAfterEnd} month(s) after each period ends, on day {type.dueDay}. Tasks are created for the next 40 days now and again whenever you generate tasks. Running it twice never creates duplicates.
          </Note>
        ) : null}
      </form>
    </Modal>
  );
}
