import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, CheckCircle2, MailCheck, Eye, EyeOff, UsersRound, ShieldCheck } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { authApi } from '@/services/authApi';
import { getPasswordStrength, cn } from '@/utils/helpers';
import { dashboardPathForRole } from '@/utils/roleNavigation';

const fieldCls =
  'w-full bg-ivory-50 border border-charcoal/25 px-3 py-2.5 text-sm text-charcoal placeholder:text-charcoal/40 focus:border-signal focus:outline-none rounded-[2px]';
const lblCls = 'block font-mono text-[10px] uppercase tracking-[0.12em] text-charcoal/70 mb-1.5';
const errCls = 'text-[11px] text-[#B96B77] mt-1 font-medium';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});

export function LoginPage({ loginRole = 'user' }) {
  const navigate = useNavigate();
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const pushToast = useAppStore((s) => s.pushToast);
  const setAuthUser = useAppStore((s) => s.setAuthUser);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    setLoading(true);
    setFormError('');
    try {
      const credentials = { email: values.email, password: values.password };
      const { user } = loginRole === 'admin'
        ? await authApi.loginAdmin(credentials)
        : loginRole === 'parent'
          ? await authApi.loginParent(credentials)
          : await authApi.login(credentials);
      setAuthUser(user);
      pushToast({ title: 'Signed in', message: 'Your MindTrace session is ready.', tone: 'success' });
      navigate(dashboardPathForRole(user.role), { replace: true });
    } catch (error) {
      setFormError(error.message);
      setUnverifiedEmail(error.code === 'EMAIL_NOT_VERIFIED' ? values.email : '');
    }
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-signal mb-1.5">AUTH / {loginRole === 'admin' ? 'ADMIN' : loginRole === 'parent' ? 'PARENT' : 'LOGIN'}</div>
        <h2 className="font-serif text-[34px] leading-tight text-charcoal">{loginRole === 'admin' ? 'School administrator sign in.' : loginRole === 'parent' ? 'Parent sign in.' : 'Welcome back to your console.'}</h2>
        <p className="text-xs text-charcoal/70 mt-1.5">{loginRole === 'parent' ? 'Use your parent account to open the Guardian Portal.' : loginRole === 'admin' ? 'Sign in with your administrator account to manage MindTrace.' : 'Sign in securely to continue your study record.'}</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className={lblCls}>Email address</label>
          <input type="email" autoComplete="email" {...register('email')} className={fieldCls} placeholder="you@example.edu" />
          {errors.email && <p className={errCls}>{errors.email.message}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-charcoal/70">Password</label>
            <Link to="/forgot-password" className="font-mono text-[10px] text-signal hover:underline">Forgot password?</Link>
          </div>
          <div className="relative">
            <input {...register('password')} type={showPw ? 'text' : 'password'} className={cn(fieldCls, 'pr-10')} placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢" />
            <button type="button" onClick={() => setShowPw((v) => !v)} aria-label="Toggle password visibility" className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal/55 hover:text-charcoal">
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {errors.password && <p className={errCls}>{errors.password.message}</p>}
        </div>

        {formError && <p role="alert" className="text-xs text-rose-300">{formError} {unverifiedEmail && <Link className="ml-1 underline" to={`/verify-email?email=${encodeURIComponent(unverifiedEmail)}`}>Resend verification</Link>}</p>}
        <button type="submit" disabled={loading} className="w-full py-3 bg-charcoal text-ivory-100 font-mono text-[11px] uppercase tracking-[0.12em] font-semibold hover:bg-navy-850 transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2">
          {loading ? 'Signing inâ€¦' : loginRole === 'parent' ? 'Log in to Parent Portal' : loginRole === 'admin' ? 'Log in to Admin Console' : 'Log in to MindTrace'} <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </form>

      <p className="text-xs text-charcoal/70 text-center">
        {loginRole === 'user' && <>New to MindTrace?{' '}
        <Link to="/register" className="text-signal font-medium hover:underline">Create an intelligence profile</Link>
        </>}
      </p>
      <div className="auth-role-switcher">
        <div className="auth-role-switcher-label">Other sign-in options</div>
        <div className="flex flex-wrap justify-center gap-2">
          {loginRole !== 'user' && <Link to="/login" className="auth-role-link"><ArrowRight className="h-4 w-4 rotate-180" />Student login</Link>}
          {loginRole !== 'parent' && <Link to="/parent/login" className="auth-role-link auth-role-link-parent"><UsersRound className="h-4 w-4" />Parent portal</Link>}
          {loginRole !== 'admin' && <Link to="/admin/login" className="auth-role-link auth-role-link-admin"><ShieldCheck className="h-4 w-4" />Admin console</Link>}
        </div>
      </div>
    </div>
  );
}

const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Enter your full name'),
    email: z.string().email('Valid email required'),
    password: z.string().min(10, 'Use at least 10 characters').regex(/[a-z]/, 'Include a lowercase letter').regex(/[A-Z]/, 'Include an uppercase letter').regex(/[0-9]/, 'Include a number'),
    confirmPassword: z.string(),
    role: z.enum(['student', 'parent']),
    acceptTerms: z.boolean().refine((v) => v === true, 'You must accept the preview terms'),
  })
  .refine((d) => d.password === d.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

export function RegisterPage() {
  const navigate = useNavigate();
  const updateStudentProfile = useAppStore((s) => s.updateStudentProfile);
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [verificationRetry, setVerificationRetry] = useState(null);
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: 'student', acceptTerms: false },
  });
  const pw = watch('password') || '';
  const accountRole = watch('role') || 'student';
  const strength = getPasswordStrength(pw);

  const onSubmit = async (data) => {
    setFormError('');
    setVerificationRetry(null);
    setLoading(true);
    try {
      const result = await authApi.register({ name: data.fullName, email: data.email, password: data.password, role: data.role });
      const registeredRole = result?.user?.role;
      if (registeredRole !== data.role) throw new Error('The account role could not be confirmed. Please try again or contact support.');
      if (registeredRole === 'student') updateStudentProfile({ name: data.fullName, email: data.email });
      navigate(`/verify-email?email=${encodeURIComponent(data.email)}&role=${registeredRole}`);
    } catch (error) {
      setFormError(error.message);
      if (error.code === 'EMAIL_DELIVERY_FAILED') setVerificationRetry({ email: data.email, role: data.role });
    }
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-5">
      <div>
        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-signal mb-1.5">AUTH / REGISTER</div>
        <h2 className="font-serif text-[32px] leading-tight text-charcoal">Create your {accountRole === 'parent' ? 'Parent' : 'Student'} account.</h2>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
        <fieldset>
          <legend className={lblCls}>Account type</legend>
          <div className="grid grid-cols-2 gap-2">
            {[['student', 'Student'], ['parent', 'Parent']].map(([value, label]) => <label key={value} className={cn('flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition-colors', accountRole === value ? 'border-signal bg-signal/5 text-charcoal' : 'border-charcoal/15 text-charcoal/65 hover:border-signal/40')}>
              <input type="radio" value={value} {...register('role')} onChange={(event) => setValue('role', event.target.value, { shouldDirty: true, shouldValidate: true })} className="accent-signal" />{label}
            </label>)}
          </div>
          {errors.role && <p className={errCls}>{errors.role.message}</p>}
          <p className="mt-1.5 text-[11px] text-charcoal/60">Parents use their own sign-in. To view a student, they request a link that the student must approve.</p>
        </fieldset>
        <div>
          <label className={lblCls}>Full Name</label>
          <input {...register('fullName')} autoComplete="name" className={fieldCls} placeholder="e.g. Rohan Deshmukh" />
          {errors.fullName && <p className={errCls}>{errors.fullName.message}</p>}
        </div>
        <div>
          <label className={lblCls}>Email Address</label>
          <input type="email" autoComplete="email" {...register('email')} className={fieldCls} placeholder="you@example.edu" />
          {errors.email && <p className={errCls}>{errors.email.message}</p>}
        </div>
        <div>
          <label className={lblCls}>Password</label>
          <input type="password" autoComplete="new-password" {...register('password')} className={fieldCls} />
          <div className="flex items-center justify-between mt-1.5">
            <div className="flex gap-1 flex-1 mr-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <span key={i} className="h-1 flex-1 bg-charcoal/15" style={{ backgroundColor: i <= strength.score ? strength.color : undefined }} />
              ))}
            </div>
            <span className="font-mono text-[10px]" style={{ color: strength.color }}>{strength.label}</span>
          </div>
          {errors.password && <p className={errCls}>{errors.password.message}</p>}
        </div>

        <div>
          <label className={lblCls}>Confirm Password</label>
          <input type="password" autoComplete="new-password" {...register('confirmPassword')} className={fieldCls} />
          {errors.confirmPassword && <p className={errCls}>{errors.confirmPassword.message}</p>}
        </div>

        <label className="flex items-start gap-2 text-xs text-charcoal/80 pt-1">
          <input type="checkbox" {...register('acceptTerms')} className="accent-signal mt-0.5" />
          <span>
            I accept the <Link to="/terms" className="text-signal underline">draft Terms</Link> and <Link to="/student-data-protection" className="text-signal underline">Student Data Protection</Link> preview outline.
          </span>
        </label>
        {errors.acceptTerms && <p className={errCls}>{errors.acceptTerms.message}</p>}

        {formError && <p role="alert" className="text-xs text-rose-300">{formError}</p>}
        {verificationRetry && <p className="text-xs text-charcoal/70">Account saved. <Link className="text-signal underline" to={`/verify-email?email=${encodeURIComponent(verificationRetry.email)}&role=${verificationRetry.role}`}>Open verification and resend the code</Link>.</p>}
        <button type="submit" disabled={loading} className="w-full py-3 bg-charcoal text-ivory-100 font-mono text-[11px] uppercase tracking-[0.12em] font-semibold hover:bg-navy-850 disabled:opacity-50">
          {loading ? 'Creating accountâ€¦' : `Create ${accountRole} account`}
        </button>
      </form>
      <p className="text-xs text-charcoal/70 text-center">
        Already registered? <Link to="/login" className="text-signal font-medium hover:underline">Log in</Link>
      </p>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setError('');
    setLoading(true);
    try { await authApi.requestPasswordReset(email.trim()); setSent(true); }
    catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-signal mb-1.5">AUTH / RECOVERY</div>
        <h2 className="font-serif text-[32px] text-charcoal">Reset account access.</h2>
      </div>
      {sent ? (
        <div className="border border-status-success/60 bg-status-success/15 p-5 space-y-3">
          <CheckCircle2 className="w-6 h-6 text-[#779984]" />
          <div className="text-sm font-medium text-charcoal">Check your inbox.</div>
          <p className="text-xs text-charcoal/75">If an account exists for that address, a six-digit reset code is on its way.</p>
          <Link to={`/reset-password?email=${encodeURIComponent(email.trim())}`} className="inline-block font-mono text-[11px] uppercase text-signal underline">Enter reset code</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={lblCls}>Registered email</label>
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={fieldCls} placeholder="you@example.edu" required />
          </div>
          {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
          <button type="submit" disabled={loading} className="w-full py-3 bg-charcoal text-ivory-100 font-mono text-[11px] uppercase tracking-[0.12em] disabled:opacity-50">
            {loading ? 'Sendingâ€¦' : 'Send reset instructions'}
          </button>
        </form>
      )}
      <Link to="/login" className="block text-center text-xs text-charcoal/70 hover:text-signal">â† Back to Login</Link>
    </div>
  );
}

const resetSchema = z.object({
    email: z.string().email('Enter a valid email address'),
    otp: z.string().regex(/^\d{6}$/, 'Enter the six-digit code from your email'),
    password: z.string().min(10, 'Use at least 10 characters').regex(/[a-z]/, 'Include a lowercase letter').regex(/[A-Z]/, 'Include an uppercase letter').regex(/[0-9]/, 'Include a number'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

export function ResetPasswordPage() {
  const [done, setDone] = useState(false);
  const [formError, setFormError] = useState('');
  const location = useLocation();
  const initialEmail = new URLSearchParams(location.search).get('email') || '';
  const { register, handleSubmit, watch, formState: { errors } } = useForm({ resolver: zodResolver(resetSchema), defaultValues: { email: initialEmail, otp: '' } });
  const strength = getPasswordStrength(watch('password') || '');
  const onSubmit = async (values) => {
    setFormError('');
    try { await authApi.resetPassword(values.email.trim(), values.otp, values.password); setDone(true); }
    catch (error) { setFormError(error.message); }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-signal mb-1.5">AUTH / CREDENTIALS</div>
        <h2 className="font-serif text-[32px] text-charcoal">Set a new password.</h2>
      </div>
      {done ? (
        <div className="border border-status-success/60 bg-status-success/15 p-5 space-y-3">
          <CheckCircle2 className="w-6 h-6 text-[#779984]" />
          <p className="text-sm text-charcoal font-medium">Your password has been updated.</p>
          <Link to="/login" className="inline-block font-mono text-[11px] uppercase text-signal underline">Return to Login</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className={lblCls}>Account email</label>
            <input type="email" autoComplete="email" {...register('email')} className={fieldCls} />
            {errors.email && <p className={errCls}>{errors.email.message}</p>}
          </div>
          <div>
            <label className={lblCls}>Six-digit reset code</label>
            <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} {...register('otp')} className={fieldCls} placeholder="123456" />
            {errors.otp && <p className={errCls}>{errors.otp.message}</p>}
          </div>
          <div>
            <label className={lblCls}>New Password</label>
            <input type="password" autoComplete="new-password" {...register('password')} className={fieldCls} />
            <div className="flex items-center gap-2 mt-2">
              <div className="flex gap-1 flex-1">
                {[1, 2, 3, 4, 5].map((i) => (
                  <span key={i} className="h-1 flex-1 bg-charcoal/15" style={{ backgroundColor: i <= strength.score ? strength.color : undefined }} />
                ))}
              </div>
              <span className="font-mono text-[10px]" style={{ color: strength.color }}>{strength.label}</span>
            </div>
            {errors.password && <p className={errCls}>{errors.password.message}</p>}
          </div>
          <div>
            <label className={lblCls}>Confirm New Password</label>
            <input type="password" autoComplete="new-password" {...register('confirmPassword')} className={fieldCls} />
            {errors.confirmPassword && <p className={errCls}>{errors.confirmPassword.message}</p>}
          </div>
          {formError && <p role="alert" className="text-xs text-rose-300">{formError}</p>}
          <button type="submit" className="w-full py-3 bg-charcoal text-ivory-100 font-mono text-[11px] uppercase tracking-[0.12em]">
            Update password
          </button>
        </form>
      )}
    </div>
  );
}

export function VerifyEmailPage() {
  const location = useLocation();
  const queryRole = new URLSearchParams(location.search).get('role');
  const [accountRole, setAccountRole] = useState(queryRole === 'parent' ? 'parent' : 'student');
  const signInPath = accountRole === 'parent' ? '/parent/login' : '/login';
  const [status, setStatus] = useState('waiting');
  const [message, setMessage] = useState('');
  const [resent, setResent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState(() => new URLSearchParams(location.search).get('email') || location.state?.email || '');
  const [code, setCode] = useState('');

  const verify = async (event) => {
    event.preventDefault();
    setLoading(true);
    setStatus('verifying');
    try {
      const result = await authApi.verifyEmail(email.trim(), code.trim());
      const verifiedRole = result.role || result.user?.role;
      if (verifiedRole === 'parent' || verifiedRole === 'student') setAccountRole(verifiedRole);
      setStatus('verified');
      setMessage(result.message);
    } catch (error) {
      setStatus('error');
      setMessage(error.message);
    } finally { setLoading(false); }
  };

  const resend = async () => {
    if (!email) return;
    setLoading(true);
    try {
      const result = await authApi.resendVerification(email);
      setResent(true);
      setMessage(result.message);
    } catch (error) {
      setStatus('error');
      setMessage(error.message);
    } finally { setLoading(false); }
  };

  return (
    <div className="space-y-6">
      <div className="w-12 h-12 rounded-2xl bg-white/10 text-cyan-intel flex items-center justify-center">
        <MailCheck className="w-6 h-6" />
      </div>
      <div>
        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-signal mb-1.5">AUTH / VERIFICATION</div>
        <h2 className="font-serif text-[32px] text-charcoal">{status === 'verified' ? 'Email verified.' : status === 'verifying' ? 'Checking your code…' : 'Verify your email.'}</h2>
        <p className="text-sm text-charcoal/75 mt-2 leading-relaxed">{message || 'Enter the six-digit code sent to your email. It expires in 10 minutes.'}</p>
      </div>
      <div className="space-y-2.5">
        {status === 'verified' && <Link to={signInPath} className="w-full py-3 bg-charcoal text-ivory-100 font-mono text-[11px] uppercase tracking-[0.12em] font-semibold inline-flex items-center justify-center gap-2">Continue to {accountRole} sign in <ArrowRight className="w-3.5 h-3.5" /></Link>}
        {status !== 'verified' && <form onSubmit={verify} className="space-y-3">
          <label className={lblCls}>Account email</label>
          <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={fieldCls} required />
          <label className={lblCls}>Six-digit verification code</label>
          <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} className={fieldCls} placeholder="123456" required />
          {status === 'error' && <p role="alert" className="text-xs text-rose-300">{message}</p>}
          <button type="submit" disabled={loading || !email || code.length !== 6} className="w-full py-3 bg-charcoal text-ivory-100 font-mono text-[11px] uppercase tracking-[0.12em] disabled:opacity-50">{loading ? 'Checking…' : 'Verify email'}</button>
        </form>}
        {email && status !== 'verified' && <button type="button" onClick={resend} disabled={loading || resent} className="w-full py-3 border border-charcoal/25 font-mono text-[10px] uppercase tracking-[0.12em] text-charcoal hover:border-signal disabled:opacity-50">{loading ? 'Sending…' : resent ? 'Code sent' : 'Resend verification code'}</button>}
      </div>
    </div>
  );
}
