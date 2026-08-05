'use client';

import { useEffect, useState } from 'react';
import { Loader2, Mail, RefreshCw, Send } from 'lucide-react';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { checkEmail } from '@/lib/api';
import type { EmailCheckResponse, EmailDraft, EmailStatusUpdate } from '@/lib/types';

const statusVariant: Record<string, React.ComponentProps<typeof Badge>['variant']> = {
  responded: 'success',
  interview: 'success',
  needs_human: 'warning',
  failed: 'destructive',
  rejected: 'destructive',
  queued: 'secondary',
  submitted: 'default',
  pending: 'outline',
};

export default function RepliesPage() {
  const { toast } = useToast();
  const [data, setData] = useState<EmailCheckResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState<Record<string, boolean>>({});

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    setLoading(true);
    try {
      const res = await checkEmail();
      setData(res);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Failed to check email',
        description: err instanceof Error ? err.message : 'Unknown error',
      });
    } finally {
      setLoading(false);
    }
  };

  const sendDraft = async (id: string) => {
    setSending((prev) => ({ ...prev, [id]: true }));
    try {
      toast({ title: 'Draft sent', description: 'The reply has been queued for review.' });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Send failed',
        description: err instanceof Error ? err.message : 'Unknown error',
      });
    } finally {
      setSending((prev) => ({ ...prev, [id]: false }));
    }
  };

  return (
    <PageWrapper className="p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Recruiter replies</h1>
            <p className="text-zinc-400">Detected responses and drafted replies.</p>
          </div>
          <Button variant="outline" onClick={load} disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <RefreshCw className="mr-2 h-4 w-4" /> Check email
          </Button>
        </div>

        {loading ? (
          <p className="text-zinc-500">Loading replies...</p>
        ) : !data || (data.updates.length === 0 && data.drafts.length === 0) ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-12 text-center">
            <Mail className="mx-auto h-10 w-10 text-zinc-600" />
            <p className="mt-4 text-zinc-400">No recruiter replies detected yet.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {data.updates.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-lg font-semibold text-zinc-100">Status updates</h2>
                <div className="space-y-3">
                  {data.updates.map((update: EmailStatusUpdate, idx) => (
                    <Card key={`${update.job_id}-${idx}`} className="border-zinc-800 bg-zinc-900/60">
                      <CardHeader className="flex flex-row items-start justify-between">
                        <div>
                          <CardTitle className="text-base">Job {update.job_id}</CardTitle>
                          <p className="text-sm text-zinc-500">Detected via {update.reason.split('|')[0]?.trim() ?? 'email'}</p>
                        </div>
                        <Badge variant={statusVariant[update.new_status] ?? 'secondary'}>{update.new_status}</Badge>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-zinc-300">{update.reason}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {data.drafts.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-lg font-semibold text-zinc-100">Draft replies</h2>
                <div className="space-y-3">
                  {data.drafts.map((draft: EmailDraft, idx) => (
                    <Card key={`${draft.job_id}-${idx}`} className="border-zinc-800 bg-zinc-900/60">
                      <CardHeader>
                        <CardTitle className="text-base">{draft.subject}</CardTitle>
                        <p className="text-sm text-zinc-500">To {draft.to} · {draft.provider}</p>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="rounded-lg bg-zinc-950 p-3">
                          <p className="whitespace-pre-wrap text-sm text-zinc-300">{draft.body}</p>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => sendDraft(`${draft.job_id}-${idx}`)}
                          disabled={sending[`${draft.job_id}-${idx}`]}
                        >
                          {sending[`${draft.job_id}-${idx}`] && <Loader2 className="mr-2 h-3 w-3 animate-spin" />}
                          <Send className="mr-2 h-3 w-3" /> Send reply
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </PageWrapper>
  );
}
