import { z } from 'zod';
import { stateCodeOf } from '@/utils/constants';

export const schema = z
  .object({
    name: z.string().trim().min(3, 'Enter the organisation name'),
    tagline: z.string().optional(),
    code: z.string().trim().min(2, 'Enter a short code').max(8, 'Use 8 characters or fewer'),
    address: z.string().trim().min(5, 'Enter the office address'),
    city: z.string().trim().min(2, 'Enter the city'),
    state: z.string().min(1, 'Choose the state'),
    pincode: z.string().regex(/^\d{6}$/, 'Enter a 6 digit pincode'),
    phone: z.string().trim().min(6, 'Enter a phone number'),
    email: z.string().trim().email('Enter a valid email address'),
    website: z.string().optional(),
    pan: z.string().trim().toUpperCase().regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, 'PAN must look like ABCDE1234F'),
    gstin: z.string().trim().toUpperCase().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, 'GSTIN format is not valid').or(z.literal('')),
  })
  .superRefine((v, ctx) => {
    if (v.gstin) {
      if (!v.gstin.includes(v.pan)) ctx.addIssue({ code: 'custom', path: ['gstin'], message: 'GSTIN must contain the PAN' });
      else if (v.state && v.gstin.slice(0, 2) !== stateCodeOf(v.state)) ctx.addIssue({ code: 'custom', path: ['gstin'], message: 'GSTIN state code does not match the state' });
    }
  });
