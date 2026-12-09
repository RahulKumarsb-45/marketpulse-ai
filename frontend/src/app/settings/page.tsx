'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, CreditCard, LogOut, ShieldCheck } from 'lucide-react';
import { z } from 'zod';
import { AppShell } from '@/components/layout/app-shell';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/features/auth/auth-context';
import { api, ApiClientError } from '@/lib/api-client';
import { formatDate } from '@/lib/utils';
import type { UserSubscriptionSummary } from '@/types/api';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

export default function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const router = useRouter();
  const { showToast } = useToast();

  const [name, setName] = React.useState(user?.name ?? '');
  const [profileError, setProfileError] = React.useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = React.useState(false);

  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [passwordError, setPasswordError] = React.useState<string | null>(null);
  const [isSavingPassword, setIsSavingPassword] = React.useState(false);

  const [subSummary, setSubSummary] = React.useState<UserSubscriptionSummary | null>(
    null,
  );
  const [subError, setSubError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (user?.name) setName(user.name);
  }, [user?.name]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.subscriptions.me();
        if (active) setSubSummary(res);
      } catch (err) {
        if (active) {
          setSubError(
            err instanceof ApiClientError
              ? err.message
              : 'Failed to load subscription details.',
          );
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    const parsed = profileSchema.safeParse({ name });
    if (!parsed.success) {
      setProfileError(parsed.error.issues[0]?.message || 'Invalid name');
      return;
    }

    setIsSavingProfile(true);
    try {
      const res = await api.auth.updateMe({ name: parsed.data.name });
      setUser(res.user);
      showToast('Profile updated');
    } catch (err) {
      setProfileError(
        err instanceof ApiClientError ? err.message : 'Failed to update profile',
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    const parsed = passwordSchema.safeParse({ currentPassword, newPassword });
    if (!parsed.success) {
      setPasswordError(parsed.error.issues[0]?.message || 'Invalid password input');
      return;
    }

    setIsSavingPassword(true);
    try {
      await api.auth.updateMe(parsed.data);
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password updated');
    } catch (err) {
      setPasswordError(
        err instanceof ApiClientError ? err.message : 'Failed to update password',
      );
    } finally {
      setIsSavingPassword(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Account Settings</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your personal profile and security credentials.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Profile Information</CardTitle>
            <CardDescription>Update your display name.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleProfileSubmit} className="space-y-4">
              {profileError && <Alert variant="error">{profileError}</Alert>}

              <FormField id="settings-email" label="Email address">
                <Input id="settings-email" value={user?.email ?? ''} disabled />
              </FormField>

              <FormField id="settings-name" label="Full name" required>
                <Input
                  id="settings-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </FormField>

              <div className="flex justify-end">
                <Button type="submit" isLoading={isSavingProfile}>
                  Save Profile
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Change Password</CardTitle>
            <CardDescription>
              Use a strong password of at least 8 characters.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              {passwordError && <Alert variant="error">{passwordError}</Alert>}

              <FormField id="settings-current-pw" label="Current password" required>
                <Input
                  id="settings-current-pw"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </FormField>

              <FormField id="settings-new-pw" label="New password" required>
                <Input
                  id="settings-new-pw"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </FormField>

              <div className="flex justify-end">
                <Button type="submit" isLoading={isSavingPassword}>
                  Update Password
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-primary" />
                <CardTitle>Subscription &amp; Usage</CardTitle>
              </div>
              {subSummary && (
                <Badge variant="default">
                  {subSummary.subscription.planName} Plan ·{' '}
                  {subSummary.subscription.status}
                </Badge>
              )}
            </div>
            <CardDescription>
              View your active plan, resource limits, and current usage.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {subError && <Alert variant="error">{subError}</Alert>}
            {subSummary && (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border bg-muted/30 p-3 text-xs">
                    <p className="text-muted-foreground">Business Profiles</p>
                    <p className="mt-1 text-sm font-semibold text-foreground">
                      {subSummary.usage.businesses} /{' '}
                      {subSummary.limits.maxBusinesses ?? 'Unlimited'}
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      Remaining:{' '}
                      {subSummary.remaining.businesses ?? 'Unlimited'}
                    </p>
                  </div>
                  <div className="rounded-lg border bg-muted/30 p-3 text-xs">
                    <p className="text-muted-foreground">AI Analyst Requests (Today)</p>
                    <p className="mt-1 text-sm font-semibold text-foreground">
                      {subSummary.usage.aiRequestsToday} /{' '}
                      {subSummary.limits.aiDailyLimit}
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      Remaining: {subSummary.remaining.aiRequestsToday}
                    </p>
                  </div>
                  <div className="rounded-lg border bg-muted/30 p-3 text-xs">
                    <p className="text-muted-foreground">Report Exports (This Month)</p>
                    <p className="mt-1 text-sm font-semibold text-foreground">
                      {subSummary.usage.exportsThisMonth} /{' '}
                      {subSummary.limits.monthlyExportLimit}
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      Remaining: {subSummary.remaining.exportsThisMonth}
                    </p>
                  </div>
                  <div className="rounded-lg border bg-muted/30 p-3 text-xs">
                    <p className="text-muted-foreground">Active Experiments</p>
                    <p className="mt-1 text-sm font-semibold text-foreground">
                      {subSummary.usage.activeExperiments} /{' '}
                      {subSummary.limits.maxActiveExperiments ?? 'Unlimited'}
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      Remaining:{' '}
                      {subSummary.remaining.activeExperiments ?? 'Unlimited'}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border bg-muted/20 p-3 text-xs text-muted-foreground space-y-1">
                  <p>
                    <strong className="text-foreground">Billing Period:</strong>{' '}
                    {subSummary.subscription.billingPeriod} (started{' '}
                    {formatDate(subSummary.subscription.currentPeriodStart)})
                  </p>
                  <p>
                    <strong className="text-foreground">
                      Downgrade &amp; Cancellation:
                    </strong>{' '}
                    Existing records are never deleted when downgrading. Cancelling a
                    paid plan stops renewal at period end.
                  </p>
                  {!subSummary.paymentGateway.configured && (
                    <p>{subSummary.paymentGateway.message}</p>
                  )}
                </div>

                <div className="flex justify-end">
                  <Link href="/pricing">
                    <Button size="sm" className="gap-1.5">
                      {subSummary.subscription.planCode === 'FREE'
                        ? 'Upgrade Plan'
                        : 'Compare Plans'}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Appearance &amp; Theme</CardTitle>
            <CardDescription>
              Choose between Light Mode, Dark Mode, or your operating system preference.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Your selected theme persists across sessions and prevents flash on load.
            </p>
            <ThemeToggle variant="segmented" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <CardTitle>Session &amp; Security</CardTitle>
            </div>
            <CardDescription>
              Changing your password automatically signs out all other active sessions.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Signed in as <span className="font-medium text-foreground">{user?.email}</span>
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                await logout();
                router.replace('/login');
              }}
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
