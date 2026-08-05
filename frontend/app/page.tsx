'use client';

import Link from 'next/link';
import { ArrowRight, BarChart3, Briefcase, FileText, Search, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { GradientMesh } from '@/components/canvas/GradientMesh';
import { GlowCard } from '@/components/canvas/GlowCard';
import { ParticleField } from '@/components/canvas/ParticleField';
import { PageWrapper } from '@/components/layout/PageWrapper';

const valueProps = [
  {
    icon: User,
    title: 'Profile intake',
    description: 'Capture your experience, skills, and preferences once. The agent uses them for every application.',
  },
  {
    icon: Search,
    title: 'Job discovery',
    description: 'Scrape Greenhouse, Lever, Workday, and custom URLs to find roles that match your targets.',
  },
  {
    icon: BarChart3,
    title: 'Fit scoring',
    description: 'Automatically score jobs against your profile and surface the best matches first.',
  },
  {
    icon: FileText,
    title: 'Resume tailoring',
    description: 'Generate tailored resumes and cover letters tuned to each job description.',
  },
  {
    icon: Briefcase,
    title: 'Application tracking',
    description: 'Track submissions, recruiter replies, and follow-ups in one clean dashboard.',
  },
];

export default function LandingPage() {
  return (
    <PageWrapper>
      <div className="relative flex min-h-screen flex-col overflow-hidden">
        <GradientMesh />
        <ParticleField count={30} />

        <section className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-24 text-center lg:px-8">
          <div className="inline-flex items-center rounded-full border border-zinc-700 bg-zinc-900/60 px-3 py-1 text-xs font-medium text-zinc-300 backdrop-blur">
            Autonomous job application agent
          </div>
          <h1 className="mt-6 max-w-3xl text-4xl font-bold tracking-tight text-white sm:text-6xl">
            Let AI apply to jobs{' '}
            <span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
              while you sleep
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-zinc-400">
            A premium console for discovering, scoring, tailoring, and tracking job applications at scale.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/profile">
              <Button size="lg" className="gap-2">
                Start profile setup <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button size="lg" variant="outline">
                Open dashboard
              </Button>
            </Link>
          </div>
        </section>

        <section className="relative z-10 px-6 pb-24 lg:px-8">
          <div className="mx-auto grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {valueProps.map((prop) => (
              <GlowCard key={prop.title} className="flex flex-col gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500/10">
                  <prop.icon className="h-5 w-5 text-indigo-400" />
                </div>
                <h3 className="text-lg font-semibold text-zinc-100">{prop.title}</h3>
                <p className="text-sm text-zinc-400">{prop.description}</p>
              </GlowCard>
            ))}
          </div>
        </section>
      </div>
    </PageWrapper>
  );
}
