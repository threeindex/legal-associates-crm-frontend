import { z } from 'zod';

export const schema = z
  .object({
    clientId: z.string().min(1, 'Choose a client'),
    department: z.string().min(1),
    date: z.string().min(1, 'Enter the quotation date'),
    expiryDate: z.string().min(1, 'Enter the last valid date'),
    taxMode: z.string().min(1),
    notes: z.string().optional(),
    terms: z.string().optional(),
  })
  .refine((v) => !v.date || !v.expiryDate || v.expiryDate >= v.date, { path: ['expiryDate'], message: 'Valid until must be on or after the date' });
