import { TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import Modal from './Modal';
import Button from '@/components/common/Button';
import { Textarea } from '@/components/forms/Inputs';

/**
 * Confirmation for destructive or significant actions.
 * Set requireReason to collect a mandatory reason that is passed to onConfirm.
 */
export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  tone = 'danger',
  requireReason = false,
  reasonLabel = 'Reason',
  children,
  testId = 'confirm-dialog',
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (open) {
      setReason('');
      setTouched(false);
      setBusy(false);
    }
  }, [open]);

  const invalid = requireReason && !reason.trim();

  const submit = async () => {
    if (invalid) {
      setTouched(true);
      return;
    }
    setBusy(true);
    try {
      await onConfirm(reason.trim());
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size='sm'
      title={title}
      testId={testId}
      footer={
        <>
          <Button variant='secondary' onClick={onClose} disabled={busy} data-testid='confirm-cancel'>
            Cancel
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            onClick={submit}
            loading={busy}
            data-testid='confirm-submit'
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className='flex gap-3'>
        {tone === 'danger' ? (
          <span className='inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-danger-50 text-danger-600'>
            <TriangleAlert size={20} />
          </span>
        ) : null}
        <div className='min-w-0 flex-1 text-sm text-ink-soft'>
          {description ? <p>{description}</p> : null}
          {children}
          {requireReason ? (
            <div className='mt-4'>
              <label className='mb-1.5 block text-[13px] font-semibold text-ink'>{reasonLabel}</label>
              <Textarea
                rows={3}
                value={reason}
                invalid={touched && invalid}
                onChange={(e) => setReason(e.target.value)}
                placeholder='Write a short reason for the record'
                data-testid='confirm-reason'
              />
              {touched && invalid ? <p className='mt-1 text-xs text-danger-600'>{reasonLabel} is required.</p> : null}
            </div>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
