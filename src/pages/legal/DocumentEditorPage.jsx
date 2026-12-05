import { ChevronDown, History, RefreshCw, Save } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import Badge, { StatusBadge } from '@/components/common/Badge';
import QueryBoundary from '@/components/common/QueryBoundary';
import { Note, NotFoundState } from '@/components/common/States';
import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import SplitWorkspace, { RailMeta, RailSection } from '@/components/layout/SplitWorkspace';
import LegalEditor from '@/components/legal/LegalEditor';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { documentRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { CLIENT_MERGE_FIELDS, DOCUMENT_MERGE_FIELDS, ORG_MERGE_FIELDS, buildMergeContext } from '@/utils/mergeFields';

function EditorBody({ doc }) {
  const navigate = useNavigate();
  const lookups = useLookups({ clients: true });
  const category = lookups.categoriesById[doc.categoryId];
  const client = lookups.clientsById[doc.clientId];
  const editorRef = useRef(null);
  const [html, setHtml] = useState(doc.content);
  const [resetKey, setResetKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [rebuilding, setRebuilding] = useState(false);
  const [formValuesOpen, setFormValuesOpen] = useState(true);
  const dirty = html !== doc.content;

  useEffect(() => {
    if (!dirty) return undefined;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const formValues = useMemo(() => {
    const ctx = buildMergeContext({
      client,
      organisation: lookups.settings?.profile,
      values: doc.values,
      document: doc,
    });
    const withText = (fields) => fields.map((field) => ({ ...field, text: ctx[field.key] ? String(ctx[field.key]) : '' }));
    return [
      { label: 'Client', fields: withText(CLIENT_MERGE_FIELDS) },
      { label: 'Organisation', fields: withText(ORG_MERGE_FIELDS) },
      { label: 'Document', fields: withText(DOCUMENT_MERGE_FIELDS) },
      ...(category ? [{ label: category.name, fields: withText(category.fields.map((f) => ({ key: f.key, label: f.label }))) }] : []),
    ];
  }, [category, client, doc, lookups.settings]);

  const categoryValues = (formValues.find((group) => category && group.label === category.name)?.fields || []).filter((field) => field.text);

  const save = async (andClose) => {
    setSaving(true);
    const res = await attempt(() => documentRepository.saveDraft(doc.id, { content: html }), 'Draft saved', doc.documentNumber);
    setSaving(false);
    if (res.ok && andClose) navigate(`/legal/documents/${doc.id}`);
  };

  const confirmLeave = () => !dirty || window.confirm('You have unsaved changes. Leave without saving?');

  const leave = () => {
    if (!confirmLeave()) return;
    navigate(`/legal/documents/${doc.id}`);
  };

  const insertValue = (text) => {
    if (!text) return;
    editorRef.current?.chain().focus().insertContent({ type: 'text', text }).run();
  };

  const railHeader = (
    <RailSection className='border-b-0 pr-11'>
      <div className='flex flex-wrap items-center gap-2'>
        <span className='font-mono text-xs font-semibold text-brand-700'>{doc.documentNumber}</span>
        <StatusBadge status={doc.status} />
      </div>
      <h1 className='mt-1.5 text-base font-bold leading-snug text-ink'>{doc.title}</h1>
    </RailSection>
  );

  const rail = (
    <>
      <RailSection title='Document context'>
        <dl className='space-y-2.5'>
          <RailMeta label='Category' value={category?.name} />
          <RailMeta
            label='Client'
            value={
              client ? (
                <Link
                  to={`/clients/${client.id}`}
                  onClick={(e) => {
                    if (!confirmLeave()) e.preventDefault();
                  }}
                  className='text-brand-700 hover:underline'
                >
                  {client.name}
                </Link>
              ) : null
            }
          />
        </dl>
      </RailSection>

      <RailSection>
        <button
          type='button'
          aria-expanded={formValuesOpen}
          onClick={() => setFormValuesOpen((open) => !open)}
          className='flex w-full items-center justify-between gap-2 text-left'
        >
          <span className='text-xs font-semibold uppercase tracking-wide text-ink-muted'>Form values</span>
          <ChevronDown size={16} className={`shrink-0 text-ink-muted transition-transform ${formValuesOpen ? '' : '-rotate-90'}`} />
        </button>
        {formValuesOpen ? (
          <>
            <p className='mt-2.5 text-xs text-ink-muted'>Click a value to place it in the document.</p>
            {categoryValues.length ? (
              <ul className='mt-3 space-y-1.5'>
                {categoryValues.map((f) => (
                  <li key={f.key}>
                    <button
                      type='button'
                      onClick={() => insertValue(f.text)}
                      className='w-full rounded-md border border-line bg-slate-50 px-2.5 py-1.5 text-left transition-colors hover:border-brand-200 hover:bg-brand-50'
                    >
                      <span className='block text-xs text-ink-muted'>{f.label}</span>
                      <span className='mt-0.5 block break-words text-sm font-medium text-ink'>{f.text}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        ) : null}
      </RailSection>

      <RailSection>
        <Link
          to={`/legal/documents/${doc.id}`}
          onClick={(e) => {
            if (!confirmLeave()) e.preventDefault();
          }}
          className='inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline'
        >
          <History size={13} />
          View document history
        </Link>
        <p className='mt-1 text-xs text-ink-faint'>Each save records a new snapshot version.</p>
      </RailSection>
    </>
  );

  return (
    <>
      <SplitWorkspace
        breadcrumbs={[
          { label: 'Legal', to: '/legal' },
          { label: 'Documents', to: '/legal/documents' },
          { label: doc.documentNumber, to: `/legal/documents/${doc.id}` },
          { label: 'Edit' },
        ]}
        onBreadcrumbNavigate={() => confirmLeave()}
        breadcrumbRight={
          <div className='flex flex-nowrap items-center justify-end gap-1.5 sm:gap-2'>
            {dirty ? (
              <Badge tone='warning' className='hidden sm:inline-flex'>
                Unsaved changes
              </Badge>
            ) : (
              <Badge tone='success' className='hidden sm:inline-flex'>
                All changes saved
              </Badge>
            )}
            <Button size='sm' data-testid='document-editor-save' icon={Save} onClick={() => save(false)} loading={saving} disabled={!dirty}>
              Save
            </Button>
            <Button size='sm' variant='secondary' data-testid='document-editor-save-close' className='hidden sm:inline-flex' icon={Save} onClick={() => save(true)} disabled={saving}>
              Save and close
            </Button>
            <Button size='sm' variant='secondary' className='hidden md:inline-flex' icon={RefreshCw} onClick={() => setRebuilding(true)}>
              Rebuild
            </Button>
            <Button size='sm' variant='ghost' className='border border-line' onClick={leave}>
              Close
            </Button>
          </div>
        }
        railHeader={railHeader}
        rail={rail}
        railTitle='Document'
        railWidth='lg:w-[300px]'
        bodyNoScroll
      >
        <LegalEditor
          fill
          content={html}
          onChange={setHtml}
          mergeGroups={formValues}
          insertValues
          resetKey={resetKey}
          onEditorReady={(inst) => {
            editorRef.current = inst;
          }}
        />
      </SplitWorkspace>

      <ConfirmDialog
        open={rebuilding}
        onClose={() => setRebuilding(false)}
        tone='primary'
        title='Rebuild from the template?'
        description='This rewrites the document from the format using the details already entered on the form. Your edits are saved as a version first, so nothing is lost.'
        confirmLabel='Rebuild'
        onConfirm={async () => {
          if (dirty) await documentRepository.saveDraft(doc.id, { content: html }, 'Saved before rebuild');
          const res = await attempt(() => documentRepository.rebuildFromTemplate(doc.id), 'Rebuilt from template');
          if (res.ok) {
            setHtml(res.result.content);
            setResetKey((k) => k + 1);
          }
        }}
      />
    </>
  );
}

export default function DocumentEditorPage() {
  const { id } = useParams();
  const query = useQuery(() => documentRepository.getById(id), [id]);
  return (
    <QueryBoundary query={query}>
      {(doc) => {
        if (!doc) return <NotFoundState title='Document not found' backTo='/legal/documents' backLabel='Back to documents' />;
        if (!['Draft', 'Under Review'].includes(doc.status)) {
          return (
            <>
              <PageHeader compact title={doc.documentNumber} subtitle={doc.title} breadcrumbs={[{ label: 'Legal', to: '/legal' }, { label: 'Documents', to: '/legal/documents' }]} />
              <Note tone='warning' title='This document cannot be edited'>
                Only drafts and documents under review are editable. Final documents change through{' '}
                <Link to={`/legal/documents/${doc.id}`} className='font-semibold underline'>
                  Create amendment
                </Link>
                , which keeps the final version in the history.
              </Note>
            </>
          );
        }
        return <EditorBody key={`${doc.id}-${doc.status}`} doc={doc} />;
      }}
    </QueryBoundary>
  );
}
