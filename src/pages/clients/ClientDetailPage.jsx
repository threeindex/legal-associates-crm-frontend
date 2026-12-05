import {
  Archive,
  ArchiveRestore,
  FilePlus2,
  History,
  Landmark,
  MoreVertical,
  Paperclip,
  Pencil,
  Receipt,
  Scale,
  UserCog,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import Avatar from '@/components/common/Avatar';
import { Card, CardBody, CardHeader, DetailList } from '@/components/common/Card';
import Button from '@/components/common/Button';
import Badge, { StatusBadge } from '@/components/common/Badge';
import Tabs from '@/components/common/Tabs';
import MiniTable from '@/components/common/MiniTable';
import ActivityFeed from '@/components/common/ActivityFeed';
import AttachmentsPanel from '@/components/common/AttachmentsPanel';
import QueryBoundary from '@/components/common/QueryBoundary';
import { NotFoundState } from '@/components/common/States';
import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import SplitWorkspace, { RailMeta, RailSection } from '@/components/layout/SplitWorkspace';
import ClientFormDrawer from '@/components/clients/ClientFormDrawer';
import AssignClientModal from '@/components/clients/AssignClientModal';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import {
  auditRepository,
  clientRepository,
  documentRepository,
  filingRepository,
  invoiceRepository,
  quotationRepository,
  registrationRepository,
  taxProfileRepository,
} from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { deriveFilingStatus } from '@/utils/status';
import { formatDate, formatINR } from '@/utils/format';

export default function ClientDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const auth = useAuth();
  const lookups = useLookups({ referrals: true });

  const canLegal = auth.can('legal.documents.view') && auth.canAccessModule('legal');
  const canTax = auth.can('taxation.clients.view') && auth.canAccessModule('taxation');
  const canBilling = auth.canAny(['billing.invoices.view', 'billing.quotations.view']);

  const defaultTab = canLegal ? 'legal' : canTax ? 'taxation' : canBilling ? 'billing' : 'attachments';
  const [tab, setTab] = useState(defaultTab);
  const [editing, setEditing] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [archiving, setArchiving] = useState(false);

  const query = useQuery(async () => {
    const [client, docs, profiles, regs, filings, quotes, invoices, audit] = await Promise.all([
      clientRepository.getById(id),
      canLegal ? documentRepository.list((d) => d.clientId === id) : [],
      canTax ? taxProfileRepository.list((p) => p.clientId === id) : [],
      canTax ? registrationRepository.list((r) => r.clientId === id) : [],
      canTax ? filingRepository.list((f) => f.clientId === id) : [],
      auth.can('billing.quotations.view') ? quotationRepository.listWithTotals() : [],
      auth.can('billing.invoices.view') ? invoiceRepository.listWithTotals() : [],
      auth.can('settings.audit.view') ? auditRepository.list((a) => a.clientId === id) : [],
    ]);
    return {
      client,
      docs: auth.scopeRows(docs),
      profile: profiles[0] || null,
      regs,
      filings,
      quotes: auth.scopeRows(quotes.filter((q) => q.clientId === id)),
      invoices: auth.scopeRows(invoices.filter((i) => i.clientId === id)),
      audit,
    };
  }, [id]);

  return (
    <QueryBoundary query={query}>
      {({ client, docs, profile, regs, filings, quotes, invoices, audit }) => {
        if (!client) return <NotFoundState title='Client not found' backTo='/clients' backLabel='Back to clients' />;
        const referral = client.referralId ? lookups.referralsById[client.referralId] : null;
        const outstanding = invoices.filter((i) => i.displayStatus !== 'Cancelled').reduce((s, i) => s + i.outstanding, 0);
        const openFilings = filings.filter((f) => !['Filed', 'Not Applicable'].includes(f.status));
        const overdueFilings = openFilings.filter((f) => deriveFilingStatus(f) === 'Overdue').length;
        const active = client.status === 'Active';

        const railHeader = (
          <RailSection className='border-b-0 pr-11'>
            <div className='flex items-start gap-3'>
              <Avatar name={client.name} size='lg' />
              <div className='min-w-0 flex-1'>
                <div className='flex flex-wrap items-center gap-1.5'>
                  <span className='font-mono text-xs font-semibold text-brand-700'>{client.clientCode}</span>
                  <StatusBadge status={client.status} />
                </div>
                <h1 className='mt-1 text-base font-bold leading-snug text-ink'>{client.name}</h1>
                <p className='mt-0.5 text-xs text-ink-muted'>
                  {client.type} · {client.city}, {client.state}
                </p>
              </div>
            </div>

            {canLegal || canBilling ? (
              <div className='mt-3.5 grid grid-cols-2 gap-2'>
                {canLegal ? (
                  <div className='rounded-lg border border-line bg-slate-50 px-2.5 py-2'>
                    <p className='text-[11px] font-medium text-ink-muted'>Documents</p>
                    <p className='mt-0.5 text-sm font-bold tabular-nums text-ink'>{docs.length}</p>
                  </div>
                ) : null}
                {canBilling ? (
                  <div className='rounded-lg border border-line bg-slate-50 px-2.5 py-2'>
                    <p className='text-[11px] font-medium text-ink-muted'>Outstanding</p>
                    <p className={`mt-0.5 text-sm font-bold tabular-nums ${outstanding ? 'text-warning-700' : 'text-success-700'}`}>
                      {formatINR(outstanding)}
                    </p>
                  </div>
                ) : null}
              </div>
            ) : null}
          </RailSection>
        );

        const rail = (
          <>
            <RailSection title='Contact'>
              <dl className='space-y-2.5'>
                <RailMeta label='Contact person' value={client.contactPerson} />
                <RailMeta label='Mobile' value={[client.mobile, client.altMobile].filter(Boolean).join(' / ')} />
                <RailMeta label='Email' value={client.email} />
                <RailMeta label='Address' value={`${client.address}, ${client.city}, ${client.state} ${client.pincode}`} />
              </dl>
            </RailSection>

            <RailSection title='Tax & Compliance'>
              <dl className='grid grid-cols-2 gap-x-3 gap-y-2.5'>
                <RailMeta label='PAN' value={client.pan} />
                <RailMeta label='GSTIN' value={client.gstin} />
              </dl>
            </RailSection>

            <RailSection title='Relationship'>
              <dl className='space-y-2.5'>
                <RailMeta label='Looked after by' value={lookups.userName(client.assignedTo)} />
                <RailMeta label='Branch' value={lookups.branchesById[client.branchId]?.name} />
                <RailMeta
                  label='Departments'
                  value={
                    client.departmentIds.length ? (
                      <span className='mt-0.5 flex flex-wrap gap-1.5'>
                        {client.departmentIds.includes('dept_legal') ? <Badge tone='brand'>Legal</Badge> : null}
                        {client.departmentIds.includes('dept_tax') ? <Badge tone='violet'>Taxation</Badge> : null}
                      </span>
                    ) : null
                  }
                />
                <RailMeta
                  label='Referred by'
                  value={
                    referral ? (
                      <Link to={`/referrals/${referral.id}`} className='text-brand-700 hover:underline'>
                        {referral.name}
                      </Link>
                    ) : (
                      'Direct client'
                    )
                  }
                />
                <RailMeta label='Created' value={formatDate(client.createdAt)} />
                <RailMeta label='Notes' value={client.notes} hidden={!client.notes} />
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
                { id: 'legal', label: 'Legal', icon: Scale, count: docs.length, hidden: !canLegal },
                { id: 'taxation', label: 'Taxation', icon: Landmark, count: regs.length, hidden: !canTax },
                { id: 'billing', label: 'Billing', icon: Receipt, count: quotes.length + invoices.length, hidden: !canBilling },
                { id: 'attachments', label: 'Attachments', icon: Paperclip },
                { id: 'activity', label: 'Activity', icon: History, hidden: !auth.can('settings.audit.view') },
              ]}
            />
            <div className='flex items-center gap-2 py-2'>
              {auth.can('parties.edit') ? (
                <Button size='sm' variant='secondary' icon={Pencil} onClick={() => setEditing(true)}>
                  Edit
                </Button>
              ) : null}
              {auth.can('legal.documents.create') && auth.canAccessModule('legal') && active ? (
                <Button size='sm' icon={FilePlus2} to={`/legal/documents/new?clientId=${client.id}`}>
                  New document
                </Button>
              ) : null}
              {auth.canAny(['parties.assign', 'parties.archive']) ? (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label='More actions'
                    className='inline-flex h-8 w-8 items-center justify-center rounded-full border border-line-strong bg-white text-ink outline-none hover:bg-slate-50'
                  >
                    <MoreVertical size={15} />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align='end' onCloseAutoFocus={(e) => e.preventDefault()} className='z-[70] w-48 rounded-xl border border-line bg-white p-1 shadow-pop'>
                    {auth.can('parties.assign') ? (
                      <DropdownMenuItem onSelect={() => setAssigning(true)} className='gap-2.5 rounded-lg px-3 py-2 text-sm focus:bg-slate-100'>
                        <UserCog size={15} /> Reassign
                      </DropdownMenuItem>
                    ) : null}
                    {auth.can('parties.archive') ? (
                      <>
                        {auth.can('parties.assign') ? <DropdownMenuSeparator /> : null}
                        {active ? (
                          <DropdownMenuItem onSelect={() => setArchiving(true)} className='gap-2.5 rounded-lg px-3 py-2 text-sm text-danger-700 focus:bg-danger-50 focus:text-danger-700'>
                            <Archive size={15} /> Archive client
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem onSelect={() => attempt(() => clientRepository.restore(client.id), 'Client restored')} className='gap-2.5 rounded-lg px-3 py-2 text-sm focus:bg-slate-100'>
                            <ArchiveRestore size={15} /> Restore client
                          </DropdownMenuItem>
                        )}
                      </>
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
                { label: 'Clients', to: '/clients' },
                { label: client.name },
              ]}
              railHeader={railHeader}
              rail={rail}
              railTitle='Client Profile'
              railWidth='lg:w-[310px]'
              header={header}
            >
              {tab === 'legal' ? (
                <Card>
                  <CardHeader
                    title='Legal documents'
                    actions={
                      auth.can('legal.documents.create') && active ? (
                        <Button size='sm' icon={FilePlus2} to={`/legal/documents/new?clientId=${client.id}`}>
                          New document
                        </Button>
                      ) : null
                    }
                  />
                  <MiniTable
                    rows={docs}
                    empty='No legal documents for this client yet.'
                    onRowClick={(d) => navigate(`/legal/documents/${d.id}`)}
                    columns={[
                      { header: 'Number', cell: (d) => <span className='font-semibold'>{d.documentNumber}</span> },
                      { header: 'Title', cell: (d) => d.title },
                      { header: 'Status', cell: (d) => <StatusBadge status={d.status} /> },
                      { header: 'Renewal', cell: (d) => (d.renewalDate ? formatDate(d.renewalDate) : '-') },
                    ]}
                  />
                </Card>
              ) : null}

              {tab === 'taxation' ? (
                <div className='space-y-5'>
                  <Card>
                    <CardHeader
                      title='Tax profile'
                      actions={
                        <Button size='sm' variant='secondary' to={`/taxation/clients/${client.id}`}>
                          {profile ? 'Open tax workspace' : auth.can('taxation.clients.create') ? 'Set up tax profile' : 'Open'}
                        </Button>
                      }
                    />
                    <CardBody>
                      {profile ? (
                        <DetailList
                          items={[
                            { label: 'Business type', value: profile.businessType },
                            { label: 'Owner', value: profile.ownerName },
                            { label: 'Assigned to', value: lookups.userName(profile.assignedTo) },
                            { label: 'Open filings', value: `${openFilings.length}${overdueFilings ? `, ${overdueFilings} overdue` : ''}` },
                          ]}
                        />
                      ) : (
                        <p className='text-sm text-ink-muted'>No tax profile yet. Set one up to add registrations and generate the filing calendar.</p>
                      )}
                    </CardBody>
                  </Card>
                  {profile ? (
                    <Card>
                      <CardHeader title='Registrations' />
                      <MiniTable
                        rows={regs}
                        columns={[
                          { header: 'Type', cell: (r) => r.type },
                          { header: 'Number', cell: (r) => <span className='font-semibold'>{r.registrationNumber}</span> },
                          { header: 'State', cell: (r) => r.state },
                          { header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
                        ]}
                      />
                    </Card>
                  ) : null}
                </div>
              ) : null}

              {tab === 'billing' ? (
                <div className='space-y-5'>
                  <Card>
                    <CardHeader
                      title='Quotations'
                      actions={
                        auth.can('billing.quotations.create') && active ? (
                          <Button size='sm' variant='secondary' to={`/billing/quotations/new?clientId=${client.id}`}>
                            New quotation
                          </Button>
                        ) : null
                      }
                    />
                    <MiniTable
                      rows={quotes}
                      empty='No quotations for this client.'
                      onRowClick={(q) => navigate(`/billing/quotations/${q.id}`)}
                      columns={[
                        { header: 'Number', cell: (q) => <span className='font-semibold'>{q.number}</span> },
                        { header: 'Date', cell: (q) => formatDate(q.date) },
                        { header: 'Total', cell: (q) => formatINR(q.total), className: 'text-right' },
                        { header: 'Status', cell: (q) => <StatusBadge status={q.displayStatus} /> },
                      ]}
                    />
                  </Card>
                  <Card>
                    <CardHeader
                      title='Invoices'
                      actions={
                        auth.can('billing.invoices.create') && active ? (
                          <Button size='sm' variant='secondary' to={`/billing/invoices/new?clientId=${client.id}`}>
                            New invoice
                          </Button>
                        ) : null
                      }
                    />
                    <MiniTable
                      rows={invoices}
                      empty='No invoices for this client.'
                      onRowClick={(i) => navigate(`/billing/invoices/${i.id}`)}
                      columns={[
                        { header: 'Number', cell: (i) => <span className='font-semibold'>{i.number}</span> },
                        { header: 'Due', cell: (i) => formatDate(i.dueDate) },
                        { header: 'Total', cell: (i) => formatINR(i.total), className: 'text-right' },
                        { header: 'Outstanding', cell: (i) => formatINR(i.outstanding), className: 'text-right' },
                        { header: 'Status', cell: (i) => <StatusBadge status={i.displayStatus} /> },
                      ]}
                    />
                  </Card>
                </div>
              ) : null}

              {tab === 'attachments' ? <AttachmentsPanel ownerType='client' ownerId={client.id} clientId={client.id} canEdit={auth.can('parties.edit')} /> : null}

              {tab === 'activity' ? (
                <Card>
                  <CardHeader title='Activity' description='Everything done on this client across departments.' />
                  <div className='px-5'>
                    <ActivityFeed entries={audit} />
                  </div>
                </Card>
              ) : null}
            </SplitWorkspace>

            <ClientFormDrawer open={editing} client={client} onClose={() => setEditing(false)} />
            {assigning ? <AssignClientModal client={client} users={lookups.users} onClose={() => setAssigning(false)} /> : null}
            <ConfirmDialog
              open={archiving}
              onClose={() => setArchiving(false)}
              title={`Archive ${client.name}?`}
              description='Documents, filings and invoices are kept. The client is hidden from pickers until restored.'
              confirmLabel='Archive client'
              requireReason
              onConfirm={(reason) => attempt(() => clientRepository.archive(client.id, reason), 'Client archived', client.name)}
            />
          </>
        );
      }}
    </QueryBoundary>
  );
}
