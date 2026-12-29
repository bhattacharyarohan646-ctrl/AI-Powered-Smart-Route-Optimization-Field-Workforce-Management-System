import { z } from 'zod';

/**
 * Shared Zod validation schemas used across the app
 */

export const emailSchema = z
  .string()
  .min(1, 'Email is required')
  .email('Enter a valid email address');

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Must contain an uppercase letter')
  .regex(/[a-z]/, 'Must contain a lowercase letter')
  .regex(/[0-9]/, 'Must contain a number');

export const nameSchema = z
  .string()
  .min(2, 'Name must be at least 2 characters')
  .max(60, 'Name is too long');

export const phoneSchema = z
  .string()
  .min(10, 'Enter a valid phone number')
  .regex(/^[0-9+\-\s()]+$/, 'Invalid phone format');

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  password: passwordSchema,
  confirmPassword: z.string().min(1, 'Confirm your password'),
  role: z.enum(['customer', 'driver', 'salesman', 'admin'], {
    message: 'Select a valid role',
  }),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  password: passwordSchema,
  confirmPassword: z.string().min(1, 'Confirm your password'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export const profileSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  address: z.string().optional(),
  city: z.string().optional(),
});

/**
 * Validate a value against a schema
 * @param {z.ZodSchema} schema
 * @param {*} value
 * @returns {{ success: boolean, data?: *, errors?: object }}
 */
export function validate(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const errors = {};
    for (const issue of result.error.issues) {
      const path = issue.path.join('.') || '_';
      errors[path] = issue.message;
    }
    return { success: false, errors };
  }
  return { success: true, data: result.data };
}
