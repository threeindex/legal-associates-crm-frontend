import { FileText, Paperclip, Trash2, Upload } from 'lucide-react';
import { useRef } from 'react';
import { Card, CardHeader } from './Card';
import Button, { IconButton } from './Button';
import { EmptyState } from './States';
import { useQuery } from '@/hooks/useQuery';
import { useLookups } from '@/hooks/useLookups';
import { attachmentRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { formatDate } from '@/utils/format';

/** Attachment metadata list. Files are never uploaded or stored in Phase 1. */
export default function AttachmentsPanel({ ownerType, ownerId, clientId, canEdit = true }) {
  const input = useRef(null);
  const lookups = useLookups();
  const { data } = useQuery(() => attachmentRepository.list((a) => a.ownerType === ownerType && a.ownerId === ownerId), [ownerType, ownerId]);

  const onPick = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    for (const file of files) {
      await attempt(
        () => attachmentRepository.add({ ownerType, ownerId, clientId, name: file.name, sizeKb: Math.max(1, Math.round(file.size / 1024)), mimeType: file.type || undefined, description: '' }),
        'Attachment recorded',
        file.name
      );
    }
  };

  return (
    <Card>
      <CardHeader
        title='Attachments'
        description='Reference list of supporting files.'
        actions={
          canEdit ? (
            <>
              <input ref={input} type='file' multiple className='hidden' onChange={onPick} aria-label='Choose files to attach' />
              <Button variant='secondary' size='sm' icon={Upload} onClick={() => input.current?.click()}>
                Add attachment
              </Button>
            </>
          ) : null
        }
      />
      <div className='p-5'>
        {!data?.length ? (
          <EmptyState icon={Paperclip} title='No attachments' description='Add identity proofs, signed copies or supporting papers.' className='py-8' />
        ) : (
          <ul className='divide-y divide-line'>
            {data.map((a) => (
              <li key={a.id} className='flex items-center gap-3 py-3'>
                <span className='inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-ink-soft'>
                  <FileText size={17} />
                </span>
                <div className='min-w-0 flex-1'>
                  <p className='truncate text-sm font-semibold text-ink'>{a.name}</p>
                  <p className='truncate text-xs text-ink-muted'>
                    {a.description ? `${a.description}, ` : ''}
                    {a.sizeKb} KB, added {formatDate(a.uploadedAt)} by {lookups.userName(a.uploadedBy)}
                  </p>
                </div>
                {canEdit ? (
                  <IconButton icon={Trash2} label={`Remove ${a.name}`} size='sm' onClick={() => attempt(() => attachmentRepository.remove(a.id), 'Attachment removed')} />
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
