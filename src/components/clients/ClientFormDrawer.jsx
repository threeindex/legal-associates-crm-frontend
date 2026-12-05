import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import Drawer from '@/components/dialogs/Drawer';
import Button from '@/components/common/Button';
import { Note } from '@/components/common/States';
import { FormField, applyRepoError } from '@/components/forms/FormKit';
import ReferralFormModal from './ReferralFormModal';
import { useLookups } from '@/hooks/useLookups';
import { useAuth } from '@/app/providers/authContext';
import { clientRepository } from '@/services/repositories';
import { CLIENT_TYPES, STATE_OPTIONS, activeOptions, stateCodeOf } from '@/utils/constants';
import { normaliseMobile } from '@/utils/format';
import { branchPlace } from '@/utils/prefill';

const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const GSTIN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const schema = z
  .object({
    type: z.string().min(1, 'Choose a client type'),
    name: z.string().trim().min(2, 'Enter the client name'),
    contactPerson: z.string().trim().optional(),
    mobile: z.string().trim().regex(/^\d{10}$/, 'Enter a 10 digit mobile number'),
    altMobile: z.string().trim().regex(/^(\d{10})?$/, 'Enter a 10 digit number or leave empty').optional(),
    email: z.string().trim().email('Enter a valid email address').or(z.literal('')).optional(),
    address: z.string().trim().min(3, 'Enter the address'),
    city: z.string().trim().min(2, 'Enter the city'),
    state: z.string().min(1, 'Choose the state'),
    pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a 6 digit pincode'),
    pan: z.string().trim().regex(PAN, 'PAN looks like ABCDE1234F').or(z.literal('')).optional(),
    gstin: z.string().trim().regex(GSTIN, 'GSTIN is not in a valid format').or(z.literal('')).optional(),
    referralId: z.string().nullable().optional(),
    assignedTo: z.string().min(1, 'Choose who looks after this client'),
    branchId: z.string().min(1, 'Choose a branch'),
    notes: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.pan && v.gstin && v.gstin.slice(2, 12) !== v.pan) {
      ctx.addIssue({ code: 'custom', path: ['gstin'], message: 'GSTIN must contain the PAN of this client' });
    }
  });

const emptyValues = (user, place) => ({
  type: 'Individual',
  name: '',
  contactPerson: '',
  mobile: '',
  altMobile: '',
  email: '',
  address: '',
  city: place?.city || '',
  state: place?.state || 'Maharashtra',
  pincode: '',
  pan: '',
  gstin: '',
  referralId: null,
  assignedTo: user?.id || '',
  branchId: user?.branchIds?.[0] || '',
  notes: '',
});

/**
 * Create or edit a client in the single shared Client Master.
 * departmentId links the client to Legal or Taxation when created from those modules.
 */
export default function ClientFormDrawer({ open, onClose, client, departmentId, onSaved, defaults }) {
  const auth = useAuth();
  const lookups = useLookups({ referrals: true, enabled: open });
  const place = branchPlace(auth.user, lookups.branches);
  const { control, handleSubmit, reset, setError, setValue, getValues, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: emptyValues(auth.user, place),
  });
  const [duplicates, setDuplicates] = useState([]);
  const [referralModal, setReferralModal] = useState({ open: false, name: '' });
  const [name, mobile, email, pan, gstin] = useWatch({ control, name: ['name', 'mobile', 'email', 'pan', 'gstin'] });

  // Re-initialise only when the drawer opens or switches record, never on parent re-renders.
  useEffect(() => {
    if (!open) return;
    const nextPlace = branchPlace(auth.user, lookups.branches);
    const blank = emptyValues(auth.user, nextPlace);
    reset(client ? { ...blank, ...client, referralId: client.referralId || null } : { ...blank, ...(defaults || {}) });
    setDuplicates([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, client?.id]);

  const cityDirty = formState.dirtyFields.city;
  const stateDirty = formState.dirtyFields.state;
  useEffect(() => {
    if (!open || client) return;
    if (!cityDirty && place.city && !getValues('city')) setValue('city', place.city);
    if (!stateDirty && place.state && getValues('state') !== place.state) setValue('state', place.state);
  }, [open, client, place.city, place.state, cityDirty, stateDirty, getValues, setValue]);

  useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    const timer = setTimeout(async () => {
      const probe = {
        name: (name || '').trim().length > 2 ? name : '',
        mobile: normaliseMobile(mobile || '').length === 10 ? mobile : '',
        email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '') ? email : '',
        pan: PAN.test(pan || '') ? pan : '',
        gstin: GSTIN.test(gstin || '') ? gstin : '',
      };
      if (!probe.name && !probe.mobile && !probe.email && !probe.pan && !probe.gstin) {
        if (alive) setDuplicates([]);
        return;
      }
      const found = await clientRepository.findDuplicates(probe, client?.id);
      if (alive) setDuplicates(found);
    }, 300);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [open, name, mobile, email, pan, gstin, client?.id]);

  const strong = duplicates.filter((d) => d.level === 'strong');
  const possible = duplicates.filter((d) => d.level !== 'strong');

  const userOptions = useMemo(() => activeOptions(lookups.users), [lookups.users]);
  const branchOptions = useMemo(() => {
    const rows = auth.scope === 'Organisation' ? lookups.branches : lookups.branches.filter((b) => auth.user.branchIds.includes(b.id));
    return activeOptions(rows);
  }, [lookups.branches, auth.scope, auth.user]);
  const referralOptions = useMemo(
    () => lookups.referrals.filter((r) => r.status === 'Active').map((r) => ({ value: r.id, label: r.name, description: `${r.type}, ${r.mobile}`, keywords: r.mobile })),
    [lookups.referrals]
  );

  const submit = async (values) => {
    const payload = { ...values, stateCode: stateCodeOf(values.state), referralId: values.referralId || null };
    try {
      const saved = client
        ? await clientRepository.update(client.id, payload)
        : await clientRepository.create(payload, { departmentId });
      toast.success(client ? 'Client updated' : 'Client created', { description: `${saved.name}, ${saved.clientCode}` });
      onSaved?.(saved);
      onClose();
    } catch (error) {
      toast.error(applyRepoError(error, setError));
    }
  };

  const linkExisting = async (existing) => {
    if (departmentId) await clientRepository.linkDepartment(existing.id, departmentId);
    toast.success('Using the existing client', { description: `${existing.name} is now available in this department.` });
    onSaved?.(existing);
    onClose();
  };

  return (
    <>
      <Drawer
        open={open}
        onClose={onClose}
        width='lg'
        title={client ? 'Edit client' : 'Add client'}
        description='One client record is shared by Legal and Taxation. Check for an existing client before adding a new one.'
        footer={
          <>
            <Button variant='secondary' onClick={onClose} data-testid='client-cancel'>
              Cancel
            </Button>
            <Button
              data-testid='client-save'
              onClick={handleSubmit(submit)}
              loading={formState.isSubmitting}
              disabled={strong.length > 0}
              disabledReason='A client with this PAN or GSTIN already exists'
            >
              {client ? 'Save changes' : 'Create client'}
            </Button>
          </>
        }
      >
        <form data-testid='client-form-drawer' onSubmit={handleSubmit(submit)} className='space-y-5' noValidate>
          {strong.length ? (
            <Note tone='danger' title='This client already exists'>
              <ul className='mt-1 space-y-2'>
                {strong.map((d) => (
                  <li key={d.client.id} className='flex flex-wrap items-center justify-between gap-2'>
                    <span>
                      <Link to={`/clients/${d.client.id}`} onClick={onClose} className='font-semibold underline'>
                        {d.client.name}
                      </Link>{' '}
                      ({d.client.clientCode}). {d.reasons.join(', ')}.
                    </span>
                    {!client ? (
                      <Button size='xs' variant='secondary' onClick={() => linkExisting(d.client)}>
                        Use existing client
                      </Button>
                    ) : null}
                  </li>
                ))}
              </ul>
            </Note>
          ) : possible.length ? (
            <Note tone='warning' title='Possible duplicate'>
              <ul className='mt-1 list-disc pl-4'>
                {possible.slice(0, 3).map((d) => (
                  <li key={d.client.id}>
                    <Link to={`/clients/${d.client.id}`} onClick={onClose} className='font-semibold underline'>
                      {d.client.name}
                    </Link>{' '}
                    ({d.client.clientCode}). {d.reasons.join(', ')}.
                  </li>
                ))}
              </ul>
              <p className='mt-1'>You can continue if this is a different client.</p>
            </Note>
          ) : null}

          <section className='space-y-4'>
            <h3 className='text-sm font-bold text-ink'>Identity</h3>
            <div className='grid gap-4 sm:grid-cols-2'>
              <FormField control={control} name='type' type='select' label='Client type' required options={CLIENT_TYPES.map((t) => ({ value: t, label: t }))} testId='client-type' />
              <FormField control={control} name='name' label='Client name' required placeholder='Name as on PAN or registration' testId='client-name' />
            </div>
            <FormField control={control} name='contactPerson' label='Contact person' placeholder='Defaults to the client name for individuals' testId='client-contact-person' />
            <div className='grid gap-4 sm:grid-cols-2'>
              <FormField control={control} name='pan' label='PAN' placeholder='ABCDE1234F' transform={(v) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)} testId='client-pan' />
              <FormField control={control} name='gstin' label='GSTIN' placeholder='27ABCDE1234F1Z5' transform={(v) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15)} testId='client-gstin' />
            </div>
          </section>

          <section className='space-y-4'>
            <h3 className='text-sm font-bold text-ink'>Contact</h3>
            <div className='grid gap-4 sm:grid-cols-2'>
              <FormField control={control} name='mobile' type='tel' label='Mobile' required placeholder='9876543210' transform={(v) => v.replace(/\D/g, '').slice(0, 10)} testId='client-mobile' />
              <FormField control={control} name='altMobile' type='tel' label='Alternate mobile' transform={(v) => v.replace(/\D/g, '').slice(0, 10)} testId='client-alt-mobile' />
            </div>
            <FormField control={control} name='email' type='email' label='Email' placeholder='name@example.com' testId='client-email' />
            <FormField control={control} name='address' type='textarea' rows={2} label='Address' required placeholder='Flat, building, street' testId='client-address' />
            <div className='grid gap-4 sm:grid-cols-3'>
              <FormField control={control} name='city' label='City' required testId='client-city' />
              <FormField
                control={control}
                name='state'
                type='select'
                label='State'
                required
                options={STATE_OPTIONS.map((o) => ({ ...o, label: o.value }))}
                testId='client-state'
              />
              <FormField control={control} name='pincode' label='Pincode' required transform={(v) => v.replace(/\D/g, '').slice(0, 6)} testId='client-pincode' />
            </div>
          </section>

          <section className='space-y-4'>
            <h3 className='text-sm font-bold text-ink'>Ownership and source</h3>
            <div className='grid gap-4 sm:grid-cols-2'>
              <FormField control={control} name='branchId' type='select' label='Branch' required options={branchOptions} testId='client-branch' />
              <FormField control={control} name='assignedTo' type='select' label='Looked after by' required options={userOptions} testId='client-assigned' />
            </div>
            <FormField
              control={control}
              name='referralId'
              type='combobox'
              label='Referred by'
              placeholder='Search referrals by name or mobile'
              options={referralOptions}
              createLabel='Add new referral'
              onCreate={(query) => setReferralModal({ open: true, name: query })}
              hint='Optional. Leave empty for walk in or direct clients.'
            />
            <FormField control={control} name='notes' type='textarea' rows={3} label='Notes' />
          </section>
        </form>
      </Drawer>
      <ReferralFormModal
        open={referralModal.open}
        defaults={{ name: referralModal.name }}
        onClose={() => setReferralModal({ open: false, name: '' })}
        onSaved={(ref) => setValue('referralId', ref.id, { shouldDirty: true })}
      />
    </>
  );
}
