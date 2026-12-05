import { CalendarClock, CircleCheck, Copy, MessageCircle, UserCog } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import Drawer from '@/components/dialogs/Drawer';
import Button from '@/components/common/Button';
import { StatusBadge } from '@/components/common/Badge';
import { Card, CardBody, CardHeader, DetailList } from '@/components/common/Card';
import { Field, TextInput, Textarea } from '@/components/forms/Inputs';
import { Select } from '@/components/forms/Select';
import { Note } from '@/components/common/States';
import FilingStatusModal from './FilingStatusModal';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { filingRepository, filingTypeRepository, registrationRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { formatDate, formatDateTime, relativeDays } from '@/utils/format';
import { fillMessage, whatsappLink } from '@/utils/mergeFields';
import { deriveFilingStatus } from '@/utils/status';

function Body({ filing }) {
  const auth = useAuth();
  const lookups = useLookups({ clients: true });
  const types = useQuery(() => filingTypeRepository.list(), []);
  const regs = useQuery(() => (filing.registrationId ? registrationRepository.getById(filing.registrationId) : null), [filing.registrationId]);
  const dueSoonDays = lookups.settings?.reminders?.filingDueSoonDays || 7;
  const type = (types.data || []).find((t) => t.id === filing.filingTypeId);
  const reg = regs.data && regs.data.id === filing.registrationId ? regs.data : null;
  const client = lookups.clientsById[filing.clientId];
  const derived = deriveFilingStatus(filing, dueSoonDays);
  const canEdit = auth.can('taxation.filings.edit') || auth.can('taxation.filings.complete');
  const canAssign = auth.can('taxation.filings.assign');

  const [statusOpen, setStatusOpen] = useState(false);
  const [dueDate, setDueDate] = useState(filing.dueDate);
  const [reason, setReason] = useState('');
  const [assignee, setAssignee] = useState(filing.assignedTo || '');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setDueDate(filing.dueDate);
    setAssignee(filing.assignedTo || '');
  }, [filing.dueDate, filing.assignedTo]);

  const template = (lookups.settings?.messageTemplates || []).find((m) => m.category === 'Filing');
  const message = useMemo(
    () =>
      fillMessage(template?.body || '', {
        party_name: client?.name,
        document_type: type?.name,
        period: filing.period,
        due_date: formatDate(filing.dueDate),
        organisation_name: lookups.settings?.profile?.name,
        employee_name: auth.user.name,
      }),
    [template, client, type, filing.period, filing.dueDate, lookups.settings, auth.user.name]
  );
  const closed = ['Filed', 'Not Applicable'].includes(filing.status);

  return (
    <div className='space-y-6'>
      <div className='flex flex-wrap items-center gap-3'>
        <StatusBadge status={derived} />
        <span className='text-sm text-ink-soft'>{closed ? (filing.filedOn ? `Filed ${relativeDays(filing.filedOn)}` : '') : `Due ${relativeDays(filing.dueDate)}`}</span>
        {canEdit ? (
          <Button size='sm' data-testid='filing-update-status' className='ml-auto' icon={CircleCheck} onClick={() => setStatusOpen(true)}>
            Update status
          </Button>
        ) : null}
      </div>

      <DetailList
        items={[
          { label: 'Client', value: client ? <Link className='font-medium text-brand-700 hover:underline' to={`/taxation/clients/${client.id}`}>{client.name}</Link> : null },
          { label: 'Filing', value: type?.name },
          { label: 'Period', value: filing.period },
          { label: 'Registration', value: reg ? `${reg.registrationNumber}, ${reg.state}` : null },
          { label: 'Due date', value: formatDate(filing.dueDate) },
          { label: 'Original due date', value: formatDate(filing.originalDueDate), hidden: filing.originalDueDate === filing.dueDate },
          { label: 'Override reason', value: filing.dueDateOverrideReason, hidden: !filing.dueDateOverrideReason, wide: true },
          { label: 'Acknowledgement number', value: filing.ackNumber, hidden: filing.status !== 'Filed' },
          { label: 'Filed on', value: filing.filedOn ? formatDate(filing.filedOn) : null, hidden: filing.status !== 'Filed' },
          { label: 'Assigned to', value: lookups.userName(filing.assignedTo) },
        ]}
      />

      {canEdit && !closed ? (
        <Card>
          <CardHeader title='Change due date' description='For extensions or special cases. A reason is required and the change is audited.' />
          <CardBody className='grid gap-4 sm:grid-cols-2'>
            <Field label='New due date' htmlFor='fd-due' error={errors.dueDate}>
              <TextInput id='fd-due' type='date' value={dueDate} onChange={(e) => setDueDate(e.target.value)} invalid={!!errors.dueDate} />
            </Field>
            <Field label='Reason' htmlFor='fd-reason' error={errors.reason}>
              <TextInput id='fd-reason' value={reason} onChange={(e) => setReason(e.target.value)} invalid={!!errors.reason} placeholder='Extension notified by the department' />
            </Field>
            <div className='sm:col-span-2'>
              <Button
                size='sm'
                data-testid='filing-save'
                variant='secondary'
                icon={CalendarClock}
                disabled={dueDate === filing.dueDate}
                onClick={async () => {
                  const res = await attempt(() => filingRepository.overrideDueDate(filing.id, dueDate, reason), 'Due date changed', `Now due on ${formatDate(dueDate)}.`);
                  if (res.ok) {
                    setReason('');
                    setErrors({});
                  } else setErrors(res.error?.fields || {});
                }}
              >
                Save due date
              </Button>
            </div>
          </CardBody>
        </Card>
      ) : null}

      {canAssign ? (
        <Card>
          <CardHeader title='Assignment' />
          <CardBody className='flex flex-wrap items-end gap-3'>
            <Field label='Assigned to' htmlFor='fd-assignee' className='min-w-56 flex-1'>
              <Select id='fd-assignee' value={assignee} onChange={setAssignee} options={lookups.users.filter((u) => u.status === 'Active').map((u) => ({ value: u.id, label: u.name }))} />
            </Field>
            <Button
              data-testid='filing-reassign'
              variant='secondary'
              icon={UserCog}
              disabled={!assignee || assignee === filing.assignedTo}
              onClick={() => attempt(() => filingRepository.assign(filing.id, assignee), 'Filing reassigned', lookups.userName(assignee))}
            >
              Reassign
            </Button>
          </CardBody>
        </Card>
      ) : null}

      <Card>
        <CardHeader title='Follow up with the client' description='Opens WhatsApp with the text ready. Nothing is sent from this app.' />
        <CardBody className='space-y-3'>
          <p className='whitespace-pre-wrap rounded-lg bg-slate-50 px-3.5 py-3 text-sm text-ink-soft'>{message}</p>
          <div className='flex flex-wrap gap-2'>
            <Button icon={MessageCircle} href={client?.mobile ? whatsappLink(client.mobile, message) : undefined} target='_blank' rel='noreferrer' disabled={!client?.mobile} disabledReason='This client has no mobile number'>
              Open WhatsApp
            </Button>
            <Button
              variant='secondary'
              icon={Copy}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(message);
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
        <CardHeader title='Notes' />
        <CardBody className='space-y-4'>
          {filing.notes.length ? (
            <ul className='space-y-3'>
              {[...filing.notes].reverse().map((n) => (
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
          {canEdit ? (
            <div className='space-y-2'>
              <Textarea aria-label='New note' rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder='Waiting for purchase register from the client' />
              <Button
                size='sm'
                data-testid='filing-note-add'
                variant='secondary'
                disabled={!note.trim()}
                onClick={async () => {
                  const res = await attempt(() => filingRepository.addNote(filing.id, note), 'Note added');
                  if (res.ok) setNote('');
                }}
              >
                Add note
              </Button>
            </div>
          ) : (
            <Note tone='info'>You can read this filing but not change it.</Note>
          )}
        </CardBody>
      </Card>

      {statusOpen ? <FilingStatusModal filing={filing} onClose={() => setStatusOpen(false)} /> : null}
    </div>
  );
}

/** Side panel with everything about one filing task. Pass the filing id to keep it live with the store. */
export default function FilingDrawer({ filingId, onClose }) {
  const query = useQuery(() => (filingId ? filingRepository.getById(filingId) : null), [filingId]);
  const open = !!filingId;
  const types = useQuery(() => filingTypeRepository.list(), [], { enabled: open });
  const lookups = useLookups({ clients: true, enabled: open });
  const filing = query.data;
  const type = filing ? (types.data || []).find((t) => t.id === filing.filingTypeId) : null;
  return (
    <Drawer
      open={!!filingId}
      onClose={onClose}
      testId='filing-drawer'
      width='lg'
      title={filing ? `${type?.name || 'Filing'}, ${filing.period}` : 'Filing'}
      description={filing ? lookups.clientName(filing.clientId) : undefined}
    >
      {filing && filing.id === filingId ? <Body key={filing.id} filing={filing} /> : <p className='text-sm text-ink-muted'>Loading</p>}
    </Drawer>
  );
}
