import { Banknote, Check, Pencil } from 'lucide-react';
import { useState } from 'react';
import { Card, CardBody, CardHeader, DetailList } from '@/components/common/Card';
import Button from '@/components/common/Button';
import { StatusBadge } from '@/components/common/Badge';
import { EmptyState, Note } from '@/components/common/States';
import { Field, TextInput } from '@/components/forms/Inputs';
import { Select } from '@/components/forms/Select';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { feeRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { formatDateTime, formatINR } from '@/utils/format';
import { feeCollectedNote, useDraftText } from '@/utils/prefill';

function FeeForm({ doc, fee, modes, onDone, onCancel }) {
  const [amount, setAmount] = useState(fee?.amount ?? '');
  const [mode, setMode] = useState(fee?.paymentMode || '');
  const [errors, setErrors] = useState({});
  const save = async () => {
    const res = await attempt(() => feeRepository.save(doc.id, { amount, paymentMode: mode }), fee ? 'Fee updated' : 'Fee recorded', 'Recording a fee does not mean it has been collected.');
    if (res.ok) onDone();
    else setErrors(res.error?.fields || {});
  };
  return (
    <div className='max-w-md space-y-4'>
      <Field label='Fee amount' htmlFor='fee-amount' error={errors.amount}>
        <TextInput id='fee-amount' type='number' min='0' step='0.01' prefix={'\u20B9'} value={amount} onChange={(e) => setAmount(e.target.value)} invalid={!!errors.amount} />
      </Field>
      <Field label='Payment mode' htmlFor='fee-mode' error={errors.paymentMode} hint='One mode per fee, from the modes enabled in settings.'>
        <Select id='fee-mode' value={mode} onChange={setMode} options={modes.map((m) => ({ value: m.id, label: m.name }))} invalid={!!errors.paymentMode} placeholder='Choose a mode' />
      </Field>
      <div className='flex gap-2'>
        <Button onClick={save}>{fee ? 'Save changes' : 'Record fee'}</Button>
        {onCancel ? (
          <Button variant='secondary' onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export default function AgreementFeeCard({ doc, fee, settings }) {
  const auth = useAuth();
  const lookups = useLookups();
  const [editing, setEditing] = useState(false);
  const noteDraft = fee
    ? feeCollectedNote({ amount: fee.amount, documentNumber: doc?.documentNumber, userName: auth.user?.name })
    : '';
  const [note, setNote] = useDraftText(noteDraft, fee?.id);
  const modes = (settings?.paymentModes || []).filter((m) => m.enabled);
  const canWrite = auth.can('billing.agreement_fees.create') || auth.can('billing.agreement_fees.edit');
  const modeName = (id) => (settings?.paymentModes || []).find((m) => m.id === id)?.name || id;

  return (
    <Card>
      <CardHeader
        title='Agreement fee'
        description='Optional. Recorded means agreed, collected means money was received.'
        actions={
          fee && fee.status === 'Recorded' && canWrite && !editing ? (
            <Button size='sm' variant='secondary' icon={Pencil} onClick={() => setEditing(true)}>
              Edit
            </Button>
          ) : null
        }
      />
      <CardBody className='space-y-5'>
        {!fee && !editing ? (
          <EmptyState
            icon={Banknote}
            title='No fee recorded for this document'
            description='Record the fee agreed with the client. You can mark it collected once the money arrives.'
            className='py-8'
            action={canWrite ? <Button onClick={() => setEditing(true)}>Record fee</Button> : null}
          />
        ) : null}
        {(!fee && editing) || (fee && editing) ? <FeeForm doc={doc} fee={fee} modes={modes} onDone={() => setEditing(false)} onCancel={() => setEditing(false)} /> : null}
        {fee && !editing ? (
          <>
            <DetailList
              items={[
                { label: 'Amount', value: formatINR(fee.amount) },
                { label: 'Payment mode', value: modeName(fee.paymentMode) },
                { label: 'Status', value: <StatusBadge status={fee.status} /> },
                { label: 'Recorded by', value: `${lookups.userName(fee.recordedBy)}, ${formatDateTime(fee.recordedAt)}` },
                { label: 'Collected', value: fee.collectedAt ? `${formatINR(fee.collectedAmount)} on ${formatDateTime(fee.collectedAt)} by ${lookups.userName(fee.collectedBy)}` : 'Not collected yet' },
                { label: 'Reference note', value: fee.referenceNote },
              ]}
            />
            {fee.status === 'Recorded' && canWrite ? (
              <div className='max-w-md rounded-xl border border-line bg-slate-50 p-4'>
                <Field label='Reference note' htmlFor='fee-note' hint='Filled from this fee. Edit it to add a receipt or transfer reference.'>
                  <TextInput id='fee-note' value={note} onChange={(e) => setNote(e.target.value)} placeholder='Receipt book 14, slip 221' />
                </Field>
                <Button className='mt-3' icon={Check} onClick={() => attempt(() => feeRepository.markCollected(fee.id, note), 'Fee marked as collected', formatINR(fee.amount))}>
                  Mark as collected
                </Button>
              </div>
            ) : null}
            {fee.status === 'Collected' ? <Note tone='info'>A collected fee is locked for traceability. Contact an administrator if a correction is needed.</Note> : null}
          </>
        ) : null}
      </CardBody>
    </Card>
  );
}
