'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { UsosCard } from '@/components/ui/usos-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { TableRowsSkeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import { useI18n } from '@/lib/i18n-context';
import { useAuth } from '@/lib/auth-context';
import { format } from 'date-fns';
import {
  UserPlus,
  KeyRound,
  Mail,
  Trash2,
  Ban,
  CheckCircle2,
  Shield,
} from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';

interface SystemUser {
  id: string;
  username: string;
  email: string;
  role: 'ADMIN' | 'HR' | 'SUPERVISOR' | 'EMPLOYEE';
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  employee?: {
    id: string;
    firstName: string;
    lastName: string;
    employeeNumber: string;
  } | null;
}

export default function UsersManagementPage() {
  const { t } = useI18n();
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [roleFilter, setRoleFilter] = useState<string>('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newUser, setNewUser] = useState({
    username: '',
    email: '',
    role: 'HR' as 'HR' | 'ADMIN' | 'SUPERVISOR',
    password: '',
    sendEmail: true,
  });

  // Reset Password Modal state
  const [resetTarget, setResetTarget] = useState<SystemUser | null>(null);
  const [customResetPassword, setCustomResetPassword] = useState('');
  const [sendResetEmail, setSendResetEmail] = useState(true);

  // Dispatched Credentials / Email Preview Modal
  const [credentialNotice, setCredentialNotice] = useState<{
    title: string;
    username: string;
    email: string;
    temporaryPassword: string;
    emailSent: boolean;
    previewBody?: string;
  } | null>(null);

  const { data: users, isLoading } = useQuery({
    queryKey: ['users', 'list'],
    queryFn: async () => {
      const res = await apiClient.get<SystemUser[]>('/users');
      return res.data;
    },
  });

  const createUserMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/users', {
        username: newUser.username.trim(),
        email: newUser.email.trim(),
        role: newUser.role,
        password: newUser.password.trim() || undefined,
        sendEmail: newUser.sendEmail,
      });
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['users', 'list'] });
      setIsCreateOpen(false);
      setNewUser({
        username: '',
        email: '',
        role: 'HR',
        password: '',
        sendEmail: true,
      });
      setCredentialNotice({
        title: t('Account Created Successfully'),
        username: data.user.username,
        email: data.user.email,
        temporaryPassword: data.temporaryPassword,
        emailSent: Boolean(data.emailResult?.sent),
        previewBody: data.emailResult?.previewBody,
      });
    },
    onError: (err: any) => {
      toast({
        title: t('Error'),
        description: err.response?.data?.message || t('Failed to create user account.'),
        variant: 'destructive',
      });
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await apiClient.patch(`/users/${id}/status`, { isActive });
      return res.data;
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['users', 'list'] });
      toast({
        title: updated.isActive ? t('Account Enabled') : t('Account Disabled'),
        description: `${updated.email} (${updated.role}) is now ${updated.isActive ? 'active' : 'disabled'}.`,
      });
    },
    onError: (err: any) => {
      toast({
        title: t('Error'),
        description: err.response?.data?.message || t('Failed to update account status.'),
        variant: 'destructive',
      });
    },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: async () => {
      if (!resetTarget) return;
      const res = await apiClient.post(`/users/${resetTarget.id}/reset-password`, {
        newPassword: customResetPassword.trim() || undefined,
        sendEmail: sendResetEmail,
      });
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['users', 'list'] });
      setResetTarget(null);
      setCustomResetPassword('');
      setCredentialNotice({
        title: t('Password Reset & Dispatched'),
        username: data.username,
        email: data.email,
        temporaryPassword: data.temporaryPassword,
        emailSent: Boolean(data.emailResult?.sent),
        previewBody: data.emailResult?.previewBody,
      });
    },
    onError: (err: any) => {
      toast({
        title: t('Error'),
        description: err.response?.data?.message || t('Failed to reset password.'),
        variant: 'destructive',
      });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/users/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users', 'list'] });
      toast({
        title: t('Account Removed'),
        description: t('The user account has been permanently deleted.'),
      });
    },
    onError: (err: any) => {
      toast({
        title: t('Error'),
        description: err.response?.data?.message || t('Failed to delete user account.'),
        variant: 'destructive',
      });
    },
  });

  const filteredUsers = (users || []).filter((u) =>
    roleFilter ? u.role === roleFilter : true
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-end gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">
            {t('User & HR Accounts')}
          </h2>
          <p className="text-muted-foreground mt-1">
            {t('Add multiple HR or Admin accounts, disable old accounts, remove users, and reset passwords via email.')}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="">{t('All Roles')}</option>
            <option value="HR">HR</option>
            <option value="ADMIN">ADMIN</option>
            <option value="SUPERVISOR">SUPERVISOR</option>
            <option value="EMPLOYEE">EMPLOYEE</option>
          </select>

          <Button onClick={() => setIsCreateOpen(true)}>
            <UserPlus className="w-4 h-4 mr-2" />
            {t('Add HR / User Account')}
          </Button>
        </div>
      </div>

      <UsosCard title={t('System Accounts Directory')} headerColor="blue">
        <div className="p-4 overflow-x-auto">
          {isLoading ? (
            <TableRowsSkeleton rows={6} columns={6} />
          ) : filteredUsers.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              {t('No user accounts found.')}
            </div>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 border-b">
                <tr>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">{t('USERNAME')}</th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">{t('EMAIL')}</th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">{t('ROLE')}</th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">{t('STATUS')}</th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">{t('LAST LOGIN')}</th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground text-right">{t('ACTIONS')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id} className="border-b hover:bg-muted/30">
                      <td className="px-4 py-3 font-medium text-university-blue">
                        <div className="flex items-center gap-2">
                          <Shield className="w-4 h-4 text-muted-foreground" />
                          <span>{u.username}</span>
                          {isSelf && (
                            <Badge variant="outline" className="text-[10px]">
                              {t('You')}
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{u.email}</td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            u.role === 'ADMIN'
                              ? 'default'
                              : u.role === 'HR'
                              ? 'secondary'
                              : 'outline'
                          }
                        >
                          {u.role}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={u.isActive ? 'default' : 'destructive'}>
                          {u.isActive ? t('Active') : t('Disabled')}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {u.lastLoginAt
                          ? format(new Date(u.lastLoginAt), 'yyyy-MM-dd HH:mm')
                          : t('Never')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs"
                            onClick={() => {
                              setResetTarget(u);
                              setCustomResetPassword('');
                              setSendResetEmail(true);
                            }}
                          >
                            <KeyRound className="w-3.5 h-3.5 mr-1" />
                            {t('Reset Password & Email')}
                          </Button>

                          {!isSelf && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 text-xs"
                                disabled={toggleStatusMutation.isPending}
                                onClick={() =>
                                  toggleStatusMutation.mutate({
                                    id: u.id,
                                    isActive: !u.isActive,
                                  })
                                }
                              >
                                {u.isActive ? (
                                  <>
                                    <Ban className="w-3.5 h-3.5 mr-1 text-amber-600" />
                                    {t('Disable')}
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                                    {t('Enable')}
                                  </>
                                )}
                              </Button>

                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:bg-destructive/10"
                                disabled={deleteUserMutation.isPending}
                                onClick={() => deleteUserMutation.mutate(u.id)}
                                title={t('Remove Account')}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </UsosCard>

      {/* Create HR / Admin User Modal */}
      <Dialog.Root open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" />
          <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-md translate-x-[-50%] translate-y-[-50%] bg-background p-6 shadow-xl rounded-xl border">
            <Dialog.Title className="text-xl font-bold mb-1">
              {t('Add New HR / System Account')}
            </Dialog.Title>
            <Dialog.Description className="text-sm text-muted-foreground mb-4">
              {t('Create an additional HR, Administrator, or Supervisor login and optionally send credentials to their email.')}
            </Dialog.Description>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">{t('Role')}</label>
                <select
                  value={newUser.role}
                  onChange={(e) =>
                    setNewUser({ ...newUser, role: e.target.value as any })
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
                >
                  <option value="HR">HR (Attendance &amp; Manual Entry)</option>
                  <option value="ADMIN">ADMIN (Full University Control)</option>
                  <option value="SUPERVISOR">SUPERVISOR</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-medium">{t('Username')}</label>
                <Input
                  placeholder="e.g. hr_anna"
                  value={newUser.username}
                  onChange={(e) =>
                    setNewUser({ ...newUser, username: e.target.value })
                  }
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-sm font-medium">{t('University Email')}</label>
                <Input
                  type="email"
                  placeholder="e.g. a.kowalska@vistula.edu.pl"
                  value={newUser.email}
                  onChange={(e) =>
                    setNewUser({ ...newUser, email: e.target.value })
                  }
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-sm font-medium">
                  {t('Initial Password (leave blank to auto-generate)')}
                </label>
                <Input
                  type="text"
                  placeholder="Auto-generate secure password"
                  value={newUser.password}
                  onChange={(e) =>
                    setNewUser({ ...newUser, password: e.target.value })
                  }
                  className="mt-1"
                />
              </div>

              <label className="flex items-center gap-2 text-sm pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newUser.sendEmail}
                  onChange={(e) =>
                    setNewUser({ ...newUser, sendEmail: e.target.checked })
                  }
                  className="rounded border-gray-300"
                />
                <Mail className="w-4 h-4 text-muted-foreground" />
                <span>{t('Send login credentials to user email')}</span>
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
                {t('Cancel')}
              </Button>
              <Button
                disabled={
                  createUserMutation.isPending ||
                  !newUser.username.trim() ||
                  !newUser.email.trim()
                }
                onClick={() => createUserMutation.mutate()}
              >
                {createUserMutation.isPending ? t('Creating...') : t('Create Account')}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Reset Password & Send Email Modal */}
      <Dialog.Root
        open={!!resetTarget}
        onOpenChange={(open) => !open && setResetTarget(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" />
          <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-md translate-x-[-50%] translate-y-[-50%] bg-background p-6 shadow-xl rounded-xl border">
            <Dialog.Title className="text-xl font-bold mb-1">
              {t('Reset Password & Send Email')}
            </Dialog.Title>
            <Dialog.Description className="text-sm text-muted-foreground mb-4">
              {t('Reset password for')} <strong>{resetTarget?.email}</strong> ({resetTarget?.role}).
            </Dialog.Description>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">
                  {t('New Password (leave blank to auto-generate)')}
                </label>
                <Input
                  type="text"
                  placeholder="Auto-generate temporary password"
                  value={customResetPassword}
                  onChange={(e) => setCustomResetPassword(e.target.value)}
                  className="mt-1"
                />
              </div>

              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={sendResetEmail}
                  onChange={(e) => setSendResetEmail(e.target.checked)}
                  className="rounded border-gray-300"
                />
                <Mail className="w-4 h-4 text-muted-foreground" />
                <span>
                  {t('Send password reset email to')} {resetTarget?.email}
                </span>
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setResetTarget(null)}>
                {t('Cancel')}
              </Button>
              <Button
                disabled={resetPasswordMutation.isPending}
                onClick={() => resetPasswordMutation.mutate()}
              >
                {resetPasswordMutation.isPending
                  ? t('Sending...')
                  : t('Reset Password & Send Email')}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Credential & Dispatched Email Confirmation Modal */}
      <Dialog.Root
        open={!!credentialNotice}
        onOpenChange={(open) => !open && setCredentialNotice(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" />
          <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-lg translate-x-[-50%] translate-y-[-50%] bg-background p-6 shadow-xl rounded-xl border">
            <Dialog.Title className="text-xl font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              {credentialNotice?.title}
            </Dialog.Title>

            <div className="mt-4 space-y-4">
              <div className="p-4 rounded-lg bg-muted font-mono text-sm space-y-2 border">
                <div>
                  <span className="text-xs text-muted-foreground block">USERNAME</span>
                  <strong>{credentialNotice?.username}</strong>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">EMAIL</span>
                  <strong>{credentialNotice?.email}</strong>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">PASSWORD</span>
                  <strong className="text-emerald-600 dark:text-emerald-400">
                    {credentialNotice?.temporaryPassword}
                  </strong>
                </div>
              </div>

              {credentialNotice?.emailSent && credentialNotice?.previewBody && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5" />
                    {t('Dispatched Email Notification')}
                  </p>
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border font-mono text-xs whitespace-pre-wrap">
                    {credentialNotice.previewBody}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <Button onClick={() => setCredentialNotice(null)}>
                {t('Done')}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

