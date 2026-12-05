import { Banknote, Check, Eye, Hourglass, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import StatCard from '@/components/common/StatCard';
import { StatusBadge } from '@/components/common/Badge';
import DataTable from '@/components/tables/DataTable';
import Modal from '@/components/dialogs/Modal';
import { Field, TextInput } from '@/components/forms/Inputs';
import { PeriodSelect } from '@/components/reports/ReportKit';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { documentRepository, feeRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { formatDate, formatINR } from '@/utils/format';
import { feeCollectedNote, useDraftText } from '@/utils/prefill';
import { inPeriod } from '@/utils/period';

function CollectModal({ fee, docNumber, onClose }) {
  const auth = useAuth();
  const noteDraft = fee
    ? feeCollectedNote({ amount: fee.amount, documentNumber: docNumber, userName: auth.user?.name })
    : '';
  const [note, setNote] = useDraftText(noteDraft, fee?.id);
  const [busy, setBusy] = useState(false);
  if (!fee) return null;
  return (
    <Modal
      open
      onClose={onClose}
      testId='collect-modal'
      size='sm'
      title='Mark fee as collected'
      description={`${docNumber}, ${formatINR(fee.amount)}`}
      footer={
        <>
          <Button variant='secondary' onClick={onClose} data-testid='collect-cancel'>
            Cancel
          </Button>
          <Button
            data-testid='collect-submit'
            loading={busy}
            icon={Check}
            onClick={async () => {
              setBusy(true);
              const res = await attempt(() => feeRepository.markCollected(fee.id, note), 'Fee marked as collected', formatINR(fee.amount));
              setBusy(false);
              if (res.ok) onClose();
            }}
          >
            Mark collected
          </Button>
        </>
      }
    >
      <Field label='Reference note' htmlFor='collect-note' hint='Filled from this fee. Edit it to add a receipt or transfer reference.'>
        <TextInput id='collect-note' data-testid='collect-note' value={note} onChange={(e) => setNote(e.target.value)} placeholder='Receipt book 14, slip 221' />
      </Field>
    </Modal>
  );
}

export default function AgreementFeesPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const lookups = useLookups({ clients: true });
  const [period, setPeriod] = useState('all');
  const [collecting, setCollecting] = useState(null);
  const [statusKpi, setStatusKpi] = useState('');

  const query = useQuery(async () => {
    const [fees, docs] = await Promise.all([feeRepository.list(), documentRepository.list()]);
    const visible = auth.scopeRows(docs);
    const ids = new Set(visible.map((d) => d.id));
    return { fees: fees.filter((f) => ids.has(f.documentId)), docs: visible };
  }, [auth.user.id]);

  const docOf = (f) => (query.data?.docs || []).find((d) => d.id === f.documentId);
  const modeName = (id) => (lookups.settings?.paymentModes || []).find((m) => m.id === id)?.name || id;
  const rows = useMemo(() => (query.data?.fees || []).filter((f) => inPeriod(f.recordedAt, period)), [query.data, period]);
  const filteredRows = useMemo(() => (statusKpi ? rows.filter((f) => f.status === statusKpi) : rows), [rows, statusKpi]);
  const toggleStatusKpi = (key) => setStatusKpi((prev) => (prev === key ? '' : key));
  const recorded = rows.reduce((s, f) => s + f.amount, 0);
  const collected = rows.filter((f) => f.status === 'Collected').reduce((s, f) => s + (f.collectedAmount || 0), 0);
  const canCollect = auth.can('billing.agreement_fees.edit');

  const columns = [
    { id: 'doc', header: 'Document', accessorFn: (f) => `${docOf(f)?.documentNumber || ''} ${lookups.clientName(f.clientId)}`, cell: ({ row: { original: f } }) => (
      <div className='min-w-0 max-w-xs'>
        <p className='truncate font-semibold text-ink'>{docOf(f)?.documentNumber}</p>
        <p className='truncate text-xs text-ink-muted'>{lookups.clientName(f.clientId)}</p>
      </div>
    ) },
    { id: 'mode', header: 'Payment mode', accessorFn: (f) => modeName(f.paymentMode) },
    { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => <span className='font-semibold tabular-nums'>{formatINR(getValue())}</span>, meta: { className: 'text-right' } },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    { id: 'recorded', header: 'Recorded', accessorFn: (f) => f.recordedAt, cell: ({ getValue }) => <span className='whitespace-nowrap text-ink-soft'>{formatDate(getValue())}</span> },
    { id: 'collectedAt', header: 'Collected', accessorFn: (f) => f.collectedAt || '', cell: ({ getValue }) => (getValue() ? <span className='whitespace-nowrap text-ink-soft'>{formatDate(getValue())}</span> : <span className='text-ink-faint'>Not yet</span>) },
  ];

  return (
    <div data-testid='agreement-fees-page'>
      <PageHeader
        compact
        title='Agreement fees'
        subtitle='Fees agreed for legal documents. Recorded means agreed, collected means the money was received.'
        breadcrumbs={[{ label: 'Billing', to: '/billing/invoices' }, { label: 'Agreement Fees' }]}
        actions={<PeriodSelect value={period} onChange={setPeriod} />}
      />
      <div className='mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3.5 [&>*:last-child:nth-child(odd)]:col-span-2 sm:[&>*:last-child:nth-child(odd)]:col-span-1'>
        <StatCard label='Recorded' value={formatINR(recorded)} hint={`${rows.length} fee(s)`} icon={Wallet} active={statusKpi === ''} onClick={() => setStatusKpi('')} />
        <StatCard label='Collected' value={formatINR(collected)} icon={Banknote} tone='success' active={statusKpi === 'Collected'} onClick={() => toggleStatusKpi('Collected')} />
        <StatCard label='Waiting to be collected' value={formatINR(recorded - collected)} hint={`${rows.filter((f) => f.status === 'Recorded').length} fee(s)`} icon={Hourglass} tone='warning' active={statusKpi === 'Recorded'} onClick={() => toggleStatusKpi('Recorded')} />
      </div>
      <DataTable
        columns={columns}
        data={filteredRows}
        loading={query.loading && !query.data}
        searchPlaceholder='Search by document or client'
        onRowClick={(f) => navigate(`/legal/documents/${f.documentId}`)}
        canExport={auth.can('billing.agreement_fees.report') || auth.can('reports.export')}
        initialSort={{ id: 'recorded', desc: true }}
        filterDefs={[
          { key: 'status', label: 'Status', options: ['Recorded', 'Collected'].map((s) => ({ value: s, label: s })), match: (f, v) => f.status === v },
          { key: 'mode', label: 'Payment modes', options: (lookups.settings?.paymentModes || []).map((m) => ({ value: m.id, label: m.name })), match: (f, v) => f.paymentMode === v },
        ]}
        rowActions={(f) => [
          { label: 'Open document', icon: Eye, onClick: () => navigate(`/legal/documents/${f.documentId}`) },
          { label: 'Mark collected', icon: Check, hidden: f.status !== 'Recorded' || !canCollect, onClick: () => setCollecting(f) },
        ]}
        exportConfig={{
          filename: 'agreement-fees',
          columns: [
            { label: 'Document', accessor: (f) => docOf(f)?.documentNumber },
            { label: 'Client', accessor: (f) => lookups.clientName(f.clientId) },
            { label: 'Payment mode', accessor: (f) => modeName(f.paymentMode) },
            { label: 'Amount', accessor: (f) => f.amount },
            { label: 'Status', accessor: (f) => f.status },
            { label: 'Recorded on', accessor: (f) => (f.recordedAt || '').slice(0, 10) },
            { label: 'Collected on', accessor: (f) => (f.collectedAt || '').slice(0, 10) },
            { label: 'Reference note', accessor: (f) => f.referenceNote },
          ],
        }}
      />
      {collecting ? <CollectModal fee={collecting} docNumber={docOf(collecting)?.documentNumber} onClose={() => setCollecting(null)} /> : null}
    </div>
  );
}
