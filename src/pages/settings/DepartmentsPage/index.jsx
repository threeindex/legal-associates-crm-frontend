import { Pencil, Plus, Power, PowerOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { schema } from './schema';
import { toast } from 'sonner';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import { StatusBadge } from '@/components/common/Badge';
import DataTable from '@/components/tables/DataTable';
import Modal from '@/components/dialogs/Modal';
import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import { FormField, applyRepoError } from '@/components/forms/FormKit';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { branchRepository, departmentRepository, userRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';

function DepartmentModal({ open, department, onClose }) {
  const { control, handleSubmit, reset, setError, formState } = useForm({ resolver: zodResolver(schema), defaultValues: { name: '', code: '', description: '' } });
  useEffect(() => {
    if (open) reset({ name: department?.name || '', code: department?.code || '', description: department?.description || '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, department?.id]);
  const submit = async (values) => {
    try {
      const payload = { ...values, code: values.code.toUpperCase() };
      if (department) await departmentRepository.update(department.id, payload);
      else await departmentRepository.create({ ...payload, status: 'Active' });
      toast.success(department ? 'Department updated' : 'Department added', { description: values.name });
      onClose();
    } catch (error) {
      toast.error(applyRepoError(error, setError));
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      testId='department-modal'
      title={department ? 'Edit department' : 'Add department'}
      footer={
        <>
          <Button variant='secondary' onClick={onClose} data-testid='department-cancel'>
            Cancel
          </Button>
          <Button data-testid='department-save' onClick={handleSubmit(submit)} loading={formState.isSubmitting}>
            {department ? 'Save changes' : 'Add department'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className='space-y-4' noValidate>
        <div className='grid gap-4 sm:grid-cols-3'>
          <FormField control={control} name='name' label='Department name' required className='sm:col-span-2' />
          <FormField control={control} name='code' label='Code' required transform={(v) => v.toUpperCase().replace(/[^A-Z0-9]/g, '')} />
        </div>
        <FormField control={control} name='description' type='textarea' rows={3} label='What this department does' />
      </form>
    </Modal>
  );
}

export default function DepartmentsPage() {
  const auth = useAuth();
  const lookups = useLookups();
  const deptsQuery = useQuery(() => departmentRepository.list());
  const branchesQuery = useQuery(() => branchRepository.list().catch(() => []));
  const usersQuery = useQuery(() => (auth.can('users.view') ? userRepository.list().catch(() => []) : Promise.resolve([])), [auth.user?.id]);
  const [modal, setModal] = useState({ open: false, department: null });
  const [deactivating, setDeactivating] = useState(null);
  const allBranches = branchesQuery.data?.length ? branchesQuery.data : lookups.branches;
  const allUsers = usersQuery.data?.length ? usersQuery.data : lookups.users;

  const columns = [
    {
      id: 'name',
      header: 'Department',
      accessorFn: (d) => `${d.name} ${d.code} ${d.description}`,
      cell: ({ row: { original: d } }) => (
        <div className='min-w-0'>
          <p className='font-semibold text-ink'>{d.name}</p>
          <p className='text-xs text-ink-muted'>{d.description}</p>
        </div>
      ),
    },
    { accessorKey: 'code', header: 'Code' },
    { id: 'branches', header: 'Branches', accessorFn: (d) => allBranches.filter((b) => (b.enabledDepartments || b.departmentIds || []).includes(d.id)).length, meta: { className: 'text-right' } },
    { id: 'users', header: 'Users', accessorFn: (d) => allUsers.filter((u) => u.status === 'Active' && (u.departmentIds || []).includes(d.id)).length, meta: { className: 'text-right' } },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];

  return (
    <div data-testid='settings-departments-page'>
      <PageHeader
        title='Departments'
        subtitle='Legal and Taxation unlock business modules. Other departments group people for access and reporting.'
        actions={
          <Button data-testid='departments-new' icon={Plus} onClick={() => setModal({ open: true, department: null })}>
            Add department
          </Button>
        }
      />
      <DataTable
        columns={columns}
        data={deptsQuery.data || []}
        loading={(deptsQuery.loading && !deptsQuery.data) || lookups.loading}
        searchPlaceholder='Search departments'
        rowActions={(d) => [
          { label: 'Edit', icon: Pencil, onClick: () => setModal({ open: true, department: d }) },
          {
            label: 'Deactivate',
            icon: PowerOff,
            danger: true,
            hidden: d.status !== 'Active',
            disabled: ['dept_legal', 'dept_tax'].includes(d.id),
            disabledReason: 'Legal and Taxation drive core modules and stay active',
            onClick: () => setDeactivating(d),
          },
          { label: 'Reactivate', icon: Power, hidden: d.status === 'Active', onClick: () => attempt(() => departmentRepository.restore(d.id), 'Department reactivated', d.name) },
        ]}
      />
      <DepartmentModal open={modal.open} department={modal.department} onClose={() => setModal({ open: false, department: null })} />
      <ConfirmDialog
        open={!!deactivating}
        onClose={() => setDeactivating(null)}
        title={`Deactivate ${deactivating?.name}?`}
        description='Users and records keep their link. The department is hidden from new assignments.'
        confirmLabel='Deactivate'
        onConfirm={() => attempt(() => departmentRepository.archive(deactivating.id), 'Department deactivated', deactivating.name)}
      />
    </div>
  );
}
