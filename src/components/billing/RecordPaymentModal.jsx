import { Paperclip, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Modal from '@/components/dialogs/Modal';
import Button, { IconButton } from '@/components/common/Button';
import { Field, TextInput, Textarea } from '@/components/forms/Inputs';
import { Select } from '@/components/forms/Select';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { paymentRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { PAYMENT_MODES } from '@/utils/constants';
import { formatINR, today } from '@/utils/format';
import { paymentNote, preferredPaymentMode, useDraftText } from '@/utils/prefill';

/** Records a full or partial payment against an issued invoice. Receipts are kept as a file name only. */
export default function RecordPaymentModal({ invoice, onClose }) {
  const auth = useAuth();
  const lookups = useLookups({ clients: true });
  const fileInput = useRef(null);
  const modeTouched = useRef(false);
  const orgModes = lookups.settings?.paymentModes;
  const [form, setForm] = useState({ amount: '', date: today(), mode: 'UPI', reference: '' });
  const [receipt, setReceipt] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const invoiceId = invoice?.id;
  const clientName = invoice ? lookups.clientName(invoice.clientId) : '';
  const noteDraft = invoice
    ? paymentNote({
        amount: form.amount,
        outstanding: invoice.outstanding,
        number: invoice.number,
        clientName,
        userName: auth.user?.name,
        mode: form.mode,
        date: form.date,
      })
    : '';
  const [note, setNote] = useDraftText(noteDraft, invoiceId);

  useEffect(() => {
    if (!invoiceId) return;
    modeTouched.current = false;
    setForm({
      amount: invoice.outstanding,
      date: today(),
      mode: preferredPaymentMode(orgModes),
      reference: '',
    });
    setReceipt('');
    setErrors({});
    // Amount, date and reference reset only when the invoice changes. Mode is refreshed once settings arrive.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoiceId]);

  useEffect(() => {
    if (!invoiceId || modeTouched.current || !orgModes) return;
    const next = preferredPaymentMode(orgModes);
    setForm((current) => (current.mode === next ? current : { ...current, mode: next }));
  }, [invoiceId, orgModes]);

  if (!invoice) return null;
  const set = (patch) => setForm((current) => ({ ...current, ...patch }));
  const modeOptions = [...PAYMENT_MODES];
  (orgModes || []).filter((m) => m.enabled).forEach((m) => {
    if (!modeOptions.includes(m.name)) modeOptions.push(m.name);
  });

  const submit = async () => {
    setBusy(true);
    const res = await attempt(
      () => paymentRepository.record(invoice.id, { ...form, note, receiptName: receipt }),
      'Payment recorded',
      'This is a demo entry. No money moved.'
    );
    setBusy(false);
    if (res.ok) onClose();
    else setErrors(res.error?.fields || {});
  };

  return (
    <Modal
      open
      onClose={onClose}
      testId='payment-modal'
      size='sm'
      title='Record payment'
      description={`${invoice.number}. Outstanding ${formatINR(invoice.outstanding)}`}
      footer={
        <>
          <Button variant='secondary' onClick={onClose} data-testid='payment-cancel'>
            Cancel
          </Button>
          <Button data-testid='payment-submit' onClick={submit} loading={busy}>
            Record payment
          </Button>
        </>
      }
    >
      <div className='space-y-4'>
        <Field label='Amount received' htmlFor='pay-amount' required error={errors.amount} hint='Enter less than the balance for a part payment.'>
          <TextInput id='pay-amount' data-testid='pay-amount' type='number' min='0' step='0.01' prefix={'\u20B9'} value={form.amount} onChange={(e) => set({ amount: e.target.value })} invalid={!!errors.amount} />
        </Field>
        <div className='grid gap-4 sm:grid-cols-2'>
          <Field label='Payment date' htmlFor='pay-date' required error={errors.date}>
            <TextInput id='pay-date' data-testid='pay-date' type='date' max={today()} value={form.date} onChange={(e) => set({ date: e.target.value })} invalid={!!errors.date} />
          </Field>
          <Field label='Mode' htmlFor='pay-mode' required error={errors.mode}>
            <Select
              id='pay-mode'
              data-testid='pay-mode'
              value={form.mode}
              onChange={(v) => {
                modeTouched.current = true;
                set({ mode: v });
              }}
              options={modeOptions.map((m) => ({ value: m, label: m }))}
              invalid={!!errors.mode}
            />
          </Field>
        </div>
        <Field label='Reference' htmlFor='pay-ref' hint='UPI reference, cheque number or transfer id. Optional.'>
          <TextInput id='pay-ref' data-testid='pay-ref' value={form.reference} onChange={(e) => set({ reference: e.target.value })} />
        </Field>
        <Field label='Note' htmlFor='pay-note' hint='Filled from this invoice. Edit it if the wording should be different.'>
          <Textarea id='pay-note' data-testid='pay-note' rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <div>
          <input
            ref={fileInput}
            type='file'
            className='hidden'
            aria-label='Choose a receipt file'
            onChange={(e) => {
              setReceipt(e.target.files?.[0]?.name || '');
              e.target.value = '';
            }}
          />
          {receipt ? (
            <div className='flex items-center justify-between gap-2 rounded-lg border border-line bg-slate-50 px-3 py-2 text-sm'>
              <span className='truncate'>{receipt}</span>
              <IconButton icon={X} label='Remove receipt' size='sm' onClick={() => setReceipt('')} />
            </div>
          ) : (
            <Button variant='secondary' size='sm' data-testid='pay-receipt-attach' icon={Paperclip} onClick={() => fileInput.current?.click()}>
              Attach receipt
            </Button>
          )}
          <p className='mt-1 text-xs text-ink-muted'>Demo only. The file name is kept, the file itself is not stored.</p>
        </div>
      </div>
    </Modal>
  );
}
