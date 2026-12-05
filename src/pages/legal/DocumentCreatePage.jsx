import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import PageHeader from '@/components/common/PageHeader';
import { Card, CardBody, CardHeader, DetailList } from '@/components/common/Card';
import Button from '@/components/common/Button';
import Stepper from '@/components/common/Stepper';
import { Note } from '@/components/common/States';
import { FormField, applyRepoError } from '@/components/forms/FormKit';
import ClientPickerField from '@/components/clients/ClientPickerField';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { documentRepository, feeRepository } from '@/services/repositories';
import { activeOptions } from '@/utils/constants';
import { addDays, formatDate, formatINR, today } from '@/utils/format';
import { preferredFeeModeId } from '@/utils/prefill';

const STEPS = ['Client and template', 'Details', 'Review and create'];
const PRIMARY_PARTY = ['landlord_name', 'licensor_name', 'seller_name', 'executant_name', 'deponent_name', 'principal_name', 'first_party'];
const STEP_OF = (key) => (['clientId', 'categoryId', 'templateId'].includes(key) ? 0 : 1);


export default function DocumentCreatePage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const lookups = useLookups({ clients: true, templates: true });
  const [step, setStep] = useState(0);

  const { control, handleSubmit, setValue, getValues, setError, clearErrors, formState } = useForm({
    defaultValues: {
      clientId: params.get('clientId') || null,
      categoryId: '',
      templateId: '',
      title: '',
      startDate: today(),
      endDate: '',
      renewalDate: '',
      assignedTo: auth.user.id,
      values: {},
      feeAmount: '',
      feeMode: '',
    },
  });
  const [clientId, categoryId, templateId, startDate, endDate, assignedTo, feeAmount, feeMode, valuesNow, title, renewalDate] = useWatch({
    control,
    name: ['clientId', 'categoryId', 'templateId', 'startDate', 'endDate', 'assignedTo', 'feeAmount', 'feeMode', 'values', 'title', 'renewalDate'],
  });

  const category = lookups.categoriesById[categoryId];
  const client = lookups.clientsById[clientId];
  const templates = useMemo(() => lookups.templates.filter((t) => t.categoryId === categoryId && t.status === 'Published'), [lookups.templates, categoryId]);
  const modes = (lookups.settings?.paymentModes || []).filter((m) => m.enabled);
  const canFee = auth.can('billing.agreement_fees.create');

  useEffect(() => {
    if (templates.length === 1 && !templateId) setValue('templateId', templates[0].id);
    if (templateId && !templates.some((t) => t.id === templateId)) setValue('templateId', templates[0]?.id || '');
  }, [templates, templateId, setValue]);

  const previousCategory = useRef(categoryId);
  useEffect(() => {
    if (previousCategory.current !== categoryId) {
      previousCategory.current = categoryId;
      setValue('values', {});
      setValue('title', '');
    }
    if (!category) return;
    const primary = category.fields.find((f) => PRIMARY_PARTY.includes(f.key));
    if (primary && client && !getValues(`values.${primary.key}`)) setValue(`values.${primary.key}`, client.name);
    if (!getValues('title')) setValue('title', `${category.name}, ${client?.name || ''}`.replace(/, $/, ''));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId, clientId]);

  useEffect(() => {
    if (category?.hasRenewal && endDate) setValue('renewalDate', addDays(endDate, -(category.renewalLeadDays || 30)));
    if (!category?.hasRenewal) setValue('renewalDate', '');
  }, [category, endDate, setValue]);

  const feeModeDirty = formState.dirtyFields.feeMode;
  useEffect(() => {
    if (!(Number(feeAmount) > 0) || feeMode || feeModeDirty) return;
    const id = preferredFeeModeId(lookups.settings?.paymentModes);
    if (id) setValue('feeMode', id);
  }, [feeAmount, feeMode, feeModeDirty, lookups.settings, setValue]);

  const draftPayload = () => {
    const v = getValues();
    return {
      clientId: v.clientId,
      categoryId: v.categoryId,
      templateId: v.templateId,
      title: v.title,
      startDate: v.startDate || null,
      endDate: v.endDate || null,
      renewalDate: v.renewalDate || null,
      assignedTo: v.assignedTo,
      values: v.values,
    };
  };

  const validateNow = (upToStep) => {
    clearErrors();
    try {
      documentRepository.validate({ ...draftPayload(), status: 'Draft' }, { mode: 'create', category });
      return true;
    } catch (error) {
      const fields = Object.fromEntries(Object.entries(error.fields || {}).filter(([k]) => STEP_OF(k) <= upToStep));
      if (!Object.keys(fields).length) return true;
      Object.entries(fields).forEach(([k, message]) => setError(k, { type: 'server', message }));
      return false;
    }
  };

  const next = () => {
    if (validateNow(step)) setStep((s) => s + 1);
  };

  const create = async () => {
    clearErrors();
    const v = getValues();
    try {
      const doc = await documentRepository.create(draftPayload());
      if (canFee && Number(v.feeAmount) > 0) {
        await feeRepository.save(doc.id, { amount: v.feeAmount, paymentMode: v.feeMode });
      }
      toast.success('Draft created', { description: `${doc.documentNumber}. Review the wording and save when ready.` });
      navigate(`/legal/documents/${doc.id}/edit`, { replace: true });
    } catch (error) {
      if (error.fields && Object.keys(error.fields).length) {
        applyRepoError(error, setError);
        const target = Math.min(...Object.keys(error.fields).map((k) => (k.startsWith('fee') ? 1 : STEP_OF(k))));
        setStep(Number.isFinite(target) ? target : 1);
      }
      toast.error(error.message);
    }
  };

  const feeError = Number(feeAmount) > 0 && !feeMode;

  return (
    <div data-testid='document-create-page'>
      <PageHeader
        compact
        title='New legal document'
        breadcrumbs={[{ label: 'Legal', to: '/legal' }, { label: 'Documents', to: '/legal/documents' }, { label: 'New' }]}
      />
      <div className='grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] 2xl:grid-cols-[minmax(0,1fr)_24rem]'>
        <div className='min-w-0'>
        <Stepper steps={STEPS} current={step} />
        <Card>
          <CardBody className='space-y-5'>
            {step === 0 ? (
              <>
                <ClientPickerField control={control} name='clientId' label='Client' required departmentId='dept_legal' hint='Search the shared client master or add a new client without leaving this page.' />
                <div className='grid gap-5 md:grid-cols-2'>
                  <FormField
                    control={control}
                    name='categoryId'
                    type='select'
                    label='Document category'
                    required
                    options={activeOptions(lookups.categories)}
                  />
                  <FormField
                    control={control}
                    name='templateId'
                    type='select'
                    label='Template'
                    required
                    placeholder={categoryId ? 'Choose a published template' : 'Choose a category first'}
                    disabled={!categoryId}
                    options={templates.map((t) => ({ value: t.id, label: t.name, description: `Version ${t.version}` }))}
                  />
                </div>
                {categoryId && templates.length === 0 ? (
                  <Note tone='warning' title='No published template for this category'>
                    Publish a template for {category?.name} under Legal, Templates before creating documents of this type.
                  </Note>
                ) : null}
              </>
            ) : null}

            {step === 1 && category ? (
              <>
                <FormField control={control} name='title' label='Document title' required placeholder='Rent agreement for Flat 3, Gandharva Society' />
                <div className='grid items-start gap-5 sm:grid-cols-2'>
                  <FormField control={control} name='startDate' type='date' label='Start date' />
                  <FormField control={control} name='endDate' type='date' label='End date' min={startDate || undefined} />
                  {category.hasRenewal ? (
                    <FormField
                      control={control}
                      name='renewalDate'
                      type='date'
                      label='Renewal date'
                      hint={`Suggested ${category.renewalLeadDays} days before the end date. Adjust if needed. A renewal reminder is created when the document is finalised.`}
                    />
                  ) : null}
                  <FormField control={control} name='assignedTo' type='select' label='Assigned to' options={activeOptions(lookups.users)} />
                </div>
                <div className='border-t border-line pt-5'>
                  <h3 className='mb-4 text-sm font-bold text-ink'>{category.name} details</h3>
                  <div className='grid gap-4 sm:grid-cols-2'>
                    {category.fields.map((f) => (
                      <FormField
                        key={f.key}
                        control={control}
                        name={`values.${f.key}`}
                        label={f.label}
                        required={f.required}
                        type={f.type === 'money' ? 'money' : f.type === 'number' ? 'number' : f.type === 'textarea' ? 'textarea' : 'text'}
                        rows={3}
                        className={f.type === 'textarea' ? 'sm:col-span-2' : undefined}
                      />
                    ))}
                  </div>
                </div>
                {canFee ? (
                  <div className='border-t border-line pt-5'>
                    <h3 className='text-sm font-bold text-ink'>Agreement fee</h3>
                    <p className='mb-4 text-[13px] text-ink-muted'>Optional. Recording a fee does not mean it has been collected. One payment mode only.</p>
                    <div className='grid gap-4 sm:grid-cols-2'>
                      <FormField control={control} name='feeAmount' type='money' label='Fee amount' />
                      <FormField control={control} name='feeMode' type='select' label='Payment mode' placeholder='Choose a mode' options={modes.map((m) => ({ value: m.id, label: m.name }))} allowClear />
                    </div>
                    {feeError ? <p className='mt-2 text-xs font-medium text-danger-600'>Choose a payment mode for the fee.</p> : null}
                  </div>
                ) : null}
              </>
            ) : null}

            {step === 2 && category ? (
              <>
                <DetailList
                  items={[
                    { label: 'Client', value: client?.name },
                    { label: 'Category', value: category.name },
                    { label: 'Template', value: lookups.templatesById[templateId]?.name },
                    { label: 'Title', value: title },
                    { label: 'Term', value: startDate && endDate ? `${formatDate(startDate)} to ${formatDate(endDate)}` : startDate ? `From ${formatDate(startDate)}` : null },
                    { label: 'Renewal date', value: renewalDate ? formatDate(renewalDate) : null, hidden: !category.hasRenewal },
                    { label: 'Assigned to', value: lookups.userName(assignedTo) },
                    { label: 'Agreement fee', value: Number(feeAmount) > 0 ? `${formatINR(feeAmount)} by ${modes.find((m) => m.id === feeMode)?.name || 'no mode chosen'}` : 'None recorded', hidden: !canFee },
                  ]}
                />
                <div className='rounded-xl border border-line bg-slate-50 p-4'>
                  <p className='mb-2 text-xs font-bold uppercase tracking-wide text-ink-muted'>Filled in details</p>
                  <dl className='grid gap-x-6 gap-y-2 sm:grid-cols-2'>
                    {category.fields.map((f) => (
                      <div key={f.key} className='text-sm'>
                        <dt className='text-xs text-ink-muted'>{f.label}</dt>
                        <dd className='text-ink'>{valuesNow?.[f.key] ? (f.type === 'money' ? formatINR(valuesNow[f.key]) : String(valuesNow[f.key])) : <span className='text-ink-faint'>Not filled</span>}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <Note>The draft opens in the editor with every field merged into the template. It starts as a Draft with a watermark until it is finalised.</Note>
              </>
            ) : null}
          </CardBody>
          <div className='sticky bottom-0 z-10 flex items-center justify-between gap-3 rounded-b-card border-t border-line bg-white/95 px-5 py-3.5 backdrop-blur'>
            <Button variant='ghost' data-testid='document-create-back' onClick={() => (step === 0 ? navigate('/legal/documents') : setStep((s) => s - 1))}>
              {step === 0 ? 'Cancel' : 'Back'}
            </Button>
            {step < 2 ? (
              <Button data-testid='document-create-next' onClick={next} disabled={step === 0 ? !clientId || !categoryId || !templateId : feeError} disabledReason={step === 0 ? 'Choose a client, category and template' : 'Choose a payment mode for the fee'}>
                Continue
              </Button>
            ) : (
              <Button data-testid='document-create-submit' onClick={handleSubmit(create)} loading={formState.isSubmitting}>
                Create draft
              </Button>
            )}
          </div>
        </Card>
        <p className='mt-3 text-xs text-ink-faint'>Today is {formatDate(today())}. Dates are shown as day, month and year.</p>
        </div>
        <aside className='xl:sticky xl:top-[calc(var(--topbar-h)+1.5rem)]'>
          <Card>
            <CardHeader title='Your selections' description='Updates as you fill in the steps.' />
            <CardBody>
              <DetailList
                columns={1}
                items={[
                  { label: 'Client', value: client?.name },
                  { label: 'Category', value: category?.name },
                  { label: 'Template', value: lookups.templatesById[templateId]?.name },
                  { label: 'Title', value: title },
                  { label: 'Term', value: startDate && endDate ? `${formatDate(startDate)} – ${formatDate(endDate)}` : startDate ? formatDate(startDate) : null, hidden: !startDate },
                  { label: 'Assigned to', value: assignedTo ? lookups.userName(assignedTo) : null },
                  { label: 'Agreement fee', value: Number(feeAmount) > 0 ? formatINR(feeAmount) : null, hidden: !canFee || !Number(feeAmount) },
                ]}
              />
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}
