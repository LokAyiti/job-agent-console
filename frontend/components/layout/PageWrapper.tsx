'use client';

import { useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { getDemo } from '@/lib/api';

interface PageWrapperProps {
  children: React.ReactNode;
  className?: string;
}

export function PageWrapper({ children, className }: PageWrapperProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [demoMode, setDemoMode] = useState(false);

  useEffect(() => {
    getDemo()
      .then((d) => setDemoMode(d.demo_mode))
      .catch(() => setDemoMode(false));
  }, []);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <Sidebar open={sidebarOpen} onOpenChange={setSidebarOpen} demoMode={demoMode} />
      <div className="flex min-h-screen flex-col lg:pl-64">
        <TopBar />
        <main
          className={className}
          id="main-content"
          tabIndex={-1}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
