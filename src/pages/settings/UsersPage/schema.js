import { z } from 'zod';

export const schema = z.object({
  name: z.string().trim().min(3, 'Enter the full name'),
  employeeId: z.string().trim().min(2, 'Enter an employee ID'),
  email: z.string().trim().min(1, 'Enter the email').email('Enter a valid email address'),
  phone: z.string().trim().regex(/^\d{10}$/, 'Enter a 10 digit phone number'),
  designation: z.string().trim().min(2, 'Enter the designation'),
  roleIds: z.array(z.string()).min(1, 'Assign at least one role'),
  branchIds: z.array(z.string()).min(1, 'Assign at least one branch'),
  departmentIds: z.array(z.string()).min(1, 'Assign at least one department'),
  provisioning: z.string(),
});
