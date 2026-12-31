const dotenv = require('dotenv');
const { z } = require('zod');

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  ACCESS_TOKEN_EXPIRES_IN: z.string().default('15m'),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default('7d'),
  FRONTEND_URL: z.string().default('http://localhost:5173').transform((value) => value.split(',').map((origin) => origin.trim())).pipe(z.array(z.string().url()).min(1)).transform((origins) => origins.map((origin) => new URL(origin).origin)),
  BACKEND_URL: z.string().url().default('http://localhost:5000'),
  EMAIL_PROVIDER: z.enum(['resend', 'emailjs', 'console']).default('console'),
  RESEND_API_KEY: z.string().default(''),
  EMAIL_FROM: z.string().default(''),
  EMAILJS_SERVICE_ID: z.string().default(''),
  EMAILJS_PUBLIC_KEY: z.string().default(''),
  EMAILJS_PRIVATE_KEY: z.string().default(''),
  EMAILJS_VERIFICATION_TEMPLATE_ID: z.string().default(''),
  EMAILJS_PASSWORD_RESET_TEMPLATE_ID: z.string().default(''),
  COOKIE_DOMAIN: z.string().optional().default(''),
  COOKIE_SAME_SITE: z.enum(['lax', 'none']).default('lax'),
  TRUST_PROXY: z.enum(['true', 'false']).optional(),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(1).optional(),
  DNS_SERVERS: z.string().default(''),
  GEMINI_API_KEY: z.string().default(''),
  GEMINI_MODEL: z.string().default('gemini-3.1-flash-lite'),
  GROQ_API_KEY: z.string().default(''),
  GROQ_API_KEY_2: z.string().default(''),
  GROQ_API_KEY_3: z.string().default(''),
  GROQ_VISION_MODEL: z.string().default('qwen/qwen3.8-27b'),
  GROQ_MODEL: z.string().default('openai/gpt-oss-120b'),
  DAILY_AI_LIMIT: z.coerce.number().int().positive().default(20),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  const fields = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('\n');
  throw new Error(`Invalid environment configuration:\n${fields}`);
}

// Render's web-service ingress is the one trusted hop in production. Local
// development remains direct by default; deployments can explicitly set 0/1.
const env = {
  ...parsed.data,
  TRUST_PROXY_HOPS: parsed.data.TRUST_PROXY_HOPS ?? (
    parsed.data.NODE_ENV === 'production' || parsed.data.TRUST_PROXY === 'true' ? 1 : 0
  ),
};
if (env.JWT_ACCESS_SECRET === env.JWT_REFRESH_SECRET) throw new Error('JWT access and refresh secrets must be different values.');
if (env.NODE_ENV === 'production') {
  if (!env.GROQ_API_KEY && !env.GEMINI_API_KEY) throw new Error('Production AI analysis requires GROQ_API_KEY and/or GEMINI_API_KEY in the backend environment.');
  if (env.EMAIL_PROVIDER === 'console') throw new Error('Production email delivery must use Resend or EmailJS.');
  if (env.JWT_ACCESS_SECRET.startsWith('REPLACE_') || env.JWT_REFRESH_SECRET.startsWith('REPLACE_')) {
    throw new Error('Production JWT secrets must be replaced with independent random values.');
  }
  if (env.EMAIL_PROVIDER === 'resend' && (!env.RESEND_API_KEY || !env.EMAIL_FROM)) {
    throw new Error('Resend delivery requires RESEND_API_KEY and EMAIL_FROM.');
  }
  if (env.EMAIL_PROVIDER === 'emailjs' && (!env.EMAILJS_SERVICE_ID || !env.EMAILJS_PUBLIC_KEY || !env.EMAILJS_PRIVATE_KEY || !env.EMAILJS_VERIFICATION_TEMPLATE_ID || !env.EMAILJS_PASSWORD_RESET_TEMPLATE_ID)) {
    throw new Error('EmailJS delivery requires service ID, public/private keys, and verification/reset template IDs.');
  }
}

module.exports = { env };
