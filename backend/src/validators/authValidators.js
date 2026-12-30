const { z } = require('zod');

const password = z.string().min(10).max(128).regex(/[a-z]/, 'Password must include a lowercase letter').regex(/[A-Z]/, 'Password must include an uppercase letter').regex(/[0-9]/, 'Password must include a number');
const email = z.string().trim().email().max(254).transform((value) => value.toLowerCase());

const registerSchema = z.object({ name: z.string().trim().min(2).max(100), email, password, role: z.enum(['student', 'parent']) }).strict();
const loginSchema = z.object({ email, password: z.string().min(1).max(128) }).strict();
const emailOtpSchema = z.object({ email, otp: z.string().regex(/^\d{6}$/, 'Enter the six-digit code') }).strict();
const forgotPasswordSchema = z.object({ email }).strict();
const resetPasswordSchema = emailOtpSchema.extend({ password }).strict();
const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(128), newPassword: password }).strict();

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  profileImage: z.string().trim().max(2048).url().or(z.literal('')).optional(),
  profile: z.object({
    phone: z.string().trim().max(32).optional(),
    timezone: z.string().trim().max(80).optional(),
    bio: z.string().trim().max(500).optional(),
  }).strict().optional(),
  studentAcademic: z.object({
    grade: z.number().int().min(9).max(12).optional(),
    board: z.string().trim().max(80).optional(),
    targetExams: z.array(z.string().trim().min(1).max(80)).max(12).optional(),
  }).strict().optional(),
}).strict().refine((data) => Object.keys(data).length > 0, 'Provide at least one profile field.');

module.exports = { registerSchema, loginSchema, emailOtpSchema, forgotPasswordSchema, resetPasswordSchema, changePasswordSchema, updateProfileSchema };
