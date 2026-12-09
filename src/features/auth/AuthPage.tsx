import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, BookOpen, Lock, Mail, Sparkles, User as UserIcon, Zap } from 'lucide-react';
import { SYSTEM_CONFIG } from '@/config/system';
import { useAuth } from '@/hooks/useAuth';
import { AmbientVideoBackdrop } from '@/components/system/AmbientVideoBackdrop';
import { Button } from '@/components/ui/Button';

type AuthView = 'signin' | 'signup' | 'forgot' | 'reset';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialView: AuthView = searchParams.get('reset') === 'true' ? 'reset' : 'signin';
  const [view, setView] = useState<AuthView>(initialView);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const { isConfigured, signIn, signUp, requestPasswordReset, updatePassword, enterDemoMode } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);

    try {
      if (view === 'signin') {
        const { error } = await signIn(email, password);
        if (error) setFeedback({ type: 'error', text: error });
      } else if (view === 'signup') {
        const { error } = await signUp(email, password, displayName || 'Operator');
        if (error) {
          setFeedback({ type: 'error', text: error });
        } else {
          setFeedback({
            type: 'success',
            text: 'Account created. If email confirmation is enabled in Supabase, please check your inbox.',
          });
        }
      } else if (view === 'forgot') {
        const { error } = await requestPasswordReset(email);
        if (error) {
          setFeedback({ type: 'error', text: error });
        } else {
          setFeedback({ type: 'success', text: 'Password reset link sent to your email.' });
        }
      } else if (view === 'reset') {
        const { error } = await updatePassword(password);
        if (error) {
          setFeedback({ type: 'error', text: error });
        } else {
          setFeedback({ type: 'success', text: 'Password updated. You may now sign in.' });
          setView('signin');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 lg:p-8 system-grid-bg">
      <AmbientVideoBackdrop assetKey="authPortal" opacityClass="opacity-30" />

      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: System Welcome & Explanation */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-[#9B72FF]/35 bg-[#141426]/80 px-3.5 py-1.5">
            <img src="/assets/images/system-icon.svg" alt="" className="h-5 w-5" />
            <span className="font-badge text-[10px] tracking-[0.22em] text-[#35D9F5] uppercase">
              {SYSTEM_CONFIG.shortTag}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl tracking-tight text-[#F5F3FF] leading-tight">
            ENTER YOUR PERSONAL <span className="text-[#9B72FF]">{SYSTEM_CONFIG.name}</span>
          </h1>

          <p className="text-base text-[#A5A0B8] max-w-xl leading-relaxed">
            A cinematic, AI-powered command center that transforms everyday productivity and exam preparation into structured missions, measurable progression, and intelligent scheduling.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="system-panel rounded-2xl p-4">
              <div className="flex items-center gap-2 text-[#9B72FF] font-display text-xs uppercase tracking-wider">
                <Zap className="h-4 w-4" />
                <span>Upgrade Mode</span>
              </div>
              <p className="text-xs text-[#A5A0B8] mt-2 leading-relaxed">
                Manage quests, long-term goals, timezone-aware reminders, and your private Memory Vault.
              </p>
            </div>
            <div className="system-panel rounded-2xl p-4">
              <div className="flex items-center gap-2 text-[#35D9F5] font-display text-xs uppercase tracking-wider">
                <BookOpen className="h-4 w-4" />
                <span>Exam Mode</span>
              </div>
              <p className="text-xs text-[#A5A0B8] mt-2 leading-relaxed">
                Convert exam timelines and syllabi into balanced daily study missions with adaptive rescheduling.
              </p>
            </div>
          </div>
        </div>

        {/* Right: Authentication Panel */}
        <div className="lg:col-span-5 system-panel-elevated rounded-2xl p-6 sm:p-7 space-y-5">
          {!isConfigured && (
            <div className="rounded-xl border border-[#FBBF24]/40 bg-[#FBBF24]/10 p-3.5 text-xs text-[#FBBF24] space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Supabase Not Configured</span>
              </div>
              <p className="text-[#F5F3FF]/80 leading-relaxed">
                Add <code className="text-[#35D9F5]">VITE_SUPABASE_URL</code> and{' '}
                <code className="text-[#35D9F5]">VITE_SUPABASE_ANON_KEY</code> to{' '}
                <code className="text-[#35D9F5]">.env.local</code> for live authentication and PostgreSQL persistence.
              </p>
            </div>
          )}

          <div>
            <h2 className="font-display text-lg text-[#F5F3FF] tracking-wide">
              {view === 'signin' && 'SYSTEM ACCESS'}
              {view === 'signup' && 'INITIALIZE OPERATOR'}
              {view === 'forgot' && 'RECOVER ACCESS'}
              {view === 'reset' && 'SET NEW PASSWORD'}
            </h2>
            <p className="text-xs text-[#A5A0B8] mt-1">
              {view === 'signin' && 'Sign in with your Supabase credentials.'}
              {view === 'signup' && 'Create a secure personal account.'}
              {view === 'forgot' && 'Receive a password recovery link via email.'}
              {view === 'reset' && 'Enter your new password below.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {view === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-data text-[#A5A0B8] mb-1.5">
                  Display Name
                </label>
                <div className="relative">
                  <UserIcon className="h-4 w-4 text-[#716B86] absolute left-3 top-3" />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Operator Name"
                    className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914]/90 pl-9 pr-3 text-sm text-[#F5F3FF] focus:border-[#35D9F5] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {view !== 'reset' && (
              <div>
                <label htmlFor="auth-email" className="block text-xs font-data text-[#A5A0B8] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-[#716B86] absolute left-3 top-3" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="operator@domain.com"
                    className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914]/90 pl-9 pr-3 text-sm text-[#F5F3FF] focus:border-[#35D9F5] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {view !== 'forgot' && (
              <div>
                <label htmlFor="auth-password" className="block text-xs font-data text-[#A5A0B8] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-[#716B86] absolute left-3 top-3" />
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914]/90 pl-9 pr-3 text-sm text-[#F5F3FF] focus:border-[#35D9F5] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {feedback && (
              <div
                role="alert"
                className={`rounded-xl p-3 text-xs border ${
                  feedback.type === 'error'
                    ? 'border-[#F87171]/40 bg-[#F87171]/10 text-[#F87171]'
                    : 'border-[#34D399]/40 bg-[#34D399]/10 text-[#34D399]'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <Button type="submit" className="w-full" loading={submitting} disabled={!isConfigured}>
              {view === 'signin' && 'Connect to System'}
              {view === 'signup' && 'Create Account'}
              {view === 'forgot' && 'Send Reset Link'}
              {view === 'reset' && 'Update Password'}
            </Button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A5A0B8] pt-1">
            {view === 'signin' ? (
              <>
                <button type="button" onClick={() => setView('signup')} className="hover:text-[#35D9F5] cursor-pointer">
                  Create account
                </button>
                <button type="button" onClick={() => setView('forgot')} className="hover:text-[#35D9F5] cursor-pointer">
                  Forgot password?
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setView('signin')} className="hover:text-[#35D9F5] cursor-pointer">
                Back to sign in
              </button>
            )}
          </div>

          <div className="border-t border-[#9B72FF]/15 pt-4">
            <Button type="button" variant="outline" className="w-full" onClick={enterDemoMode}>
              <Sparkles className="h-4 w-4 text-[#35D9F5]" />
              <span>Explore in Local Demo Mode</span>
            </Button>
            <p className="text-[11px] text-[#716B86] text-center mt-2">
              Demo Mode uses local browser storage only; real AI &amp; push notifications require backend keys.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
