import { z } from 'zod';

export const schema = z.object({
  name: z.string().trim().min(3, 'Enter the organisation name'),
  code: z
    .string()
    .trim()
    .regex(/^[A-Z]{2,8}$/, 'Use 2 to 8 capital letters, for example MRLA'),
  city: z.string().trim().min(2, 'Enter the city'),
  state: z.string().trim().min(2, 'Enter the state'),
  notes: z.string().optional(),
  orgAdminName: z.string().trim().min(3, 'Enter the OrgAdmin full name'),
  orgAdminEmail: z.string().trim().min(1, 'Enter the OrgAdmin email').email('Enter a valid email address'),
  orgAdminMobile: z.string().trim().regex(/^\d{10}$/, 'Enter a 10 digit mobile number'),
});
