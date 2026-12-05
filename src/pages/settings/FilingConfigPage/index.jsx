import { Pause, Pencil, Play, Plus, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { schema } from './schema';
import { toast } from 'sonner';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import { StatusBadge } from '@/components/common/Badge';
import { Note } from '@/components/common/States';
import DataTable from '@/components/tables/DataTable';
import Modal from '@/components/dialogs/Modal';
import { FormField, applyRepoError } from '@/components/forms/FormKit';
import { useQuery } from '@/hooks/useQuery';
import { filingTypeRepository, scheduleRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { FREQUENCIES } from '@/utils/filingEngine';

function FilingTypeModal({ open, onClose, type }) {
  const { control, handleSubmit, reset, setError, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', description: '', defaultFrequency: 'Monthly', dueMonthsAfterEnd: 1, dueDay: 20, status: 'Active' },
  });
  useEffect(() => {
    if (open) {
      reset({
        name: type?.name || '',
        description: type?.description || '',
        defaultFrequency: type?.defaultFrequency || 'Monthly',
        dueMonthsAfterEnd: type?.dueMonthsAfterEnd ?? 1,
        dueDay: type?.dueDay ?? 20,
        status: type?.status || 'Active',
      });
    }
  }, [open, type?.id, reset]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (values) => {
    try {
      if (type) await filingTypeRepository.update(type.id, values);
      else await filingTypeRepository.create(values);
      toast.success(type ? 'Filing saved' : 'Filing added', { description: values.name });
      onClose();
    } catch (error) {
      toast.error(applyRepoError(error, setError));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      testId='filing-type-modal'
      title={type ? 'Edit filing' : 'New filing'}
      description='The due date rule is applied to the end of every period.'
      footer={
        <>
          <Button variant='secondary' onClick={onClose} data-testid='filing-type-cancel'>
            Cancel
          </Button>
          <Button data-testid='filing-type-save' onClick={handleSubmit(submit)} loading={formState.isSubmitting}>
            {type ? 'Save changes' : 'Add filing'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className='space-y-4' noValidate>
        <FormField control={control} name='name' label='Filing name' required placeholder='GSTR-3B' />
        <FormField control={control} name='description' type='textarea' rows={2} label='Description' />
        <div className='grid gap-4 sm:grid-cols-2'>
          <FormField control={control} name='defaultFrequency' type='select' label='Usual frequency' options={FREQUENCIES.map((f) => ({ value: f, label: f }))} />
          <FormField control={control} name='status' type='select' label='Status' options={['Active', 'Inactive'].map((s) => ({ value: s, label: s }))} />
          <FormField control={control} name='dueMonthsAfterEnd' type='number' label='Due months after period end' hint='0 means the same month.' />
          <FormField control={control} name='dueDay' type='number' label='Due day of the month' hint='Shorter months use their last day.' />
        </div>
        {type ? <Note tone='info'>Changes apply to tasks generated from now on. Existing tasks keep their due dates.</Note> : null}
      </form>
    </Modal>
  );
}

export default function FilingConfigPage() {
  const query = useQuery(() => filingTypeRepository.list());
  const [modal, setModal] = useState({ open: false, type: null });

  const columns = [
    { accessorKey: 'name', header: 'Filing', cell: ({ row: { original: t } }) => <div className='min-w-0 max-w-xs'><p className='truncate font-semibold text-ink'>{t.name}</p><p className='truncate text-xs text-ink-muted'>{t.description}</p></div> },
    { accessorKey: 'defaultFrequency', header: 'Frequency' },
    { id: 'rule', header: 'Due date rule', accessorFn: (t) => `${t.dueMonthsAfterEnd}-${t.dueDay}`, cell: ({ row: { original: t } }) => `Day ${t.dueDay}, ${t.dueMonthsAfterEnd} month(s) after period end` },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];

  return (
    <div data-testid='settings-filing-config-page'>
      <PageHeader
        title='Filing configuration'
        subtitle='Filing types and the rules that set their due dates. Schedules on each client use these rules.'
        breadcrumbs={[{ label: 'Settings' }, { label: 'Filing Configuration' }]}
        actions={
          <>
            <Button
              variant='secondary'
              icon={RefreshCw}
              onClick={() => attempt(() => scheduleRepository.generateAll(), 'Filing tasks are up to date', 'Existing tasks are never duplicated.')}
            >
              Generate tasks
            </Button>
            <Button data-testid='filing-types-new' icon={Plus} onClick={() => setModal({ open: true, type: null })}>
              New filing
            </Button>
          </>
        }
      />
      <DataTable
        columns={columns}
        data={query.data || []}
        loading={query.loading && !query.data}
        canExport={false}
        searchPlaceholder='Search filings'
        onRowClick={(t) => setModal({ open: true, type: t })}
        rowActions={(t) => [
          { label: 'Edit', icon: Pencil, onClick: () => setModal({ open: true, type: t }) },
          { label: t.status === 'Active' ? 'Deactivate' : 'Activate', icon: t.status === 'Active' ? Pause : Play, onClick: () => attempt(() => filingTypeRepository.update(t.id, { status: t.status === 'Active' ? 'Inactive' : 'Active' }), t.status === 'Active' ? 'Filing deactivated' : 'Filing activated', t.name) },
        ]}
      />
      <FilingTypeModal open={modal.open} onClose={() => setModal({ open: false, type: null })} type={modal.type} />
    </div>
  );
}
