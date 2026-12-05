import { Banknote, CalendarDays, Plus, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import StatCard from '@/components/common/StatCard';
import { Card, CardBody, CardHeader } from '@/components/common/Card';
import BarList from '@/components/common/BarList';
import DataTable from '@/components/tables/DataTable';
import Modal from '@/components/dialogs/Modal';
import { Field } from '@/components/forms/Inputs';
import ComboboxField from '@/components/forms/ComboboxField';
import RecordPaymentModal from '@/components/billing/RecordPaymentModal';
import { PeriodSelect } from '@/components/reports/ReportKit';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { invoiceRepository, paymentRepository } from '@/services/repositories';
import { PAYMENT_MODES } from '@/utils/constants';
import { formatDate, formatINR, today } from '@/utils/format';
import { inPeriod } from '@/utils/period';

export default function PaymentsPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const lookups = useLookups({ clients: true });
  const [period, setPeriod] = useState('all');
  const [picking, setPicking] = useState(false);
  const [pickedId, setPickedId] = useState('');
  const [paying, setPaying] = useState(null);

  const query = useQuery(async () => {
    const [payments, invoices] = await Promise.all([paymentRepository.list(), invoiceRepository.listWithTotals()]);
    const visible = auth.scopeRows(invoices);
    const ids = new Set(visible.map((i) => i.id));
    return { payments: payments.filter((p) => ids.has(p.invoiceId)), invoices: visible };
  }, [auth.user.id]);

  const invoiceOf = (p) => (query.data?.invoices || []).find((i) => i.id === p.invoiceId);
  const rows = useMemo(() => (query.data?.payments || []).filter((p) => inPeriod(p.date, period)), [query.data, period]);
  const total = rows.reduce((s, p) => s + p.amount, 0);
  const thisMonth = (query.data?.payments || []).filter((p) => p.date.startsWith(today().slice(0, 7))).reduce((s, p) => s + p.amount, 0);
  const byMode = PAYMENT_MODES.map((m) => ({ label: m, value: rows.filter((p) => p.mode === m).reduce((s, p) => s + p.amount, 0) }))
    .filter((x) => x.value)
    .map((x) => ({ ...x, display: formatINR(x.value) }));
  const open = (query.data?.invoices || []).filter((i) => i.status === 'Issued' && i.outstanding > 0);

  const columns = [
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => <span className='whitespace-nowrap text-ink-soft'>{formatDate(getValue())}</span> },
    { id: 'invoice', header: 'Invoice', accessorFn: (p) => invoiceOf(p)?.number || '', cell: ({ getValue }) => <span className='whitespace-nowrap font-semibold text-ink'>{getValue()}</span> },
    { id: 'client', header: 'Client', accessorFn: (p) => lookups.clientName(p.clientId) },
    { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => <span className='font-semibold tabular-nums'>{formatINR(getValue())}</span>, meta: { className: 'text-right' } },
    { accessorKey: 'mode', header: 'Mode' },
    { id: 'reference', header: 'Reference', accessorFn: (p) => p.reference || '', cell: ({ getValue }) => getValue() || <span className='text-ink-faint'>None</span> },
    { id: 'by', header: 'Recorded by', accessorFn: (p) => lookups.userName(p.recordedBy) },
  ];

  return (
    <div data-testid='payments-page'>
      <PageHeader
        compact
        title='Payments'
        subtitle='Every payment recorded against an invoice. Entries are kept for history and are never deleted.'
        breadcrumbs={[{ label: 'Billing', to: '/billing/invoices' }, { label: 'Payments' }]}
        actions={
          <>
            <PeriodSelect value={period} onChange={setPeriod} />
            {auth.can('billing.payments.record') ? (
              <Button icon={Plus} onClick={() => setPicking(true)} disabled={!open.length} disabledReason='There are no open invoices to pay'>
                Record payment
              </Button>
            ) : null}
          </>
        }
      />
      <div className='mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 [&>*:last-child:nth-child(odd)]:col-span-2 lg:[&>*:last-child:nth-child(odd)]:col-span-1'>
        <StatCard label='Collected in period' value={formatINR(total)} hint={`${rows.length} payment(s)`} icon={Banknote} tone='success' />
        <StatCard label='Collected this month' value={formatINR(thisMonth)} icon={CalendarDays} tone='info' />
        <StatCard label='Open invoices' value={open.length} hint={`${formatINR(open.reduce((s, i) => s + i.outstanding, 0))} outstanding`} icon={Wallet} tone='warning' to='/billing/invoices' />
      </div>
      <div className='mb-6 grid gap-6 xl:grid-cols-3'>
        <Card className='xl:col-span-1'>
          <CardHeader title='By payment mode' />
          <CardBody>
            <BarList items={byMode} empty='No payments in this period.' />
          </CardBody>
        </Card>
        <div className='xl:col-span-2'>
          <DataTable
            columns={columns}
            data={rows}
            loading={query.loading && !query.data}
            searchPlaceholder='Search by invoice, client or reference'
            onRowClick={(p) => navigate(`/billing/invoices/${p.invoiceId}`)}
            canExport={auth.can('reports.export')}
            initialSort={{ id: 'date', desc: true }}
            pageSize={8}
            minWidth={820}
            filterDefs={[{ key: 'mode', label: 'Modes', options: PAYMENT_MODES.map((m) => ({ value: m, label: m })), match: (p, v) => p.mode === v }]}
            exportConfig={{
              filename: 'payments',
              columns: [
                { label: 'Date', accessor: (p) => p.date },
                { label: 'Invoice', accessor: (p) => invoiceOf(p)?.number },
                { label: 'Client', accessor: (p) => lookups.clientName(p.clientId) },
                { label: 'Amount', accessor: (p) => p.amount },
                { label: 'Mode', accessor: (p) => p.mode },
                { label: 'Reference', accessor: (p) => p.reference },
                { label: 'Recorded by', accessor: (p) => lookups.userName(p.recordedBy) },
              ],
            }}
          />
        </div>
      </div>

      <Modal
        open={picking}
        onClose={() => setPicking(false)}
        size='sm'
        title='Choose an invoice'
        description='Only issued invoices with a balance are listed.'
        footer={
          <>
            <Button variant='secondary' onClick={() => setPicking(false)}>
              Cancel
            </Button>
            <Button
              disabled={!pickedId}
              onClick={() => {
                setPaying(open.find((i) => i.id === pickedId));
                setPicking(false);
                setPickedId('');
              }}
            >
              Continue
            </Button>
          </>
        }
      >
        <Field label='Invoice' htmlFor='pick-invoice'>
          <ComboboxField
            id='pick-invoice'
            value={pickedId}
            onChange={setPickedId}
            placeholder='Search by number or client'
            options={open.map((i) => ({ value: i.id, label: i.number, description: `${lookups.clientName(i.clientId)}, balance ${formatINR(i.outstanding)}`, keywords: lookups.clientName(i.clientId) }))}
          />
        </Field>
      </Modal>
      <RecordPaymentModal invoice={paying} onClose={() => setPaying(null)} />
    </div>
  );
}
