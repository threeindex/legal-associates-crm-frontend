import { AlertTriangle, ArrowRight, CircleCheck, Eye, EyeOff, FileText, Loader2, Lock, Scale, ShieldCheck, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { forgotPasswordSchema, loginSchema, passwordSetSchema } from './schema';
import { toast } from 'sonner';
import { useAuth } from '@/app/providers/authContext';
import { BrandMark } from '@/components/navigation/Sidebar';
import { FormField, applyRepoError } from '@/components/forms/FormKit';
import Button from '@/components/common/Button';
import { Note } from '@/components/common/States';
import { Segmented } from '@/components/common/Tabs';
import { authApi } from '@/services/api/authApi';
import { getChallenge, getRememberedSignIn, rememberSignIn, setChallenge } from '@/services/api/session';

const FEATURES = [
  [Users, 'Shared client master', 'Legal and Taxation work from one record'],
  [FileText, 'Documents from templates', 'Versions and renewal tracking built in'],
  [Scale, 'Statutory filing calendars', 'Generated from your own rules'],
  [ShieldCheck, 'Role based access', 'Scoped by branch and department'],
];

const PORTALS = [
  { value: 'org', label: 'Organisation' },
  { value: 'platform', label: 'SuperAdmin' },
];

const GRID_PATTERN = {
  backgroundImage:
    'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
  backgroundSize: '44px 44px',
  maskImage: 'radial-gradient(ellipse at 30% 40%, black 20%, transparent 75%)',
  WebkitMaskImage: 'radial-gradient(ellipse at 30% 40%, black 20%, transparent 75%)',
};

function Glow() {
  return (
    <>
      <div className='pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-brand/40 blur-3xl' />
      <div className='pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-violet-600/25 blur-3xl' />
    </>
  );
}

/** Small preview of the product, so the sign in screen shows what is behind it. */
function ProductPreview() {
  const rows = [
    ['GSTR-3B filing', 'Due in 3 days', 'bg-warning-600'],
    ['Lease agreement renewal', 'Ready for review', 'bg-brand-400'],
    ['Invoice INV-0142', 'Paid', 'bg-success-600'],
  ];
  return (
    <div
      aria-hidden='true'
      className='w-full max-w-sm rounded-2xl border border-white/10 bg-white/[0.06] p-4 shadow-2xl shadow-black/20 backdrop-blur-sm'
    >
      <div className='flex items-center justify-between'>
        <p className='text-xs font-semibold uppercase tracking-wider text-slate-300'>Today</p>
        <span className='flex gap-1'>
          <i className='h-1.5 w-1.5 rounded-full bg-white/30' />
          <i className='h-1.5 w-1.5 rounded-full bg-white/30' />
          <i className='h-1.5 w-1.5 rounded-full bg-white/30' />
        </span>
      </div>
      <ul className='mt-3 space-y-2'>
        {rows.map(([title, meta, dot]) => (
          <li
            key={title}
            className='flex items-center gap-3 rounded-xl bg-white/[0.07] px-3 py-2.5'
          >
            <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
            <span className='min-w-0 flex-1 truncate text-[13px] font-medium text-white'>
              {title}
            </span>
            <span className='shrink-0 text-xs text-slate-300'>{meta}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AuthShell({ title, subtitle, children, wide = false }) {
  return (
    <div className='grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]'>
      {/* Desktop brand panel. Stays in view while the form side scrolls. */}
      <aside className='relative hidden overflow-hidden bg-gradient-to-br from-navy via-navy-800 to-brand-900 text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:justify-between lg:p-12 xl:p-16'>
        <div className='pointer-events-none absolute inset-0' style={GRID_PATTERN} />
        <Glow />
        <div className='relative'>
          <BrandMark dark product subtitle='Practice management' />
        </div>
        <div className='relative max-w-xl'>
          <p className='mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold tracking-wide text-slate-200'>
            <span className='h-1.5 w-1.5 rounded-full bg-success-600 ring-4 ring-success-600/20' />
            Legal, Taxation and Billing in one place
          </p>
          <h2 className='text-4xl font-bold leading-[1.1] tracking-tight xl:text-5xl'>
            One client record.
            <span className='block bg-gradient-to-r from-brand-300 to-white bg-clip-text text-transparent'>
              Every department.
            </span>
          </h2>
          <p className='mt-5 max-w-md text-base leading-relaxed text-slate-300'>
            Run legal documentation, taxation filings and billing from a single shared client
            master, with the right access for every person on the team.
          </p>
          <div className='mt-10'>
            <ProductPreview />
          </div>
          <ul className='mt-10 grid grid-cols-2 gap-x-8 gap-y-6'>
            {FEATURES.map(([Icon, name, text]) => (
              <li key={name} className='flex items-start gap-3'>
                <span className='inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-brand-200'>
                  <Icon size={17} />
                </span>
                <span>
                  <span className='block text-sm font-semibold text-white'>{name}</span>
                  <span className='mt-0.5 block text-[13px] leading-snug text-slate-400'>
                    {text}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className='relative text-xs text-slate-400'>
          Legal Associates CRM
        </p>
      </aside>

      <div className='flex min-h-dvh flex-col bg-navy lg:bg-canvas'>
        {/* Mobile hero: app icon, name and the screen title, centred like a native app. */}
        <header
          className='relative overflow-hidden bg-gradient-to-br from-navy via-navy-800 to-brand-900 px-6 pb-14 text-center text-white sm:pb-16 lg:hidden'
          style={{ paddingTop: 'calc(var(--safe-top, 0px) + 2.5rem)' }}
        >
          <div className='pointer-events-none absolute inset-0' style={GRID_PATTERN} />
          <Glow />
          <div className='relative mx-auto flex w-full max-w-md flex-col items-center'>
            <span className='inline-flex h-16 w-16 items-center justify-center rounded-[20px] bg-brand text-white shadow-lg shadow-brand/40 ring-1 ring-white/20'>
              <svg viewBox='0 0 24 24' width='32' height='32' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                <path d='M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z' />
              </svg>
            </span>
            <p className='mt-3 text-sm font-semibold tracking-wide text-slate-200'>Legal Associates</p>
            <h1 className='mt-6 text-[26px] font-bold leading-tight tracking-tight sm:text-3xl'>{title}</h1>
            <p className='mx-auto mt-1.5 max-w-xs text-sm leading-relaxed text-slate-300'>{subtitle}</p>
          </div>
        </header>

        <main className='relative -mt-7 flex flex-1 flex-col rounded-t-[28px] bg-white px-5 pt-7 shadow-[0_-8px_30px_rgba(15,23,42,0.18)] sm:px-10 lg:mt-0 lg:items-center lg:justify-center lg:rounded-none lg:bg-canvas lg:px-10 lg:py-12 lg:shadow-none'>
          {/* Grab-handle cue that this is a sheet over the hero. */}
          <span aria-hidden='true' className='absolute left-1/2 top-2.5 h-1 w-10 -translate-x-1/2 rounded-full bg-slate-200 lg:hidden' />
          <div className={`mx-auto w-full flex-1 lg:flex-none ${wide ? 'max-w-xl' : 'max-w-md'}`}>
            <div className='hidden lg:block'>
              <h1 className='text-[32px] font-bold leading-tight tracking-tight text-ink'>
                {title}
              </h1>
              <p className='mt-2 text-[15px] leading-relaxed text-ink-muted'>{subtitle}</p>
            </div>
            <div className='lg:mt-8'>{children}</div>
          </div>
          <p
            className='mx-auto flex w-full max-w-md items-center justify-center gap-1.5 pt-8 text-center text-xs text-ink-faint lg:hidden'
            style={{ paddingBottom: 'calc(var(--safe-bottom, 0px) + 1.25rem)' }}
          >
            <Lock size={12} aria-hidden='true' />
            Secure sign in · Legal Associates CRM
          </p>
        </main>
      </div>
    </div>
  );
}

function PasswordToggleButton({ show, onToggle }) {
  return (
    <button
      type='button'
      onClick={onToggle}
      aria-label={show ? 'Hide password' : 'Show password'}
      aria-pressed={show}
      className='-mr-2 inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-slate-100 hover:text-ink focus-visible:outline-2 focus-visible:outline-brand'
    >
      {show ? <EyeOff size={17} /> : <Eye size={17} />}
    </button>
  );
}

export function LoginPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [remembered] = useState(getRememberedSignIn);
  const [capsLock, setCapsLock] = useState(false);
  const {
    control,
    handleSubmit,
    setValue,
    clearErrors,
    setError,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { portal: 'org', email: remembered.email, password: '' },
  });

  const portal = useWatch({ control, name: 'portal' });

  if (auth.loading) return null;
  if (auth.isAuthenticated) {
    return <Navigate to={auth.kind === 'platform' ? '/platform' : '/'} replace />;
  }

  const onPortalChange = (nextPortal) => {
    setValue('portal', nextPortal);
    setFormError('');
    clearErrors();
  };

  const onSubmit = async (values) => {
    setFormError('');
    rememberSignIn({
      email: values.email,
      keepOrgCode: true,
    });
    try {
      const res = await auth.signIn(values);
      if (res?.requiresPasswordChange) {
        const challenge = {
          challengeToken: res.challengeToken,
          portal: res.portal,
          orgCode: res.orgCode,
          email: res.email,
        };
        setChallenge(challenge);
        navigate('/first-login', { replace: true, state: challenge });
        return;
      }
      const user = res?.user;
      const from = location.state?.from;
      navigate(user?.type === 'platform' ? '/platform' : from && from !== '/login' ? from : '/', {
        replace: true,
      });
    } catch (error) {
      const message = applyRepoError(error, setError);
      setFormError(message);
    }
  };

  const resetMessage = location.state?.resetSuccess;

  return (
    <AuthShell
      title={remembered.email ? 'Welcome back' : 'Sign in'}
      subtitle={remembered.email ? 'Enter your password to continue.' : 'Enter your email and password to continue.'}
    >
      <form
        data-testid='login-form'
        onSubmit={handleSubmit(onSubmit)}
        // Flat on the mobile sheet (no box inside a box); a card from the tablet size up.
        className='space-y-5 sm:rounded-card sm:border sm:border-line sm:bg-white sm:p-7 sm:shadow-card'
        noValidate
      >
        <div role='group' aria-label='Sign in to'>
          <Segmented
            testIdPrefix='login-portal'
            options={PORTALS}
            value={portal}
            onChange={onPortalChange}
            className='grid w-full grid-cols-2 bg-slate-100 sm:inline-flex sm:w-auto sm:bg-white [&>button]:py-2 [&>button]:text-[13px]'
          />
          {portal === 'platform' ? (
            <p className='mt-2 text-xs text-ink-muted'>For the platform team that manages organisations.</p>
          ) : null}
        </div>
        {resetMessage ? (
          <Note tone='success' title='Password updated'>
            {typeof resetMessage === 'string' ? resetMessage : 'Your password has been updated. Sign in with your new password.'}
          </Note>
        ) : null}
        {formError ? (
          <Note tone='danger' data-testid='login-error'>
            {formError}
          </Note>
        ) : null}
        <FormField
          control={control}
          name='email'
          type='email'
          label='Email address'
          placeholder='you@example.com'
          autoComplete='username'
          inputMode='email'
          autoCapitalize='none'
          autoCorrect='off'
          spellCheck={false}
          enterKeyHint='next'
          inputClassName='h-12 rounded-xl text-base md:h-11 md:text-sm'
          testId='login-email'
        />
        <div>
          <FormField
            control={control}
            name='password'
            type={showPassword ? 'text' : 'password'}
            label='Password'
            action={
              <Link to='/forgot-password' data-testid='login-forgot' className='text-[13px] font-semibold text-brand-700 hover:underline'>
                Forgot password?
              </Link>
            }
            placeholder='Enter your password'
            autoComplete='current-password'
            enterKeyHint='go'
            // Returning users land straight on the password.
            autoFocus={!!remembered.email}
            onKeyUp={(e) => setCapsLock(!!e.getModifierState?.('CapsLock'))}
            inputClassName='h-12 rounded-xl pr-11 text-base md:h-11 md:text-sm'
            suffix={<PasswordToggleButton show={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
            testId='login-password'
          />
          {capsLock ? (
            <p role='status' data-testid='login-capslock' className='mt-1.5 flex items-center gap-1.5 text-xs font-medium text-warning-700'>
              <AlertTriangle size={13} aria-hidden='true' /> Caps Lock is on
            </p>
          ) : null}
        </div>
        <Button
          type='submit'
          size='lg'
          loading={isSubmitting}
          className='h-12 w-full rounded-xl text-base shadow-md shadow-brand/25 sm:h-11 sm:text-[15px]'
          data-testid='login-submit'
        >
          Sign in
          {!isSubmitting ? <ArrowRight size={18} aria-hidden='true' /> : null}
        </Button>
        <p className='text-center text-sm text-ink-muted'>
          First time here?{' '}
          <Link to='/first-login' data-testid='login-first-time' className='font-semibold text-brand-700 hover:underline'>
            Set up your password
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(null);
  const [formError, setFormError] = useState('');
  const [remembered] = useState(getRememberedSignIn);
  const {
    control,
    handleSubmit,
    setValue,
    clearErrors,
    setError,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { portal: 'org', email: remembered.email },
  });

  const portal = useWatch({ control, name: 'portal' });

  const onPortalChange = (nextPortal) => {
    setValue('portal', nextPortal);
    setFormError('');
    clearErrors();
  };

  const onSubmit = async (values) => {
    setFormError('');
    rememberSignIn({
      email: values.email,
      keepOrgCode: true,
    });
    try {
      await authApi.forgotPassword(values);
      setSent(values.email);
    } catch (error) {
      const message = applyRepoError(error, setError);
      setFormError(message);
    }
  };

  return (
    <AuthShell
      title='Reset your password'
      subtitle='Enter the email linked to your account and we will send a reset link.'
    >
      {sent ? (
        <div className='rounded-card border border-line bg-white p-6 text-center shadow-card'>
          <span className='mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-success-50 text-success-600'>
            <CircleCheck size={28} />
          </span>
          <h2 className='text-lg font-semibold text-ink'>Check your inbox</h2>
          <p className='mt-1.5 text-sm text-ink-muted'>
            If an account exists for {sent}, a password reset link has been sent. Follow the link in the email to choose a new password.
          </p>
          <Button to='/login' className='mt-6 w-full'>
            Back to sign in
          </Button>
        </div>
      ) : (
        <form
          data-testid='forgot-password-form'
          onSubmit={handleSubmit(onSubmit)}
          className='space-y-4 rounded-card border border-line bg-white p-6 shadow-card'
          noValidate
        >
          <div className='flex justify-center sm:justify-start'>
            <Segmented testIdPrefix='forgot-portal' options={PORTALS} value={portal} onChange={onPortalChange} />
          </div>
          {formError ? <Note tone='danger' data-testid='forgot-error'>{formError}</Note> : null}
          <FormField control={control} name='email' type='email' label='Email address' placeholder='you@example.com' testId='forgot-email' />
          <Button type='submit' className='w-full' loading={isSubmitting} data-testid='forgot-submit'>
            Send reset link
          </Button>
          <Link
            to='/login'
            className='block text-center text-sm font-semibold text-brand-700 hover:underline'
          >
            Back to sign in
          </Link>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const portal = params.get('portal') === 'platform' ? 'platform' : 'org';
  const orgCode = params.get('orgCode') || '';

  const [status, setStatus] = useState(token ? 'verifying' : 'invalid');
  const [verifyError, setVerifyError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [formError, setFormError] = useState('');

  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(passwordSetSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  useEffect(() => {
    if (!token) {
      setStatus('invalid');
      setVerifyError('This password reset link is missing or incomplete.');
      return;
    }
    let alive = true;
    setStatus('verifying');
    authApi
      .verifyResetToken({ token, portal, orgCode })
      .then(() => {
        if (!alive) return;
        setStatus('ready');
      })
      .catch((err) => {
        if (!alive) return;
        setStatus('invalid');
        setVerifyError(err?.message || 'This password reset link is invalid or has expired.');
      });
    return () => {
      alive = false;
    };
  }, [token, portal, orgCode]);

  const onSubmit = async ({ password, confirmPassword }) => {
    setFormError('');
    try {
      await authApi.resetPassword({ token, portal, orgCode, password, confirmPassword });
      toast.success('Password updated');
      navigate('/login', {
        replace: true,
        state: { resetSuccess: 'Your password has been updated. Sign in with your new password.' },
      });
    } catch (error) {
      const message = applyRepoError(error, setError);
      setFormError(message);
    }
  };

  return (
    <AuthShell
      title='Choose a new password'
      subtitle='Create a strong password to regain access to your account.'
    >
      {status === 'verifying' ? (
        <div className='rounded-card border border-line bg-white p-6 text-center shadow-card'>
          <Loader2 className='mx-auto h-8 w-8 animate-spin text-brand' />
          <p className='mt-3 text-sm text-ink-muted'>Verifying your reset link…</p>
        </div>
      ) : status === 'invalid' ? (
        <div data-testid='reset-password-invalid' className='rounded-card border border-line bg-white p-6 text-center shadow-card'>
          <span className='mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-50 text-danger-600'>
            <AlertTriangle size={28} />
          </span>
          <h2 className='text-lg font-semibold text-ink'>Reset link is invalid or expired</h2>
          <p className='mt-1.5 text-sm text-ink-muted'>
            {verifyError || 'Please request a fresh password reset link to continue.'}
          </p>
          <Button to='/forgot-password' className='mt-6 w-full'>
            Request a new reset link
          </Button>
          <Link
            to='/login'
            className='mt-3 block text-center text-sm font-semibold text-brand-700 hover:underline'
          >
            Back to sign in
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className='space-y-4 rounded-card border border-line bg-white p-6 shadow-card'
          noValidate
        >
          {formError ? <Note tone='danger'>{formError}</Note> : null}
          <FormField
            control={control}
            name='password'
            type={showPassword ? 'text' : 'password'}
            label='New password'
            hint='At least 8 characters with an uppercase letter and a number.'
            autoComplete='new-password'
            suffix={<PasswordToggleButton show={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
          />
          <FormField
            control={control}
            name='confirmPassword'
            type={showConfirm ? 'text' : 'password'}
            label='Confirm password'
            autoComplete='new-password'
            suffix={<PasswordToggleButton show={showConfirm} onToggle={() => setShowConfirm((v) => !v)} />}
          />
          <Button type='submit' className='w-full' loading={isSubmitting} data-testid='reset-submit'>
            Reset password
          </Button>
          <Link
            to='/login'
            className='block text-center text-sm font-semibold text-brand-700 hover:underline'
          >
            Back to sign in
          </Link>
        </form>
      )}
    </AuthShell>
  );
}

export function FirstLoginPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();

  const inviteToken = params.get('token') || '';
  const inviteOrgCode = params.get('orgCode') || '';
  const challenge = location.state?.challengeToken ? location.state : getChallenge();
  const isInviteMode = Boolean(inviteToken);

  const [inviteState, setInviteState] = useState(
    isInviteMode ? { status: 'verifying', data: null, error: '' } : { status: 'idle', data: null, error: '' }
  );
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [formError, setFormError] = useState('');

  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(passwordSetSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  useEffect(() => {
    if (!isInviteMode) return;
    let alive = true;
    setInviteState({ status: 'verifying', data: null, error: '' });
    authApi
      .verifyInvite({ token: inviteToken, orgCode: inviteOrgCode })
      .then((data) => {
        if (!alive) return;
        setInviteState({ status: 'ready', data, error: '' });
      })
      .catch((err) => {
        if (!alive) return;
        setInviteState({
          status: 'invalid',
          data: null,
          error: err?.message || 'This invitation link is invalid or has expired.',
        });
      });
    return () => {
      alive = false;
    };
  }, [isInviteMode, inviteToken, inviteOrgCode]);

  const onSubmit = async ({ password, confirmPassword }) => {
    setFormError('');
    try {
      let res;
      let targetPortal = 'org';
      let targetOrgCode = inviteOrgCode;
      if (isInviteMode) {
        res = await authApi.createPassword({
          token: inviteToken,
          orgCode: inviteOrgCode,
          password,
          confirmPassword,
        });
      } else {
        targetPortal = challenge?.portal || 'org';
        targetOrgCode = challenge?.orgCode || '';
        res = await authApi.firstLoginPassword({
          challengeToken: challenge.challengeToken,
          password,
          confirmPassword,
        });
      }
      const user = await auth.completeSession({
        portal: res.user?.type || targetPortal,
        orgCode: res.user?.orgCode || targetOrgCode,
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        user: res.user,
      });
      navigate(user?.type === 'platform' ? '/platform' : '/', { replace: true });
    } catch (error) {
      const message = applyRepoError(error, setError);
      setFormError(message);
    }
  };

  return (
    <AuthShell
      title='Set your password'
      subtitle='Welcome. Create a password to finish setting up your account.'
    >
      {isInviteMode && inviteState.status === 'verifying' ? (
        <div className='rounded-card border border-line bg-white p-6 text-center shadow-card'>
          <Loader2 className='mx-auto h-8 w-8 animate-spin text-brand' />
          <p className='mt-3 text-sm text-ink-muted'>Verifying your invitation…</p>
        </div>
      ) : isInviteMode && inviteState.status === 'invalid' ? (
        <div className='rounded-card border border-line bg-white p-6 text-center shadow-card'>
          <span className='mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-50 text-danger-600'>
            <AlertTriangle size={28} />
          </span>
          <h2 className='text-lg font-semibold text-ink'>Invitation link is invalid or expired</h2>
          <p className='mt-1.5 text-sm text-ink-muted'>{inviteState.error}</p>
          <Button to='/login' className='mt-6 w-full'>
            Back to sign in
          </Button>
        </div>
      ) : !isInviteMode && !challenge?.challengeToken ? (
        <div data-testid='first-login-page' className='rounded-card border border-line bg-white p-6 shadow-card'>
          <h2 className='text-lg font-semibold text-ink'>Activate your account</h2>
          <p className='mt-1.5 text-sm text-ink-muted'>
            Open the invitation link sent to your email, or sign in with the temporary password from your administrator to set your password.
          </p>
          <Button to='/login' className='mt-6 w-full'>
            Go to sign in
          </Button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className='space-y-4 rounded-card border border-line bg-white p-6 shadow-card'
          noValidate
        >
          {isInviteMode && inviteState.data ? (
            <Note tone='info' title={`Invitation for ${inviteState.data.name || inviteState.data.email}`}>
              {inviteState.data.organisation ? `${inviteState.data.organisation} (${inviteState.data.orgCode || inviteOrgCode})` : inviteState.data.email}
            </Note>
          ) : (
            <Note tone='info'>
              Your administrator issued a temporary password. Choose a new password to finish signing in.
            </Note>
          )}
          {formError ? <Note tone='danger'>{formError}</Note> : null}
          <FormField
            control={control}
            name='password'
            type={showPassword ? 'text' : 'password'}
            label='New password'
            hint='At least 8 characters with an uppercase letter and a number.'
            autoComplete='new-password'
            suffix={<PasswordToggleButton show={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
          />
          <FormField
            control={control}
            name='confirmPassword'
            type={showConfirm ? 'text' : 'password'}
            label='Confirm password'
            autoComplete='new-password'
            suffix={<PasswordToggleButton show={showConfirm} onToggle={() => setShowConfirm((v) => !v)} />}
          />
          <Button type='submit' className='w-full' loading={isSubmitting} data-testid='first-login-submit'>
            Save password
          </Button>
          <Link
            to='/login'
            className='block text-center text-sm font-semibold text-brand-700 hover:underline'
          >
            Back to sign in
          </Link>
        </form>
      )}
    </AuthShell>
  );
}
