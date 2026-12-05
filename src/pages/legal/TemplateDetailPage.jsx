import { AlertTriangle, Eye, EyeOff, FileEdit, History, Pencil, Plus, Save, Send } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import Button from '@/components/common/Button';
import Badge, { StatusBadge } from '@/components/common/Badge';
import Tabs from '@/components/common/Tabs';
import { Card, CardBody, CardHeader } from '@/components/common/Card';
import QueryBoundary from '@/components/common/QueryBoundary';
import { Note, NotFoundState } from '@/components/common/States';
import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import { Field, TextInput, Textarea } from '@/components/forms/Inputs';
import { Select } from '@/components/forms/Select';
import SplitWorkspace, { RailSection } from '@/components/layout/SplitWorkspace';
import LegalEditor from '@/components/legal/LegalEditor';
import CategoryModal from '@/components/legal/CategoryModal';
import DocumentPaper from '@/components/legal/DocumentPaper';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { categoryRepository, templateRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { activeOptions } from '@/utils/constants';
import { formatDateTime } from '@/utils/format';
import { CLIENT_MERGE_FIELDS, DOCUMENT_MERGE_FIELDS, ORG_MERGE_FIELDS, buildMergeContext, findTokens, mergeTemplate } from '@/utils/mergeFields';

const SAMPLE_CLIENT = {
  name: 'Meera Kulkarni',
  address: '14 Lakeview Residency, Baner Road',
  city: 'Pune',
  state: 'Maharashtra',
  pincode: '411045',
  mobile: '9822012345',
  email: 'meera.kulkarni@example.com',
  pan: 'ABCPK1234F',
};

function sampleValues(category) {
  const out = {};
  (category?.fields || []).forEach((f) => {
    if (f.type === 'date') out[f.key] = '2026-04-01';
    else if (f.type === 'money' || f.type === 'number') out[f.key] = f.type === 'money' ? 25000 : 30;
    else out[f.key] = `Sample ${f.label.toLowerCase()}`;
  });
  return out;
}

/** "agreement_start_date" → "Agreement start date", used when a token becomes a category field. */
const labelFromToken = (token) => {
  const words = token.replace(/_+/g, ' ').trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : token;
};

function TemplateBody({ tpl }) {
  const auth = useAuth();
  const lookups = useLookups();
  const canEdit = auth.can('legal.templates.edit');
  const canPublish = auth.can('legal.templates.publish');
  const [tab, setTab] = useState('editor');
  const [name, setName] = useState(tpl.name);
  const [description, setDescription] = useState(tpl.description);
  const [categoryId, setCategoryId] = useState(tpl.categoryId);
  const [html, setHtml] = useState(tpl.content);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  // { category: null } creates a new category; { category } edits the current one.
  const [categoryModal, setCategoryModal] = useState(null);
  const [addingTokens, setAddingTokens] = useState(false);
  const canManageCategories = canEdit && auth.can('settings.organisation.manage');

  const category = lookups.categoriesById[categoryId];
  const dirty = html !== tpl.content || name !== tpl.name || description !== tpl.description || categoryId !== tpl.categoryId;

  useEffect(() => {
    if (!dirty) return undefined;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const mergeGroups = useMemo(
    () => [
      { label: 'Client', fields: CLIENT_MERGE_FIELDS },
      { label: 'Organisation', fields: ORG_MERGE_FIELDS },
      { label: 'Document', fields: DOCUMENT_MERGE_FIELDS },
      ...(category ? [{ label: category.name, fields: category.fields.map((f) => ({ key: f.key, label: f.label })) }] : []),
    ],
    [category]
  );

  const unknownTokens = useMemo(() => {
    const known = new Set(mergeGroups.flatMap((g) => g.fields.map((f) => f.key)));
    return findTokens(html).filter((t) => !known.has(t));
  }, [html, mergeGroups]);

  const preview = useMemo(() => {
    const ctx = buildMergeContext({
      client: SAMPLE_CLIENT,
      organisation: lookups.settings?.profile,
      values: sampleValues(category),
      document: { documentNumber: `${category?.prefix || 'DOC'}/2026-27/0001`, startDate: '2026-04-01', endDate: '2027-03-31' },
    });
    return mergeTemplate(html, ctx);
  }, [html, category, lookups.settings]);

  // Adds template tokens the category does not know yet as optional short-text fields.
  // Labels come from the token name; the admin can refine type and label in Edit category.
  const addTokensToCategory = async (tokens) => {
    if (!category || !tokens.length) return;
    setAddingTokens(true);
    const existing = new Set(category.fields.map((f) => f.key));
    const added = tokens.filter((t) => !existing.has(t)).map((key) => ({ key, label: labelFromToken(key), type: 'text', required: false }));
    await attempt(
      () => categoryRepository.update(category.id, { fields: [...category.fields, ...added] }),
      tokens.length === 1 ? `Added {{${tokens[0]}}} to ${category.name}` : `Added ${tokens.length} fields to ${category.name}`,
      'Staff are asked for it when drafting this category. Change its type in Edit category.'
    );
    setAddingTokens(false);
  };

  const save = async () => {
    setSaving(true);
    const res = await attempt(
      () => templateRepository.saveContent(tpl.id, { name, description, categoryId, content: html, note }),
      'Template saved as a new version',
      'Documents already created keep the version they were drafted from.'
    );
    setSaving(false);
    if (res.ok) setNote('');
    else setErrors(res.error?.fields || {});
  };

  const railHeader = (
    <RailSection className='border-b-0 pr-11'>
      <div className='flex flex-wrap items-center gap-1.5'>
        <StatusBadge status={tpl.status} />
        <Badge tone='neutral'>v{tpl.version}</Badge>
        {dirty ? <Badge tone='warning'>Unsaved</Badge> : null}
      </div>
      <h1 className='mt-2 text-base font-bold leading-snug text-ink'>{name || tpl.name}</h1>
      {!canEdit ? <p className='mt-1 text-xs text-ink-muted'>Read-only access</p> : null}
    </RailSection>
  );

  const rail = (
    <>
      {canEdit || canPublish ? (
        <RailSection title='Actions'>
          <div className='space-y-2'>
            {canEdit ? (
              <Button data-testid='template-save' icon={Save} className='w-full justify-center' onClick={save} loading={saving} disabled={!dirty}>
                Save new version
              </Button>
            ) : null}
            {canPublish && tpl.status === 'Published' ? (
              <Button data-testid='template-unpublish' variant='secondary' icon={EyeOff} className='w-full justify-center' onClick={() => setConfirmUnpublish(true)}>
                Unpublish
              </Button>
            ) : null}
            {canPublish && tpl.status !== 'Published' ? (
              <Button
                data-testid='template-publish'
                variant='secondary'
                icon={Send}
                className='w-full justify-center'
                disabled={dirty}
                disabledReason='Save your changes before publishing'
                onClick={() => attempt(() => templateRepository.setStatus(tpl.id, 'Published'), 'Template published', 'It now appears when creating documents.')}
              >
                Publish
              </Button>
            ) : null}
          </div>
        </RailSection>
      ) : null}

      <RailSection title='Template Settings'>
        <div className='space-y-3'>
          <Field label='Template name' htmlFor='tpl-name' error={errors.name} required>
            <TextInput id='tpl-name' value={name} onChange={(e) => setName(e.target.value)} disabled={!canEdit} invalid={!!errors.name} />
          </Field>
          <Field
            label='Document category'
            htmlFor='tpl-category'
            error={errors.categoryId}
            required
            action={
              canManageCategories ? (
                <button
                  type='button'
                  data-testid='template-new-category'
                  onClick={() => setCategoryModal({ category: null })}
                  className='inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800 hover:underline'
                >
                  <Plus size={13} /> New category
                </button>
              ) : null
            }
          >
            <Select id='tpl-category' value={categoryId} onChange={setCategoryId} options={activeOptions(lookups.categories)} disabled={!canEdit} />
          </Field>
          <Field label='When to use it' htmlFor='tpl-desc'>
            <Textarea id='tpl-desc' rows={2} value={description} onChange={(e) => setDescription(e.target.value)} disabled={!canEdit} />
          </Field>
          {canEdit ? (
            <Field label='Version note' htmlFor='tpl-note' hint='Shown in version history.'>
              <TextInput id='tpl-note' value={note} onChange={(e) => setNote(e.target.value)} placeholder='Added lock-in clause' />
            </Field>
          ) : null}
        </div>
      </RailSection>

      {unknownTokens.length ? (
        <RailSection title='Token Warnings'>
          <div data-testid='template-token-warnings' className='rounded-lg border border-warning-100 bg-warning-50 p-3 text-xs text-warning-700'>
            <p className='flex items-start gap-1.5 font-semibold'>
              <AlertTriangle size={14} className='mt-px shrink-0' />
              <span>{category ? `Not in ${category.name}` : 'Choose a category for these fields'}</span>
            </p>
            <p className='mt-1 text-warning-700/90'>
              {category
                ? 'Documents cannot fill these fields until the category asks for them.'
                : 'They are filled from the category fields when drafting.'}
            </p>
            <ul className='mt-2.5 space-y-1.5'>
              {unknownTokens.map((t) => (
                <li key={t} className='flex items-center justify-between gap-2 rounded-md bg-white/70 px-2 py-1.5'>
                  <code className='min-w-0 break-all font-mono text-[11px] text-ink'>{`{{${t}}}`}</code>
                  {category && canManageCategories ? (
                    <button
                      type='button'
                      data-testid={`token-add-${t}`}
                      disabled={addingTokens}
                      onClick={() => addTokensToCategory([t])}
                      className='inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-50'
                    >
                      <Plus size={12} /> Add field
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
            {category && canManageCategories ? (
              <div className='mt-2.5 flex flex-wrap items-center gap-2'>
                {unknownTokens.length > 1 ? (
                  <Button size='sm' variant='secondary' icon={Plus} loading={addingTokens} onClick={() => addTokensToCategory(unknownTokens)} data-testid='token-add-all'>
                    Add all {unknownTokens.length}
                  </Button>
                ) : null}
                <Button size='sm' variant='ghost' icon={Pencil} onClick={() => setCategoryModal({ category })} data-testid='token-edit-category'>
                  Edit category
                </Button>
              </div>
            ) : category ? (
              <p className='mt-2 text-warning-700/90'>Ask an administrator to add them in Settings, Document categories.</p>
            ) : null}
          </div>
        </RailSection>
      ) : null}
    </>
  );

  const header = (
    <div className='flex items-center justify-between gap-2 px-4 sm:px-5'>
      <Tabs
        className='border-b-0'
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'editor', label: 'Editor', icon: FileEdit },
          { id: 'preview', label: 'Sample preview', icon: Eye },
          { id: 'history', label: 'History', icon: History, count: tpl.history?.length },
        ]}
      />
    </div>
  );

  return (
    <>
      <SplitWorkspace
        breadcrumbs={[
          { label: 'Legal', to: '/legal' },
          { label: 'Templates', to: '/legal/templates' },
          { label: tpl.name },
        ]}
        railHeader={railHeader}
        rail={rail}
        railTitle='Template Info'
        railWidth='lg:w-[320px]'
        header={header}
        bodyNoScroll={tab === 'editor'}
        // The editor runs edge to edge (its own toolbar, paper canvas and fields rail);
        // only the preview and history tabs get page padding.
        bodyClassName={tab === 'editor' ? 'p-0 sm:p-0' : tab === 'preview' ? 'p-3 sm:p-5 bg-slate-100/70' : 'p-4 sm:p-5'}
      >
        {tab === 'editor' ? (
          <LegalEditor fill content={html} onChange={setHtml} mergeGroups={mergeGroups} readOnly={!canEdit} resetKey={tpl.id} />
        ) : null}
        {tab === 'preview' ? (
          <div className='space-y-3'>
            <Note tone='brand'>This preview fills the template with sample details. Real documents use the client and values entered while drafting.</Note>
            <DocumentPaper html={preview} watermark className='border-0 bg-transparent p-0' />
          </div>
        ) : null}
        {tab === 'history' ? (
          <Card>
            <CardHeader title='Version history' description='Each save creates a new version of the template.' />
            <CardBody>
              <ol className='space-y-4'>
                {[...(tpl.history || [])]
                  .sort((a, b) => b.version - a.version)
                  .map((h) => (
                    <li key={h.version} className='flex gap-4'>
                      <span className='inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700'>v{h.version}</span>
                      <div>
                        <p className='text-sm font-medium text-ink'>{h.note}</p>
                        <p className='text-xs text-ink-muted'>
                          {lookups.userName(h.by)}, {formatDateTime(h.at)}
                        </p>
                      </div>
                    </li>
                  ))}
              </ol>
            </CardBody>
          </Card>
        ) : null}
      </SplitWorkspace>

      <CategoryModal
        open={!!categoryModal}
        onClose={() => setCategoryModal(null)}
        category={categoryModal?.category || null}
        categories={lookups.categories}
        onSaved={(saved) => {
          // A category made from here is picked straight away for this template.
          if (!categoryModal?.category && saved?.id) setCategoryId(saved.id);
        }}
      />

      <ConfirmDialog
        open={confirmUnpublish}
        onClose={() => setConfirmUnpublish(false)}
        tone='primary'
        title='Unpublish this template?'
        description='It will no longer be offered for new documents. Existing documents are not affected, and you can publish it again at any time.'
        confirmLabel='Unpublish'
        onConfirm={() => attempt(() => templateRepository.setStatus(tpl.id, 'Unpublished'), 'Template unpublished')}
      />
    </>
  );
}

export default function TemplateDetailPage() {
  const { id } = useParams();
  const query = useQuery(() => templateRepository.getById(id), [id]);
  return (
    <QueryBoundary query={query}>
      {(tpl) => (tpl ? <TemplateBody key={tpl.id} tpl={tpl} /> : <NotFoundState title='Template not found' backTo='/legal/templates' backLabel='Back to templates' />)}
    </QueryBoundary>
  );
}
