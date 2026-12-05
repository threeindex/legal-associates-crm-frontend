import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { schema } from './schema';
import { toast } from 'sonner';
import PageHeader from '@/components/common/PageHeader';
import Button, { IconButton } from '@/components/common/Button';
import Badge from '@/components/common/Badge';
import { Card, CardBody } from '@/components/common/Card';
import QueryBoundary from '@/components/common/QueryBoundary';
import { EmptyState, Note } from '@/components/common/States';
import Modal from '@/components/dialogs/Modal';
import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import { FormField } from '@/components/forms/FormKit';
import { useQuery } from '@/hooks/useQuery';
import { settingsRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { fillMessage } from '@/utils/mergeFields';

const CATEGORIES = ['Renewal', 'Filing', 'Invoice'];
const TOKENS = {
  Renewal: ['party_name', 'document_type', 'due_date', 'organisation_name', 'employee_name'],
  Filing: ['party_name', 'document_type', 'period', 'due_date', 'organisation_name', 'employee_name'],
  Invoice: ['party_name', 'invoice_number', 'amount', 'due_date', 'organisation_name', 'employee_name'],
};
const SAMPLE = {
  party_name: 'Dilip Sathaye',
  document_type: 'GSTR-3B',
  period: 'Apr 2026',
  due_date: '20 May 2026',
  invoice_number: 'INV/2026-27/0004',
  amount: 'Rs 41,300',
  organisation_name: 'Mehta Rao Legal Associates',
  employee_name: 'Sneha Patil',
};

function TemplateModal({ open, onClose, template, onSave }) {
  const bodyRef = useRef(null);
  const { control, handleSubmit, reset, setValue, getValues, formState } = useForm({ resolver: zodResolver(schema), defaultValues: { name: '', category: 'Renewal', body: '' } });
  const [category, body] = useWatch({ control, name: ['category', 'body'] });

  useEffect(() => {
    if (open) reset({ name: template?.name || '', category: template?.category || 'Renewal', body: template?.body || '' });
  }, [open, template?.id, reset]); // eslint-disable-line react-hooks/exhaustive-deps

  const insert = (token) => {
    const el = bodyRef.current?.querySelector('textarea');
    const text = getValues('body') || '';
    const at = el?.selectionStart ?? text.length;
    const next = `${text.slice(0, at)}{{${token}}}${text.slice(at)}`;
    setValue('body', next, { shouldDirty: true, shouldValidate: true });
    requestAnimationFrame(() => el?.focus());
  };

  const unknown = [...(body || '').matchAll(/\{\{\s*([a-z_]+)\s*\}\}/g)].map((m) => m[1]).filter((t) => !(TOKENS[category] || []).includes(t));

  return (
    <Modal
      open={open}
      onClose={onClose}
      testId='message-template-modal'
      size='lg'
      title={template ? 'Edit message' : 'New message'}
      description='Messages are copied or opened in WhatsApp by hand. Nothing is sent automatically.'
      footer={
        <>
          <Button variant='secondary' onClick={onClose} data-testid='message-template-cancel'>
            Cancel
          </Button>
          <Button data-testid='message-template-save' onClick={handleSubmit(onSave)} loading={formState.isSubmitting}>
            {template ? 'Save changes' : 'Add message'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSave)} className='space-y-4' noValidate>
        <div className='grid gap-4 sm:grid-cols-2'>
          <FormField control={control} name='name' label='Name' required placeholder='Renewal reminder' />
          <FormField control={control} name='category' type='select' label='Used for' required options={CATEGORIES.map((c) => ({ value: c, label: c }))} />
        </div>
        <div ref={bodyRef}>
          <FormField control={control} name='body' type='textarea' rows={5} label='Message text' required />
        </div>
        <div>
          <p className='mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted'>Insert a field</p>
          <div className='flex flex-wrap gap-2'>
            {(TOKENS[category] || []).map((t) => (
              <button key={t} type='button' onClick={() => insert(t)} className='rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100'>
                {`{{${t}}}`}
              </button>
            ))}
          </div>
        </div>
        {unknown.length ? <Note tone='warning'>These fields are not available for {category.toLowerCase()} messages and will stay as typed: {unknown.map((t) => `{{${t}}}`).join(', ')}</Note> : null}
        <div>
          <p className='mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted'>Preview with sample details</p>
          <p className='whitespace-pre-wrap rounded-lg bg-slate-50 px-3.5 py-3 text-sm text-ink-soft'>{fillMessage(body || '', SAMPLE) || 'Your message appears here.'}</p>
        </div>
      </form>
    </Modal>
  );
}

function Body({ settings }) {
  const list = settings.messageTemplates || [];
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [removing, setRemoving] = useState(null);

  const save = async (values) => {
    const next = editing ? list.map((m) => (m.id === editing.id ? { ...m, ...values } : m)) : [...list, { id: `msg_${Date.now().toString(36)}`, ...values }];
    const res = await attempt(() => settingsRepository.replaceSection('messageTemplates', next, `${editing ? 'Edited' : 'Added'} message template ${values.name}.`), editing ? 'Message saved' : 'Message added');
    if (res.ok) {
      setEditing(null);
      setCreating(false);
    } else toast.error('The message could not be saved');
  };

  return (
    <>
      <div className='mb-4 flex justify-end'>
        <Button data-testid='message-templates-new' icon={Plus} onClick={() => setCreating(true)}>
          New message
        </Button>
      </div>
      {list.length ? (
        <div className='grid gap-4 lg:grid-cols-2'>
          {list.map((m) => (
            <Card key={m.id}>
              <CardBody className='space-y-3'>
                <div className='flex items-start justify-between gap-3'>
                  <div>
                    <p className='font-semibold text-ink'>{m.name}</p>
                    <Badge tone='brand' className='mt-1'>
                      {m.category}
                    </Badge>
                  </div>
                  <div className='flex gap-1'>
                    <IconButton icon={Pencil} label={`Edit ${m.name}`} size='sm' onClick={() => setEditing(m)} />
                    <IconButton icon={Trash2} label={`Delete ${m.name}`} size='sm' onClick={() => setRemoving(m)} />
                  </div>
                </div>
                <p className='whitespace-pre-wrap text-sm leading-relaxed text-ink-soft'>{m.body}</p>
              </CardBody>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            title='No messages yet'
            description='Add reusable wording for renewal, filing and invoice follow ups.'
            helpTo='/help/org-setup'
            helpLabel='Learn organisation setup'
            action={<Button icon={Plus} onClick={() => setCreating(true)}>New message</Button>}
          />
        </Card>
      )}
      <TemplateModal open={creating || !!editing} onClose={() => { setCreating(false); setEditing(null); }} template={editing} onSave={save} />
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={`Delete ${removing?.name}?`}
        description='Staff will no longer see this wording when following up with clients.'
        confirmLabel='Delete message'
        onConfirm={() => attempt(() => settingsRepository.replaceSection('messageTemplates', list.filter((m) => m.id !== removing.id), `Deleted message template ${removing.name}.`), 'Message deleted')}
      />
    </>
  );
}

export default function MessageTemplatesPage() {
  const query = useQuery(() => settingsRepository.get());
  return (
    <div data-testid='settings-messages-page'>
      <PageHeader title='Message templates' subtitle='Ready to use wording for WhatsApp follow ups on renewals, filings and invoices.' breadcrumbs={[{ label: 'Settings' }, { label: 'Message Templates' }]} />
      <QueryBoundary query={query}>{(settings) => <Body settings={settings} />}</QueryBoundary>
    </div>
  );
}
