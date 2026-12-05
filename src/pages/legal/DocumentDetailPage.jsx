import {
  Archive,
  BadgeCheck,
  CircleX,
  FileClock,
  FileText,
  History,
  Info,
  MoreVertical,
  Paperclip,
  Pencil,
  Printer,
  RefreshCw,
  Send,
  Undo2,
  UserCog,
  Wallet,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Checkbox } from '@/components/ui/checkbox';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { Card, CardBody, CardHeader, DetailList } from '@/components/common/Card';
import Button from '@/components/common/Button';
import Badge, { StatusBadge } from '@/components/common/Badge';
import Tabs from '@/components/common/Tabs';
import MiniTable from '@/components/common/MiniTable';
import ActivityFeed from '@/components/common/ActivityFeed';
import AttachmentsPanel from '@/components/common/AttachmentsPanel';
import QueryBoundary from '@/components/common/QueryBoundary';
import { NotFoundState } from '@/components/common/States';
import Modal from '@/components/dialogs/Modal';
import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import SplitWorkspace, { RailMeta, RailSection } from '@/components/layout/SplitWorkspace';
import DocumentPaper from '@/components/legal/DocumentPaper';
import AssignDocumentModal from '@/components/legal/AssignDocumentModal';
import AgreementFeeCard from '@/components/legal/AgreementFeeCard';
import { Field, TextInput } from '@/components/forms/Inputs';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { auditRepository, documentRepository, feeRepository, renewalRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { cn } from '@/utils/cn';
import { addDays, diffDays, formatDate, formatDateTime, formatINR } from '@/utils/format';
import { printDocument } from '@/utils/printDocument';
import { DOCUMENT_TRANSITIONS } from '@/utils/status';

function RenewDialog({ doc, category, onClose }) {
  const navigate = useNavigate();
  const nextStart = doc.endDate ? addDays(doc.endDate, 1) : '';
  const length = doc.startDate && doc.endDate ? diffDays(doc.endDate, doc.startDate) : 330;
  const [form, setForm] = useState({ startDate: nextStart, endDate: nextStart ? addDays(nextStart, length) : '' });
  const [errors, setErrors] = useState({});
  const renewalDate = form.endDate && category?.hasRenewal ? addDays(form.endDate, -(category.renewalLeadDays || 30)) : null;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = async () => {
    const res = await attempt(() => documentRepository.renew(doc.id, { ...form, renewalDate }), 'Renewal draft created');
    if (res.ok) {
      onClose();
      navigate(`/legal/documents/${res.result.id}/edit`);
    } else setErrors(res.error?.fields || {});
  };
  return (
    <Modal
      open
      onClose={onClose}
      testId='renew-dialog'
      size='sm'
      title={`Renew ${doc.documentNumber}`}
      description='A new linked draft is created for the next term. This document is marked Renewed and kept for reference.'
      footer={
        <>
          <Button variant='secondary' onClick={onClose} data-testid='renew-cancel'>
            Cancel
          </Button>
          <Button onClick={submit} data-testid='renew-save'>Create renewal draft</Button>
        </>
      }
    >
      <div className='space-y-4'>
        <Field label='New start date' htmlFor='ren-start' error={errors.startDate}>
          <TextInput id='ren-start' type='date' value={form.startDate} onChange={set('startDate')} />
        </Field>
        <Field label='New end date' htmlFor='ren-end' error={errors.endDate}>
          <TextInput id='ren-end' type='date' value={form.endDate} min={form.startDate} onChange={set('endDate')} />
        </Field>
        {renewalDate ? <p className='text-[13px] text-ink-muted'>Next renewal reminder: {formatDate(renewalDate)}.</p> : null}
      </div>
    </Modal>
  );
}

function VersionsPanel({ versions, doc, canRestore }) {
  const [viewing, setViewing] = useState(null);
  const lookups = useLookups({ clients: true, templates: true });
  const restore = async (v) => {
    await attempt(() => documentRepository.saveDraft(doc.id, { content: v.content }, `Restored version ${v.versionNo}`), 'Version restored as the current draft', `Version ${v.versionNo}`);
    setViewing(null);
  };
  return (
    <Card>
      <CardHeader title='Version history' description='Every save and status change keeps a snapshot. Final versions are never overwritten.' />
      <MiniTable
        rows={versions}
        empty='No versions recorded yet.'
        columns={[
          { header: 'Version', cell: (v) => <span className='font-semibold'>v{v.versionNo}</span> },
          { header: 'What happened', cell: (v) => v.label },
          { header: 'Status', cell: (v) => <StatusBadge status={v.status} /> },
          { header: 'Saved by', cell: (v) => lookups.userName(v.savedBy) },
          { header: 'When', cell: (v) => <span className='whitespace-nowrap text-ink-soft'>{formatDateTime(v.savedAt)}</span> },
          {
            header: '',
            className: 'text-right',
            cell: (v) => (
              <Button size='xs' variant='secondary' onClick={() => setViewing(v)}>
                View
              </Button>
            ),
          },
        ]}
      />
      {viewing ? (
        <Modal
          open
          onClose={() => setViewing(null)}
          testId='document-version-modal'
          size='xl'
          title={`Version ${viewing.versionNo}`}
          description={`${viewing.label}. Saved ${formatDateTime(viewing.savedAt)}.`}
          footer={
            <>
              <Button variant='secondary' onClick={() => setViewing(null)}>
                Close
              </Button>
              {canRestore ? (
                <Button icon={Undo2} onClick={() => restore(viewing)} data-testid='document-version-restore'>
                  Restore as current draft
                </Button>
              ) : null}
            </>
          }
        >
          <DocumentPaper html={viewing.content} watermark={viewing.status !== 'Final'} />
        </Modal>
      ) : null}
    </Card>
  );
}

export default function DocumentDetailPage() {
  const { id } = useParams();
  const auth = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const lookups = useLookups({ clients: true, templates: true });
  const [tab, setTab] = useState('preview');
  const [assigning, setAssigning] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [renewing, setRenewing] = useState(false);
  const [includeWatermark, setIncludeWatermark] = useState(true);

  useEffect(() => {
    setIncludeWatermark(true);
  }, [id]);

  useEffect(() => {
    if (params.get('renew')) {
      setRenewing(true);
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const query = useQuery(async () => {
    const [doc, renewals, audit, fee, versions] = await Promise.all([
      documentRepository.getById(id),
      auth.can('legal.renewals.view') ? renewalRepository.list((r) => r.documentId === id) : Promise.resolve([]),
      auth.can('settings.audit.view') ? auditRepository.list((a) => a.entityId === id) : Promise.resolve([]),
      auth.can('billing.agreement_fees.view') ? feeRepository.forDocument(id) : Promise.resolve(null),
      documentRepository.versionsOf(id),
    ]);
    return { doc, renewal: renewals[0] || null, audit, fee, versions: doc ? versions : [] };
  }, [id]);

  return (
    <QueryBoundary query={query}>
      {({ doc, renewal, audit, fee, versions }) => {
        if (!doc) return <NotFoundState title='Document not found' backTo='/legal/documents' backLabel='Back to documents' />;
        const client = lookups.clientsById[doc.clientId];
        const category = lookups.categoriesById[doc.categoryId];
        const template = lookups.templatesById[doc.templateId];
        const moves = DOCUMENT_TRANSITIONS[doc.status] || [];
        const editable = ['Draft', 'Under Review'].includes(doc.status);
        const canEdit = auth.can('legal.documents.edit');
        const canFinalise = auth.can('legal.documents.finalise');
        const isFinal = doc.status === 'Final';
        const watermark = !isFinal;
        const overrideAllowed = lookups.settings?.workflow?.allowDraftWatermarkOverride && auth.can('legal.documents.approve');
        const approvalOn = lookups.settings?.workflow?.approvalEnabled;

        const move = (to, label, reason) => attempt(() => documentRepository.transition(doc.id, to, { reason }), label, doc.documentNumber);
        const print = async (hideWatermark) => {
          const ok = printDocument({ title: doc.documentNumber, html: doc.content, watermark: hideWatermark ? false : watermark });
          if (!ok) {
            toast.error('The browser blocked the print window. Allow pop ups for this page and try again.');
            return;
          }
          await documentRepository.logExport(doc.id, { hideWatermark: hideWatermark && watermark });
        };

        const primaryAction =
          editable && canEdit ? (
            <Button size='sm' data-testid='document-edit' icon={Pencil} to={`/legal/documents/${doc.id}/edit`}>
              Edit draft
            </Button>
          ) : doc.status === 'Under Review' && canFinalise ? (
            <Button size='sm' data-testid='document-finalise' icon={BadgeCheck} onClick={() => move('Final', 'Document finalised')}>
              Approve &amp; finalise
            </Button>
          ) : isFinal && canEdit ? (
            <Button
              size='sm'
              data-testid='document-amend'
              icon={RefreshCw}
              onClick={() =>
                attempt(() => documentRepository.amend(doc.id), 'Amendment opened', 'Final version preserved in history').then((r) => r.ok && navigate(`/legal/documents/${doc.id}/edit`))
              }
            >
              Create amendment
            </Button>
          ) : ['Final', 'Expired'].includes(doc.status) && auth.can('legal.documents.create') ? (
            <Button size='sm' data-testid='document-renew' icon={FileClock} onClick={() => setRenewing(true)}>
              Renew
            </Button>
          ) : null;

        const hasMoreMenu =
          (doc.status === 'Draft' && canEdit && approvalOn) ||
          (editable && canFinalise) ||
          (doc.status === 'Under Review' && canFinalise) ||
          (['Final', 'Expired'].includes(doc.status) && auth.can('legal.documents.create')) ||
          auth.canAny(['legal.documents.assign', 'legal.documents.archive']);

        const railHeader = (
          <RailSection className='border-b-0 pr-11'>
            <div className='flex flex-wrap items-center gap-2'>
              <span className='font-mono text-xs font-semibold text-brand-700'>{doc.documentNumber}</span>
              <StatusBadge status={doc.status} />
            </div>
            <h1 className='mt-1.5 text-base font-bold leading-snug text-ink'>{doc.title}</h1>
            <p className='mt-1 text-xs text-ink-muted'>
              {category?.name || 'Document'} · {doc.revision ? `Amendment ${doc.revision}` : 'Original'}
            </p>

            {doc.renewedToId ? (
              <div className='mt-3 rounded-lg border border-info-100 bg-info-50 px-2.5 py-2 text-xs text-info-700'>
                Renewed.{' '}
                <Link className='font-semibold underline' to={`/legal/documents/${doc.renewedToId}`}>
                  Open renewal
                </Link>
              </div>
            ) : null}
            {doc.renewedFromId ? (
              <div className='mt-3 rounded-lg border border-info-100 bg-info-50 px-2.5 py-2 text-xs text-info-700'>
                Renewal term.{' '}
                <Link className='font-semibold underline' to={`/legal/documents/${doc.renewedFromId}`}>
                  Previous document
                </Link>
              </div>
            ) : null}
            {doc.status === 'Cancelled' && doc.cancelReason ? (
              <div className='mt-3 rounded-lg border border-danger-100 bg-danger-50 px-2.5 py-2 text-xs text-danger-700'>
                <span className='font-semibold'>Cancelled:</span> {doc.cancelReason}
              </div>
            ) : null}
          </RailSection>
        );

        const rail = (
          <>
            <RailSection title='Overview'>
              <dl className='space-y-2.5'>
                <RailMeta
                  label='Client'
                  value={
                    client ? (
                      <Link to={`/clients/${client.id}`} className='text-brand-700 hover:underline'>
                        {client.name}
                      </Link>
                    ) : null
                  }
                />
                <RailMeta label='Category' value={category?.name} />
                <RailMeta label='Template' value={template ? `${template.name} (v${doc.templateVersion})` : null} />
                <RailMeta label='Assigned to' value={lookups.userName(doc.assignedTo)} />
              </dl>
            </RailSection>

            <RailSection title='Term & Dates'>
              <dl className='grid grid-cols-2 gap-x-3 gap-y-2.5'>
                <RailMeta label='Start date' value={doc.startDate ? formatDate(doc.startDate) : null} />
                <RailMeta label='End date' value={doc.endDate ? formatDate(doc.endDate) : null} />
                <RailMeta label='Renewal date' value={doc.renewalDate ? formatDate(doc.renewalDate) : null} hidden={!category?.hasRenewal} className='col-span-2' />
              </dl>
              {renewal ? (
                <div className='mt-3 flex items-center justify-between rounded-lg border border-line bg-slate-50 px-3 py-2'>
                  <div>
                    <p className='text-[11px] font-semibold text-ink-muted'>Renewal reminder</p>
                    <p className='text-xs font-medium text-ink'>Due {formatDate(renewal.dueDate)}</p>
                  </div>
                  <Badge tone='brand'>{renewal.status}</Badge>
                </div>
              ) : null}
            </RailSection>

            <RailSection title='Audit'>
              <dl className='space-y-2.5'>
                <RailMeta label='Created by' value={lookups.userName(doc.createdBy)} />
                <RailMeta label='Last updated' value={formatDateTime(doc.updatedAt)} />
                <RailMeta label='Finalised' value={doc.finalisedAt ? formatDateTime(doc.finalisedAt) : null} hidden={!doc.finalisedAt} />
              </dl>
            </RailSection>
          </>
        );

        const header = (
          <div className='flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5'>
            <Tabs
              className='border-b-0'
              value={tab}
              onChange={setTab}
              tabs={[
                { id: 'preview', label: 'Preview', icon: FileText },
                { id: 'fields', label: 'Merged fields', icon: Info },
                { id: 'versions', label: 'Versions', icon: FileClock, count: versions.length },
                { id: 'fee', label: 'Agreement fee', icon: Wallet, hidden: !auth.can('billing.agreement_fees.view') },
                { id: 'attachments', label: 'Attachments', icon: Paperclip },
                { id: 'activity', label: 'Activity', icon: History, hidden: !auth.can('settings.audit.view') },
              ]}
            />
            <div className='flex items-center gap-2 py-2'>
              {primaryAction}
              {auth.can('legal.documents.print') ? (
                <Button
                  size='sm'
                  variant='secondary'
                  data-testid='document-print'
                  icon={Printer}
                  onClick={() => print(watermark && !includeWatermark)}
                >
                  Print / PDF
                </Button>
              ) : null}
              {hasMoreMenu ? (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label='More actions'
                    data-testid='document-more-actions'
                    className='inline-flex h-8 w-8 items-center justify-center rounded-full border border-line-strong bg-white text-ink outline-none hover:bg-slate-50'
                  >
                    <MoreVertical size={15} />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align='end' onCloseAutoFocus={(e) => e.preventDefault()} className='z-[70] w-56 rounded-xl border border-line bg-white p-1 shadow-pop'>
                    {doc.status === 'Draft' && canEdit && approvalOn ? (
                      <DropdownMenuItem data-testid='document-submit-review' onSelect={() => move('Under Review', 'Sent for review')} className='gap-2.5 rounded-lg px-3 py-2 text-sm focus:bg-slate-100'>
                        <Send size={15} /> Submit for review
                      </DropdownMenuItem>
                    ) : null}
                    {editable && canFinalise ? (
                      <DropdownMenuItem data-testid='document-finalise' onSelect={() => move('Final', 'Document finalised')} className='gap-2.5 rounded-lg px-3 py-2 text-sm focus:bg-slate-100'>
                        <BadgeCheck size={15} /> {doc.status === 'Under Review' ? 'Approve and finalise' : 'Finalise'}
                      </DropdownMenuItem>
                    ) : null}
                    {doc.status === 'Under Review' && canFinalise ? (
                      <DropdownMenuItem data-testid='document-return-draft' onSelect={() => move('Draft', 'Returned to draft')} className='gap-2.5 rounded-lg px-3 py-2 text-sm focus:bg-slate-100'>
                        <Undo2 size={15} /> Return to draft
                      </DropdownMenuItem>
                    ) : null}
                    {['Final', 'Expired'].includes(doc.status) && auth.can('legal.documents.create') ? (
                      <DropdownMenuItem data-testid='document-renew' onSelect={() => setRenewing(true)} className='gap-2.5 rounded-lg px-3 py-2 text-sm focus:bg-slate-100'>
                        <FileClock size={15} /> Renew
                      </DropdownMenuItem>
                    ) : null}
                    {auth.can('legal.documents.assign') ? (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem data-testid='document-assign' onSelect={() => setAssigning(true)} className='gap-2.5 rounded-lg px-3 py-2 text-sm focus:bg-slate-100'>
                          <UserCog size={15} /> Reassign
                        </DropdownMenuItem>
                      </>
                    ) : null}
                    {moves.includes('Expired') && auth.can('legal.documents.edit') ? (
                      <DropdownMenuItem data-testid='document-expire' onSelect={() => move('Expired', 'Marked expired')} className='gap-2.5 rounded-lg px-3 py-2 text-sm focus:bg-slate-100'>
                        <FileClock size={15} /> Mark expired
                      </DropdownMenuItem>
                    ) : null}
                    {moves.includes('Cancelled') && canFinalise ? (
                      <DropdownMenuItem data-testid='document-cancel' onSelect={() => setCancelling(true)} className='gap-2.5 rounded-lg px-3 py-2 text-sm text-danger-700 focus:bg-danger-50 focus:text-danger-700'>
                        <CircleX size={15} /> Cancel document
                      </DropdownMenuItem>
                    ) : null}
                    {moves.includes('Archived') && auth.can('legal.documents.archive') ? (
                      <DropdownMenuItem data-testid='document-archive' onSelect={() => move('Archived', 'Document archived')} className='gap-2.5 rounded-lg px-3 py-2 text-sm focus:bg-slate-100'>
                        <Archive size={15} /> Archive
                      </DropdownMenuItem>
                    ) : null}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null}
            </div>
          </div>
        );

        return (
          <>
            <SplitWorkspace
              breadcrumbs={[
                { label: 'Legal', to: '/legal' },
                { label: 'Documents', to: '/legal/documents' },
                { label: doc.documentNumber },
              ]}
              breadcrumbRight={
                watermark ? (
                  <label
                    title={
                      overrideAllowed
                        ? 'Toggle DRAFT watermark for preview and print (unchecking is audited on print)'
                        : 'Only approvers can remove the DRAFT watermark'
                    }
                    className={cn(
                      'inline-flex h-7 select-none items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors',
                      overrideAllowed
                        ? includeWatermark
                          ? 'cursor-pointer border-warning-100 bg-warning-50 text-warning-700 hover:bg-warning-100/70'
                          : 'cursor-pointer border-line bg-white text-ink-soft hover:bg-slate-50'
                        : 'cursor-not-allowed border-line bg-slate-50 text-ink-muted'
                    )}
                  >
                    <Checkbox
                      checked={includeWatermark}
                      disabled={!overrideAllowed}
                      onCheckedChange={(checked) => setIncludeWatermark(checked === true)}
                    />
                    DRAFT watermark
                  </label>
                ) : null
              }
              railHeader={railHeader}
              rail={rail}
              railTitle='Document Info'
              railWidth='lg:w-[300px]'
              header={header}
              bodyClassName={tab === 'preview' ? 'p-3 sm:p-5 bg-slate-100/70' : 'p-4 sm:p-5'}
            >
              {tab === 'preview' ? <DocumentPaper html={doc.content} watermark={watermark && includeWatermark} className='border-0 bg-transparent p-0' /> : null}

              {tab === 'fields' ? (
                <Card>
                  <CardHeader title={`${category?.name || 'Document'} merged fields`} description='Values merged into the template for this document.' />
                  <CardBody>
                    <DetailList
                      items={(category?.fields || []).map((f) => ({
                        label: f.label,
                        value:
                          doc.values?.[f.key] !== undefined && doc.values?.[f.key] !== ''
                            ? f.type === 'money'
                              ? formatINR(doc.values[f.key])
                              : String(doc.values[f.key])
                            : null,
                        wide: f.type === 'textarea',
                      }))}
                    />
                  </CardBody>
                </Card>
              ) : null}

              {tab === 'versions' ? <VersionsPanel versions={versions} doc={doc} canRestore={editable && canEdit} /> : null}
              {tab === 'fee' ? <AgreementFeeCard doc={doc} fee={fee} settings={lookups.settings} /> : null}
              {tab === 'attachments' ? <AttachmentsPanel ownerType='legalDocument' ownerId={doc.id} clientId={doc.clientId} canEdit={canEdit} /> : null}
              {tab === 'activity' ? (
                <Card>
                  <CardHeader title='Activity' />
                  <div className='px-5'>
                    <ActivityFeed entries={audit} />
                  </div>
                </Card>
              ) : null}
            </SplitWorkspace>

            <AssignDocumentModal document={assigning ? doc : null} users={lookups.users} onClose={() => setAssigning(false)} />
            {renewing ? <RenewDialog doc={doc} category={category} onClose={() => setRenewing(false)} /> : null}
            <ConfirmDialog
              open={cancelling}
              onClose={() => setCancelling(false)}
              title={`Cancel ${doc.documentNumber}?`}
              description='A cancelled document cannot return to draft. Its renewal reminders stop and the history is kept.'
              confirmLabel='Cancel document'
              requireReason
              onConfirm={(reason) => move('Cancelled', 'Document cancelled', reason)}
            />
          </>
        );
      }}
    </QueryBoundary>
  );
}
