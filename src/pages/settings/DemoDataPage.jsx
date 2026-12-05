import { DatabaseBackup, Download, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import { Card, CardBody, CardHeader } from '@/components/common/Card';
import QueryBoundary from '@/components/common/QueryBoundary';
import { Note } from '@/components/common/States';
import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import { useAuth } from '@/app/providers/authContext';
import { useQuery } from '@/hooks/useQuery';
import { settingsRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { formatNumber } from '@/utils/format';

const LABELS = {
  clients: 'Clients',
  referrals: 'Referrals',
  legalDocuments: 'Legal documents',
  renewals: 'Renewals',
  taxRegistrations: 'Tax registrations',
  filingRecords: 'Filing tasks',
  quotations: 'Quotations',
  invoices: 'Invoices',
  payments: 'Payments',
  attachments: 'Attachments',
  users: 'Users',
  branches: 'Branches',
  departments: 'Departments',
  roles: 'Roles',
  auditLogs: 'Activity entries',
};

export default function DemoDataPage() {
  const navigate = useNavigate();
  const auth = useAuth();
  const [confirming, setConfirming] = useState(false);

  const statsQuery = useQuery(() => settingsRepository.workspaceStats());

  const counts = useMemo(() => {
    const data = statsQuery.data || {};
    return Object.entries(LABELS).map(([key, label]) => ({ key, label, count: Number(data[key] ?? 0) }));
  }, [statsQuery.data]);

  const exportSnapshot = async () => {
    try {
      const json = await settingsRepository.exportSnapshot();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `legal-associates-crm-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('Snapshot downloaded', { description: 'Exported workspace snapshot as JSON.' });
    } catch (error) {
      toast.error(error?.message || 'Failed to export snapshot');
    }
  };

  return (
    <div data-testid='settings-data-page'>
      <PageHeader title='Demo data' subtitle='Inspect workspace counts, export a JSON snapshot, or reset the demo organisation.' breadcrumbs={[{ label: 'Settings' }, { label: 'Demo Data' }]} />
      <div className='grid gap-6 xl:grid-cols-3'>
        <div className='space-y-6 xl:col-span-2'>
          <Note tone='brand' title='Workspace snapshot and demo reset'>
            Download a JSON backup of all organisation records anytime. Resetting restores the demo organisation to its initial seed state and signs you out.
          </Note>
          <Card>
            <CardHeader title='Records in this workspace' />
            <CardBody>
              <QueryBoundary query={statsQuery}>
                {() => (
                  <dl className='grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3'>
                    {counts.map((c) => (
                      <div key={c.key}>
                        <dt className='text-xs font-medium uppercase tracking-wide text-ink-muted'>{c.label}</dt>
                        <dd className='mt-1 text-2xl font-bold tabular-nums text-ink'>{formatNumber(c.count)}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </QueryBoundary>
            </CardBody>
          </Card>
        </div>
        <div className='space-y-6'>
          <Card>
            <CardHeader title='Download a snapshot' description='Save a copy of the current data as a JSON file.' />
            <CardBody>
              <Button variant='secondary' icon={Download} onClick={exportSnapshot}>
                Download snapshot
              </Button>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title='Reset demo data' description='Removes every change you made and restores the sample records.' />
            <CardBody className='space-y-3'>
              <Button variant='danger' icon={RotateCcw} onClick={() => setConfirming(true)} disabled={!auth.isOrgAdmin} disabledReason='Only an organisation administrator can reset the demo data'>
                Reset demo data
              </Button>
              <p className='flex items-start gap-2 text-xs text-ink-muted'>
                <DatabaseBackup size={14} className='mt-0.5 shrink-0' />
                Resetting signs you out so you can sign back in cleanly. Download a snapshot first if you want to keep your work.
              </p>
            </CardBody>
          </Card>
        </div>
      </div>
      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        title='Reset all demo data?'
        description='All clients, documents, filings, invoices and settings you changed will be replaced with the original sample records. This cannot be undone.'
        confirmLabel='Reset everything'
        onConfirm={async () => {
          const res = await attempt(() => settingsRepository.resetDemoData(), 'Demo data was reset', 'Please sign in again to continue.');
          if (res.ok) {
            await auth.signOut();
            navigate('/login', { replace: true });
          }
        }}
      />
    </div>
  );
}
