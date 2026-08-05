'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, Play, Square, Terminal } from 'lucide-react';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { runPipeline, streamLogs } from '@/lib/api';
import type { PipelineStatusResponse } from '@/lib/types';

const sources = ['greenhouse', 'lever', 'workday', 'universal', 'demo'];

interface LogLine {
  timestamp: string;
  level: string;
  message: string;
}

export default function PipelinePage() {
  const { toast } = useToast();
  const [selectedSources, setSelectedSources] = useState<string[]>(['demo']);
  const [dryRun, setDryRun] = useState(true);
  const [run, setRun] = useState<PipelineStatusResponse | null>(null);
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = streamLogs(
      (entry) => {
        setLogs((prev) => [...prev.slice(-250), entry]);
      },
      () => {}
    );
    return close;
  }, []);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const startPipeline = async () => {
    setRunning(true);
    setLogs([]);
    try {
      const res = await runPipeline(selectedSources, dryRun);
      setRun(res);
      toast({
        title: 'Pipeline started',
        description: `Run ${res.run_id} is ${res.status}.`,
      });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Pipeline failed',
        description: err instanceof Error ? err.message : 'Unknown error',
      });
    } finally {
      setRunning(false);
    }
  };

  const levelColor = (level: string) => {
    switch (level) {
      case 'ERROR':
        return 'text-red-400';
      case 'WARN':
        return 'text-amber-400';
      case 'INFO':
        return 'text-emerald-400';
      default:
        return 'text-zinc-500';
    }
  };

  return (
    <PageWrapper className="p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Pipeline</h1>
          <p className="text-zinc-400">Run the full application pipeline and watch live logs.</p>
        </div>

        <Card className="border-zinc-800 bg-zinc-900/60">
          <CardHeader>
            <CardTitle className="text-base">Run configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {sources.map((s) => {
                const active = selectedSources.includes(s);
                return (
                  <Button
                    key={s}
                    variant={active ? 'default' : 'outline'}
                    size="sm"
                    onClick={() =>
                      setSelectedSources((prev) =>
                        active ? prev.filter((x) => x !== s) : [...prev, s]
                      )
                    }
                  >
                    {s}
                  </Button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <input
                id="dry-run"
                type="checkbox"
                checked={dryRun}
                onChange={(e) => setDryRun(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-700 bg-zinc-950 text-indigo-600 focus:ring-indigo-500"
              />
              <Label htmlFor="dry-run" className="text-sm text-zinc-300">
                Dry run (do not actually submit applications)
              </Label>
            </div>

            <Button
              onClick={startPipeline}
              disabled={running || selectedSources.length === 0}
            >
              {running && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <Play className="mr-2 h-4 w-4" />
              Start pipeline
            </Button>

            {run && (
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Badge variant={run.status === 'running' ? 'default' : run.status === 'completed' ? 'success' : 'secondary'}>
                  {run.status}
                </Badge>
                {run.dry_run && <Badge variant="warning">Dry run</Badge>}
                <span className="text-sm text-zinc-500">
                  {run.jobs_processed} processed / {run.jobs_submitted} submitted
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-zinc-800 bg-zinc-900/60">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Terminal className="h-4 w-4" /> Live logs
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setLogs([])}>
              <Square className="mr-1 h-3 w-3" /> Clear
            </Button>
          </CardHeader>
          <CardContent>
            <div className="h-96 overflow-auto rounded-lg bg-black p-4 font-mono text-xs">
              {logs.length === 0 ? (
                <p className="text-zinc-600">Waiting for logs...</p>
              ) : (
                <div className="space-y-1">
                  {logs.map((log, i) => (
                    <div key={i} className="flex gap-3">
                      <span className="shrink-0 text-zinc-600">{new Date(log.timestamp).toLocaleTimeString()}</span>
                      <span className={`shrink-0 font-semibold ${levelColor(log.level)}`}>[{log.level}]</span>
                      <span className="text-zinc-300">{log.message}</span>
                    </div>
                  ))}
                  <div ref={logEndRef} />
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </PageWrapper>
  );
}
