import { CalendarPlus, ExternalLink, Landmark, Pause, Pencil, Play, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '@/components/common/Button';
import Badge, { StatusBadge } from '@/components/common/Badge';
import Tabs from '@/components/common/Tabs';
import { Card, CardHeader } from '@/components/common/Card';
import MiniTable from '@/components/common/MiniTable';
import QueryBoundary from '@/components/common/QueryBoundary';
import { EmptyState, NotFoundState } from '@/components/common/States';
import SplitWorkspace, { RailMeta, RailSection } from '@/components/layout/SplitWorkspace';
import FilingDrawer from '@/components/taxation/FilingDrawer';
import ProfileFormModal from '@/components/taxation/ProfileFormModal';
import RegistrationFormModal from '@/components/taxation/RegistrationFormModal';
import ScheduleFormModal from '@/components/taxation/ScheduleFormModal';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { filingRepository, filingTypeRepository, registrationRepository, scheduleRepository, taxProfileRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { formatDate } from '@/utils/format';
import { deriveFilingStatus } from '@/utils/status';

export default function TaxClientDetailPage() {
  const { clientId } = useParams();
  const auth = useAuth();
  const lookups = useLookups({ clients: true });
  const [tab, setTab] = useState('registrations');
  const [profileOpen, setProfileOpen] = useState(false);
  const [regModal, setRegModal] = useState({ open: false, registration: null });
  const [scheduleFor, setScheduleFor] = useState(null);
  const [openFiling, setOpenFiling] = useState(null);
  const dueSoonDays = lookups.settings?.reminders?.filingDueSoonDays || 7;

  const query = useQuery(async () => {
    const [profiles, regs, schedules, filings, types] = await Promise.all([
      taxProfileRepository.list((p) => p.clientId === clientId),
      registrationRepository.list((r) => r.clientId === clientId),
      scheduleRepository.list(),
      filingRepository.list((f) => f.clientId === clientId),
      filingTypeRepository.list(),
    ]);
    const regIds = new Set(regs.map((r) => r.id));
    return { profile: profiles[0] || null, regs, schedules: schedules.filter((s) => regIds.has(s.registrationId)), filings, types };
  }, [clientId]);

  const client = lookups.clientsById[clientId];
  if (!lookups.loading && !client) return <NotFoundState title='Client not found' backTo='/taxation/clients' backLabel='Back to tax clients' />;

  const canCreateProfile = auth.can('taxation.clients.create');
  const canEdit = auth.can('taxation.clients.edit');

  return (
    <QueryBoundary query={query}>
      {({ profile, regs, schedules, filings, types }) => {
        const typeName = (id) => types.find((t) => t.id === id)?.name || id;
        const regOf = (id) => regs.find((r) => r.id === id);
        const filingRows = filings.map((f) => ({ ...f, derived: deriveFilingStatus(f, dueSoonDays) })).sort((a, b) => b.dueDate.localeCompare(a.dueDate));
        const open = filingRows.filter((f) => !['Filed', 'Not Applicable'].includes(f.derived));
        const overdueCount = open.filter((f) => f.derived === 'Overdue').length;

        const railHeader = (
          <RailSection className='border-b-0 pr-11'>
            {profile ? <StatusBadge status={profile.status} /> : <Badge tone='neutral'>No profile</Badge>}
            <h1 className='mt-2 text-base font-bold leading-snug text-ink'>{client?.name || 'Tax client'}</h1>
            <p className='mt-0.5 text-xs text-ink-muted'>{client ? `${client.city}, ${client.state}` : ''}</p>
            {profile ? (
              <div className='mt-3 grid grid-cols-2 gap-2'>
                <div className='rounded-lg border border-line bg-slate-50 px-2.5 py-2'>
                  <p className='text-[11px] font-medium text-ink-muted'>Open filings</p>
                  <p className='mt-0.5 text-sm font-bold tabular-nums text-ink'>{open.length}</p>
                </div>
                <div className='rounded-lg border border-line bg-slate-50 px-2.5 py-2'>
                  <p className='text-[11px] font-medium text-ink-muted'>Overdue</p>
                  <p className={`mt-0.5 text-sm font-bold tabular-nums ${overdueCount ? 'text-danger-700' : 'text-success-700'}`}>{overdueCount}</p>
                </div>
              </div>
            ) : null}
          </RailSection>
        );

        const rail = (
          <>
            <RailSection title='Tax Identifiers'>
              <dl className='space-y-2.5'>
                <RailMeta label='PAN' value={client?.pan} />
                <RailMeta label='GSTIN' value={client?.gstin} />
              </dl>
            </RailSection>

            {profile ? (
              <RailSection
                title='Tax Profile'
                action={
                  canEdit ? (
                    <button type='button' onClick={() => setProfileOpen(true)} className='inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline'>
                      <Pencil size={12} /> Edit
                    </button>
                  ) : null
                }
              >
                <dl className='space-y-2.5'>
                  <RailMeta label='Nature of business' value={profile.businessType} />
                  <RailMeta label='Authorised signatory' value={profile.ownerName} />
                  <RailMeta label='Responsible owner' value={lookups.userName(profile.assignedTo)} />
                  <RailMeta label='Working notes' value={profile.notes} hidden={!profile.notes} />
                </dl>
              </RailSection>
            ) : null}

            <RailSection>
              <div className='flex flex-col gap-2'>
                {client ? (
                  <Button size='sm' variant='secondary' icon={ExternalLink} to={`/clients/${client.id}`} className='w-full justify-center'>
                    Open in Client Master
                  </Button>
                ) : null}
                <Link to='/taxation/filings' className='text-center text-xs font-semibold text-brand-700 hover:underline'>
                  See all organisation filings
                </Link>
              </div>
            </RailSection>
          </>
        );

        const header = profile ? (
          <div className='flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5'>
            <Tabs
              className='border-b-0'
              value={tab}
              onChange={setTab}
              tabs={[
                { id: 'registrations', label: 'Registrations', count: regs.length },
                { id: 'schedules', label: 'Filing schedules', count: schedules.length },
                { id: 'filings', label: 'Filing history', count: filings.length },
              ]}
            />
            {auth.can('taxation.clients.create') ? (
              <div className='py-2'>
                <Button size='sm' data-testid='registrations-new' icon={Plus} onClick={() => setRegModal({ open: true, registration: null })}>
                  Add registration
                </Button>
              </div>
            ) : null}
          </div>
        ) : null;

        return (
          <>
            <SplitWorkspace
              breadcrumbs={[
                { label: 'Taxation', to: '/taxation' },
                { label: 'Clients', to: '/taxation/clients' },
                { label: client?.name || 'Client' },
              ]}
              railHeader={railHeader}
              rail={rail}
              railTitle='Tax Profile'
              railWidth='lg:w-[300px]'
              header={header}
            >
              {!profile ? (
                <Card>
                  <EmptyState
                    icon={Landmark}
                    title='No tax profile for this client yet'
                    description='Create the profile to add GST registrations and a filing schedule. The client record itself is shared with Legal and is not duplicated.'
                    action={canCreateProfile ? <Button data-testid='profile-new' onClick={() => setProfileOpen(true)}>Set up tax profile</Button> : null}
                  />
                </Card>
              ) : (
                <>
                  {tab === 'registrations' ? (
                    <Card>
                      <CardHeader title='Registrations' description='One client can hold several GST registrations, for example one per state.' />
                      <MiniTable
                        rows={regs}
                        empty='No registrations yet. Add one to start scheduling filings.'
                        columns={[
                          { header: 'Type', cell: (r) => r.type },
                          { header: 'Number', cell: (r) => <span className='font-semibold text-ink'>{r.registrationNumber}</span> },
                          { header: 'State', cell: (r) => r.state },
                          { header: 'Registered', cell: (r) => (r.registrationDate ? formatDate(r.registrationDate) : <span className='text-ink-faint'>Not provided</span>) },
                          { header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
                          {
                            header: 'Actions',
                            className: 'text-right',
                            cell: (r) => (
                              <div className='flex justify-end gap-2'>
                                {auth.can('taxation.filings.create') && r.status === 'Active' ? (
                                  <Button size='xs' variant='secondary' data-testid='schedule-new' icon={CalendarPlus} onClick={() => setScheduleFor(r)}>
                                    Add schedule
                                  </Button>
                                ) : null}
                                {canEdit ? (
                                  <Button size='xs' variant='ghost' icon={Pencil} onClick={() => setRegModal({ open: true, registration: r })}>
                                    Edit
                                  </Button>
                                ) : null}
                              </div>
                            ),
                          },
                        ]}
                      />
                    </Card>
                  ) : null}

                  {tab === 'schedules' ? (
                    <Card>
                      <CardHeader title='Filing schedules' description='Recurring rules that create filing tasks. Pause a schedule to stop new tasks without losing history.' />
                      <MiniTable
                        rows={schedules}
                        empty='No schedules yet. Add one from the Registrations tab.'
                        columns={[
                          { header: 'Filing', cell: (s) => <span className='font-semibold text-ink'>{typeName(s.filingTypeId)}</span> },
                          { header: 'Registration', cell: (s) => regOf(s.registrationId)?.registrationNumber },
                          { header: 'Repeats', cell: (s) => (s.frequency === 'Custom' ? `Every ${s.customMonths} months` : s.frequency) },
                          { header: 'Assigned to', cell: (s) => lookups.userName(s.assignedTo) },
                          { header: 'Tasks', cell: (s) => filings.filter((f) => f.scheduleId === s.id).length },
                          { header: 'State', cell: (s) => <Badge tone={s.active ? 'success' : 'neutral'}>{s.active ? 'Running' : 'Paused'}</Badge> },
                          {
                            header: 'Actions',
                            className: 'text-right',
                            cell: (s) =>
                              canEdit ? (
                                <div className='flex justify-end'>
                                  <Button
                                    size='xs'
                                    variant='secondary'
                                    icon={s.active ? Pause : Play}
                                    onClick={() => attempt(() => scheduleRepository.setActive(s.id, !s.active), s.active ? 'Schedule paused' : 'Schedule resumed')}
                                  >
                                    {s.active ? 'Pause' : 'Resume'}
                                  </Button>
                                </div>
                              ) : null,
                          },
                        ]}
                      />
                    </Card>
                  ) : null}

                  {tab === 'filings' ? (
                    <Card>
                      <CardHeader title='Filing history' description='Select a filing to update it or read its notes.' />
                      <MiniTable
                        rows={filingRows}
                        empty='No filings yet. Filing tasks appear once a schedule exists.'
                        onRowClick={(f) => setOpenFiling(f.id)}
                        columns={[
                          { header: 'Filing', cell: (f) => <span className='font-semibold text-ink'>{typeName(f.filingTypeId)}</span> },
                          { header: 'Period', cell: (f) => f.period },
                          { header: 'Due', cell: (f) => <span className='whitespace-nowrap text-ink-soft'>{formatDate(f.dueDate)}</span> },
                          { header: 'Status', cell: (f) => <StatusBadge status={f.derived} /> },
                          { header: 'Acknowledgement', cell: (f) => f.ackNumber || <span className='text-ink-faint'>Not filed</span> },
                        ]}
                      />
                    </Card>
                  ) : null}
                </>
              )}
            </SplitWorkspace>

            <ProfileFormModal open={profileOpen} onClose={() => setProfileOpen(false)} client={client} profile={profile} />
            {profile ? (
              <>
                <RegistrationFormModal open={regModal.open} onClose={() => setRegModal({ open: false, registration: null })} registration={regModal.registration} profile={profile} />
                <ScheduleFormModal open={!!scheduleFor} onClose={() => setScheduleFor(null)} registration={scheduleFor} defaultAssignee={profile.assignedTo} />
                <FilingDrawer filingId={openFiling} onClose={() => setOpenFiling(null)} />
              </>
            ) : null}
          </>
        );
      }}
    </QueryBoundary>
  );
}
