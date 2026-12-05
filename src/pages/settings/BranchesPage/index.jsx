import { Pencil, Plus, Power, PowerOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { schema } from './schema';
import { toast } from 'sonner';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import Badge, { StatusBadge } from '@/components/common/Badge';
import DataTable from '@/components/tables/DataTable';
import Drawer from '@/components/dialogs/Drawer';
import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import { FormField, applyRepoError } from '@/components/forms/FormKit';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { branchRepository, userRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { STATE_OPTIONS, activeOptions } from '@/utils/constants';

const empty = { name: '', code: '', address: '', city: '', state: 'Maharashtra', pincode: '', phone: '', email: '', enabledDepartments: [], managerId: null };

function BranchDrawer({ open, branch, lookups, onClose }) {
  const { control, handleSubmit, reset, setError, formState } = useForm({ resolver: zodResolver(schema), defaultValues: empty });
  useEffect(() => {
    if (open) reset(branch ? { ...empty, ...branch, managerId: branch.managerId || null } : empty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, branch?.id]);
  const submit = async (values) => {
    try {
      const payload = { ...values, code: values.code.toUpperCase() };
      if (branch) await branchRepository.update(branch.id, payload);
      else await branchRepository.create({ ...payload, status: 'Active' });
      toast.success(branch ? 'Branch updated' : 'Branch added', { description: values.name });
      onClose();
    } catch (error) {
      toast.error(applyRepoError(error, setError));
    }
  };
  return (
    <Drawer
      open={open}
      onClose={onClose}
      testId='branch-drawer'
      title={branch ? 'Edit branch' : 'Add branch'}
      description='Enabling a department here lets users of this branch open that module.'
      footer={
        <>
          <Button variant='secondary' onClick={onClose} data-testid='branch-cancel'>
            Cancel
          </Button>
          <Button data-testid='branch-save' onClick={handleSubmit(submit)} loading={formState.isSubmitting}>
            {branch ? 'Save changes' : 'Add branch'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className='space-y-4' noValidate>
        <div className='grid gap-4 sm:grid-cols-3'>
          <FormField control={control} name='name' label='Branch name' required className='sm:col-span-2' />
          <FormField control={control} name='code' label='Code' required placeholder='PUN' transform={(v) => v.toUpperCase().replace(/[^A-Z0-9]/g, '')} />
        </div>
        <FormField control={control} name='address' type='textarea' rows={2} label='Address' required />
        <div className='grid gap-4 sm:grid-cols-3'>
          <FormField control={control} name='city' label='City' required />
          <FormField control={control} name='state' type='select' label='State' required options={STATE_OPTIONS.map((o) => ({ ...o, label: o.value }))} />
          <FormField control={control} name='pincode' label='Pincode' required transform={(v) => v.replace(/\D/g, '').slice(0, 6)} />
        </div>
        <div className='grid gap-4 sm:grid-cols-2'>
          <FormField control={control} name='phone' type='tel' label='Phone' required />
          <FormField control={control} name='email' type='email' label='Branch email' required />
        </div>
        <FormField control={control} name='enabledDepartments' type='multiselect' label='Enabled departments' required options={activeOptions(lookups.departments)} />
        <FormField control={control} name='managerId' type='select' label='Branch manager' allowClear placeholder='No manager assigned' options={activeOptions(lookups.users)} />
      </form>
    </Drawer>
  );
}

export default function BranchesPage() {
  const auth = useAuth();
  const lookups = useLookups();
  const branchesQuery = useQuery(() => branchRepository.list());
  const usersQuery = useQuery(() => (auth.can('users.view') ? userRepository.list().catch(() => []) : Promise.resolve([])), [auth.user?.id]);
  const [drawer, setDrawer] = useState({ open: false, branch: null });
  const [deactivating, setDeactivating] = useState(null);
  const allUsers = usersQuery.data?.length ? usersQuery.data : lookups.users;

  const columns = [
    {
      id: 'name',
      header: 'Branch',
      accessorFn: (b) => `${b.name} ${b.code} ${b.city}`,
      cell: ({ row: { original: b } }) => (
        <div className='min-w-0'>
          <p className='truncate font-semibold text-ink'>{b.name}</p>
          <p className='text-xs text-ink-muted'>
            {b.code}, {b.city}
          </p>
        </div>
      ),
    },
    {
      id: 'departments',
      header: 'Departments',
      enableSorting: false,
      accessorFn: (b) => (b.enabledDepartments || b.departmentIds || []).join(' '),
      cell: ({ row: { original: b } }) => (
        <div className='flex flex-wrap gap-1.5'>
          {(b.enabledDepartments || b.departmentIds || []).map((d) => (
            <Badge key={d} tone='brand'>
              {lookups.departmentsById[d]?.name || d}
            </Badge>
          ))}
        </div>
      ),
    },
    { id: 'manager', header: 'Manager', accessorFn: (b) => (b.managerId ? lookups.userName(b.managerId) : 'Not assigned') },
    { id: 'users', header: 'Users', accessorFn: (b) => allUsers.filter((u) => u.status === 'Active' && (u.branchIds || []).includes(b.id)).length, meta: { className: 'text-right' } },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];

  return (
    <div data-testid='branches-page'>
      <PageHeader
        title='Branches'
        subtitle='Each branch can run its own mix of departments. Branch level roles only see records from their own branches.'
        actions={
          <Button data-testid='branches-new' icon={Plus} onClick={() => setDrawer({ open: true, branch: null })}>
            Add branch
          </Button>
        }
      />
      <DataTable
        columns={columns}
        data={branchesQuery.data || []}
        loading={(branchesQuery.loading && !branchesQuery.data) || lookups.loading}
        searchPlaceholder='Search branches'
        rowActions={(b) => [
          { label: 'Edit', icon: Pencil, onClick: () => setDrawer({ open: true, branch: b }) },
          { label: 'Deactivate', icon: PowerOff, danger: true, hidden: b.status !== 'Active', onClick: () => setDeactivating(b) },
          { label: 'Reactivate', icon: Power, hidden: b.status === 'Active', onClick: () => attempt(() => branchRepository.restore(b.id), 'Branch reactivated', b.name) },
        ]}
      />
      <BranchDrawer open={drawer.open} branch={drawer.branch} lookups={lookups} onClose={() => setDrawer({ open: false, branch: null })} />
      <ConfirmDialog
        open={!!deactivating}
        onClose={() => setDeactivating(null)}
        title={`Deactivate ${deactivating?.name}?`}
        description='Records stay intact. Users who belong only to this branch must be moved first.'
        confirmLabel='Deactivate'
        onConfirm={() => attempt(() => branchRepository.archive(deactivating.id), 'Branch deactivated', deactivating.name)}
      />
    </div>
  );
}
