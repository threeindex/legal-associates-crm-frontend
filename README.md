# Legal Associates CRM, Phase 1 frontend

A clickable React prototype of the Legal Associates CRM. It covers the SuperAdmin portal and the Organisation portal, with one shared Client Master used by Legal, Taxation and Billing. All data is JSON and lives in the browser. There is no server and no database.

## Run it

```bash
npm install
npm run dev      # http://localhost:3007
npm run build    # production build into dist
npm run lint
```

Node 20 or newer is recommended.

## Stack

React 19, Vite 6, Tailwind CSS 4, shadcn/ui primitives on Radix UI (in `src/components/ui`, themed from the palette in `src/App.css` and `tailwind.config.js`), React Router, TanStack Table, React Hook Form with Zod, `react-day-picker` behind the shadcn Calendar for every date field (`src/components/forms/DatePicker.jsx`, reached through `TextInput type='date'`), Tiptap, Sonner for toasts, Lucide icons (`lucide-react`). The shared components in `src/components/common`, `dialogs` and `forms` keep their props and are built on those primitives. The Inter variable font stands in for the Zoom typeface, which is proprietary. The code is plain JavaScript. The `@` alias points to `src`.

## Demo sign in

Open `/login` and choose a user. There is no real authentication.

| Portal | User | Role |
| --- | --- | --- |
| Organisation | Anita Deshmukh | Organisation Admin |
| Organisation | Rohan Kulkarni | Branch Admin |
| Organisation | Meera Joshi | Legal Manager |
| Organisation | Sandeep Pawar | Legal Employee |
| Organisation | Kavita Naik | Tax Manager |
| Organisation | Imran Shaikh | Tax Employee |
| Organisation | Neha Bhosale | Billing Employee |
| Organisation | Vikram Sathe | Read Only |
| SuperAdmin | Aarav Menon | Platform Owner |
| SuperAdmin | Divya Nair | Platform Admin |
| SuperAdmin | Sahil Kapoor | Support Analyst |

Use the avatar menu and Switch demo user to change role at any time and see how menus, buttons and data scope change. Opening a page the role cannot use shows an access denied state.

## Where the data lives

```
src/data/json        JSON fixtures, one file per collection
src/data/seed        builds the starting data and resolves date tokens such as @-12
src/services/mock    the in-browser store (localStorage)
src/services/repositories   the only data API the UI uses
src/hooks            useQuery and useLookups on top of the repositories
```

Records are saved to `localStorage` under `lacrm.phase1.data`, and the signed in user under `lacrm.phase1.session`. They survive a refresh. Settings, Demo Data has a download of the current data and a Reset Demo Data action with confirmation.

Pages and components import only from `@/services/repositories` and the hooks. To connect a real backend, keep each repository method name and return shape, and replace the store calls inside the repository files with HTTP calls. Validation errors are thrown as `RepositoryError` with a message and optional field errors, so forms keep working unchanged.

## Modules

- Clients and Referrals: one Client Master with duplicate detection on PAN, GSTIN and mobile, assignment, archive and restore, and referral tracking.
- Legal: document categories and templates with versions, document creation with merge fields, a rich text editor, review and finalise flow, renewal tracking with snooze and reassign, and reports.
- Taxation: tax profiles, registrations, filing schedules that generate tasks, a filing list and calendar, manual status updates with acknowledgement details, and compliance reports.
- Billing: quotations, conversion to invoice, invoices with GST split by state, payments, agreement fees, and printable documents.
- Support: notifications, cross module reports with CSV export, audit log, organisation settings, and demo data tools.
- SuperAdmin: organisations, provisioning, platform users, platform audit and settings.

## Behaviour that is demonstrated, not real

- Sign in, passwords and permissions are mock. Real access control belongs to the backend.
- WhatsApp opens a `wa.me` link with a filled message. Nothing is sent by the app.
- Government portal filings are recorded by hand. There is no portal integration.
- Print opens the browser print dialog, where you can save a PDF.
- Attachments keep the file name only. The file is not stored.
- No email or SMS is sent. Notifications appear inside the app.

## Known limits

- Data is per browser and per origin. Clearing site data removes it.
- Dates in the seed data are relative to the day you first load or reset the app.
- The first load of each page in development can take a moment while Vite compiles it.
