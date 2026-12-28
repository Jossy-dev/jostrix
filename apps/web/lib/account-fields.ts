import { z } from 'zod';

export const minPasswordLength = 10;

export const emailField = z.string().trim().email('Enter a valid email address.');

export const newPasswordField = z
  .string()
  .min(minPasswordLength, `Use at least ${minPasswordLength} characters.`)
  .max(128, 'Use 128 characters or fewer.');
