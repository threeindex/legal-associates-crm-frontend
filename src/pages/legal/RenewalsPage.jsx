import { BellRing, CalendarClock, Check, Clock, Copy, ExternalLink, MessageCircle, RefreshCw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import StatCard from '@/components/common/StatCard';
import Badge, { StatusBadge } from '@/components/common/Badge';
import { Card, CardBody, CardHeader, DetailList } from '@/components/common/Card';
import DataTable from '@/components/tables/DataTable';
import Drawer from '@/components/dialogs/Drawer';
import { Field, TextInput, Textarea } from '@/components/forms/Inputs';
import { Select } from '@/components/forms/Select';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { documentRepository, renewalRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { addDays, formatDate, formatDateTime, relativeDays, today } from '@/utils/format';
import { fillMessage, whatsappLink } from '@/utils/mergeFields';
import { deriveRenewalStatus } from '@/utils/status';

function RenewalPanel({ renewal, doc, client, category, settings, onClose }) {
  const auth = useAuth();
  const lookups = useLookups({ clients: true });
  const canUpdate = auth.can('legal.renewals.update');
  const [note, setNote] = useState('');
  const [snoozeUntil, setSnoozeUntil] = useState(addDays(today(), 7));
  const [dueDate, setDueDate] = useState(renewal.dueDate);
  const [errors, setErrors] = useState({});
  const templates = (settings?.messageTemplates || []).filter((m) => m.category === 'Renewal');
  const [templateId, setTemplateId] = useState(templates[0]?.id || '');
  const template = templates.find((t) => t.id === templateId);

  useEffect(() => {
    setDueDate(renewal.dueDate);
  }, [renewal.id, renewal.dueDate]);

  const message = useMemo(
    () =>
      fillMessage(template?.body || '', {
        party_name: client?.name,
        document_type: category?.name || 'agreement',
        due_date: formatDate(renewal.dueDate),
        organisation_name: settings?.profile?.name,
        employee_name: auth.user.name,
      }),
    [template, client, category, renewal.dueDate, settings, auth.user.name]
  );
  const [draft, setDraft] = useState(message);
  useEffect(() => setDraft(message), [message]);

  const derived = deriveRenewalStatus(renewal, settings?.reminders?.dashboardWindowDays || 30);
  const closed = ['Renewed', 'Completed', 'Cancelled'].includes(renewal.status);

  return (
    <div className='space-y-6'>
      <div className='flex flex-wrap items-center gap-2'>
        <StatusBadge status={derived} />
        <span className='text-sm text-ink-soft'>{relativeDays(renewal.dueDate)}</span>
      </div>
      <DetailList
        items={[
          { label: 'Client', value: client ? <Link className='font-medium text-brand-700 hover:underline' to={`/clients/${client.id}`}>{client.name}</Link> : null },
          { label: 'Document', value: doc ? <Link className='font-medium text-brand-700 hover:underline' to={`/legal/documents/${doc.id}`}>{doc.documentNumber}</Link> : null },
          { label: 'Category', value: category?.name },
          { label: 'Due date', value: formatDate(renewal.dueDate) },
          { label: 'Snoozed until', value: renewal.snoozedUntil ? formatDate(renewal.snoozedUntil) : null, hidden: !renewal.snoozedUntil },
          { label: 'Assigned to', value: lookups.userName(renewal.assignedTo) },
          { label: 'Client mobile', value: client?.mobile },
        ]}
      />

      {canUpdate && !closed ? (
        <Card>
          <CardHeader title='Actions' />
          <CardBody className='space-y-5'>
            <div className='flex flex-wrap gap-2'>
              <Button
                data-testid='renewal-renew'
                icon={RefreshCw}
                to={doc ? `/legal/documents/${doc.id}?renew=1` : undefined}
                disabled={!doc || !auth.can('legal.documents.create')}
                disabledReason='You need permission to create documents'
              >
                Renew document
              </Button>
              <Button
                data-testid='renewal-complete'
                variant='secondary'
                icon={Check}
                onClick={() => attempt(() => renewalRepository.updateStatus(renewal.id, 'Completed'), 'Renewal closed', 'Marked as completed without creating a new document.').then((r) => r.ok && onClose())}
              >
                Mark completed
              </Button>
            </div>
            <div className='grid gap-4 sm:grid-cols-2'>
              <div>
                <Field label='Snooze until' htmlFor='ren-snooze' error={errors.snooze}>
                  <TextInput id='ren-snooze' type='date' min={addDays(today(), 1)} value={snoozeUntil} onChange={(e) => setSnoozeUntil(e.target.value)} invalid={!!errors.snooze} />
                </Field>
                <Button
                  data-testid='renewal-snooze'
                  className='mt-2'
                  size='sm'
                  variant='secondary'
                  icon={Clock}
                  onClick={async () => {
                    const res = await attempt(() => renewalRepository.snooze(renewal.id, snoozeUntil), 'Reminder snoozed', `Back on ${formatDate(snoozeUntil)}.`);
                    setErrors(res.ok ? {} : { snooze: res.error?.message });
                  }}
                >
                  Snooze
                </Button>
              </div>
              <div>
                <Field label='Change due date' htmlFor='ren-due' hint='Also moves the renewal date on the document.'>
                  <TextInput id='ren-due' type='date' value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
                </Field>
                <Button
                  data-testid='renewal-save'
                  className='mt-2'
                  size='sm'
                  variant='secondary'
                  icon={CalendarClock}
                  disabled={!dueDate || dueDate === renewal.dueDate}
                  onClick={() => attempt(() => renewalRepository.changeDueDate(renewal.id, dueDate), 'Due date changed', formatDate(dueDate))}
                >
                  Save date
                </Button>
              </div>
            </div>
          </CardBody>
        </Card>
      ) : null}

      <Card>
        <CardHeader title='Message to the client' description='Opens WhatsApp with the text filled in. Nothing is sent from this app.' />
        <CardBody className='space-y-3'>
          {templates.length > 1 ? (
            <Field label='Message template' htmlFor='ren-tpl'>
              <Select id='ren-tpl' value={templateId} onChange={setTemplateId} options={templates.map((t) => ({ value: t.id, label: t.name }))} />
            </Field>
          ) : null}
          <Field label='Message' htmlFor='ren-msg'>
            <Textarea id='ren-msg' rows={5} value={draft} onChange={(e) => setDraft(e.target.value)} />
          </Field>
          <div className='flex flex-wrap gap-2'>
            <Button
              data-testid='renewal-whatsapp'
              icon={MessageCircle}
              href={client?.mobile ? whatsappLink(client.mobile, draft) : undefined}
              target='_blank'
              rel='noreferrer'
              disabled={!client?.mobile}
              disabledReason='This client has no mobile number'
            >
              Open WhatsApp
            </Button>
            <Button
              variant='secondary'
              icon={Copy}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(draft);
                  toast.success('Message copied');
                } catch {
                  toast.error('Copy was blocked by the browser', { description: 'Select the text and copy it manually.' });
                }
              }}
            >
              Copy message
            </Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title='Notes' description='Follow up details for the team.' />
        <CardBody className='space-y-4'>
          {renewal.notes.length ? (
            <ul className='space-y-3'>
              {[...renewal.notes].reverse().map((n) => (
                <li key={n.id} className='rounded-lg bg-slate-50 px-3.5 py-2.5'>
                  <p className='text-sm text-ink'>{n.text}</p>
                  <p className='mt-1 text-xs text-ink-muted'>
                    {lookups.userName(n.by)}, {formatDateTime(n.at)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className='text-sm text-ink-muted'>No notes yet.</p>
          )}
          {canUpdate ? (
            <div className='space-y-2'>
              <Textarea aria-label='New note' rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder='Client asked for a call after the weekend' />
              <Button
                data-testid='renewal-note-add'
                size='sm'
                variant='secondary'
                disabled={!note.trim()}
                onClick={async () => {
                  const res = await attempt(() => renewalRepository.addNote(renewal.id, note), 'Note added');
                  if (res.ok) setNote('');
                }}
              >
                Add note
              </Button>
            </div>
          ) : null}
        </CardBody>
      </Card>
    </div>
  );
}

export default function RenewalsPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const lookups = useLookups({ clients: true });
  const [params, setParams] = useSearchParams();
  const windowDays = lookups.settings?.reminders?.dashboardWindowDays || 30;
  const [openId, setOpenId] = useState(params.get('open'));
  const [kpiFilter, setKpiFilter] = useState('');

  const query = useQuery(async () => {
    const [renewals, docs] = await Promise.all([renewalRepository.list(), documentRepository.list()]);
    return { renewals: auth.scopeRows(renewals), docs };
  }, [auth.user.id]);

  const rows = useMemo(
    () =>
      (query.data?.renewals || []).map((r) => {
        const doc = query.data.docs.find((d) => d.id === r.documentId);
        return { ...r, doc, derived: deriveRenewalStatus(r, windowDays), daysLeft: Math.round((new Date(r.dueDate) - new Date(today())) / 86400000) };
      }),
    [query.data, windowDays]
  );

  const open = rows.find((r) => r.id === openId) || null;
  const close = () => {
    setOpenId(null);
    if (params.get('open')) setParams({}, { replace: true });
  };
  const count = (s) => rows.filter((r) => r.derived === s).length;

  const columns = [
    {
      id: 'document',
      header: 'Document',
      accessorFn: (r) => `${r.doc?.documentNumber || ''} ${r.doc?.title || ''} ${lookups.clientName(r.clientId)}`,
      cell: ({ row: { original: r } }) => (
        <div className='min-w-0 max-w-xs'>
          <p className='truncate font-semibold text-ink'>{r.doc?.documentNumber || 'Document removed'}</p>
          <p className='truncate text-xs text-ink-muted'>{lookups.clientName(r.clientId)}</p>
        </div>
      ),
    },
    { id: 'category', header: 'Category', accessorFn: (r) => lookups.categoriesById[r.doc?.categoryId]?.name || '' },
    { accessorKey: 'dueDate', header: 'Due date', cell: ({ row: { original: r } }) => <span className='whitespace-nowrap text-ink-soft'>{formatDate(r.dueDate)}</span> },
    {
      id: 'when',
      header: 'Timing',
      accessorFn: (r) => r.daysLeft,
      cell: ({ row: { original: r } }) => <span className={r.daysLeft < 0 && !['Renewed', 'Completed', 'Cancelled'].includes(r.status) ? 'font-medium text-danger-700' : 'text-ink-soft'}>{relativeDays(r.dueDate)}</span>,
    },
    { id: 'status', header: 'Status', accessorFn: (r) => r.derived, cell: ({ row: { original: r } }) => <StatusBadge status={r.derived} /> },
    { id: 'owner', header: 'Assigned to', accessorFn: (r) => lookups.userName(r.assignedTo) },
    { id: 'notes', header: 'Notes', accessorFn: (r) => r.notes.length, cell: ({ getValue }) => (getValue() ? <Badge tone='neutral'>{getValue()}</Badge> : <span className='text-ink-faint'>None</span>), meta: { className: 'text-right' } },
  ];

  const filteredRows = useMemo(() => {
    if (!kpiFilter) return rows;
    if (kpiFilter === 'Closed') return rows.filter((r) => ['Renewed', 'Completed'].includes(r.status));
    return rows.filter((r) => r.derived === kpiFilter);
  }, [rows, kpiFilter]);
  const toggleKpi = (key) => setKpiFilter((prev) => (prev === key ? '' : key));

  return (
    <div data-testid='renewals-page' data-tour-id='renewals-page'>
      <PageHeader
        compact
        title='Renewals'
        subtitle='Agreements with renewal dates, follow up notes, and client message drafts.'
        breadcrumbs={[{ label: 'Legal', to: '/legal' }, { label: 'Renewals' }]}
      />
      <div data-tour-id='renewals-kpis' className='mb-5 grid grid-cols-2 gap-3 sm:gap-3.5 xl:grid-cols-4'>
        <StatCard label='Overdue' value={count('Overdue')} icon={BellRing} tone={count('Overdue') ? 'danger' : 'success'} active={kpiFilter === 'Overdue'} onClick={() => toggleKpi('Overdue')} />
        <StatCard label='Due soon' value={count('Due Soon')} hint={`Within ${windowDays} days`} icon={CalendarClock} tone='warning' active={kpiFilter === 'Due Soon'} onClick={() => toggleKpi('Due Soon')} />
        <StatCard label='Snoozed' value={count('Snoozed')} icon={Clock} tone='violet' active={kpiFilter === 'Snoozed'} onClick={() => toggleKpi('Snoozed')} />
        <StatCard label='Closed' value={rows.filter((r) => ['Renewed', 'Completed'].includes(r.status)).length} hint='Renewed or completed' icon={Check} tone='success' active={kpiFilter === 'Closed'} onClick={() => toggleKpi('Closed')} />
      </div>
      <DataTable
        columns={columns}
        data={filteredRows}
        loading={query.loading && !query.data}
        searchPlaceholder='Search by document or client'
        onRowClick={(r) => setOpenId(r.id)}
        canExport={auth.can('reports.export')}
        initialSort={{ id: 'dueDate', desc: false }}
        minWidth={900}
        filterDefs={[
          { key: 'status', label: 'Status', options: ['Overdue', 'Due Soon', 'Upcoming', 'Snoozed', 'Renewed', 'Completed', 'Cancelled'].map((s) => ({ value: s, label: s })), match: (r, v) => r.derived === v },
          { key: 'owner', label: 'Owners', options: lookups.users.filter((u) => u.status === 'Active').map((u) => ({ value: u.id, label: u.name })), match: (r, v) => r.assignedTo === v },
          { key: 'category', label: 'Categories', options: lookups.categories.map((c) => ({ value: c.id, label: c.name })), match: (r, v) => r.doc?.categoryId === v },
        ]}
        rowActions={(r) => [
          { label: 'Open details', icon: ExternalLink, onClick: () => setOpenId(r.id) },
          { label: 'Open document', icon: ExternalLink, hidden: !r.doc, onClick: () => navigate(`/legal/documents/${r.documentId}`) },
        ]}
        exportConfig={{
          filename: 'legal-renewals',
          columns: [
            { label: 'Document', accessor: (r) => r.doc?.documentNumber },
            { label: 'Client', accessor: (r) => lookups.clientName(r.clientId) },
            { label: 'Due date', accessor: (r) => r.dueDate },
            { label: 'Status', accessor: (r) => r.derived },
            { label: 'Assigned to', accessor: (r) => lookups.userName(r.assignedTo) },
          ],
        }}
      />
      <Drawer open={!!open} onClose={close} testId='renewal-panel' width='lg' title={open?.doc?.title || 'Renewal'} description={open ? `${open.doc?.documentNumber || ''} for ${lookups.clientName(open.clientId)}` : ''}>
        {open ? (
          <RenewalPanel
            key={open.id}
            renewal={open}
            doc={open.doc}
            client={lookups.clientsById[open.clientId]}
            category={lookups.categoriesById[open.doc?.categoryId]}
            settings={lookups.settings}
            onClose={close}
          />
        ) : null}
      </Drawer>
    </div>
  );
}
