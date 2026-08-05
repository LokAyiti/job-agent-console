import { Activity, CheckCircle, FileText, Mail, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatRelativeTime } from '@/lib/utils';

interface TimelineEvent {
  id: string;
  type: 'discover' | 'score' | 'tailor' | 'submit' | 'reply';
  message: string;
  timestamp: string;
}

interface ActivityTimelineProps {
  events: TimelineEvent[];
  loading?: boolean;
}

const icons: Record<TimelineEvent['type'], typeof Activity> = {
  discover: Search,
  score: CheckCircle,
  tailor: FileText,
  submit: CheckCircle,
  reply: Mail,
};

const colors: Record<TimelineEvent['type'], string> = {
  discover: 'text-blue-400',
  score: 'text-amber-400',
  tailor: 'text-indigo-400',
  submit: 'text-emerald-400',
  reply: 'text-violet-400',
};

export function ActivityTimeline({ events, loading }: ActivityTimelineProps) {
  return (
    <Card className="border-zinc-800 bg-zinc-900/60">
      <CardHeader>
        <CardTitle className="text-base">Recent activity</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : events.length === 0 ? (
          <p className="text-sm text-zinc-500">No recent activity.</p>
        ) : (
          <ul className="space-y-4">
            {events.map((event) => {
              const Icon = icons[event.type];
              return (
                <li key={event.id} className="flex items-start gap-3">
                  <div className={`mt-0.5 rounded-full bg-zinc-950 p-1.5 ${colors[event.type]}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-zinc-200">{event.message}</p>
                    <p className="text-xs text-zinc-500">{formatRelativeTime(event.timestamp)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
