import { useEffect, useState } from 'react';
import Modal from '@/components/dialogs/Modal';
import Button from '@/components/common/Button';
import { Note } from '@/components/common/States';
import { Field, TextInput, Textarea } from '@/components/forms/Inputs';
import { Select } from '@/components/forms/Select';
import { useAuth } from '@/app/providers/authContext';
import { useQuery } from '@/hooks/useQuery';
import { filingRepository, filingTypeRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { today } from '@/utils/format';
import { filingStatusNote, useDraftText } from '@/utils/prefill';

const SETTABLE = ['Upcoming', 'In Progress', 'Filed', 'Not Applicable'];

/** Changes the status of a filing task. Filed needs an acknowledgement number and a filing date. */
export default function FilingStatusModal({ filing, onClose, defaultStatus }) {
  const auth = useAuth();
  const types = useQuery(() => filingTypeRepository.list(), []);
  const canComplete = auth.can('taxation.filings.complete');
  const [status, setStatus] = useState('In Progress');
  const [ack, setAck] = useState('');
  const [filedOn, setFiledOn] = useState(today());
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const noteDraft = filing
    ? filingStatusNote({
        status,
        period: filing.period,
        date: status === 'Filed' ? filedOn : today(),
        userName: auth.user?.name,
      })
    : '';
  const [note, setNote] = useDraftText(noteDraft, filing?.id);

  useEffect(() => {
    if (filing) {
      setStatus(defaultStatus || (['Upcoming', 'Due Soon', 'Overdue'].includes(filing.status) ? 'In Progress' : filing.status));
      setAck(filing.ackNumber || '');
      setFiledOn(filing.filedOn || today());
      setErrors({});
    }
  }, [filing?.id, defaultStatus]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!filing) return null;
  const type = (types.data || []).find((t) => t.id === filing.filingTypeId);
  const options = SETTABLE.filter((s) => s !== 'Filed' || canComplete).map((s) => ({ value: s, label: s }));

  const submit = async () => {
    setBusy(true);
    const res = await attempt(
      () => filingRepository.updateStatus(filing.id, status, { ackNumber: ack, filedOn, note }),
      `Filing marked ${status}`,
      'Recorded by hand. Nothing is submitted to any government portal.'
    );
    setBusy(false);
    if (res.ok) onClose();
    else setErrors(res.error?.fields || {});
  };

  return (
    <Modal
      open
      onClose={onClose}
      testId='filing-status-modal'
      size='sm'
      title='Update filing status'
      description={`${filing.period}${type ? `, ${type.name}` : ''}`}
      footer={
        <>
          <Button variant='secondary' onClick={onClose} data-testid='filing-status-cancel'>
            Cancel
          </Button>
          <Button data-testid='filing-status-save' onClick={submit} loading={busy}>
            Save status
          </Button>
        </>
      }
    >
      <div className='space-y-4'>
        <Field label='Status' htmlFor='fs-status'>
          <Select id='fs-status' value={status} onChange={setStatus} options={options} />
        </Field>
        {status === 'Filed' ? (
          <>
            <Field label='Acknowledgement or reference number' htmlFor='fs-ack' required error={errors.ackNumber}>
              <TextInput id='fs-ack' value={ack} onChange={(e) => setAck(e.target.value)} invalid={!!errors.ackNumber} placeholder='AA2704261234567' />
            </Field>
            <Field label='Filed on' htmlFor='fs-date' required error={errors.filedOn}>
              <TextInput id='fs-date' type='date' max={today()} value={filedOn} onChange={(e) => setFiledOn(e.target.value)} invalid={!!errors.filedOn} />
            </Field>
            <Note tone='info'>Enter the number you received after filing on the government portal. This app records it but never files anything.</Note>
          </>
        ) : null}
        <Field label='Note' htmlFor='fs-note' hint='Filled from this status change. Edit it if you need a different note.'>
          <Textarea id='fs-note' rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}
