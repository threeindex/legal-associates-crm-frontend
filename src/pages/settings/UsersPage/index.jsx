import { Copy, KeyRound, Pencil, Plus, Power, PowerOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { schema } from './schema';
import { toast } from 'sonner';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import Badge, { StatusBadge } from '@/components/common/Badge';
import { PersonCell } from '@/components/common/Avatar';
import DataTable from '@/components/tables/DataTable';
import Drawer from '@/components/dialogs/Drawer';
import Modal from '@/components/dialogs/Modal';
import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import { FormField, applyRepoError } from '@/components/forms/FormKit';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { userRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { activeOptions } from '@/utils/constants';
import { formatDateTime } from '@/utils/format';
import { onlyId } from '@/utils/prefill';

function CredentialModal({ credential, onClose }) {
  if (!credential) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(credential.password);
      toast.success('Copied to clipboard');
    } catch {
      toast.error('Copy is not available here. Select the text and copy it manually.');
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      testId='user-credential-modal'
      size='sm'
      title='Temporary password'
      description={credential.name}
      footer={<Button data-testid='user-credential-done' onClick={onClose}>I have noted it</Button>}
    >
      <p className='text-sm text-ink-soft'>Share this with the user over a secure channel. It is shown only once and is not stored anywhere. The user must change it at first sign in.</p>
      <div className='mt-4 flex items-center gap-2 rounded-xl border border-line-strong bg-slate-50 p-3'>
        <code className='flex-1 select-all break-all text-base font-semibold tracking-wide text-ink'>{credential.password}</code>
        <Button size='sm' variant='secondary' icon={Copy} onClick={copy}>
          Copy
        </Button>
      </div>
    </Modal>
  );
}

function UserDrawer({ open, user, lookups, onClose, onCreatedWithPassword }) {
  const { control, handleSubmit, reset, setError, setValue, getValues, getFieldState, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', employeeId: '', email: '', phone: '', designation: '', roleIds: [], branchIds: [], departmentIds: [], provisioning: 'invitation' },
  });
  useEffect(() => {
    if (!open) return;
    reset(
      user
        ? { name: user.name, employeeId: user.employeeId, email: user.email, phone: user.phone, designation: user.designation || '', roleIds: user.roleIds, branchIds: user.branchIds, departmentIds: user.departmentIds, provisioning: user.provisioning || 'invitation' }
        : { name: '', employeeId: '', email: '', phone: '', designation: '', roleIds: [], branchIds: [], departmentIds: [], provisioning: 'invitation' }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user?.id]);

  useEffect(() => {
    if (!open || user) return;
    const apply = (name, rows) => {
      const ids = onlyId(rows);
      if (!ids.length || getFieldState(name).isDirty || (getValues(name) || []).length) return;
      setValue(name, ids);
    };
    apply('roleIds', lookups.roles);
    apply('branchIds', lookups.branches);
    apply('departmentIds', lookups.departments);
  }, [open, user, lookups.roles, lookups.branches, lookups.departments, getFieldState, getValues, setValue]);

  const submit = async (values) => {
    try {
      if (user) {
        await userRepository.update(user.id, values);
        toast.success('User updated', { description: values.name });
      } else {
        const { user: created, temporaryPassword } = await userRepository.create(values);
        if (temporaryPassword) onCreatedWithPassword({ name: created.name, password: temporaryPassword });
        else toast.success('Invitation sent', { description: `${created.name} can now set a password from the invitation link.` });
      }
      onClose();
    } catch (error) {
      toast.error(applyRepoError(error, setError));
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      testId='user-drawer'
      title={user ? 'Edit user' : 'Add user'}
      description='Roles decide what the person can do. Branches and departments decide what they can see.'
      footer={
        <>
          <Button variant='secondary' onClick={onClose} data-testid='user-cancel'>
            Cancel
          </Button>
          <Button data-testid='user-save' onClick={handleSubmit(submit)} loading={formState.isSubmitting}>
            {user ? 'Save changes' : 'Add user'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className='space-y-4' noValidate>
        <div className='grid gap-4 sm:grid-cols-2'>
          <FormField control={control} name='name' label='Full name' required />
          <FormField control={control} name='employeeId' label='Employee ID' required placeholder='MRLA010' />
        </div>
        <div className='grid gap-4 sm:grid-cols-2'>
          <FormField control={control} name='email' type='email' label='Email' required />
          <FormField control={control} name='phone' type='tel' label='Phone' required transform={(v) => v.replace(/\D/g, '').slice(0, 10)} />
        </div>
        <FormField control={control} name='designation' label='Designation' required placeholder='Senior Associate' />
        <FormField control={control} name='roleIds' type='multiselect' label='Roles' required options={activeOptions(lookups.roles)} placeholder='Choose roles' />
        <FormField control={control} name='branchIds' type='multiselect' label='Branches' required options={activeOptions(lookups.branches)} placeholder='Choose branches' />
        <FormField control={control} name='departmentIds' type='multiselect' label='Departments' required options={activeOptions(lookups.departments)} placeholder='Choose departments' />
        {!user ? (
          <FormField
            control={control}
            name='provisioning'
            type='select'
            label='How should the user get access?'
            options={[
              { value: 'invitation', label: 'Send an invitation', description: 'The user sets their own password from an email link' },
              { value: 'temporary', label: 'Issue a temporary password', description: 'Shown once, the user must change it at first sign in' },
            ]}
          />
        ) : null}
      </form>
    </Drawer>
  );
}

export default function UsersPage() {
  const lookups = useLookups();
  const usersQuery = useQuery(() => userRepository.list());
  const [drawer, setDrawer] = useState({ open: false, user: null });
  const [credential, setCredential] = useState(null);
  const [deactivating, setDeactivating] = useState(null);

  const columns = [
    {
      id: 'name',
      header: 'User',
      accessorFn: (u) => `${u.name} ${u.email} ${u.employeeId}`,
      cell: ({ row: { original: u } }) => <PersonCell name={u.name} subtitle={`${u.email}`} />,
    },
    { accessorKey: 'employeeId', header: 'Employee ID' },
    {
      id: 'roles',
      header: 'Roles',
      accessorFn: (u) => u.roleIds.map((r) => lookups.rolesById[r]?.name).join(' '),
      cell: ({ row: { original: u } }) => (
        <div className='flex flex-wrap gap-1.5'>
          {u.roleIds.map((r) => (
            <Badge key={r} tone='brand'>
              {lookups.rolesById[r]?.name || r}
            </Badge>
          ))}
        </div>
      ),
    },
    { id: 'branches', header: 'Branches', accessorFn: (u) => u.branchIds.map((b) => lookups.branchesById[b]?.name).join(', ') },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    { accessorKey: 'lastLoginAt', header: 'Last sign in', cell: ({ getValue }) => <span className='whitespace-nowrap text-ink-soft'>{getValue() ? formatDateTime(getValue()) : 'Never'}</span> },
  ];

  return (
    <div data-testid='users-page'>
      <PageHeader
        title='Users'
        subtitle='Add people, give them roles and decide which branches and departments they work in.'
        actions={
          <Button data-testid='users-new' icon={Plus} onClick={() => setDrawer({ open: true, user: null })}>
            Add user
          </Button>
        }
      />
      <DataTable
        columns={columns}
        data={usersQuery.data || []}
        loading={(usersQuery.loading && !usersQuery.data) || lookups.loading}
        searchPlaceholder='Search by name, email or employee ID'
        minWidth={900}
        filterDefs={[
          { key: 'role', label: 'Roles', options: lookups.roles.map((r) => ({ value: r.id, label: r.name })), match: (u, v) => u.roleIds.includes(v) },
          { key: 'branch', label: 'Branches', options: lookups.branches.map((b) => ({ value: b.id, label: b.name })), match: (u, v) => u.branchIds.includes(v) },
          { key: 'status', label: 'Status', options: ['Active', 'Pending', 'Inactive'].map((s) => ({ value: s, label: s })), match: (u, v) => u.status === v },
        ]}
        rowActions={(u) => [
          { label: 'Edit', icon: Pencil, onClick: () => setDrawer({ open: true, user: u }) },
          {
            label: 'Reset password',
            icon: KeyRound,
            hidden: u.status === 'Inactive',
            onClick: async () => {
              const res = await attempt(() => userRepository.resetPassword(u.id));
              if (res.ok) setCredential({ name: u.name, password: res.result.temporaryPassword });
            },
          },
          { label: 'Deactivate', icon: PowerOff, danger: true, hidden: u.status === 'Inactive', onClick: () => setDeactivating(u) },
          { label: 'Reactivate', icon: Power, hidden: u.status !== 'Inactive', onClick: () => attempt(() => userRepository.reactivate(u.id), 'User reactivated', u.name) },
        ]}
        exportConfig={{
          filename: 'users',
          columns: [
            { label: 'Name', accessor: (u) => u.name },
            { label: 'Employee ID', accessor: (u) => u.employeeId },
            { label: 'Email', accessor: (u) => u.email },
            { label: 'Roles', accessor: (u) => u.roleIds.map((r) => lookups.rolesById[r]?.name).join('; ') },
            { label: 'Status', accessor: (u) => u.status },
          ],
        }}
      />
      <UserDrawer open={drawer.open} user={drawer.user} lookups={lookups} onClose={() => setDrawer({ open: false, user: null })} onCreatedWithPassword={setCredential} />
      <CredentialModal credential={credential} onClose={() => setCredential(null)} />
      <ConfirmDialog
        open={!!deactivating}
        onClose={() => setDeactivating(null)}
        title={`Deactivate ${deactivating?.name}?`}
        description='The user can no longer sign in. Their records and activity history stay in place. You can reactivate them at any time.'
        confirmLabel='Deactivate'
        onConfirm={() => attempt(() => userRepository.deactivate(deactivating.id), 'User deactivated', deactivating.name)}
      />
    </div>
  );
}
