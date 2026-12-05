import { z } from 'zod';

export const schema = z
  .object({
    clientId: z.string().min(1, 'Choose a client'),
    invoiceDate: z.string().min(1, 'Enter the invoice date'),
    dueDate: z.string().min(1, 'Enter the due date'),
    taxMode: z.string().min(1),
    paymentTerms: z.string().optional(),
    notes: z.string().optional(),
  })
  .refine((v) => !v.invoiceDate || !v.dueDate || v.dueDate >= v.invoiceDate, { path: ['dueDate'], message: 'Due date must be on or after the invoice date' });
