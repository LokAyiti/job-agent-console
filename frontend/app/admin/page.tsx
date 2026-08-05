'use client';

import { useEffect, useState } from 'react';
import { CheckCircle, Loader2, RefreshCw, Shield, XCircle } from 'lucide-react';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/components/ui/use-toast';
import { getConfigStatus, getHealth, setDemo } from '@/lib/api';
import type { ConfigStatus, HealthResponse } from '@/lib/types';

export default function AdminPage() {
  const { toast } = useToast();
  const [config, setConfig] = useState<ConfigStatus | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    setLoading(true);
    try {
      const [c, h] = await Promise.all([getConfigStatus(), getHealth()]);
      setConfig(c);
      setHealth(h);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Failed to load admin data',
        description: err instanceof Error ? err.message : 'Unknown error',
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleDemo = async () => {
    if (!config) return;
    setSaving(true);
    try {
      const next = !config.demo_mode;
      await setDemo(next);
      setConfig((c) => (c ? { ...c, demo_mode: next } : c));
      toast({ title: 'Demo mode updated', description: `Demo mode is now ${next ? 'ON' : 'OFF'}.` });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Unknown error',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageWrapper className="p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Admin & settings</h1>
            <p className="text-zinc-400">Environment configuration, health, and integration status.</p>
          </div>
          <Button variant="outline" onClick={load} disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <RefreshCw className="mr-2 h-4 w-4" /> Refresh
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border-zinc-800 bg-zinc-900/60">
            <CardHeader>
              <CardTitle className="text-base">Environment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {loading ? (
                <p className="text-sm text-zinc-500">Loading...</p>
              ) : (
                <>
                  <div className="flex items-center justify-between rounded-lg bg-zinc-950 p-3">
                    <span className="text-sm text-zinc-300">Environment</span>
                    <Badge variant="secondary">{config?.environment ?? 'unknown'}</Badge>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-zinc-950 p-3">
                    <span className="text-sm text-zinc-300">Overall health</span>
                    <Badge variant={health?.status === 'ok' ? 'success' : 'destructive'}>
                      {health?.status ?? 'unknown'}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label htmlFor="demo-mode">Demo mode</Label>
                      <p className="text-xs text-zinc-500">When enabled, no real applications are submitted.</p>
                    </div>
                    <Switch
                      id="demo-mode"
                      checked={config?.demo_mode ?? false}
                      onCheckedChange={toggleDemo}
                      disabled={saving || !config}
                    />
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="border-zinc-800 bg-zinc-900/60">
            <CardHeader className="flex flex-row items-center gap-2">
              <Shield className="h-4 w-4 text-indigo-400" />
              <CardTitle className="text-base">Masked secrets</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {loading ? (
                <p className="text-sm text-zinc-500">Loading...</p>
              ) : Object.keys(config?.secrets_masked ?? {}).length === 0 ? (
                <p className="text-sm text-zinc-500">No secrets configured.</p>
              ) : (
                Object.entries(config?.secrets_masked ?? {}).map(([key, value]) => (
                  <div key={key} className="flex items-center justify-between rounded-lg bg-zinc-950 p-3">
                    <span className="text-sm text-zinc-300">{key}</span>
                    <code className="rounded bg-zinc-900 px-2 py-0.5 text-xs text-zinc-500">{value}</code>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="border-zinc-800 bg-zinc-900/60">
          <CardHeader>
            <CardTitle className="text-base">Integration status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <p className="text-sm text-zinc-500">Loading...</p>
            ) : Object.keys(config?.integrations ?? {}).length === 0 ? (
              <p className="text-sm text-zinc-500">No integrations configured.</p>
            ) : (
              Object.entries(config?.integrations ?? {}).map(([name, status]) => (
                <div key={name} className="flex items-center justify-between rounded-lg bg-zinc-950 p-3">
                  <div className="flex items-center gap-3">
                    {status.healthy ? (
                      <CheckCircle className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-400" />
                    )}
                    <span className="text-sm text-zinc-200">{name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    {status.message && <span className="hidden text-xs text-zinc-500 sm:inline">{status.message}</span>}
                    <Badge variant={status.healthy ? 'success' : status.configured ? 'warning' : 'destructive'}>
                      {status.healthy ? 'Healthy' : status.configured ? 'Unhealthy' : 'Not configured'}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="border-zinc-800 bg-zinc-900/60">
          <CardHeader>
            <CardTitle className="text-base">Health checks</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <p className="text-sm text-zinc-500">Loading...</p>
            ) : Object.keys(health?.checks ?? {}).length === 0 ? (
              <p className="text-sm text-zinc-500">No health checks returned.</p>
            ) : (
              Object.entries(health?.checks ?? {}).map(([name, check]) => (
                <div key={name} className="flex items-center justify-between rounded-lg bg-zinc-950 p-3">
                  <span className="text-sm text-zinc-200">{name}</span>
                  <div className="flex items-center gap-3">
                    {check.message && <span className="hidden text-xs text-zinc-500 sm:inline">{check.message}</span>}
                    <Badge variant={check.status === 'ok' ? 'success' : 'destructive'}>{check.status}</Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </PageWrapper>
  );
}
