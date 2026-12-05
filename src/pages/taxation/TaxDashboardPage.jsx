import { CalendarCheck, CircleAlert, Clock, Loader, RefreshCw, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import StatCard from '@/components/common/StatCard';
import Button from '@/components/common/Button';
import { StatusBadge } from '@/components/common/Badge';
import { Card, CardHeader } from '@/components/common/Card';
import MiniTable from '@/components/common/MiniTable';
import BarList from '@/components/common/BarList';
import QueryBoundary from '@/components/common/QueryBoundary';
import FilingDrawer from '@/components/taxation/FilingDrawer';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { filingRepository, filingTypeRepository, scheduleRepository, taxProfileRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { addDays, formatDate, relativeDays, today } from '@/utils/format';
import { deriveFilingStatus } from '@/utils/status';

export default function TaxDashboardPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const lookups = useLookups({ clients: true });
  const [openId, setOpenId] = useState(null);
  const dueSoonDays = lookups.settings?.reminders?.filingDueSoonDays || 7;

  const query = useQuery(async () => {
    const [filings, types, profiles] = await Promise.all([
      filingRepository.list(),
      filingTypeRepository.list(),
      auth.can('taxation.clients.view') ? taxProfileRepository.list() : [],
    ]);
    return { filings: auth.scopeRows(filings), types, profiles: auth.scopeRows(profiles) };
  }, [auth.user.id]);

  return (
    <div data-testid='tax-dashboard' data-tour-id='tax-dashboard'>
      <PageHeader
        title='Taxation dashboard'
        subtitle='Where every filing stands today, what is due next, and who is carrying the workload.'
        actions={
          <div data-tour-id='tax-dashboard-actions' className='flex flex-wrap items-center gap-2'>
            {auth.can('taxation.filings.create') ? (
              <Button
                variant='secondary'
                icon={RefreshCw}
                onClick={() => attempt(() => scheduleRepository.generateAll(), 'Filing tasks are up to date', 'Existing tasks are never duplicated.')}
              >
                Generate tasks
              </Button>
            ) : null}
            {auth.can('taxation.clients.create') ? (
              <Button icon={UserPlus} to='/taxation/clients'>
                Add tax client
              </Button>
            ) : null}
          </div>
        }
      />
      <QueryBoundary query={query}>
        {({ filings, types, profiles }) => {
          const rows = filings.map((f) => ({ ...f, derived: deriveFilingStatus(f, dueSoonDays), typeName: types.find((t) => t.id === f.filingTypeId)?.name || '' }));
          const count = (s) => rows.filter((r) => r.derived === s).length;
          const thisMonth = today().slice(0, 7);
          const filedThisMonth = rows.filter((r) => r.status === 'Filed' && (r.filedOn || '').startsWith(thisMonth)).length;
          const attention = rows.filter((r) => ['Overdue', 'Due Soon'].includes(r.derived)).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 8);
          const next = rows.filter((r) => ['Upcoming', 'In Progress'].includes(r.derived) && r.dueDate <= addDays(today(), 30)).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 6);
          const open = rows.filter((r) => !['Filed', 'Not Applicable'].includes(r.derived));
          const byType = types
            .map((t) => ({ label: t.name, value: open.filter((r) => r.filingTypeId === t.id).length }))
            .filter((x) => x.value)
            .sort((a, b) => b.value - a.value);
          const byOwner = lookups.users
            .map((u) => ({ label: u.name, value: open.filter((r) => r.assignedTo === u.id).length }))
            .filter((x) => x.value)
            .sort((a, b) => b.value - a.value);
          const columns = [
            { header: 'Filing', cell: (f) => <div><p className='font-semibold text-ink'>{f.typeName}, {f.period}</p><p className='text-xs text-ink-muted'>{lookups.clientName(f.clientId)}</p></div> },
            { header: 'Due', cell: (f) => <span className='whitespace-nowrap text-ink-soft'>{formatDate(f.dueDate)}</span> },
            { header: 'Timing', cell: (f) => <span className={f.derived === 'Overdue' ? 'font-medium text-danger-700' : 'text-ink-soft'}>{relativeDays(f.dueDate)}</span> },
            { header: 'Status', cell: (f) => <StatusBadge status={f.derived} /> },
          ];
          return (
            <div className='space-y-6'>
              <div data-tour-id='tax-dashboard-stats' className='grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4'>
                <StatCard label='Overdue' value={count('Overdue')} hint='Past the due date and not filed' icon={CircleAlert} tone={count('Overdue') ? 'danger' : 'success'} to='/taxation/filings?status=Overdue' />
                <StatCard label='Due soon' value={count('Due Soon')} hint={`Within ${dueSoonDays} days`} icon={Clock} tone='warning' to='/taxation/filings?status=Due%20Soon' />
                <StatCard label='In progress' value={count('In Progress')} hint='Being prepared' icon={Loader} tone='info' to='/taxation/filings?status=In%20Progress' />
                <StatCard label='Filed this month' value={filedThisMonth} hint={`${profiles.length} tax client(s)`} icon={CalendarCheck} tone='success' to='/taxation/filings?status=Filed' />
              </div>
              <div className='grid gap-6 xl:grid-cols-5'>
                <Card className='xl:col-span-3'>
                  <CardHeader title='Needs attention' description='Overdue first, then the closest due dates.' />
                  <MiniTable rows={attention} columns={columns} empty='Nothing is overdue or about to fall due.' onRowClick={(f) => setOpenId(f.id)} />
                </Card>
                <Card className='xl:col-span-2'>
                  <CardHeader title='Open work by filing' />
                  <div className='px-5 pb-5'>
                    <BarList items={byType} empty='No open filings.' />
                  </div>
                </Card>
              </div>
              <div className='grid gap-6 xl:grid-cols-5'>
                <Card className='xl:col-span-3'>
                  <CardHeader title='Coming up in 30 days' description='Upcoming and in progress tasks.' />
                  <MiniTable rows={next} columns={columns} empty='No tasks are scheduled for the next 30 days.' onRowClick={(f) => setOpenId(f.id)} />
                </Card>
                <Card className='xl:col-span-2'>
                  <CardHeader title='Open work by person' />
                  <div className='px-5 pb-5'>
                    <BarList items={byOwner} tone='info' empty='No open filings.' />
                  </div>
                </Card>
              </div>
              {!profiles.length && auth.can('taxation.clients.create') ? (
                <Card>
                  <div className='flex flex-wrap items-center justify-between gap-3 px-5 py-4'>
                    <p className='text-sm text-ink-soft'>No tax clients yet. Pick a client from the master and set up a tax profile to start tracking filings.</p>
                    <Button onClick={() => navigate('/taxation/clients')}>Choose a client</Button>
                  </div>
                </Card>
              ) : null}
            </div>
          );
        }}
      </QueryBoundary>
      <FilingDrawer filingId={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}
