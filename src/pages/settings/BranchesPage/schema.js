import { z } from 'zod';

export const schema = z.object({
  name: z.string().trim().min(3, 'Enter the branch name'),
  code: z.string().trim().min(2, 'Enter a short code').max(6, 'Use 6 characters or fewer'),
  address: z.string().trim().min(3, 'Enter the address'),
  city: z.string().trim().min(2, 'Enter the city'),
  state: z.string().min(1, 'Choose the state'),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a 6 digit pincode'),
  phone: z.string().trim().min(6, 'Enter a phone number'),
  email: z.string().trim().email('Enter a valid email address'),
  enabledDepartments: z.array(z.string()).min(1, 'Enable at least one department'),
  managerId: z.string().nullable().optional(),
});
