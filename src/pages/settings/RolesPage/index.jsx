import { Copy, Lock, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { nameSchema } from './schema';
import { toast } from 'sonner';
import PageHeader from '@/components/common/PageHeader';
import { Card, CardBody, CardHeader } from '@/components/common/Card';
import Button from '@/components/common/Button';
import Badge from '@/components/common/Badge';
import Tabs from '@/components/common/Tabs';
import QueryBoundary from '@/components/common/QueryBoundary';
import { Note } from '@/components/common/States';
import Modal from '@/components/dialogs/Modal';
import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import { FormField, applyRepoError } from '@/components/forms/FormKit';
import { Select } from '@/components/forms/Select';
import { Field } from '@/components/forms/Inputs';
import { ORG_NAV } from '@/components/navigation/navConfig';
import { useQuery } from '@/hooks/useQuery';
import { useLookups } from '@/hooks/useLookups';
import { permissionRegistryRepository, roleRepository } from '@/services/repositories';
import { SCOPES, expandPermissions, hasAnyPermission } from '@/utils/permissions';
import { attempt } from '@/utils/actions';
import { cn } from '@/utils/cn';

const SCOPE_TEXT = {
  Own: 'Only records the person created.',
  Assigned: 'Records the person created or that are assigned to them.',
  Department: 'Records in the person\u2019s branches for their departments.',
  Branch: 'Every record in the person\u2019s branches.',
  Organisation: 'Every record in the organisation, across all branches.',
};

const SENSITIVE = ['export', 'archive', 'finalise', 'cancel', 'approve', 'manage', 'download', 'print'];

function NewRoleModal({ open, onClose, onCreated }) {
  const { control, handleSubmit, reset, setError, formState } = useForm({ resolver: zodResolver(nameSchema), defaultValues: { name: '', description: '' } });
  useEffect(() => {
    if (open) reset({ name: '', description: '' });
  }, [open, reset]);
  const submit = async (values) => {
    try {
      const role = await roleRepository.create(values);
      toast.success('Role created', { description: 'Now choose its permissions.' });
      onCreated(role);
      onClose();
    } catch (error) {
      toast.error(applyRepoError(error, setError));
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      testId='new-role-modal'
      size='sm'
      title='New role'
      footer={
        <>
          <Button variant='secondary' onClick={onClose} data-testid='role-cancel'>
            Cancel
          </Button>
          <Button data-testid='role-create' onClick={handleSubmit(submit)} loading={formState.isSubmitting}>
            Create role
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className='space-y-4' noValidate>
        <FormField control={control} name='name' label='Role name' required placeholder='Senior Associate' />
        <FormField control={control} name='description' type='textarea' rows={3} label='Description' placeholder='What people in this role do' />
      </form>
    </Modal>
  );
}

function DuplicateModal({ role, onClose, onCreated }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    setName(role ? `${role.name} copy` : '');
    setError('');
  }, [role]);
  if (!role) return null;
  const save = async () => {
    const res = await attempt(() => roleRepository.duplicate(role.id, name.trim()), 'Role duplicated');
    if (res.ok) {
      onCreated(res.result);
      onClose();
    } else setError(res.error?.fields?.name || res.error?.message);
  };
  return (
    <Modal
      open
      onClose={onClose}
      testId='duplicate-role-modal'
      size='sm'
      title={`Duplicate ${role.name}`}
      description='Creates an editable copy with the same permissions and scope.'
      footer={
        <>
          <Button variant='secondary' onClick={onClose} data-testid='role-duplicate-cancel'>
            Cancel
          </Button>
          <Button data-testid='role-duplicate-save' onClick={save} disabled={name.trim().length < 3}>
            Duplicate
          </Button>
        </>
      }
    >
      <Field label='New role name' htmlFor='dup-name' error={error}>
        <input id='dup-name' value={name} onChange={(e) => setName(e.target.value)} className='h-10 w-full rounded-lg border border-line-strong px-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20' />
      </Field>
    </Modal>
  );
}

function Matrix({ registry, selected, onToggle, onToggleRow, disabled }) {
  const groups = useMemo(() => {
    const map = new Map();
    registry.forEach((r) => {
      if (!map.has(r.group)) map.set(r.group, []);
      map.get(r.group).push(r);
    });
    return [...map.entries()];
  }, [registry]);
  return (
    <div className='space-y-6'>
      {groups.map(([group, rows]) => (
        <div key={group}>
          <p className='mb-2 text-xs font-bold uppercase tracking-wider text-ink-muted'>{group}</p>
          <div className='divide-y divide-line overflow-hidden rounded-xl border border-line'>
            {rows.map((r) => {
              const keys = r.actions.map((a) => `${r.resource}.${a}`);
              const all = keys.every((k) => selected.has(k));
              const some = keys.some((k) => selected.has(k));
              return (
                <div key={r.resource} className='flex flex-wrap items-center gap-x-6 gap-y-2 bg-white px-4 py-3'>
                  <label className='flex w-56 cursor-pointer items-center gap-2.5 text-sm font-semibold text-ink'>
                    <input
                      type='checkbox'
                      checked={all}
                      ref={(el) => {
                        if (el) el.indeterminate = some && !all;
                      }}
                      disabled={disabled}
                      onChange={() => onToggleRow(keys, !all)}
                      className='h-4 w-4 rounded border-line-strong accent-brand'
                    />
                    {r.label}
                  </label>
                  <div className='flex flex-1 flex-wrap gap-x-4 gap-y-1.5'>
                    {r.actions.map((a) => {
                      const key = `${r.resource}.${a}`;
                      return (
                        <label key={key} className={cn('flex cursor-pointer items-center gap-1.5 text-[13px]', SENSITIVE.includes(a) ? 'text-warning-700' : 'text-ink-soft')}>
                          <input type='checkbox' checked={selected.has(key)} disabled={disabled} onChange={() => onToggle(key)} className='h-3.5 w-3.5 rounded border-line-strong accent-brand' />
                          {a.replace('_', ' ')}
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function Preview({ selected, scope }) {
  const perms = [...selected];
  const items = ORG_NAV.map((section) => ({
    section: section.section,
    items: section.items
      .map((item) => {
        if (item.children) {
          const children = item.children.filter((c) => !c.perm || hasAnyPermission(perms, c.perm));
          return children.length && (!item.perm || hasAnyPermission(perms, item.perm)) ? { ...item, children } : null;
        }
        return !item.perm || hasAnyPermission(perms, item.perm) ? item : null;
      })
      .filter(Boolean),
  })).filter((s) => s.items.length);
  const sensitive = perms.filter((p) => SENSITIVE.some((s) => p.endsWith(`.${s}`)));
  return (
    <div className='grid gap-6 lg:grid-cols-2'>
      <Card>
        <CardHeader title='Menu this role would see' description='Based on the permissions ticked on the matrix.' />
        <CardBody className='space-y-4'>
          {items.map((s) => (
            <div key={s.section}>
              <p className='text-xs font-bold uppercase tracking-wider text-ink-muted'>{s.section}</p>
              <ul className='mt-1.5 space-y-1 text-sm text-ink'>
                {s.items.map((i) => (
                  <li key={i.id}>
                    {i.label}
                    {i.children ? <span className='text-ink-muted'>: {i.children.map((c) => c.label).join(', ')}</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </CardBody>
      </Card>
      <div className='space-y-6'>
        <Card>
          <CardHeader title='Record visibility' />
          <CardBody>
            <Badge tone='brand'>{scope}</Badge>
            <p className='mt-2 text-sm text-ink-soft'>{SCOPE_TEXT[scope]}</p>
            <p className='mt-2 text-xs text-ink-muted'>The shared client directory stays visible across all branches of the user for every scope below Organisation.</p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title='Sensitive capabilities' description='Worth a second look before you save.' />
          <CardBody>
            {sensitive.length ? (
              <div className='flex flex-wrap gap-1.5'>
                {sensitive.map((p) => (
                  <Badge key={p} tone='warning'>
                    {p}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className='text-sm text-ink-muted'>None selected.</p>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function RoleEditor({ role, registry, userCount, onDuplicate, onRemoved }) {
  const locked = role.id === 'role_org_admin';
  const initial = useMemo(() => new Set(expandPermissions(role.permissions, registry)), [role, registry]);
  const [selected, setSelected] = useState(initial);
  const [scope, setScope] = useState(role.scope);
  const [tab, setTab] = useState('matrix');
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    setSelected(new Set(expandPermissions(role.permissions, registry)));
    setScope(role.scope);
  }, [role, registry]);

  const dirty = scope !== role.scope || selected.size !== initial.size || [...selected].some((k) => !initial.has(k));

  const toggle = (key) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const toggleRow = (keys, on) =>
    setSelected((s) => {
      const next = new Set(s);
      keys.forEach((k) => (on ? next.add(k) : next.delete(k)));
      return next;
    });

  const save = () => attempt(() => roleRepository.savePermissions(role.id, { permissions: [...selected], scope }), 'Permissions saved', `${role.name}. Changes apply to ${userCount} user(s) immediately.`);

  return (
    <Card>
      <CardHeader
        title={
          <span className='flex items-center gap-2'>
            {role.name}
            {role.isSystem ? <Badge tone='neutral'>System role</Badge> : <Badge tone='violet'>Custom role</Badge>}
          </span>
        }
        description={role.description}
        actions={
          <>
            <Button size='sm' variant='secondary' data-testid='role-duplicate' icon={Copy} onClick={() => onDuplicate(role)}>
              Duplicate
            </Button>
            {!role.isSystem ? (
              <Button size='sm' variant='dangerSubtle' data-testid='role-archive' icon={Trash2} onClick={() => setRemoving(true)}>
                Archive
              </Button>
            ) : null}
          </>
        }
      />
      <div className='px-5'>
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'matrix', label: 'Permissions', icon: ShieldCheck },
            { id: 'preview', label: 'Preview' },
          ]}
        />
      </div>
      <CardBody className='space-y-5'>
        {locked ? (
          <Note tone='info' title='Always full access'>
            <span className='inline-flex items-center gap-1.5'>
              <Lock size={14} /> Organisation Admin cannot be reduced. Duplicate it to create a lighter admin role.
            </span>
          </Note>
        ) : null}
        <div className='max-w-sm'>
          <Field label='Record visibility scope' htmlFor='role-scope' hint={SCOPE_TEXT[scope]}>
            <Select id='role-scope' value={scope} onChange={setScope} disabled={locked} options={SCOPES.map((s) => ({ value: s, label: s }))} />
          </Field>
        </div>
        {tab === 'matrix' ? <Matrix registry={registry} selected={locked ? new Set(expandPermissions(['*'], registry)) : selected} onToggle={toggle} onToggleRow={toggleRow} disabled={locked} /> : <Preview selected={locked ? new Set(['*']) : selected} scope={scope} />}
      </CardBody>
      {!locked ? (
        <div className='flex items-center justify-between gap-3 border-t border-line bg-slate-50/60 px-5 py-3.5'>
          <p className='text-sm text-ink-muted'>
            {dirty ? 'You have unsaved changes.' : `${selected.size} permissions selected. ${userCount} user(s) hold this role.`}
          </p>
          <div className='flex gap-2'>
            <Button
              variant='secondary'
              disabled={!dirty}
              onClick={() => {
                setSelected(new Set(initial));
                setScope(role.scope);
              }}
            >
              Discard
            </Button>
            <Button data-testid='role-permissions-save' disabled={!dirty} onClick={save}>
              Save permissions
            </Button>
          </div>
        </div>
      ) : null}
      <ConfirmDialog
        open={removing}
        onClose={() => setRemoving(false)}
        title={`Archive ${role.name}?`}
        description='Roles that are assigned to active users cannot be archived.'
        confirmLabel='Archive role'
        onConfirm={async () => {
          const res = await attempt(() => roleRepository.remove(role.id), 'Role archived');
          if (res.ok) onRemoved();
        }}
      />
    </Card>
  );
}

export default function RolesPage() {
  const lookups = useLookups();
  const query = useQuery(async () => ({ registry: await permissionRegistryRepository.list(), roles: await roleRepository.list() }));
  const [activeId, setActiveId] = useState('role_org_admin');
  const [creating, setCreating] = useState(false);
  const [duplicating, setDuplicating] = useState(null);

  return (
    <div data-testid='roles-page'>
      <PageHeader
        title='Roles and permissions'
        subtitle='Roles bundle permissions. Scope decides how many records a person can see. Changes take effect straight away.'
        actions={
          <Button data-testid='roles-new' icon={Plus} onClick={() => setCreating(true)}>
            New role
          </Button>
        }
      />
      <QueryBoundary query={query}>
        {({ registry, roles }) => {
          const visible = roles.filter((r) => r.status !== 'Archived');
          const role = visible.find((r) => r.id === activeId) || visible[0];
          return (
            <div className='grid gap-6 xl:grid-cols-[18rem_minmax(0,1fr)]'>
              <Card className='h-fit'>
                <ul className='p-2'>
                  {visible.map((r) => {
                    const count = r.userCount ?? lookups.users.filter((u) => u.status !== 'Inactive' && (u.roleIds || []).includes(r.id)).length;
                    return (
                      <li key={r.id}>
                        <button
                          type='button'
                          onClick={() => setActiveId(r.id)}
                          className={cn('flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors', role?.id === r.id ? 'bg-brand-100' : 'hover:bg-slate-100')}
                        >
                          <span className='min-w-0'>
                            <span className={cn('block truncate text-sm font-semibold', role?.id === r.id ? 'text-brand-700' : 'text-ink')}>{r.name}</span>
                            <span className='block text-xs text-ink-muted'>{r.scope} scope</span>
                          </span>
                          <span className='rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-ink-soft'>{count}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </Card>
              {role ? (
                <RoleEditor
                  key={role.id}
                  role={role}
                  registry={registry}
                  userCount={role.userCount ?? lookups.users.filter((u) => u.status !== 'Inactive' && (u.roleIds || []).includes(role.id)).length}
                  onDuplicate={setDuplicating}
                  onRemoved={() => setActiveId('role_org_admin')}
                />
              ) : null}
            </div>
          );
        }}
      </QueryBoundary>
      <NewRoleModal open={creating} onClose={() => setCreating(false)} onCreated={(r) => setActiveId(r.id)} />
      <DuplicateModal role={duplicating} onClose={() => setDuplicating(null)} onCreated={(r) => setActiveId(r.id)} />
    </div>
  );
}
