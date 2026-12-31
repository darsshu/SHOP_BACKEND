import { z } from 'zod';
import { INQUIRY_STATUSES } from '../models/Inquiry';

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const createInquirySchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name').max(120),
  phone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number')
    .max(30)
    .refine((val) => {
      const digits = val.replace(/\D/g, '');
      return digits.length >= 7 && digits.length <= 15;
    }, 'Please enter a valid phone number (7–15 digits)'),
  email: z
    .string()
    .trim()
    .max(180)
    .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
      message: 'Please enter a valid email address',
    })
    .optional()
    .default(''),
  company: z.string().trim().max(160).optional().default(''),
  subject: z.string().trim().max(200).optional().default('Product Inquiry'),
  message: z.string().trim().max(3000, 'Message is too long').optional().default(''),
  productId: z.string().trim().optional(),
  source: z
    .enum(['hero', 'product', 'contact', 'modal', 'whatsapp', 'other'])
    .optional()
    .default('contact'),
});

export const updateInquirySchema = z.object({
  status: z.enum(INQUIRY_STATUSES).optional(),
  adminNotes: z.string().trim().max(2000).optional(),
});

export const updateContactSettingsSchema = z.object({
  address: z.string().trim().max(400).default(''),
  city: z.string().trim().max(120).optional().default(''),
  country: z.string().trim().max(120).optional().default(''),
  whatsappNumber: z
    .string()
    .trim()
    .max(25)
    .refine((val) => {
      if (!val) return true;
      const digits = val.replace(/\D/g, '');
      return digits.length >= 8 && digits.length <= 15;
    }, 'Enter a valid WhatsApp number with country code (8–15 digits)')
    .default(''),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .max(128),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'New passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from current password',
    path: ['newPassword'],
  });
