import { Pencil, Plus, Power, PowerOff } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { schema } from './schema';
import { toast } from 'sonner';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import { StatusBadge } from '@/components/common/Badge';
import { PersonCell } from '@/components/common/Avatar';
import DataTable from '@/components/tables/DataTable';
import Modal from '@/components/dialogs/Modal';
import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import { FormField, applyRepoError } from '@/components/forms/FormKit';
import { useQuery } from '@/hooks/useQuery';
import { useAuth } from '@/app/providers/authContext';
import { platformUserRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { formatDateTime } from '@/utils/format';

const ROLES = ['Platform Owner', 'Platform Admin', 'Support Analyst'].map((r) => ({ value: r, label: r }));

function UserModal({ user, onClose }) {
  const { control, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: user?.name || '', email: user?.email || '', mobile: user?.mobile || '', role: user?.role || 'Support Analyst' },
  });
  const submit = async (values) => {
    try {
      if (user) await platformUserRepository.update(user.id, values);
      else await platformUserRepository.create({ ...values, status: 'Active', lastLoginAt: null });
      toast.success(user ? 'Platform user updated' : 'Platform user added');
      onClose();
    } catch (error) {
      applyRepoError(error, setError);
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      testId='platform-user-modal'
      title={user ? 'Edit platform user' : 'Add platform user'}
      footer={
        <>
          <Button variant='secondary' onClick={onClose} data-testid='platform-user-cancel'>
            Cancel
          </Button>
          <Button data-testid='platform-user-save' onClick={handleSubmit(submit)} loading={formState.isSubmitting}>
            {user ? 'Save changes' : 'Add user'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className='space-y-4' noValidate>
        <FormField control={control} name='name' label='Full name' required />
        <FormField control={control} name='email' type='email' label='Email' required />
        <FormField control={control} name='mobile' type='tel' label='Mobile' required transform={(v) => v.replace(/\D/g, '').slice(0, 10)} />
        <FormField control={control} name='role' type='select' label='Role' options={ROLES} required />
      </form>
    </Modal>
  );
}

export default function PlatformUsersPage() {
  const auth = useAuth();
  const { data, loading } = useQuery(() => platformUserRepository.list());
  const [editor, setEditor] = useState(null);
  const [toggling, setToggling] = useState(null);

  const columns = [
    {
      id: 'name',
      header: 'Name',
      accessorFn: (r) => `${r.name} ${r.email}`,
      cell: ({ row: { original: r } }) => <PersonCell name={r.name} subtitle={r.email} />,
    },
    { accessorKey: 'role', header: 'Role' },
    { accessorKey: 'mobile', header: 'Mobile' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    {
      accessorKey: 'lastLoginAt',
      header: 'Last sign in',
      cell: ({ getValue }) => <span className='whitespace-nowrap text-ink-soft'>{getValue() ? formatDateTime(getValue()) : 'Never'}</span>,
    },
  ];

  return (
    <div data-testid='platform-users-page'>
      <PageHeader
        title='Platform users'
        subtitle='People who administer the platform. They never see organisation business records.'
        actions={
          <Button data-testid='platform-users-new' icon={Plus} onClick={() => setEditor({})}>
            Add platform user
          </Button>
        }
      />
      <DataTable
        columns={columns}
        data={data || []}
        loading={loading && !data}
        searchPlaceholder='Search by name or email'
        filterDefs={[
          { key: 'role', label: 'Roles', options: ROLES, match: (r, v) => r.role === v },
          { key: 'status', label: 'Status', options: [{ value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }], match: (r, v) => r.status === v },
        ]}
        rowActions={(r) => [
          { label: 'Edit', icon: Pencil, onClick: () => setEditor(r) },
          { label: 'Deactivate', icon: PowerOff, danger: true, hidden: r.status !== 'Active', disabled: r.id === auth.user.id, disabledReason: 'You cannot deactivate your own account', onClick: () => setToggling(r) },
          { label: 'Reactivate', icon: Power, hidden: r.status === 'Active', onClick: () => attempt(() => platformUserRepository.restore(r.id), 'Platform user reactivated') },
        ]}
      />
      {editor ? <UserModal user={editor.id ? editor : null} onClose={() => setEditor(null)} /> : null}
      <ConfirmDialog
        open={!!toggling}
        onClose={() => setToggling(null)}
        title={`Deactivate ${toggling?.name}?`}
        description='This person will no longer be able to sign in to the platform console. Their activity history is kept.'
        confirmLabel='Deactivate'
        onConfirm={async () => {
          await attempt(() => platformUserRepository.archive(toggling.id), 'Platform user deactivated');
        }}
      />
    </div>
  );
}
