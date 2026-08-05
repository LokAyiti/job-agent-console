'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  Bot,
  Briefcase,
  FileText,
  Gauge,
  GitBranch,
  Home,
  Mail,
  Menu,
  Settings,
  User,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { DemoBadge } from './DemoBadge';

const navItems = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/profile', label: 'Profile', icon: User },
  { href: '/dashboard', label: 'Dashboard', icon: Gauge },
  { href: '/discover', label: 'Discover', icon: Briefcase },
  { href: '/score', label: 'Scoring', icon: BarChart3 },
  { href: '/tailor', label: 'Tailor', icon: FileText },
  { href: '/pipeline', label: 'Pipeline', icon: Bot },
  { href: '/tracker', label: 'Tracker', icon: GitBranch },
  { href: '/replies', label: 'Replies', icon: Mail },
  { href: '/admin', label: 'Admin', icon: Settings },
];

interface SidebarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  demoMode?: boolean;
}

export function Sidebar({ open, onOpenChange, demoMode }: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="fixed left-4 top-4 z-50 lg:hidden"
        onClick={() => onOpenChange(true)}
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5 text-zinc-100" />
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => onOpenChange(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 border-r border-zinc-800 bg-zinc-950/95 backdrop-blur transition-transform duration-300 ease-in-out lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-zinc-800 px-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-semibold text-zinc-100"
            onClick={() => onOpenChange(false)}
          >
            <Bot className="h-6 w-6 text-indigo-500" />
            <span>JobAgent</span>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => onOpenChange(false)}
            aria-label="Close menu"
          >
            <X className="h-5 w-5 text-zinc-400" />
          </Button>
        </div>

        <nav className="flex flex-col gap-1 p-4" aria-label="Sidebar navigation">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                onClick={() => onOpenChange(false)}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-zinc-900 text-indigo-400'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-6 left-6">
          <DemoBadge demoMode={demoMode} />
        </div>
      </aside>
    </>
  );
}
