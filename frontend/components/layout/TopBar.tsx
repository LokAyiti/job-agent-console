'use client';

import { useEffect, useState } from 'react';
import { Cpu, ShieldCheck, Zap } from 'lucide-react';
import { getHealth } from '@/lib/api';
import type { HealthResponse } from '@/lib/types';
import { Badge } from '@/components/ui/badge';

export function TopBar() {
  const [health, setHealth] = useState<HealthResponse | null>(null);

  useEffect(() => {
    getHealth()
      .then(setHealth)
      .catch(() => setHealth({ status: 'error', version: 'unknown', demo_mode: false, uptime_seconds: 0, checks: {} }));
  }, []);

  const statusColor =
    health?.status === 'ok' ? 'success' : health?.status === 'degraded' ? 'warning' : 'destructive';

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-zinc-800 bg-zinc-950/80 px-6 backdrop-blur lg:px-8">
      <div className="flex items-center gap-2 text-sm text-zinc-400">
        <Cpu className="h-4 w-4" />
        <span className="hidden sm:inline">Autonomous job application agent</span>
      </div>

      <div className="flex items-center gap-3">
        <Badge variant={statusColor} className="gap-1">
          {health?.status === 'ok' ? <ShieldCheck className="h-3 w-3" /> : <Zap className="h-3 w-3" />}
          Backend {health?.status ?? 'unknown'}
        </Badge>
      </div>
    </header>
  );
}
