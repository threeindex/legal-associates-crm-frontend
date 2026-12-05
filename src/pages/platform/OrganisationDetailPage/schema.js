import { z } from 'zod';

export const editSchema = z.object({
  name: z.string().trim().min(3, 'Enter the organisation name'),
  city: z.string().trim().min(2, 'Enter the city'),
  state: z.string().trim().min(2, 'Enter the state'),
  orgAdminName: z.string().trim().min(3, 'Enter the OrgAdmin name'),
  orgAdminMobile: z.string().trim().regex(/^\d{10}$/, 'Enter a 10 digit mobile number'),
  notes: z.string().optional(),
});
