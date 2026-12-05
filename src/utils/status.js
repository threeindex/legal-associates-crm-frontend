import { daysFromToday, today } from './format';

/** Map every business status string to a badge tone. */
export const STATUS_TONES = {
  // generic
  Active: 'success',
  Inactive: 'neutral',
  Pending: 'warning',
  Archived: 'neutral',
  Cancelled: 'danger',
  // provisioning
  Ready: 'success',
  Provisioning: 'info',
  Failed: 'danger',
  // templates
  Published: 'success',
  Unpublished: 'neutral',
  // legal documents
  Draft: 'neutral',
  'Under Review': 'warning',
  Final: 'success',
  Renewed: 'info',
  Expired: 'danger',
  // renewals
  Snoozed: 'violet',
  Overdue: 'danger',
  'Due Soon': 'warning',
  Upcoming: 'brand',
  Completed: 'success',
  // filing
  'In Progress': 'info',
  Filed: 'success',
  'Not Applicable': 'neutral',
  // quotations
  Sent: 'info',
  Accepted: 'success',
  Rejected: 'danger',
  Converted: 'violet',
  // invoices
  Issued: 'brand',
  'Partially Paid': 'warning',
  Paid: 'success',
  // fee
  Recorded: 'warning',
  Collected: 'success',
  // notifications
  Unread: 'brand',
  Read: 'neutral',
  // registration
  Suspended: 'warning',
};

export const DOCUMENT_STATUSES = [
  'Draft',
  'Under Review',
  'Final',
  'Renewed',
  'Expired',
  'Cancelled',
  'Archived',
];

export const FILING_STATUSES = [
  'Upcoming',
  'Due Soon',
  'In Progress',
  'Filed',
  'Overdue',
  'Not Applicable',
];

export const QUOTATION_STATUSES = ['Draft', 'Sent', 'Accepted', 'Rejected', 'Expired', 'Converted'];
export const INVOICE_STATUSES = ['Draft', 'Issued', 'Partially Paid', 'Paid', 'Overdue', 'Cancelled'];
export const RENEWAL_STATUSES = ['Pending', 'Snoozed', 'Renewed', 'Completed', 'Cancelled'];

/** Allowed lifecycle moves for a legal document. */
export const DOCUMENT_TRANSITIONS = {
  Draft: ['Under Review', 'Final', 'Cancelled'],
  'Under Review': ['Draft', 'Final', 'Cancelled'],
  Final: ['Renewed', 'Expired', 'Cancelled', 'Archived'],
  Renewed: ['Archived'],
  Expired: ['Archived', 'Renewed'],
  Cancelled: ['Archived'],
  Archived: [],
};

export function deriveFilingStatus(record, dueSoonDays = 7, on = today()) {
  if (!record) return 'Upcoming';
  if (['Filed', 'Not Applicable'].includes(record.status)) return record.status;
  if (record.dueDate < on) return 'Overdue';
  if (record.status === 'In Progress') return 'In Progress';
  const left = daysFromToday(record.dueDate);
  if (left <= dueSoonDays) return 'Due Soon';
  return 'Upcoming';
}

export function deriveRenewalStatus(renewal, dueSoonDays = 30, on = today()) {
  if (!renewal) return 'Upcoming';
  if (['Renewed', 'Completed', 'Cancelled'].includes(renewal.status)) return renewal.status;
  const effective =
    renewal.status === 'Snoozed' && renewal.snoozedUntil && renewal.snoozedUntil >= on
      ? renewal.snoozedUntil
      : renewal.dueDate;
  if (renewal.dueDate < on && !(renewal.status === 'Snoozed' && renewal.snoozedUntil >= on)) {
    return 'Overdue';
  }
  if (renewal.status === 'Snoozed') return 'Snoozed';
  if (daysFromToday(effective) <= dueSoonDays) return 'Due Soon';
  return 'Upcoming';
}

export function priorityTone(days) {
  if (days < 0) return 'danger';
  if (days <= 7) return 'warning';
  return 'neutral';
}
