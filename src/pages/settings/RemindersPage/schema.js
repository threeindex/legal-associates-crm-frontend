import { z } from 'zod';

const offsets = (label) =>
  z
    .string()
    .trim()
    .min(1, `Enter at least one day for ${label}`)
    .refine((v) => v.split(',').every((p) => /^\d+$/.test(p.trim()) && Number(p) <= 365), 'Use whole numbers from 0 to 365, separated by commas');

export const schema = z.object({
  legalRenewalOffsets: offsets('renewals'),
  invoiceReminderOffsets: offsets('invoices'),
  dashboardWindowDays: z.coerce.number().int().min(1, 'Use at least 1 day').max(180, 'Use 180 days or fewer'),
  filingDueSoonDays: z.coerce.number().int().min(1, 'Use at least 1 day').max(60, 'Use 60 days or fewer'),
});
