import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import OrgLayout from '@/app/layouts/OrgLayout';
import PlatformLayout from '@/app/layouts/PlatformLayout';
import SettingsLayout from '@/app/layouts/SettingsLayout';
import { Guard, RequireOrgSession, RequirePlatformSession } from '@/app/guards';
import { useAuth } from '@/app/providers/authContext';
import { AccessDenied, NotFoundState } from '@/components/common/States';
import { FirstLoginPage, ForgotPasswordPage, LoginPage, ResetPasswordPage } from '@/pages/auth/AuthPages';

const page = (loader) => lazy(loader);

const OrgDashboardPage = page(() => import('@/pages/dashboard/OrgDashboardPage'));

const PlatformDashboardPage = page(() => import('@/pages/platform/PlatformDashboardPage'));
const OrganisationsPage = page(() => import('@/pages/platform/OrganisationsPage'));
const OrganisationCreatePage = page(() => import('@/pages/platform/OrganisationCreatePage'));
const OrganisationDetailPage = page(() => import('@/pages/platform/OrganisationDetailPage'));
const PlatformUsersPage = page(() => import('@/pages/platform/PlatformUsersPage'));
const PlatformAuditPage = page(() => import('@/pages/platform/PlatformAuditPage'));
const PlatformSettingsPage = page(() => import('@/pages/platform/PlatformSettingsPage'));

const ClientsPage = page(() => import('@/pages/clients/ClientsPage'));
const ClientDetailPage = page(() => import('@/pages/clients/ClientDetailPage'));
const ReferralsPage = page(() => import('@/pages/referrals/ReferralsPage'));
const ReferralDetailPage = page(() => import('@/pages/referrals/ReferralDetailPage'));

const LegalDashboardPage = page(() => import('@/pages/legal/LegalDashboardPage'));
const DocumentsPage = page(() => import('@/pages/legal/DocumentsPage'));
const DocumentCreatePage = page(() => import('@/pages/legal/DocumentCreatePage'));
const DocumentDetailPage = page(() => import('@/pages/legal/DocumentDetailPage'));
const DocumentEditorPage = page(() => import('@/pages/legal/DocumentEditorPage'));
const TemplatesPage = page(() => import('@/pages/legal/TemplatesPage'));
const TemplateDetailPage = page(() => import('@/pages/legal/TemplateDetailPage'));
const RenewalsPage = page(() => import('@/pages/legal/RenewalsPage'));
const LegalReportsPage = page(() => import('@/pages/legal/LegalReportsPage'));

const TaxDashboardPage = page(() => import('@/pages/taxation/TaxDashboardPage'));
const TaxClientDetailPage = page(() => import('@/pages/taxation/TaxClientDetailPage'));
const RegistrationsPage = page(() => import('@/pages/taxation/RegistrationsPage'));
const FilingsPage = page(() => import('@/pages/taxation/FilingsPage'));
const FilingCalendarPage = page(() => import('@/pages/taxation/FilingCalendarPage'));
const TaxReportsPage = page(() => import('@/pages/taxation/TaxReportsPage'));

const QuotationsPage = page(() => import('@/pages/billing/QuotationsPage'));
const QuotationFormPage = page(() => import('@/pages/billing/QuotationFormPage'));
const QuotationDetailPage = page(() => import('@/pages/billing/QuotationDetailPage'));
const InvoicesPage = page(() => import('@/pages/billing/InvoicesPage'));
const InvoiceFormPage = page(() => import('@/pages/billing/InvoiceFormPage'));
const InvoiceDetailPage = page(() => import('@/pages/billing/InvoiceDetailPage'));
const PaymentsPage = page(() => import('@/pages/billing/PaymentsPage'));
const AgreementFeesPage = page(() => import('@/pages/billing/AgreementFeesPage'));

const NotificationsPage = page(() => import('@/pages/notifications/NotificationsPage'));
const ReportsPage = page(() => import('@/pages/reports/ReportsPage'));
const HelpCenterPage = page(() => import('@/pages/help/HelpCenterPage'));
const HelpArticlePage = page(() => import('@/pages/help/HelpArticlePage'));

const ProfileSettingsPage = page(() => import('@/pages/settings/ProfileSettingsPage'));
const BranchesPage = page(() => import('@/pages/settings/BranchesPage'));
const DepartmentsPage = page(() => import('@/pages/settings/DepartmentsPage'));
const UsersPage = page(() => import('@/pages/settings/UsersPage'));
const RolesPage = page(() => import('@/pages/settings/RolesPage'));
const RemindersPage = page(() => import('@/pages/settings/RemindersPage'));
const MessageTemplatesPage = page(() => import('@/pages/settings/MessageTemplatesPage'));
const BillingSettingsPage = page(() => import('@/pages/settings/BillingSettingsPage'));
const PaymentModesPage = page(() => import('@/pages/settings/PaymentModesPage'));
const CategoriesPage = page(() => import('@/pages/settings/CategoriesPage'));
const FilingConfigPage = page(() => import('@/pages/settings/FilingConfigPage'));
const AuditLogsPage = page(() => import('@/pages/settings/AuditLogsPage'));
const DemoDataPage = page(() => import('@/pages/settings/DemoDataPage'));

const g = (perm, element, module) => (
  <Guard perm={perm} module={module}>
    {element}
  </Guard>
);

function Home() {
  const auth = useAuth();
  if (auth.kind === 'platform') return <Navigate to='/platform' replace />;
  return <OrgDashboardPage />;
}

export default function AppRoutes() {
  return (
    // Page skeletons live in the layouts' RouteOutlet; this outer boundary is only a safety net.
    <Suspense fallback={null}>
      <Routes>
        <Route path='/login' element={<LoginPage />} />
        <Route path='/forgot-password' element={<ForgotPasswordPage />} />
        <Route path='/reset-password' element={<ResetPasswordPage />} />
        <Route path='/first-login' element={<FirstLoginPage />} />

        <Route element={<RequirePlatformSession />}>
          <Route path='/platform' element={<PlatformLayout />}>
            <Route index element={<PlatformDashboardPage />} />
            <Route path='organisations' element={<OrganisationsPage />} />
            <Route path='organisations/new' element={<OrganisationCreatePage />} />
            <Route path='organisations/:id' element={<OrganisationDetailPage />} />
            <Route path='users' element={<PlatformUsersPage />} />
            <Route path='audit' element={<PlatformAuditPage />} />
            <Route path='settings' element={<PlatformSettingsPage />} />
            <Route path='*' element={<NotFoundState title='Page not found' backTo='/platform' backLabel='Back to platform dashboard' />} />
          </Route>
        </Route>

        <Route element={<RequireOrgSession />}>
          <Route element={<OrgLayout />}>
            <Route index element={<Home />} />
            <Route path='access-denied' element={<AccessDenied />} />

            <Route path='clients' element={g('parties.view', <ClientsPage context='master' />)} />
            <Route path='clients/:id' element={g('parties.view', <ClientDetailPage />)} />
            <Route path='referrals' element={g('referrals.view', <ReferralsPage />)} />
            <Route path='referrals/:id' element={g('referrals.view', <ReferralDetailPage />)} />

            <Route path='legal' element={g(['legal.documents.view', 'legal.renewals.view'], <LegalDashboardPage />, 'legal')} />
            <Route path='legal/clients' element={g('parties.view', <ClientsPage context='legal' />, 'legal')} />
            <Route path='legal/documents' element={g('legal.documents.view', <DocumentsPage />, 'legal')} />
            <Route path='legal/documents/new' element={g('legal.documents.create', <DocumentCreatePage />, 'legal')} />
            <Route path='legal/documents/:id' element={g('legal.documents.view', <DocumentDetailPage />, 'legal')} />
            <Route path='legal/documents/:id/edit' element={g('legal.documents.edit', <DocumentEditorPage />, 'legal')} />
            <Route path='legal/templates' element={g('legal.templates.view', <TemplatesPage />, 'legal')} />
            <Route path='legal/templates/:id' element={g('legal.templates.view', <TemplateDetailPage />, 'legal')} />
            <Route path='legal/renewals' element={g('legal.renewals.view', <RenewalsPage />, 'legal')} />
            <Route path='legal/reports' element={g('reports.view', <LegalReportsPage />, 'legal')} />

            <Route path='taxation' element={g(['taxation.filings.view', 'taxation.clients.view'], <TaxDashboardPage />, 'taxation')} />
            <Route path='taxation/clients' element={g('parties.view', <ClientsPage context='taxation' />, 'taxation')} />
            <Route path='taxation/clients/:clientId' element={g('taxation.clients.view', <TaxClientDetailPage />, 'taxation')} />
            <Route path='taxation/registrations' element={g('taxation.clients.view', <RegistrationsPage />, 'taxation')} />
            <Route path='taxation/filings' element={g('taxation.filings.view', <FilingsPage />, 'taxation')} />
            <Route path='taxation/calendar' element={g('taxation.filings.view', <FilingCalendarPage />, 'taxation')} />
            <Route path='taxation/reports' element={g('reports.view', <TaxReportsPage />, 'taxation')} />

            <Route path='billing' element={<Navigate to='/billing/quotations' replace />} />
            <Route path='billing/quotations' element={g('billing.quotations.view', <QuotationsPage />)} />
            <Route path='billing/quotations/new' element={g('billing.quotations.create', <QuotationFormPage />)} />
            <Route path='billing/quotations/:id' element={g('billing.quotations.view', <QuotationDetailPage />)} />
            <Route path='billing/quotations/:id/edit' element={g('billing.quotations.edit', <QuotationFormPage />)} />
            <Route path='billing/invoices' element={g('billing.invoices.view', <InvoicesPage />)} />
            <Route path='billing/invoices/new' element={g('billing.invoices.create', <InvoiceFormPage />)} />
            <Route path='billing/invoices/:id' element={g('billing.invoices.view', <InvoiceDetailPage />)} />
            <Route path='billing/invoices/:id/edit' element={g('billing.invoices.edit', <InvoiceFormPage />)} />
            <Route path='billing/payments' element={g('billing.payments.view', <PaymentsPage />)} />
            <Route path='billing/agreement-fees' element={g('billing.agreement_fees.view', <AgreementFeesPage />)} />

            <Route path='notifications' element={<NotificationsPage />} />
            <Route path='reports' element={g('reports.view', <ReportsPage />)} />
            <Route path='help' element={<HelpCenterPage />} />
            <Route path='help/:slug' element={<HelpArticlePage />} />

            <Route path='settings' element={<SettingsLayout />}>
              <Route index element={<Navigate to='/settings/profile' replace />} />
              <Route path='profile' element={g('settings.organisation.manage', <ProfileSettingsPage />)} />
              <Route path='branches' element={g('settings.branches.manage', <BranchesPage />)} />
              <Route path='departments' element={g('settings.organisation.manage', <DepartmentsPage />)} />
              <Route path='users' element={g('settings.users.manage', <UsersPage />)} />
              <Route path='roles' element={g('settings.roles.manage', <RolesPage />)} />
              <Route path='reminders' element={g('settings.organisation.manage', <RemindersPage />)} />
              <Route path='messages' element={g('settings.organisation.manage', <MessageTemplatesPage />)} />
              <Route path='billing' element={g('settings.organisation.manage', <BillingSettingsPage />)} />
              <Route path='payment-modes' element={g('settings.organisation.manage', <PaymentModesPage />)} />
              <Route path='categories' element={g('settings.organisation.manage', <CategoriesPage />)} />
              <Route path='filing-config' element={g('settings.organisation.manage', <FilingConfigPage />)} />
              <Route path='audit' element={g('settings.audit.view', <AuditLogsPage />)} />
              <Route path='data' element={g('settings.organisation.manage', <DemoDataPage />)} />
            </Route>

            <Route path='*' element={<NotFoundState title='Page not found' description='The page you opened does not exist.' backTo='/' backLabel='Back to dashboard' />} />
          </Route>
        </Route>

        <Route path='*' element={<Navigate to='/login' replace />} />
      </Routes>
    </Suspense>
  );
}
