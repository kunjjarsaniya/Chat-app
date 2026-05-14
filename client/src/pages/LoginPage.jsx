import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import assets from '../assets/assets';
import { useAuthStore } from '../store/useAuthStore.js';
import api from '../lib/api.js';
import ThemeToggle from '../components/ThemeToggle.jsx';
import GoogleSignInButton from '../components/GoogleSignInButton.jsx';
import { normalizeEnvValue, getApiErrorMessage } from '../lib/utils.js';
import toast from 'react-hot-toast';

const LoginPage = () => {
  const [currState, setCurrState] = useState('Sign up');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [bio, setBio] = useState('');
  const [isDataSubmitted, setIsDataSubmitted] = useState(false);
  const [otp, setOtp] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const navigate = useNavigate();
  const { login, signup, loginWithGoogle } = useAuthStore();
  const googleClientId = normalizeEnvValue(import.meta.env.VITE_GOOGLE_CLIENT_ID);

  const submitLabel = currState === 'Sign up'
    ? (!isDataSubmitted ? 'Continue' : isDataSubmitted === 'otp' ? 'Verify & Create Account' : 'Create account')
    : 'Log in';

  const onSubmitHandler = async (event) => {
    event.preventDefault();

    if (currState === 'Sign up') {
      if (!isDataSubmitted) {
        if (!fullName || !username || !email || !password) {
          alert('Please fill in all required fields');
          return;
        }
        if (!/^[a-z0-9_]{3,}$/i.test(username)) {
          alert('Username must be at least 3 characters (letters, numbers, underscore)');
          return;
        }
        if (password.length < 8) {
          alert('Password must be at least 8 characters');
          return;
        }
        setIsDataSubmitted('bio');
        return;
      }

      if (isDataSubmitted === 'bio') {
        if (!bio.trim()) {
          alert('Please provide a bio');
          return;
        }
        setSendingOtp(true);
        try {
          const { data } = await api.post('/auth/send-signup-otp', { email, fullName, username, password, bio });
          if (data.success) {
            toast.success('OTP sent to your email');
            setIsDataSubmitted('otp');
          }
        } catch (error) {
          toast.error(getApiErrorMessage(error, 'Failed to send OTP'));
        }
        setSendingOtp(false);
        return;
      }

      if (isDataSubmitted === 'otp') {
        if (!otp.trim() || otp.length < 6) {
          alert('Please enter a valid OTP');
          return;
        }
        setVerifyingOtp(true);
        try {
          const { data } = await api.post('/auth/verify-signup-otp', { email, otp });
          if (data.success) {
            window.location.reload();
          }
        } catch (error) {
          toast.error(getApiErrorMessage(error, 'Invalid or expired OTP'));
        }
        setVerifyingOtp(false);
        return;
      }
    } else if (!email || !password) {
      alert('Please fill in all fields');
      return;
    }

    try {
      if (currState === 'Sign up') {
        await signup({ fullName, username, email, password, bio });
      } else {
        await login({ email, password });
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Authentication failed'));
    }
  };

  const handleGoogleCredential = async (credential) => {
    await loginWithGoogle(credential);
  };

  return (
    <div className='min-h-screen px-4 py-6 md:px-6 lg:px-10 3xl:px-16 4xl:px-24'>
      <div className='mx-auto flex w-full max-w-6xl justify-end pb-4 3xl:max-w-7xl 4xl:max-w-[1600px]'>
        <ThemeToggle />
      </div>

      <div className='mx-auto grid w-full max-w-6xl gap-4 lg:grid-cols-[1.15fr_0.85fr] 3xl:max-w-7xl 3xl:gap-6 4xl:max-w-[1600px] 4xl:gap-8'>
        <section className='hero-gradient surface-panel rounded-[28px] p-6 sm:p-8 lg:p-10 3xl:p-12 3xl:rounded-[32px] 4xl:p-16 4xl:rounded-[36px]'>
          <div className='flex h-full flex-col justify-between gap-10'>
            <div className='flex items-center gap-4'>
              <div className='rounded-[22px] bg-[rgb(var(--surface-strong)/0.38)] p-3'>
                <img src={assets.logo_icon} alt='Chat app logo' className='h-10 w-10 sm:h-12 sm:w-12' />
              </div>
              <div>
                <p className='heading-font text-2xl font-semibold tracking-tight text-[rgb(var(--text-primary))] sm:text-3xl'>
                  MitraX
                </p>
                <p className='text-sm text-[rgb(var(--text-secondary))]'>
                  Calm, realtime conversations across every screen.
                </p>
              </div>
            </div>

            <div className='max-w-xl space-y-5 3xl:max-w-2xl 3xl:space-y-6 4xl:max-w-3xl 4xl:space-y-8'>
              <span className='inline-flex rounded-full border border-white/10 bg-white/8 px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-[rgb(var(--brand-accent))]'>
                Ultra Minimal SaaS
              </span>
              <div className='space-y-4'>
                <h1 className='heading-font text-4xl font-semibold tracking-tight text-[rgb(var(--text-primary))] sm:text-5xl 3xl:text-6xl 4xl:text-7xl'>
                  Messaging that feels clean, focused, and premium.
                </h1>
                <p className='max-w-lg text-base leading-7 text-[rgb(var(--text-secondary))] sm:text-lg'>
                  Unified chat, quiet surfaces, clear hierarchy, and fast interactions that stay readable in both dark and light mode.
                </p>
              </div>
            </div>

            <div className='grid gap-3 sm:grid-cols-3 3xl:gap-4 4xl:gap-5'>
              <div className='surface-muted rounded-[20px] p-4 3xl:p-5 4xl:p-6'>
                <p className='text-xs uppercase tracking-[0.18em] text-[rgb(var(--text-muted))]'>Realtime</p>
                <p className='mt-2 heading-font text-lg font-semibold text-[rgb(var(--text-primary))] 3xl:text-xl 4xl:text-2xl'>Fast sync</p>
              </div>
              <div className='surface-muted rounded-[20px] p-4 3xl:p-5 4xl:p-6'>
                <p className='text-xs uppercase tracking-[0.18em] text-[rgb(var(--text-muted))]'>Cross-platform</p>
                <p className='mt-2 heading-font text-lg font-semibold text-[rgb(var(--text-primary))] 3xl:text-xl 4xl:text-2xl'>One feel</p>
              </div>
              <div className='surface-muted rounded-[20px] p-4 3xl:p-5 4xl:p-6'>
                <p className='text-xs uppercase tracking-[0.18em] text-[rgb(var(--text-muted))]'>Readable</p>
                <p className='mt-2 heading-font text-lg font-semibold text-[rgb(var(--text-primary))] 3xl:text-xl 4xl:text-2xl'>Quiet UI</p>
              </div>
            </div>
          </div>
        </section>

        <section className='surface-panel-strong fade-up rounded-[28px] p-6 sm:p-8 3xl:p-10 3xl:rounded-[32px] 4xl:p-12 4xl:rounded-[36px]'>
          <div className='mb-8 flex items-start justify-between gap-4'>
            <div className='space-y-2'>
              <p className='text-sm uppercase tracking-[0.18em] text-[rgb(var(--text-muted))]'>
                {currState === 'Sign up' ? 'Create account' : 'Welcome back'}
              </p>
              <h2 className='heading-font text-3xl font-semibold tracking-tight text-[rgb(var(--text-primary))]'>
                {currState}
              </h2>
              <p className='max-w-sm text-sm leading-6 text-[rgb(var(--text-secondary))]'>
                {currState === 'Sign up'
                  ? 'Set up your profile in a couple of calm, simple steps.'
                  : 'Access your conversations with a secure, distraction-free login.'}
              </p>
            </div>
            {isDataSubmitted && (
              <button
                type='button'
                onClick={() => {
                  if (isDataSubmitted === 'otp') {
                    setIsDataSubmitted('bio');
                    setOtp('');
                  } else {
                    setIsDataSubmitted(false);
                  }
                }}
                className='ui-button-secondary !min-h-10 !rounded-full !px-4 !text-sm'
              >
                Back
              </button>
            )}
          </div>

          <form onSubmit={onSubmitHandler} className='flex flex-col gap-4'>
            <div className='rounded-[18px] border border-[rgb(var(--border-subtle)/0.12)] bg-[rgb(var(--surface-2)/0.35)] p-3'>
              <GoogleSignInButton
                clientId={googleClientId}
                onCredential={handleGoogleCredential}
              />
            </div>

            <div className='flex items-center gap-3 py-1'>
              <div className='h-px flex-1 bg-[rgb(var(--border-subtle)/0.12)]' />
              <span className='text-xs uppercase tracking-[0.18em] text-[rgb(var(--text-muted))]'>
                Or continue with email
              </span>
              <div className='h-px flex-1 bg-[rgb(var(--border-subtle)/0.12)]' />
            </div>

            {currState === 'Sign up' && !isDataSubmitted && (
              <>
                <input
                  onChange={(e) => setFullName(e.target.value)}
                  value={fullName}
                  type='text'
                  className='ui-input'
                  placeholder='Full name'
                  required
                />
                <div className='relative'>
                  <span className='absolute left-4 top-1/2 -translate-y-1/2 text-sm text-[rgb(var(--text-muted))]'>@</span>
                  <input
                    onChange={(e) => setUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                    value={username}
                    type='text'
                    className='ui-input !pl-8'
                    placeholder='username'
                    required
                  />
                </div>
              </>
            )}

            {!isDataSubmitted && (
              <>
                <input
                  onChange={(e) => setEmail(e.target.value)}
                  value={email}
                  type='email'
                  placeholder='Email address'
                  required
                  className='ui-input'
                />

                <input
                  onChange={(e) => setPassword(e.target.value)}
                  value={password}
                  type='password'
                  placeholder='Password'
                  required
                  className='ui-input'
                />
              </>
            )}

            {currState === 'Sign up' && isDataSubmitted === 'bio' && (
              <textarea
                onChange={(e) => setBio(e.target.value)}
                value={bio}
                rows={4}
                className='ui-textarea'
                placeholder='Tell people a little about yourself...'
                required
              />
            )}

            {currState === 'Sign up' && isDataSubmitted === 'otp' && (
              <>
                <p className='text-xs text-[rgb(var(--text-muted))]'>
                  Enter the 6-digit code sent to <strong className='text-[rgb(var(--text-primary))]'>{email}</strong>
                </p>
                <input
                  onChange={(e) => setOtp(e.target.value)}
                  value={otp}
                  type='text'
                  maxLength={6}
                  className='ui-input text-center text-2xl tracking-[0.3em]'
                  placeholder='000000'
                  autoFocus
                  required
                />
                <button
                  type='button'
                  onClick={() => {
                    setSendingOtp(true);
                    api.post('/auth/send-signup-otp', { email, fullName, username, password, bio })
                      .then(() => toast.success('OTP resent'))
                      .catch(() => toast.error('Failed to resend OTP'))
                      .finally(() => setSendingOtp(false));
                  }}
                  disabled={sendingOtp}
                  className='text-xs text-[rgb(var(--brand-primary))] hover:underline disabled:opacity-40 self-start'
                >
                  {sendingOtp ? 'Sending...' : 'Resend OTP'}
                </button>
              </>
            )}

            <button
              type='submit'
              disabled={sendingOtp || verifyingOtp}
              className='ui-button-primary mt-2 w-full disabled:opacity-50'
            >
              {sendingOtp ? 'Sending OTP...' : verifyingOtp ? 'Verifying...' : submitLabel}
            </button>

            <div className='flex items-center gap-3 rounded-[18px] border border-[rgb(var(--border-subtle)/0.12)] bg-[rgb(var(--surface-2)/0.4)] px-4 py-3 text-sm text-[rgb(var(--text-secondary))]'>
              <input
                type='checkbox'
                className='h-4 w-4 accent-[rgb(var(--brand-primary))]'
                defaultChecked
              />
              <p>Agree to the terms of use and privacy policy.</p>
            </div>

            <div className='flex flex-col gap-2 pt-2 text-sm text-[rgb(var(--text-secondary))]'>
              {currState === 'Sign up' ? (
                <p>
                  Already have an account?{' '}
                  <span
                    onClick={() => { setCurrState('Login'); setIsDataSubmitted(false); setOtp(''); }}
                    className='cursor-pointer font-semibold text-[rgb(var(--brand-primary))]'
                  >
                    Log in
                  </span>
                </p>
              ) : (
                <div className='flex flex-col gap-2'>
                  <p>
                    Need an account?{' '}
                    <span
                      onClick={() => { setCurrState('Sign up'); setIsDataSubmitted(false); setOtp(''); }}
                      className='cursor-pointer font-semibold text-[rgb(var(--brand-primary))]'
                    >
                      Create one
                    </span>
                  </p>
                  <p>
                    <span
                      onClick={() => navigate('/forgot-password')}
                      className='cursor-pointer text-sm text-[rgb(var(--text-muted))] hover:text-[rgb(var(--brand-primary))]'
                    >
                      Forgot password?
                    </span>
                  </p>
                </div>
              )}
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};

export default LoginPage;
