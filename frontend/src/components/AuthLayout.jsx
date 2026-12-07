import React from 'react';
import { Link } from 'react-router-dom';
import { BrandMark } from './BrandMark';
import { ArrowLeft } from 'lucide-react';

export const AuthLayout = ({ children }) => {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-light-background text-light-on-background">
      {/* Left Brand & Architectural Panel */}
      <section className="hidden lg:flex lg:col-span-5 bg-light-surface border-r border-light-outline-variant p-12 flex-col justify-between">
        <div className="flex items-center justify-between">
          <Link to="/opportunities" className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-indigo">
            <BrandMark subtitle={null} size="lg" />
          </Link>
          <Link
            to="/opportunities"
            className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant hover:text-light-primary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Directory</span>
          </Link>
        </div>

        <div className="flex flex-col gap-6 max-w-md cf-enter">
          <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
            Where university talent meets real-world opportunity.
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
            Discover vetted internships, hackathons, research fellowships, and student teams — backed by transparent, rule-based skill matching.
          </p>

          {/* Clean Architectural Preview Card */}
          <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Verified Student Match
              </span>
              <span className="font-mono text-mono-sm bg-success-container text-on-success-container px-2 py-0.5 rounded-sm tabular-nums">
                94% fit
              </span>
            </div>
            <p className="font-title text-title-md text-light-on-surface">
              Discover · Evaluate Fit · Apply · Collaborate
            </p>
            <div className="flex flex-wrap gap-1.5">
              {['Skill-Fit Scoring', 'Team Matching', 'Task Execution'].map((tag) => (
                <span
                  key={tag}
                  className="font-label text-label-md bg-light-surface border border-light-outline-variant text-light-on-surface-variant px-2 py-0.5 rounded-sm"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        <p className="font-label text-label-md text-light-on-surface-variant">
          Deterministic matching &amp; real-time academic eligibility enforcement
        </p>
      </section>

      {/* Right Auth Form Panel */}
      <main className="lg:col-span-7 flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="lg:hidden w-full max-w-md flex items-center justify-between mb-6">
          <Link to="/opportunities">
            <BrandMark subtitle={null} />
          </Link>
          <Link
            to="/opportunities"
            className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-primary"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Browse</span>
          </Link>
        </div>
        {children}
      </main>
    </div>
  );
};
