import { z } from 'zod';

export const schema = z.object({
  bankName: z.string().trim().min(2, 'Enter the bank name'),
  accountName: z.string().trim().min(2, 'Enter the account holder name'),
  accountNumber: z.string().trim().regex(/^\d{9,18}$/, 'Account number is 9 to 18 digits'),
  ifsc: z.string().trim().toUpperCase().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'IFSC looks like SHCB0000042'),
  paymentTerms: z.string().trim().min(5, 'Enter the default payment terms'),
  invoiceFooter: z.string().optional(),
  gstRates: z
    .string()
    .trim()
    .min(1, 'Enter at least one GST rate')
    .refine((v) => v.split(',').every((p) => /^\d+(\.\d+)?$/.test(p.trim()) && Number(p) <= 40), 'Use numbers up to 40 separated by commas'),
  defaultGstRate: z.coerce.number().min(0).max(40),
  quotationPrefix: z.string().trim().min(2, 'Enter a prefix').max(6, 'Use 6 characters or fewer'),
  quotationNext: z.coerce.number().int().min(1, 'Must be 1 or more'),
  invoicePrefix: z.string().trim().min(2, 'Enter a prefix').max(6, 'Use 6 characters or fewer'),
  invoiceNext: z.coerce.number().int().min(1, 'Must be 1 or more'),
}).superRefine((v, ctx) => {
  const rates = v.gstRates.split(',').map((p) => Number(p.trim()));
  if (!rates.includes(Number(v.defaultGstRate))) ctx.addIssue({ code: 'custom', path: ['defaultGstRate'], message: 'The default must be one of the listed rates' });
});
