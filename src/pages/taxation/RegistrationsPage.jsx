import { CalendarPlus, Eye, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import { StatusBadge } from '@/components/common/Badge';
import DataTable from '@/components/tables/DataTable';
import RegistrationFormModal from '@/components/taxation/RegistrationFormModal';
import ScheduleFormModal from '@/components/taxation/ScheduleFormModal';
import { EmptyState } from '@/components/common/States';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { registrationRepository, scheduleRepository, taxProfileRepository } from '@/services/repositories';
import { REGISTRATION_STATUSES, REGISTRATION_TYPES } from '@/utils/constants';
import { formatDate } from '@/utils/format';

export default function RegistrationsPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const lookups = useLookups({ clients: true });
  const [modal, setModal] = useState({ open: false, registration: null });
  const [scheduleFor, setScheduleFor] = useState(null);

  const query = useQuery(async () => {
    const [profiles, regs, schedules] = await Promise.all([taxProfileRepository.list(), registrationRepository.list(), scheduleRepository.list()]);
    const visible = auth.scopeRows(profiles);
    const ids = new Set(visible.map((p) => p.id));
    return { profiles: visible, regs: regs.filter((r) => ids.has(r.taxProfileId)), schedules };
  }, [auth.user.id]);

  const rows = query.data?.regs || [];
  const profiles = query.data?.profiles || [];
  const scheduleCount = (id) => (query.data?.schedules || []).filter((s) => s.registrationId === id && s.active).length;
  const profileOf = (r) => profiles.find((p) => p.id === r.taxProfileId);

  const columns = [
    {
      id: 'client',
      header: 'Client',
      accessorFn: (r) => `${lookups.clientName(r.clientId)} ${r.registrationNumber}`,
      cell: ({ row: { original: r } }) => (
        <div className='min-w-0 max-w-xs'>
          <p className='truncate font-semibold text-ink'>{lookups.clientName(r.clientId)}</p>
          <p className='truncate text-xs text-ink-muted'>{r.registrationNumber}</p>
        </div>
      ),
    },
    { accessorKey: 'type', header: 'Type' },
    { accessorKey: 'state', header: 'State' },
    { id: 'registered', header: 'Registered', accessorFn: (r) => r.registrationDate || '', cell: ({ getValue }) => (getValue() ? formatDate(getValue()) : <span className='text-ink-faint'>Not provided</span>) },
    { id: 'schedules', header: 'Running schedules', accessorFn: (r) => scheduleCount(r.id), meta: { className: 'text-right' }, cell: ({ getValue }) => <span className='tabular-nums'>{getValue()}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];

  return (
    <div data-testid='registrations-page' data-tour-id='registrations-page'>
      <PageHeader
        title='Tax registrations'
        subtitle='GST registrations across all tax clients. Each registration can carry its own filing schedules.'
        breadcrumbs={[{ label: 'Taxation', to: '/taxation' }, { label: 'Registrations' }]}
        actions={
          auth.can('taxation.clients.create') ? (
            <Button data-testid='registrations-new' data-tour-id='registrations-new' icon={Plus} onClick={() => setModal({ open: true, registration: null })} disabled={!profiles.length} disabledReason='Create a tax profile for a client first'>
              Add registration
            </Button>
          ) : null
        }
      />
      <DataTable
        columns={columns}
        data={rows}
        loading={query.loading && !query.data}
        searchPlaceholder='Search by client or registration number'
        onRowClick={(r) => navigate(`/taxation/clients/${r.clientId}`)}
        canExport={auth.can('reports.export')}
        filterDefs={[
          { key: 'type', label: 'Types', options: REGISTRATION_TYPES.map((t) => ({ value: t, label: t })), match: (r, v) => r.type === v },
          { key: 'status', label: 'Status', options: REGISTRATION_STATUSES.map((t) => ({ value: t, label: t })), match: (r, v) => r.status === v },
        ]}
        empty={
          <EmptyState
            title='No registrations yet'
            description='Set up a tax profile for a client, then add the GST registration.'
            helpTo='/help/tax-filings'
            helpLabel='Learn how tax filings work'
            action={<Button to='/taxation/clients'>Choose a client</Button>}
          />
        }
        rowActions={(r) => [
          { label: 'Open client', icon: Eye, onClick: () => navigate(`/taxation/clients/${r.clientId}`) },
          { label: 'Edit registration', icon: Pencil, hidden: !auth.can('taxation.clients.edit'), onClick: () => setModal({ open: true, registration: r }) },
          { label: 'Add filing schedule', icon: CalendarPlus, hidden: r.status !== 'Active' || !auth.can('taxation.filings.create'), onClick: () => setScheduleFor(r) },
        ]}
        exportConfig={{
          filename: 'tax-registrations',
          columns: [
            { label: 'Client', accessor: (r) => lookups.clientName(r.clientId) },
            { label: 'Type', accessor: (r) => r.type },
            { label: 'Registration number', accessor: (r) => r.registrationNumber },
            { label: 'State', accessor: (r) => r.state },
            { label: 'Registered on', accessor: (r) => r.registrationDate || '' },
            { label: 'Status', accessor: (r) => r.status },
          ],
        }}
      />
      <RegistrationFormModal
        open={modal.open}
        onClose={() => setModal({ open: false, registration: null })}
        registration={modal.registration}
        profile={modal.registration ? profileOf(modal.registration) : undefined}
        profiles={profiles}
      />
      <ScheduleFormModal open={!!scheduleFor} onClose={() => setScheduleFor(null)} registration={scheduleFor} defaultAssignee={scheduleFor ? profileOf(scheduleFor)?.assignedTo : undefined} />
    </div>
  );
}
