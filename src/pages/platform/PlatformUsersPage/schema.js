import { z } from 'zod';

export const schema = z.object({
  name: z.string().trim().min(3, 'Enter the full name'),
  email: z.string().trim().min(1, 'Enter the email').email('Enter a valid email address'),
  mobile: z.string().trim().regex(/^\d{10}$/, 'Enter a 10 digit mobile number'),
  role: z.string().min(1, 'Choose a role'),
});
