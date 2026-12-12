'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  apiClient,
  AUTH_TOKEN_STORAGE_KEY,
  AUTH_USER_STORAGE_KEY,
} from '@/lib/api-client';
import { ROUTES } from '@/constants/routes';
import { QUERY_KEYS } from '@/lib/query-keys';
import { useI18n } from '@/lib/i18n-context';
import { useAuth } from '@/lib/auth-context';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Lock, User, Eye, EyeOff, AlertCircle, Globe, Mail, CheckCircle2 } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { lang, setLang, t } = useI18n();
  const { user, isLoading: isAuthChecking } = useAuth();

  useEffect(() => {
    if (!isAuthChecking && user) {
      router.replace(ROUTES.DASHBOARD);
    }
  }, [user, isAuthChecking, router]);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Forgot password modal state
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetResult, setResetResult] = useState<{
    message: string;
    previewBody?: string;
  } | null>(null);

  const loginMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/auth/login', {
        username: username.trim(),
        password: password.trim(),
      });
      return res.data;
    },
    onSuccess: (data) => {
      if (typeof window !== 'undefined') {
        if (data?.accessToken) {
          window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, data.accessToken);
        }
        if (data?.user) {
          window.localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(data.user));
        }
      }
      if (data?.user) {
        queryClient.setQueryData(QUERY_KEYS.AUTH_ME, data.user);
      }
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUTH_ME });
      router.replace(ROUTES.DASHBOARD);
    },
    onError: (err: any) => {
      if (!err.response) {
        setErrorMsg(
          lang === 'PL'
            ? 'Nie można połączyć się z serwerem API (http://localhost:3001). Upewnij się, że serwer i PostgreSQL są uruchomione.'
            : 'Cannot reach the Attendance API server (http://localhost:3001). Please make sure the backend and PostgreSQL are running.'
        );
        return;
      }
      setErrorMsg(t('Invalid username or password'));
    },
  });

  const forgotPasswordMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/auth/forgot-password', {
        email: resetEmail.trim(),
      });
      return res.data;
    },
    onSuccess: (data) => {
      setResetResult({
        message:
          lang === 'PL'
            ? 'Instrukcje resetowania hasła zostały wysłane na podany adres e-mail.'
            : data.message || 'Password reset instructions have been sent to your email.',
        previewBody: data.emailResult?.previewBody,
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!username.trim() || !password.trim()) {
      setErrorMsg(t('Please enter both username and password.'));
      return;
    }
    loginMutation.mutate();
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-slate-200/70 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
        {/* Top Vistula Teal & Navy Accent Bar */}
        <div className="h-2 w-full bg-gradient-to-r from-[#0e4d64] via-[#1c88a8] to-[#0e4d64]" />

        <div className="p-8 sm:p-10">
          {/* Minimal Official Vistula University Header */}
          <div className="flex flex-col items-center text-center mb-8">
            <img
              src="/vistula-logo.png"
              alt="Vistula University"
              className="h-28 w-28 object-contain mb-3 select-none"
              draggable={false}
            />
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t('Vistula University in Warsaw')}
            </h1>
            <p className="text-xs font-medium text-muted-foreground mt-0.5">
              {t('RFID Attendance System')}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <div className="p-3 text-sm text-destructive bg-destructive/10 border border-destructive/25 rounded-lg flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="username">{t('Username or Email')}</Label>
              <div className="relative">
                <User className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  id="username"
                  type="text"
                  placeholder="admin@university.edu"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  disabled={loginMutation.isPending}
                  className="pl-10 h-11"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">{t('Password')}</Label>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(username);
                    setResetResult(null);
                    setIsForgotOpen(true);
                  }}
                  className="text-xs font-medium text-[#0e4d64] hover:underline dark:text-cyan-400"
                >
                  {t('Forgot password?')}
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  disabled={loginMutation.isPending}
                  className="pl-10 pr-10 h-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              className="w-full h-11 mt-2 bg-[#0e4d64] hover:bg-[#09384a] text-white font-semibold"
              type="submit"
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending ? t('Signing in...') : t('Sign in')}
            </Button>
          </form>

          {/* Bottom Language Switcher (PL <-> EN) */}
          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-[#0e4d64]" />
              {lang === 'PL' ? 'Język: Polski (PL)' : 'Language: English (EN)'}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs font-semibold"
              onClick={() => setLang(lang === 'PL' ? 'EN' : 'PL')}
            >
              {lang === 'PL' ? 'Switch to English (EN)' : 'Przełącz na Polski (PL)'}
            </Button>
          </div>
        </div>
      </div>

      {/* Forgot Password Dialog */}
      <Dialog.Root open={isForgotOpen} onOpenChange={setIsForgotOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" />
          <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-md translate-x-[-50%] translate-y-[-50%] bg-background p-6 shadow-xl rounded-xl border">
            <Dialog.Title className="text-lg font-bold flex items-center gap-2">
              <Mail className="w-5 h-5 text-[#0e4d64]" />
              {t('Reset Password')}
            </Dialog.Title>
            <Dialog.Description className="text-sm text-muted-foreground mt-1 mb-4">
              {t('Enter your email or username and we will send a temporary password to your email address.')}
            </Dialog.Description>

            {resetResult ? (
              <div className="space-y-4">
                <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  <span>{resetResult.message}</span>
                </div>
                {resetResult.previewBody && (
                  <div className="p-3 rounded-lg bg-muted font-mono text-xs whitespace-pre-wrap border">
                    {resetResult.previewBody}
                  </div>
                )}
                <div className="flex justify-end">
                  <Button onClick={() => setIsForgotOpen(false)}>OK</Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <Label>{t('Username or Email')}</Label>
                  <Input
                    placeholder="hr@university.edu"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsForgotOpen(false)}>
                    {t('Cancel')}
                  </Button>
                  <Button
                    className="bg-[#0e4d64] hover:bg-[#09384a] text-white"
                    disabled={!resetEmail.trim() || forgotPasswordMutation.isPending}
                    onClick={() => forgotPasswordMutation.mutate()}
                  >
                    {forgotPasswordMutation.isPending ? t('Sending...') : t('Send Reset Email')}
                  </Button>
                </div>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
