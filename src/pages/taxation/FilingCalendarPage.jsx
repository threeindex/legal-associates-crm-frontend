import { ChevronLeft, ChevronRight, List } from 'lucide-react';
import { useMemo, useState } from 'react';
import PageHeader from '@/components/common/PageHeader';
import Button, { IconButton } from '@/components/common/Button';
import { StatusBadge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import QueryBoundary from '@/components/common/QueryBoundary';
import { Select } from '@/components/forms/Select';
import FilingDrawer from '@/components/taxation/FilingDrawer';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { filingRepository, filingTypeRepository } from '@/services/repositories';
import { cn } from '@/utils/cn';
import { addMonths, formatDate, formatMonthYear, pad, today } from '@/utils/format';
import { deriveFilingStatus } from '@/utils/status';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const CHIP = {
  Overdue: 'bg-danger-50 text-danger-700 hover:bg-danger-100',
  'Due Soon': 'bg-warning-50 text-warning-700 hover:bg-warning-100',
  'In Progress': 'bg-info-50 text-info-700 hover:bg-info-100',
  Filed: 'bg-success-50 text-success-700 hover:bg-success-100',
  Upcoming: 'bg-brand-50 text-brand-700 hover:bg-brand-100',
  'Not Applicable': 'bg-slate-100 text-slate-600 hover:bg-slate-200',
};

function monthCells(monthIso) {
  const first = new Date(`${monthIso}-01T00:00:00`);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < offset; i += 1) cells.push(null);
  for (let d = 1; d <= days; d += 1) cells.push(`${monthIso}-${pad(d)}`);
  while (cells.length % 7) cells.push(null);
  return cells;
}

export default function FilingCalendarPage() {
  const auth = useAuth();
  const lookups = useLookups({ clients: true });
  const [month, setMonth] = useState(today().slice(0, 7));
  const [owner, setOwner] = useState('');
  const [openId, setOpenId] = useState(null);
  const dueSoonDays = lookups.settings?.reminders?.filingDueSoonDays || 7;

  const query = useQuery(async () => {
    const [filings, types] = await Promise.all([filingRepository.list(), filingTypeRepository.list()]);
    return { filings: auth.scopeRows(filings), types };
  }, [auth.user.id]);

  const byDay = useMemo(() => {
    const map = {};
    (query.data?.filings || [])
      .filter((f) => f.dueDate.startsWith(month) && (!owner || f.assignedTo === owner))
      .forEach((f) => {
        const row = { ...f, derived: deriveFilingStatus(f, dueSoonDays), typeName: query.data.types.find((t) => t.id === f.filingTypeId)?.name || '' };
        (map[f.dueDate] ||= []).push(row);
      });
    return map;
  }, [query.data, month, owner, dueSoonDays]);

  const shift = (n) => setMonth(addMonths(`${month}-01`, n).slice(0, 7));
  const cells = monthCells(month);
  const todayIso = today();
  const total = Object.values(byDay).reduce((n, list) => n + list.length, 0);
  const agenda = Object.keys(byDay).sort();

  return (
    <div data-testid='filing-calendar-page' data-tour-id='filing-calendar-page'>
      <PageHeader
        compact
        title='Filing calendar'
        subtitle='Due dates laid out by month. Select a filing to open it.'
        breadcrumbs={[{ label: 'Taxation', to: '/taxation' }, { label: 'Filing Calendar' }]}
        actions={
          <div className='flex w-full flex-wrap items-center gap-2 sm:w-auto'>
            <Button data-tour-id='filing-calendar-list' variant='secondary' icon={List} to='/taxation/filings'>
              List view
            </Button>
            <div className='min-w-[160px] flex-1 sm:w-52 sm:flex-none'>
              <Select value={owner} onChange={setOwner} allowClear placeholder='Everyone' options={lookups.users.filter((u) => u.status === 'Active').map((u) => ({ value: u.id, label: u.name }))} />
            </div>
          </div>
        }
      />
      <div data-tour-id='filing-calendar-nav' className='mb-4 flex flex-wrap items-center gap-3'>
        <div className='flex items-center gap-1'>
          <IconButton icon={ChevronLeft} label='Previous month' variant='secondary' onClick={() => shift(-1)} />
          <IconButton icon={ChevronRight} label='Next month' variant='secondary' onClick={() => shift(1)} />
        </div>
        <h2 className='min-w-44 text-lg font-semibold text-ink'>{formatMonthYear(`${month}-01`)}</h2>
        <Button size='sm' variant='secondary' onClick={() => setMonth(todayIso.slice(0, 7))} disabled={month === todayIso.slice(0, 7)}>
          This month
        </Button>
        <span className='text-sm text-ink-muted'>{total} filing(s) due</span>
      </div>
      <QueryBoundary query={query}>
        {() => (
          <>
            <Card className='hidden overflow-hidden md:block'>
              <div className='grid grid-cols-7 border-b border-line bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-ink-muted'>
                {WEEKDAYS.map((d) => (
                  <div key={d} className='px-3 py-2.5'>
                    {d}
                  </div>
                ))}
              </div>
              <div className='grid grid-cols-7'>
                {cells.map((iso, i) => {
                  const list = iso ? byDay[iso] || [] : [];
                  return (
                    <div key={iso || `pad-${i}`} className={cn('min-h-28 border-b border-r border-line p-2', !iso && 'bg-slate-50/50', (i + 1) % 7 === 0 && 'border-r-0')}>
                      {iso ? (
                        <>
                          <span className={cn('inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs font-semibold', iso === todayIso ? 'bg-brand text-white' : 'text-ink-soft')}>{Number(iso.slice(8))}</span>
                          <div className='mt-1 space-y-1'>
                            {list.slice(0, 3).map((f) => (
                              <button
                                key={f.id}
                                type='button'
                                onClick={() => setOpenId(f.id)}
                                title={`${f.typeName}, ${f.period}, ${lookups.clientName(f.clientId)}`}
                                className={cn('block w-full truncate keep-clip rounded-md px-1.5 py-1 text-left text-[11px] font-medium leading-tight', CHIP[f.derived])}
                              >
                                {f.typeName} {lookups.clientName(f.clientId)}
                              </button>
                            ))}
                            {list.length > 3 ? <p className='px-1 text-[11px] font-medium text-ink-muted'>+{list.length - 3} more</p> : null}
                          </div>
                        </>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </Card>

            <div className={cn('space-y-4', 'md:mt-6')}>
              <h3 className='text-sm font-semibold text-ink-soft md:hidden'>Due this month</h3>
              <Card className={cn('divide-y divide-line', 'md:hidden')}>
                {agenda.length ? (
                  agenda.map((day) => (
                    <div key={day} className='px-4 py-3'>
                      <p className='mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted'>{formatDate(day)}</p>
                      <ul className='space-y-2'>
                        {byDay[day].map((f) => (
                          <li key={f.id}>
                            <button type='button' onClick={() => setOpenId(f.id)} className='flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-slate-50'>
                              <span className='min-w-0'>
                                <span className='block truncate text-sm font-medium text-ink'>
                                  {f.typeName}, {f.period}
                                </span>
                                <span className='block truncate text-xs text-ink-muted'>{lookups.clientName(f.clientId)}</span>
                              </span>
                              <StatusBadge status={f.derived} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))
                ) : (
                  <p className='px-4 py-8 text-center text-sm text-ink-muted'>Nothing falls due this month.</p>
                )}
              </Card>
              <ul className='hidden flex-wrap gap-2 text-xs md:flex'>
                {Object.keys(CHIP).map((s) => (
                  <li key={s} className={cn('rounded-full px-2.5 py-1 font-medium', CHIP[s].split(' ').slice(0, 2).join(' '))}>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </QueryBoundary>
      <FilingDrawer filingId={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}
