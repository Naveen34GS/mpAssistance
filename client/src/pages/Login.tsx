import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Mail } from 'lucide-react';

type AuthView = 'login' | 'signup' | 'forgotPassword' | 'resetPassword';

export default function Login() {
  const [view, setView] = useState<AuthView>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryCodeSent, setRecoveryCodeSent] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState('');
  const [recoveryCooldown, setRecoveryCooldown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'reset') {
      setView('resetPassword');
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setView('resetPassword');
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (recoveryCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setRecoveryCooldown((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [recoveryCooldown > 0]);

  const handleAuth = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);

    try {
      if (view === 'forgotPassword') {
        if (!recoveryCodeSent) {
          const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/login?mode=reset`,
          });
          if (error) throw error;
          setRecoveryCodeSent(true);
          setRecoveryCooldown(60);
          toast.success('Password reset code sent. Check your email.');
        } else {
          const { error } = await supabase.auth.verifyOtp({
            email,
            token: recoveryCode,
            type: 'recovery',
          });
          if (error) throw error;
          setRecoveryCode('');
          setView('resetPassword');
        }
        return;
      }

      if (view === 'resetPassword') {
        if (password !== confirmPassword) {
          toast.error('Passwords do not match');
          return;
        }
        if (password.length < 6) {
          toast.error('Password must be at least 6 characters');
          return;
        }
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        toast.success('Password updated successfully');
        setPassword('');
        setConfirmPassword('');
        setView('login');
        navigate('/');
        return;
      }

      if (view === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success('Welcome back!');
        navigate('/');
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        toast.success('Account created! Please check your email.');
      }
    } catch (error: any) {
      toast.error(error.status === 429
        ? 'Email rate limit reached. Please wait a few minutes before trying again.'
        : error.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const title =
    view === 'login' ? 'Sign in to your account'
      : view === 'signup' ? 'Create a new account'
        : view === 'forgotPassword' ? 'Reset your password'
          : 'Choose a new password';

  return (
    <div className="auth-page min-h-screen overflow-hidden relative bg-gray-50 dark:bg-gray-950 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="auth-orb auth-orb-one" />
      <div className="auth-orb auth-orb-two" />

      <div className="auth-enter relative sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="auth-logo w-24 h-24 flex items-center justify-center shadow-xl shadow-orange-500/20 rounded-2xl bg-white p-2">
            <img src="/icon-512.png" alt="Logo" className="w-full h-full rounded-xl" />
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900 dark:text-white">
          {title}
        </h2>
        {view === 'forgotPassword' && (
          <p className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
            Enter your email and we will send you a secure reset link.
          </p>
        )}
      </div>

      <div className="auth-enter auth-enter-delay relative mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl py-8 px-4 shadow-xl shadow-gray-200/60 dark:shadow-black/50 sm:rounded-2xl sm:px-10 border border-gray-100 dark:border-gray-800">
          <form className="space-y-5" onSubmit={handleAuth}>
            {view !== 'resetPassword' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Email address
                </label>
                <div className="mt-1 relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="auth-input appearance-none block w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-700 rounded-xl shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 bg-white dark:bg-gray-800 dark:text-white"
                    placeholder="you@example.com"
                  />
                </div>
              </div>
            )}

            {view === 'forgotPassword' && recoveryCodeSent && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Verification code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  autoFocus
                  value={recoveryCode}
                  onChange={(event) => setRecoveryCode(event.target.value.replace(/\D/g, ''))}
                  className="auth-input mt-1 block w-full px-3 py-2.5 text-center tracking-[0.4em] text-xl border border-gray-300 dark:border-gray-700 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 bg-white dark:bg-gray-800 dark:text-white"
                  placeholder="------"
                />
                <button
                  type="button"
                  disabled={loading || recoveryCooldown > 0}
                  onClick={async () => {
                    setLoading(true);
                    const { error } = await supabase.auth.resetPasswordForEmail(email, {
                      redirectTo: `${window.location.origin}/login?mode=reset`,
                    });
                    setLoading(false);
                    if (error) {
                      toast.error(error.status === 429
                        ? 'Email rate limit reached. Please wait a few minutes before trying again.'
                        : error.message);
                    } else {
                      setRecoveryCooldown(60);
                      toast.success('A new verification code was sent');
                    }
                  }}
                  className="mt-3 text-sm font-medium text-orange-600 hover:text-orange-500 disabled:opacity-50"
                >
                  {recoveryCooldown > 0 ? `Resend code in ${recoveryCooldown}s` : 'Resend code'}
                </button>
              </div>
            )}

            {view !== 'forgotPassword' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  {view === 'resetPassword' ? 'New password' : 'Password'}
                </label>
                <div className="mt-1 relative">
                  <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={view === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="auth-input appearance-none block w-full pl-10 pr-11 py-2.5 border border-gray-300 dark:border-gray-700 rounded-xl shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 bg-white dark:bg-gray-800 dark:text-white"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
            )}

            {view === 'resetPassword' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Confirm new password
                </label>
                <div className="mt-1 relative">
                  <CheckCircle2 className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    className="auth-input appearance-none block w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-700 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 bg-white dark:bg-gray-800 dark:text-white"
                    placeholder="••••••••"
                  />
                </div>
              </div>
            )}

            {view === 'login' && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setRecoveryCodeSent(false);
                    setRecoveryCode('');
                    setView('forgotPassword');
                  }}
                  className="text-sm font-medium text-orange-600 hover:text-orange-500"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="auth-primary w-full flex justify-center items-center gap-2 py-2.5 px-4 rounded-xl shadow-lg shadow-orange-500/20 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50 transition-all"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                view === 'login' ? 'Sign in'
                  : view === 'signup' ? 'Create account'
                    : view === 'forgotPassword'
                      ? recoveryCodeSent ? 'Verify code' : 'Send reset code'
                      : 'Update password'
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            {view === 'forgotPassword' || view === 'resetPassword' ? (
              <button
                type="button"
                onClick={() => {
                  setView('login');
                  setPassword('');
                  setConfirmPassword('');
                  setRecoveryCodeSent(false);
                  setRecoveryCode('');
                }}
                className="inline-flex items-center gap-1.5 text-sm text-orange-600 hover:text-orange-500 font-medium"
              >
                <ArrowLeft className="w-4 h-4" /> Back to sign in
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setView(view === 'login' ? 'signup' : 'login')}
                className="text-sm text-orange-600 hover:text-orange-500 font-medium"
              >
                {view === 'login' ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
