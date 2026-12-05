import { Check, CircleAlert, LoaderCircle, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { schema } from './schema';
import PageHeader from '@/components/common/PageHeader';
import { Card, CardBody, CardHeader, DetailList } from '@/components/common/Card';
import Button from '@/components/common/Button';
import Stepper from '@/components/common/Stepper';
import { Note } from '@/components/common/States';
import { FormField, applyRepoError } from '@/components/forms/FormKit';
import { organisationRepository } from '@/services/repositories';
import { cn } from '@/utils/cn';

const STEPS = [
  { id: 'org', label: 'Organisation', fields: ['name', 'code', 'city', 'state', 'notes'] },
  { id: 'admin', label: 'OrgAdmin', fields: ['orgAdminName', 'orgAdminEmail', 'orgAdminMobile'] },
  { id: 'review', label: 'Review and provision', fields: [] },
];

const PROVISION_STEPS = [
  'Creating the organisation record',
  'Provisioning an isolated database',
  'Running schema migrations',
  'Seeding default roles, departments and settings',
  'Creating the OrgAdmin account',
];

function ProvisioningProgress({ running, org, retrying, onRetryProvisioning, onCreateAnother }) {
  const ready = org?.provisioningStatus === 'Ready';
  const failed = org && !ready;

  return (
    <Card>
      <CardBody>
        <h2 className='text-lg font-semibold text-ink'>
          {running
            ? 'Provisioning in progress'
            : ready
              ? 'Organisation is ready'
              : 'Provisioning did not finish'}
        </h2>
        <p className='mt-1 text-sm text-ink-muted'>
          {running
            ? 'Creating the isolated database, running migrations, and seeding defaults.'
            : ready
              ? `${org.name} (${org.code}) is active and ready for use.`
              : org?.failureReason || 'Tenant provisioning did not complete. Safe to retry.'}
        </p>
        <ol className='mt-5 space-y-3'>
          {PROVISION_STEPS.map((label, i) => {
            const done = ready || (failed && i === 0);
            const failedHere = failed && i === 1;
            const inProgress = running && i === 0;
            return (
              <li key={label} className='flex items-center gap-3 text-sm'>
                <span
                  className={cn(
                    'inline-flex h-6 w-6 items-center justify-center rounded-full',
                    done
                      ? 'bg-success-600 text-white'
                      : failedHere
                        ? 'bg-danger-600 text-white'
                        : inProgress
                          ? 'bg-brand-100 text-brand-700'
                          : 'bg-slate-100 text-slate-400'
                  )}
                >
                  {done ? (
                    <Check size={14} />
                  ) : failedHere ? (
                    <CircleAlert size={14} />
                  ) : inProgress ? (
                    <LoaderCircle size={14} className='animate-spin' />
                  ) : null}
                </span>
                <span className={cn(done || inProgress || failedHere ? 'text-ink' : 'text-ink-muted')}>{label}</span>
              </li>
            );
          })}
        </ol>
        {failed ? (
          <Note tone='danger' className='mt-5' title='The organisation was saved but stays inactive'>
            {org.failureReason || 'Retry provisioning to complete setup.'}
          </Note>
        ) : null}
        {ready ? (
          <Note tone='info' className='mt-5'>
            An invitation link has been issued for {org.orgAdminName} ({org.orgAdminEmail}) to set their password.
          </Note>
        ) : null}
        {!running && org ? (
          <div className='mt-6 flex flex-wrap gap-2'>
            {failed ? (
              <Button data-testid='org-create-retry' icon={RefreshCw} loading={retrying} onClick={onRetryProvisioning}>
                Retry provisioning
              </Button>
            ) : null}
            <Button variant={failed ? 'secondary' : 'primary'} to={`/platform/organisations/${org.id}`}>
              Open organisation
            </Button>
            <Button variant='secondary' to='/platform/organisations'>
              Back to organisations
            </Button>
            {failed ? (
              <Button variant='ghost' data-testid='org-create-another' onClick={onCreateAnother}>
                Create another
              </Button>
            ) : null}
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}

export default function OrganisationCreatePage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [phase, setPhase] = useState({ running: false, retrying: false, org: null });
  const { control, trigger, getValues, getFieldState, setError, reset, watch } = useForm({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { name: '', code: '', city: '', state: '', notes: '', orgAdminName: '', orgAdminEmail: '', orgAdminMobile: '' },
  });
  const values = watch();

  const next = async () => {
    const ok = await trigger(STEPS[step].fields);
    if (ok) setStep((s) => s + 1);
  };

  const provision = async () => {
    const payload = getValues();
    const valid = await trigger();
    if (!valid) {
      setStep(Math.max(0, STEPS.findIndex((s) => s.fields.some((f) => getFieldState(f).error))));
      return;
    }
    try {
      organisationRepository.validate(payload, { mode: 'create' });
    } catch (error) {
      applyRepoError(error, setError);
      setStep(Object.keys(error.fields || {}).some((k) => STEPS[1].fields.includes(k)) ? 1 : 0);
      return;
    }

    setPhase({ running: true, retrying: false, org: null });
    try {
      const org = await organisationRepository.create(payload);
      setPhase({ running: false, retrying: false, org });
      if (org.provisioningStatus === 'Ready') {
        toast.success('Organisation provisioned and active');
      } else {
        toast.error(org.failureReason || 'Provisioning failed');
      }
    } catch (error) {
      setPhase({ running: false, retrying: false, org: null });
      const msg = applyRepoError(error, setError);
      toast.error(msg);
      const errorFields = Object.keys(error?.fields || {});
      if (errorFields.length) {
        setStep(errorFields.some((k) => STEPS[1].fields.includes(k)) ? 1 : 0);
      } else if (/email|admin/i.test(msg)) {
        setStep(1);
      } else {
        setStep(0);
      }
    }
  };

  const retryProvisioning = async () => {
    if (!phase.org?.id) return;
    setPhase((p) => ({ ...p, retrying: true }));
    try {
      const updated = await organisationRepository.retryProvisioning(phase.org.id);
      setPhase({ running: false, retrying: false, org: updated });
      if (updated.provisioningStatus === 'Ready') {
        toast.success('Provisioning completed and organisation is active');
      } else {
        toast.error(updated.failureReason || 'Provisioning still failed');
      }
    } catch (error) {
      setPhase((p) => ({ ...p, retrying: false }));
      toast.error(error?.message || 'Retry failed');
    }
  };

  const started = phase.running || Boolean(phase.org);

  return (
    <div data-testid='org-create-page'>
      <PageHeader
        title='Create organisation'
        subtitle='Register a new tenant and its first OrgAdmin. The OrgAdmin sets up branches, departments and users afterwards.'
        breadcrumbs={[{ label: 'Organisations', to: '/platform/organisations' }, { label: 'Create' }]}
      />
      <div className='grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem] 2xl:grid-cols-[minmax(0,1fr)_26rem]'>
        <div className='min-w-0'>
          {started ? (
            <ProvisioningProgress
              running={phase.running}
              org={phase.org}
              retrying={phase.retrying}
              onRetryProvisioning={retryProvisioning}
              onCreateAnother={() => {
                reset();
                setStep(0);
                setPhase({ running: false, retrying: false, org: null });
              }}
            />
          ) : (
            <>
              <Stepper steps={STEPS.map((s) => s.label)} current={step} />
              <Card>
                <CardBody className='space-y-5'>
                  {step === 0 ? (
                    <>
                      <FormField control={control} name='name' label='Organisation name' required placeholder='Sharma and Iyer Legal Associates' />
                      <div className='grid gap-4 sm:grid-cols-2'>
                        <FormField
                          control={control}
                          name='code'
                          label='Organisation code'
                          required
                          placeholder='SILA'
                          hint='Used in the database name and document numbers.'
                          transform={(v) => v.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8)}
                        />
                        <FormField control={control} name='city' label='City' required placeholder='Pune' />
                      </div>
                      <FormField control={control} name='state' label='State' required placeholder='Maharashtra' />
                      <FormField control={control} name='notes' type='textarea' label='Internal notes' rows={3} placeholder='Anything the platform team should remember about this client' />
                    </>
                  ) : null}
                  {step === 1 ? (
                    <>
                      <FormField control={control} name='orgAdminName' label='OrgAdmin full name' required placeholder='Priya Sharma' />
                      <FormField control={control} name='orgAdminEmail' type='email' label='OrgAdmin email' required placeholder='priya@example.com' hint='This becomes the sign in email. It must be unique on the platform.' />
                      <FormField control={control} name='orgAdminMobile' type='tel' label='OrgAdmin mobile' required placeholder='9876543210' transform={(v) => v.replace(/\D/g, '').slice(0, 10)} />
                    </>
                  ) : null}
                  {step === 2 ? (
                    <DetailList
                      items={[
                        { label: 'Organisation', value: values.name },
                        { label: 'Code', value: values.code },
                        { label: 'Location', value: `${values.city}, ${values.state}` },
                        { label: 'Database name', value: `legal_org_${(values.code || '').toLowerCase()}` },
                        { label: 'OrgAdmin', value: values.orgAdminName },
                        { label: 'OrgAdmin email', value: values.orgAdminEmail },
                        { label: 'OrgAdmin mobile', value: values.orgAdminMobile },
                        { label: 'Notes', value: values.notes, wide: true },
                      ]}
                    />
                  ) : null}
                </CardBody>
                <div className='flex items-center justify-between gap-3 border-t border-line bg-slate-50/60 px-5 py-3.5'>
                  <Button variant='ghost' data-testid='org-create-back' onClick={() => (step === 0 ? navigate('/platform/organisations') : setStep((s) => s - 1))}>
                    {step === 0 ? 'Cancel' : 'Back'}
                  </Button>
                  {step < STEPS.length - 1 ? (
                    <Button data-testid='org-create-next' onClick={next}>Continue</Button>
                  ) : (
                    <Button data-testid='org-create-submit' onClick={provision}>Create and provision</Button>
                  )}
                </div>
              </Card>
            </>
          )}
        </div>
        <aside className='hidden xl:block xl:sticky xl:top-24'>
          <Card>
            <CardHeader title='What happens when you create it' description='Each organisation gets its own isolated workspace.' />
            <CardBody>
              <ol className='space-y-3'>
                {PROVISION_STEPS.map((label, i) => (
                  <li key={label} className='flex items-start gap-3 text-sm text-ink-soft'>
                    <span className='mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600'>{i + 1}</span>
                    {label}
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}
