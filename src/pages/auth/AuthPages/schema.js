import { z } from 'zod';

const passwordRule = z
  .string()
  .min(8, 'Use at least 8 characters')
  .regex(/[A-Z]/, 'Include an uppercase letter')
  .regex(/[0-9]/, 'Include a number');

export const loginSchema = z.object({
  portal: z.enum(['org', 'platform']).default('org'),
  email: z.string().trim().min(1, 'Enter your email address').email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});

export const forgotPasswordSchema = z.object({
  portal: z.enum(['org', 'platform']).default('org'),
  email: z.string().trim().min(1, 'Enter your email address').email('Enter a valid email address'),
});

export const emailSchema = forgotPasswordSchema;

export const passwordSetSchema = z
  .object({
    password: passwordRule,
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export const firstLoginSchema = passwordSetSchema;
