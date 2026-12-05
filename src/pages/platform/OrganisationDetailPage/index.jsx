import { Database, History, LockKeyhole, Pencil, Play, PowerOff, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { editSchema } from './schema';
import PageHeader from '@/components/common/PageHeader';
import { Card, CardBody, CardHeader, DetailList } from '@/components/common/Card';
import Button from '@/components/common/Button';
import { StatusBadge } from '@/components/common/Badge';
import Tabs from '@/components/common/Tabs';
import ActivityFeed from '@/components/common/ActivityFeed';
import QueryBoundary from '@/components/common/QueryBoundary';
import { Note, NotFoundState } from '@/components/common/States';
import Modal from '@/components/dialogs/Modal';
import { FormField, applyRepoError } from '@/components/forms/FormKit';
import { StatusConfirm } from '../organisationActions';
import { useOrganisationActions } from '../useOrganisationActions';
import { useQuery } from '@/hooks/useQuery';
import { organisationRepository, platformAuditRepository } from '@/services/repositories';
import { formatDate, formatDateTime } from '@/utils/format';

function EditModal({ org, onClose }) {
  const { control, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(editSchema),
    defaultValues: { name: org.name, city: org.city, state: org.state, orgAdminName: org.orgAdminName, orgAdminMobile: org.orgAdminMobile, notes: org.notes || '' },
  });
  const submit = async (values) => {
    try {
      await organisationRepository.update(org.id, { ...values, orgAdminEmail: org.orgAdminEmail });
      onClose(true);
    } catch (error) {
      applyRepoError(error, setError);
    }
  };
  return (
    <Modal
      open
      onClose={() => onClose(false)}
      testId='org-edit-modal'
      title='Edit organisation'
      description='The organisation code and OrgAdmin email are fixed after creation.'
      footer={
        <>
          <Button variant='secondary' onClick={() => onClose(false)} data-testid='org-edit-cancel'>
            Cancel
          </Button>
          <Button data-testid='org-edit-save' onClick={handleSubmit(submit)} loading={formState.isSubmitting}>
            Save changes
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className='space-y-4' noValidate>
        <FormField control={control} name='name' label='Organisation name' required />
        <div className='grid gap-4 sm:grid-cols-2'>
          <FormField control={control} name='city' label='City' required />
          <FormField control={control} name='state' label='State' required />
        </div>
        <div className='grid gap-4 sm:grid-cols-2'>
          <FormField control={control} name='orgAdminName' label='OrgAdmin name' required />
          <FormField control={control} name='orgAdminMobile' type='tel' label='OrgAdmin mobile' required transform={(v) => v.replace(/\D/g, '').slice(0, 10)} />
        </div>
        <FormField control={control} name='notes' type='textarea' label='Internal notes' rows={3} />
      </form>
    </Modal>
  );
}

export default function OrganisationDetailPage() {
  const { id } = useParams();
  const [tab, setTab] = useState('overview');
  const [editing, setEditing] = useState(false);
  const { confirm, setConfirm, retry, resetPassword } = useOrganisationActions();

  const query = useQuery(async () => {
    const [org, audit] = await Promise.all([organisationRepository.getById(id), platformAuditRepository.list()]);
    return { org, audit: audit.filter((a) => a.entityId === id).sort((a, b) => (a.at < b.at ? 1 : -1)) };
  }, [id]);

  return (
    <QueryBoundary query={query}>
      {({ org, audit }) => {
        if (!org) return <NotFoundState title='Organisation not found' backTo='/platform/organisations' backLabel='Back to organisations' />;
        const ready = org.provisioningStatus === 'Ready';
        return (
          <>
            <PageHeader
              compact
              title={org.name}
              breadcrumbs={[{ label: 'Organisations', to: '/platform/organisations' }, { label: org.code }]}
              meta={
                <>
                  <StatusBadge status={org.status} />
                  <StatusBadge status={org.provisioningStatus} />
                </>
              }
              subtitle={`${org.city}, ${org.state}. Created ${formatDate(org.createdAt)}.`}
              actions={
                <>
                  <Button data-testid='org-edit' variant='secondary' icon={Pencil} onClick={() => setEditing(true)}>
                    Edit
                  </Button>
                  {!ready ? (
                    <Button icon={RefreshCw} onClick={() => retry(org)}>
                      Retry provisioning
                    </Button>
                  ) : org.status === 'Active' ? (
                    <Button data-testid='org-deactivate' variant='dangerSubtle' icon={PowerOff} onClick={() => setConfirm({ org, next: 'Inactive' })}>
                      Deactivate
                    </Button>
                  ) : (
                    <Button data-testid='org-activate' icon={Play} onClick={() => setConfirm({ org, next: 'Active' })}>
                      Activate
                    </Button>
                  )}
                </>
              }
            />
            {!ready ? (
              <Note tone={org.provisioningStatus === 'Failed' ? 'danger' : 'warning'} className='mb-5' title={org.provisioningStatus === 'Failed' ? 'Provisioning failed' : 'Provisioning is not complete'}>
                {org.failureReason || 'The database is still being prepared. The organisation cannot be activated until provisioning is ready.'}
              </Note>
            ) : null}
            <Tabs
              className='mb-6'
              value={tab}
              onChange={setTab}
              tabs={[
                { id: 'overview', label: 'Overview', icon: ShieldCheck },
                { id: 'admin', label: 'OrgAdmin', icon: LockKeyhole },
                { id: 'users', label: 'Users', icon: Users, count: org.userCount },
                { id: 'database', label: 'Database and provisioning', icon: Database },
                { id: 'activity', label: 'Activity', icon: History, count: audit.length },
              ]}
            />
            {tab === 'overview' ? (
              <Card>
                <CardHeader title='Organisation details' />
                <CardBody>
                  <DetailList
                    columns={3}
                    items={[
                      { label: 'Name', value: org.name },
                      { label: 'Code', value: org.code },
                      { label: 'City', value: org.city },
                      { label: 'State', value: org.state },
                      { label: 'Branches', value: org.branchCount },
                      { label: 'Users', value: org.userCount },
                      { label: 'Status', value: <StatusBadge status={org.status} /> },
                      { label: 'Created', value: formatDateTime(org.createdAt) },
                      { label: 'Notes', value: org.notes, wide: true },
                    ]}
                  />
                </CardBody>
              </Card>
            ) : null}
            {tab === 'admin' ? (
              <Card>
                <CardHeader
                  title='Organisation administrator'
                  description='The OrgAdmin manages users, roles and settings inside this organisation.'
                  actions={
                    <Button variant='secondary' size='sm' icon={LockKeyhole} disabled={!ready} disabledReason='Provision the organisation first' onClick={() => resetPassword(org)}>
                      Initiate password reset
                    </Button>
                  }
                />
                <CardBody className='space-y-5'>
                  <DetailList
                    items={[
                      { label: 'Name', value: org.orgAdminName },
                      { label: 'Email', value: org.orgAdminEmail },
                      { label: 'Mobile', value: org.orgAdminMobile },
                    ]}
                  />
                  <Note>Passwords are never displayed. A reset sends the administrator an email link to choose a new one.</Note>
                </CardBody>
              </Card>
            ) : null}
            {tab === 'users' ? (
              <Card>
                <CardHeader title='Users' />
                <CardBody>
                  <p className='text-sm text-ink-soft'>
                    {org.name} has <strong>{org.userCount}</strong> users across <strong>{org.branchCount}</strong> branches.
                  </p>
                  <Note className='mt-4'>
                    User, role and business records live in the organisation database. The platform console only shows counts and never opens client, document or billing data.
                  </Note>
                </CardBody>
              </Card>
            ) : null}
            {tab === 'database' ? (
              <Card>
                <CardHeader
                  title='Database and provisioning'
                  actions={
                    !ready ? (
                      <Button size='sm' icon={RefreshCw} onClick={() => retry(org)}>
                        Retry provisioning
                      </Button>
                    ) : null
                  }
                />
                <CardBody className='space-y-5'>
                  <DetailList
                    items={[
                      { label: 'Database name', value: <code className='rounded bg-slate-100 px-1.5 py-0.5 text-[13px]'>{org.dbName}</code> },
                      { label: 'Provisioning status', value: <StatusBadge status={org.provisioningStatus} /> },
                      { label: 'Provisioned at', value: org.provisionedAt ? formatDateTime(org.provisionedAt) : null },
                      { label: 'Failure reason', value: org.failureReason },
                    ]}
                  />
                  <Note>Each organisation gets its own isolated database so tenant data stays separated.</Note>
                </CardBody>
              </Card>
            ) : null}
            {tab === 'activity' ? (
              <Card>
                <CardHeader title='Activity for this organisation' />
                <div className='px-5'>
                  <ActivityFeed entries={audit} />
                </div>
              </Card>
            ) : null}
            <StatusConfirm confirm={confirm} onClose={() => setConfirm(null)} />
            {editing ? <EditModal org={org} onClose={(saved) => { setEditing(false); if (saved) toast.success('Organisation updated'); }} /> : null}
          </>
        );
      }}
    </QueryBoundary>
  );
}
