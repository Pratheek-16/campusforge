import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { EmptyState } from '../components/EmptyState';
import {
  Sparkles,
  Share2,
  Copy,
  Check,
  Activity,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

export const Recommendations = () => {
  const { showToast } = useToast();

  const [recommendations, setRecommendations] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  // LinkedIn Generator State
  const [selectedOppId, setSelectedOppId] = useState('');
  const [studentReflection, setStudentReflection] = useState('');
  const [generatedDraft, setGeneratedDraft] = useState('');
  const [draftSource, setDraftSource] = useState('');
  const [draftLoading, setDraftLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([api.getRecommendations(), api.getActivityStream()])
      .then(([recs, acts]) => {
        if (cancelled) return;
        const recList = Array.isArray(recs) ? recs : [];
        setRecommendations(recList);
        setActivities(Array.isArray(acts) ? acts : []);
        if (recList.length > 0) {
          setSelectedOppId(recList[0].opportunity_id);
        }
      })
      .catch((err) => {
        console.error('Failed to load recommendations feed:', err);
        showToast('Failed to load recommendations feed', 'error');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleGenerateLinkedIn = async (e) => {
    e.preventDefault();
    if (!selectedOppId) return;
    setDraftLoading(true);
    setCopied(false);
    try {
      const res = await api.generateLinkedInDraft(selectedOppId, studentReflection);
      setGeneratedDraft(res.draft);
      setDraftSource(res.source);
      showToast('LinkedIn post draft generated');
    } catch (err) {
      showToast(`Draft generation failed: ${err.message}`, 'error');
    } finally {
      setDraftLoading(false);
    }
  };

  const handleCopyDraft = () => {
    navigator.clipboard.writeText(generatedDraft);
    setCopied(true);
    showToast('Draft copied to clipboard');
    setTimeout(() => setCopied(false), 2500);
  };

  if (loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
        <div className="h-20 bg-light-surface border border-light-outline-variant rounded-md cf-skeleton" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-80 bg-light-surface border border-light-outline-variant rounded-md cf-skeleton" />
          <div className="lg:col-span-4 h-80 bg-light-surface border border-light-outline-variant rounded-md cf-skeleton" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 cf-enter">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Explainable AI Fit &amp; Daily Feed
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant mt-1">
            Personalized opportunity recommendations ranked with deterministic fit rules, daily activity signals, and LinkedIn post drafting.
          </p>
        </div>
        <span className="font-mono text-mono-sm text-light-on-surface-variant bg-light-surface border border-light-outline-variant px-2.5 py-1 rounded-sm shrink-0 self-start md:self-auto">
          Deterministic Fit Engine
        </span>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns: Explainable Recommendations */}
        <div className="lg:col-span-8 flex flex-col gap-4 cf-enter" style={{ animationDelay: '40ms' }}>
          {recommendations.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title="No active recommendations yet"
              description="Make sure your student profile has skills and academic year configured to receive tailored matches."
            />
          ) : (
            recommendations.map((rec) => (
              <article
                key={rec.opportunity_id}
                className="bg-light-surface border border-light-outline-variant hover:border-light-primary rounded-md p-6 flex flex-col gap-4 transition-colors duration-card-hover"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-label text-label-md text-light-on-surface-variant capitalize">
                      {rec.organizer_name} · {(rec.category || '').replace('_', ' ')}
                    </p>
                    <Link
                      to={`/opportunities/${rec.opportunity_id}`}
                      className="font-title text-title-lg text-light-on-surface hover:text-light-primary transition-colors block mt-0.5"
                    >
                      {rec.title}
                    </Link>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`font-mono text-mono-sm px-2.5 py-1 rounded-sm tabular-nums ${
                        rec.fit_label === 'Strong'
                          ? 'bg-success-container text-on-success-container'
                          : rec.fit_label === 'Partial'
                          ? 'bg-warning-container text-on-warning-container'
                          : 'bg-light-surface-container text-light-on-surface-variant'
                      }`}
                    >
                      {rec.fit_score} pts · {rec.fit_label}
                    </span>
                  </div>
                </div>

                {/* Plain-English Explanation */}
                <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-3.5 font-body text-body-md text-light-on-surface">
                  {rec.explanation}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {rec.matched_skills?.map((s, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm font-label text-label-md bg-success-container text-on-success-container"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {s}
                      </span>
                    ))}
                  </div>

                  <Link
                    to={`/opportunities/${rec.opportunity_id}`}
                    className="inline-flex items-center gap-1 font-label text-label-lg text-light-primary hover:underline shrink-0"
                  >
                    <span>Explore opportunity</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))
          )}
        </div>

        {/* Right 4 Columns: LinkedIn Post Drafter & Daily Activity Stream */}
        <aside className="lg:col-span-4 flex flex-col gap-6 cf-enter" style={{ animationDelay: '80ms' }}>
          {/* LinkedIn Post Drafter */}
          <section className="bg-light-surface border border-light-outline-variant rounded-md p-5 flex flex-col gap-4">
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface flex items-center gap-2">
                <Share2 className="w-4 h-4 text-light-primary" />
                LinkedIn Post Drafter
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                Generate an editable post draft for an opportunity and copy it to your clipboard.
              </p>
            </div>

            <form onSubmit={handleGenerateLinkedIn} className="flex flex-col gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  Select event / opportunity
                </span>
                <select
                  value={selectedOppId}
                  onChange={(e) => setSelectedOppId(e.target.value)}
                  className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
                >
                  {recommendations.map((r) => (
                    <option key={r.opportunity_id} value={r.opportunity_id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  Personal reflection (1–2 lines)
                </span>
                <textarea
                  rows={2}
                  value={studentReflection}
                  onChange={(e) => setStudentReflection(e.target.value)}
                  placeholder="e.g. Learned how to optimize latency across async endpoints..."
                  className="w-full p-2.5 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
                />
              </label>

              <button
                type="submit"
                disabled={draftLoading || !selectedOppId}
                className="w-full py-2 px-4 bg-light-primary hover:bg-light-on-primary-container text-light-on-primary font-label text-label-lg rounded transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>{draftLoading ? 'Generating draft...' : 'Generate LinkedIn draft'}</span>
              </button>
            </form>

            {generatedDraft && (
              <div className="pt-3 border-t border-light-outline-variant space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant uppercase">
                    Draft ({draftSource})
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyDraft}
                    className="inline-flex items-center gap-1 font-label text-label-md text-light-primary hover:underline"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied!' : 'Copy post'}</span>
                  </button>
                </div>

                <textarea
                  rows={7}
                  value={generatedDraft}
                  onChange={(e) => setGeneratedDraft(e.target.value)}
                  className="w-full p-3 bg-light-surface-container-low border border-light-outline-variant rounded text-body-md text-light-on-surface leading-relaxed focus:bg-light-surface focus:outline-none focus:border-light-primary"
                />

                <div className="p-2.5 bg-warning-container rounded font-label text-label-md text-on-warning-container">
                  <strong>Note:</strong> Edit and paste into LinkedIn manually. CampusForge never auto-posts to social accounts.
                </div>
              </div>
            )}
          </section>

          {/* Daily Campus Feed */}
          <section className="bg-light-surface border border-light-outline-variant rounded-md p-5 flex flex-col gap-3">
            <h2 className="font-title text-title-lg text-light-on-surface flex items-center gap-2">
              <Activity className="w-4 h-4 text-light-primary" />
              Daily Activity Stream
            </h2>

            {activities.length === 0 ? (
              <p className="font-body text-body-md text-light-on-surface-variant py-3 text-center">
                No recent alerts.
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-light-outline-variant">
                {activities.map((act, i) => (
                  <div key={i} className="py-3">
                    <p className="font-label text-label-lg text-light-on-surface">{act.title}</p>
                    <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
                      {act.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
};
