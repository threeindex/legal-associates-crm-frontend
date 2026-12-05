import { Archive, ArchiveRestore, Eye, FilePlus2, Landmark, Pencil, Plus, Scale, UserCog } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import Badge, { StatusBadge } from '@/components/common/Badge';
import { Segmented } from '@/components/common/Tabs';
import DataTable from '@/components/tables/DataTable';
import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import ClientFormDrawer from '@/components/clients/ClientFormDrawer';
import AssignClientModal from '@/components/clients/AssignClientModal';
import { EmptyState } from '@/components/common/States';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { clientRepository, documentRepository, registrationRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { CLIENT_TYPES } from '@/utils/constants';
import { formatDate } from '@/utils/format';

const CONTEXTS = {
  master: {
    title: 'Clients and parties',
    subtitle: 'The single shared client master. Legal and Taxation both use these records, so a client is entered once.',
    departmentId: null,
  },
  legal: {
    title: 'Legal clients',
    subtitle: 'Clients linked to the Legal department. Switch to all clients to find someone who is only linked to Taxation.',
    departmentId: 'dept_legal',
    deptLabel: 'Legal',
  },
  taxation: {
    title: 'Taxation clients',
    subtitle: 'Clients linked to the Taxation department. Open a client to set up the tax profile and registrations.',
    departmentId: 'dept_tax',
    deptLabel: 'Taxation',
  },
};

export default function ClientsPage({ context = 'master' }) {
  const cfg = CONTEXTS[context];
  const auth = useAuth();
  const navigate = useNavigate();
  const lookups = useLookups({ clients: true });
  const extra = useQuery(async () => {
    const [docs, regs] = await Promise.all([
      auth.can('legal.documents.view') ? documentRepository.list() : [],
      auth.can('taxation.clients.view') ? registrationRepository.list() : [],
    ]);
    return { docs, regs };
  }, [auth.user.id]);

  const [view, setView] = useState(context === 'master' ? 'all' : 'linked');
  const [searchParams, setSearchParams] = useSearchParams();
  const [drawer, setDrawer] = useState(() => ({ open: searchParams.get('new') === '1', client: null }));
  const [assigning, setAssigning] = useState(null);
  const [archiving, setArchiving] = useState(null);

  const clients = useMemo(() => auth.scopeClients(lookups.clients), [lookups.clients, auth]);
  const rows = useMemo(
    () => (cfg.departmentId && view === 'linked' ? clients.filter((c) => c.departmentIds.includes(cfg.departmentId)) : clients),
    [clients, cfg.departmentId, view]
  );

  const docCount = (id) => (extra.data?.docs || []).filter((d) => d.clientId === id).length;
  const regCount = (id) => (extra.data?.regs || []).filter((r) => r.clientId === id).length;
  const openClient = (c) => navigate(context === 'taxation' ? `/taxation/clients/${c.id}` : `/clients/${c.id}`);

  const columns = [
    {
      id: 'name',
      header: 'Client',
      accessorFn: (c) => `${c.name} ${c.clientCode} ${c.pan} ${c.gstin} ${c.contactPerson}`,
      cell: ({ row: { original: c } }) => (
        <div className='min-w-0'>
          <p className='truncate font-semibold text-ink'>{c.name}</p>
          <p className='text-xs text-ink-muted'>
            {c.clientCode}, {c.type}
          </p>
        </div>
      ),
    },
    {
      id: 'contact',
      header: 'Contact',
      accessorFn: (c) => `${c.mobile} ${c.email}`,
      cell: ({ row: { original: c } }) => (
        <div className='min-w-0'>
          <p>{c.mobile}</p>
          <p className='truncate text-xs text-ink-muted'>{c.email || 'No email'}</p>
        </div>
      ),
    },
    { accessorKey: 'city', header: 'City' },
    {
      id: 'departments',
      header: 'Departments',
      enableSorting: false,
      accessorFn: (c) => c.departmentIds.join(' '),
      cell: ({ row: { original: c } }) => (
        <div className='flex flex-wrap gap-1.5'>
          {c.departmentIds.includes('dept_legal') ? <Badge tone='brand'>Legal</Badge> : null}
          {c.departmentIds.includes('dept_tax') ? <Badge tone='violet'>Taxation</Badge> : null}
          {!c.departmentIds.length ? <span className='text-xs text-ink-faint'>None yet</span> : null}
        </div>
      ),
    },
    ...(context === 'legal'
      ? [{ id: 'docs', header: 'Documents', accessorFn: (c) => docCount(c.id), meta: { className: 'text-right' } }]
      : []),
    ...(context === 'taxation'
      ? [{ id: 'regs', header: 'Registrations', accessorFn: (c) => regCount(c.id), meta: { className: 'text-right' } }]
      : []),
    { id: 'owner', header: 'Looked after by', accessorFn: (c) => lookups.userName(c.assignedTo) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    { accessorKey: 'updatedAt', header: 'Updated', cell: ({ getValue }) => <span className='whitespace-nowrap text-ink-soft'>{formatDate(getValue())}</span> },
  ];

  const linkTo = (c, departmentId) => attempt(() => clientRepository.linkDepartment(c.id, departmentId), 'Client linked', c.name);

  return (
    <div data-testid='clients-page' data-tour-id='clients-page'>
      <PageHeader
        title={cfg.title}
        subtitle={cfg.subtitle}
        breadcrumbs={context === 'master' ? [] : [{ label: cfg.deptLabel, to: context === 'legal' ? '/legal' : '/taxation' }, { label: 'Clients' }]}
        actions={
          auth.can('parties.create') ? (
            <Button data-testid='clients-new' data-tour-id='clients-add' icon={Plus} onClick={() => setDrawer({ open: true, client: null })}>
              Add client
            </Button>
          ) : null
        }
      />
      <DataTable
        columns={columns}
        data={rows}
        loading={lookups.loading}
        searchPlaceholder='Search by name, code, PAN, GSTIN or contact'
        searchTourId='clients-search'
        onRowClick={openClient}
        canExport={auth.can('parties.export')}
        toolbar={
          cfg.departmentId ? (
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: 'linked', label: `Linked to ${cfg.deptLabel}` },
                { value: 'all', label: 'All clients' },
              ]}
            />
          ) : null
        }
        filterDefs={[
          { key: 'type', label: 'Types', options: CLIENT_TYPES.map((t) => ({ value: t, label: t })), match: (c, v) => c.type === v },
          { key: 'status', label: 'Status', options: [{ value: 'Active', label: 'Active' }, { value: 'Archived', label: 'Archived' }], match: (c, v) => c.status === v },
          { key: 'branch', label: 'Branches', options: lookups.branches.map((b) => ({ value: b.id, label: b.name })), match: (c, v) => c.branchId === v },
          { key: 'owner', label: 'Owners', options: lookups.users.filter((u) => u.status === 'Active').map((u) => ({ value: u.id, label: u.name })), match: (c, v) => c.assignedTo === v },
        ]}
        empty={
          <EmptyState
            title={view === 'linked' ? `No clients linked to ${cfg.deptLabel} yet` : 'No clients yet'}
            description={view === 'linked' ? 'Switch to all clients and link an existing client, or add a new one.' : 'Add your first client to get started.'}
            helpTo='/help/clients'
            helpLabel='Learn how to add a client'
            action={
              auth.can('parties.create') ? (
                <Button icon={Plus} onClick={() => setDrawer({ open: true, client: null })}>
                  Add client
                </Button>
              ) : null
            }
          />
        }
        rowActions={(c) => [
          { label: 'View details', icon: Eye, onClick: () => navigate(`/clients/${c.id}`) },
          { label: 'Edit', icon: Pencil, hidden: !auth.can('parties.edit'), onClick: () => setDrawer({ open: true, client: c }) },
          { label: 'Reassign', icon: UserCog, hidden: !auth.can('parties.assign'), onClick: () => setAssigning(c) },
          {
            label: 'New legal document',
            icon: FilePlus2,
            hidden: !(auth.can('legal.documents.create') && auth.canAccessModule('legal')) || c.status !== 'Active',
            onClick: () => navigate(`/legal/documents/new?clientId=${c.id}`),
          },
          {
            label: 'Link to Legal',
            icon: Scale,
            hidden: context !== 'legal' || c.departmentIds.includes('dept_legal') || !auth.can('parties.edit'),
            onClick: () => linkTo(c, 'dept_legal'),
          },
          {
            label: 'Link to Taxation',
            icon: Landmark,
            hidden: context !== 'taxation' || c.departmentIds.includes('dept_tax') || !auth.can('parties.edit'),
            onClick: () => linkTo(c, 'dept_tax'),
          },
          { label: 'Archive', icon: Archive, danger: true, hidden: !auth.can('parties.archive') || c.status !== 'Active', onClick: () => setArchiving(c) },
          {
            label: 'Restore',
            icon: ArchiveRestore,
            hidden: !auth.can('parties.archive') || c.status === 'Active',
            onClick: () => attempt(() => clientRepository.restore(c.id), 'Client restored', c.name),
          },
        ]}
        exportConfig={{
          filename: 'clients',
          columns: [
            { label: 'Client code', accessor: (c) => c.clientCode },
            { label: 'Name', accessor: (c) => c.name },
            { label: 'Type', accessor: (c) => c.type },
            { label: 'Mobile', accessor: (c) => c.mobile },
            { label: 'Email', accessor: (c) => c.email },
            { label: 'PAN', accessor: (c) => c.pan },
            { label: 'GSTIN', accessor: (c) => c.gstin },
            { label: 'City', accessor: (c) => c.city },
            { label: 'State', accessor: (c) => c.state },
            { label: 'Looked after by', accessor: (c) => lookups.userName(c.assignedTo) },
            { label: 'Status', accessor: (c) => c.status },
          ],
        }}
      />
      <ClientFormDrawer
        open={drawer.open}
        client={drawer.client}
        departmentId={cfg.departmentId}
        onClose={() => {
          setDrawer({ open: false, client: null });
          if (searchParams.has('new')) setSearchParams({}, { replace: true });
        }}
      />
      <AssignClientModal client={assigning} users={lookups.users} onClose={() => setAssigning(null)} />
      <ConfirmDialog
        open={!!archiving}
        onClose={() => setArchiving(null)}
        title={`Archive ${archiving?.name}?`}
        description='Archived clients are hidden from pickers but all their documents, filings and invoices are kept. You can restore them later.'
        confirmLabel='Archive client'
        requireReason
        onConfirm={(reason) => attempt(() => clientRepository.archive(archiving.id, reason), 'Client archived', archiving.name)}
      />
    </div>
  );
}
