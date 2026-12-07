import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/StatusBadge';
import { EventCheckoutModal } from '../components/EventCheckoutModal';
import {
  Building,
  MapPin,
  ExternalLink,
  Bookmark,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Sparkles,
  ArrowLeft,
  Ticket as TicketIcon,
  CreditCard,
  X,
} from 'lucide-react';

function getInitials(name) {
  if (!name) return 'CF';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export const OpportunityDetail = () => {
  const { id } = useParams();
  const { user, role } = useAuth();
  const { showToast } = useToast();

  const [opp, setOpp] = useState(null);
  const [fit, setFit] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fitLoading, setFitLoading] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [myTicket, setMyTicket] = useState(null);
  const [applyNote, setApplyNote] = useState('');
  const [submittingApply, setSubmittingApply] = useState(false);
  const [applyError, setApplyError] = useState('');

  const isEventCategory = (cat) => cat && cat !== 'internship';

  const fetchFit = async () => {
    setFitLoading(true);
    try {
      const fitData = await api.getOpportunityFit(id);
      setFit(fitData);
    } catch (err) {
      console.log('Fit assessment unavailable:', err);
    } finally {
      setFitLoading(false);
    }
  };

  const fetchOpportunity = async () => {
    setLoading(true);
    try {
      const data = await api.getOpportunity(id);
      setOpp(data);

      if (role === 'student') {
        fetchFit();
        if (isEventCategory(data.category)) {
          try {
            const ticket = await api.getMyTicket(data.id);
            setMyTicket(ticket);
          } catch (_) {
            setMyTicket(null);
          }
        }
      }
    } catch (err) {
      console.error('Failed to load opportunity:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOpportunity();
  }, [id, role]);

  const handleOpenSummary = async () => {
    setShowSummaryModal(true);
    if (!summary) {
      setSummaryLoading(true);
      try {
        const sumData = await api.getOpportunitySummary(id);
        setSummary(sumData);
      } catch (err) {
        console.error('Failed to generate summary:', err);
        showToast('Could not generate executive summary', 'error');
      } finally {
        setSummaryLoading(false);
      }
    }
  };

  const handleToggleSave = async () => {
    if (role !== 'student') return;
    try {
      if (opp.is_saved) {
        await api.unsaveOpportunity(opp.id);
        setOpp({ ...opp, is_saved: false });
        showToast('Removed from saved opportunities', 'info');
      } else {
        await api.saveOpportunity(opp.id);
        setOpp({ ...opp, is_saved: true });
        showToast('Saved to your opportunities list');
      }
    } catch (err) {
      showToast(`Save toggle failed: ${err.message}`, 'error');
    }
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    setSubmittingApply(true);
    setApplyError('');
    try {
      const res = await api.applyToOpportunity(opp.id, { note: applyNote });
      setShowApplyModal(false);
      setApplyNote('');
      setOpp({ ...opp, application_status: res.status });
      showToast(`Application submitted to ${opp.organizer_name}`);
    } catch (err) {
      setApplyError(err.message);
    } finally {
      setSubmittingApply(false);
    }
  };

  const handleCheckoutSuccess = (ticket) => {
    setMyTicket(ticket);
    showToast('Event registration confirmed');
  };

  if (loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col gap-6">
        <div className="h-32 bg-light-surface border border-light-outline-variant rounded-md cf-skeleton" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-72 bg-light-surface border border-light-outline-variant rounded-md cf-skeleton" />
          <div className="lg:col-span-4 h-72 bg-light-surface border border-light-outline-variant rounded-md cf-skeleton" />
        </div>
      </div>
    );
  }

  if (!opp) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-3">
        <h2 className="font-headline text-headline-md text-light-on-surface">
          Opportunity not found
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant">
          This listing may have been withdrawn or does not exist.
        </p>
        <Link
          to="/opportunities"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to directory
        </Link>
      </div>
    );
  }

  const isExpired =
    opp.computed_status === 'expired' ||
    opp.computed_status === 'closed' ||
    opp.computed_status === 'completed';
  const isNullDeadline = opp.computed_status === 'invalid_deadline';

  return (
    <div className="flex flex-col">
      {/* Contextual Sub-Header */}
      <div className="bg-light-surface border-b border-light-outline-variant px-4 sm:px-6 lg:px-8 py-3">
        <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/opportunities"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-light-outline-variant bg-light-surface text-light-on-surface hover:bg-light-surface-container-low font-label text-label-lg transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </Link>
            <span className="text-light-outline-variant hidden sm:inline" aria-hidden="true">
              /
            </span>
            <span className="font-label text-label-lg text-light-on-surface-variant truncate hidden sm:inline">
              {opp.organizer_name} · {opp.title}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleOpenSummary}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary font-label text-label-lg transition-colors"
            >
              <Sparkles className="w-4 h-4 text-light-primary" />
              <span className="hidden sm:inline">Executive summary</span>
              <span className="sm:hidden">Summary</span>
            </button>

            {role === 'student' && (
              <button
                type="button"
                onClick={handleToggleSave}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border font-label text-label-lg transition-colors ${
                  opp.is_saved
                    ? 'border-light-primary bg-light-primary-container text-light-on-primary-container'
                    : 'border-light-outline-variant bg-light-surface text-light-on-surface hover:bg-light-surface-container-low'
                }`}
              >
                <Bookmark
                  className={`w-4 h-4 ${opp.is_saved ? 'fill-light-primary text-light-primary' : ''}`}
                />
                <span>{opp.is_saved ? 'Saved' : 'Save'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-[1200px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
        {/* Hero Identity Card */}
        <section className="bg-light-surface border border-light-outline-variant rounded-md p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 cf-enter">
          <div className="flex items-start gap-4 min-w-0">
            <div className="w-14 h-14 rounded-md bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0 font-headline text-headline-md">
              {getInitials(opp.organizer_name || opp.title)}
            </div>
            <div className="flex flex-col gap-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-label text-label-lg text-light-primary">
                  {opp.organizer_name}
                </span>
                <span className="text-light-outline-variant">·</span>
                <span className="font-label text-label-md text-light-on-surface-variant capitalize">
                  {(opp.category || '').replace('_', ' ')}
                </span>
                <StatusBadge status={opp.computed_status} />
                {opp.college && (
                  <span className="font-label text-label-md bg-light-surface-container text-light-on-surface-variant px-2 py-0.5 rounded-sm">
                    {opp.college}
                  </span>
                )}
              </div>

              <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
                {opp.title}
              </h1>

              <div className="flex flex-wrap items-center gap-4 font-label text-label-md text-light-on-surface-variant">
                <span className="inline-flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5" />
                  {opp.organizer_name}
                </span>
                {opp.venue && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    {opp.venue}
                  </span>
                )}
                {opp.online_link && (
                  <a
                    href={opp.online_link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-light-primary hover:underline"
                  >
                    <span>Online link</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-5 shrink-0 border-t md:border-t-0 pt-4 md:pt-0 border-light-outline-variant">
            <div className="text-left md:text-right">
              <p className="font-label text-label-md text-light-on-surface-variant">
                Application deadline
              </p>
              <p className="font-title text-title-lg text-light-on-surface tabular-nums mt-0.5">
                {isNullDeadline
                  ? 'Not specified'
                  : opp.deadline_at
                  ? new Date(opp.deadline_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : 'Rolling'}
              </p>
            </div>
            <div className="h-10 w-px bg-light-outline-variant" />
            <div className="text-left md:text-right">
              <p className="font-label text-label-md text-light-on-surface-variant">Start date</p>
              <p className="font-title text-title-lg text-light-on-surface tabular-nums mt-0.5">
                {opp.start_at
                  ? new Date(opp.start_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : 'TBD'}
              </p>
            </div>
          </div>
        </section>

        {/* Two-Column Detail Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column (8 cols) */}
          <div className="lg:col-span-8 flex flex-col gap-6 cf-enter" style={{ animationDelay: '40ms' }}>
            <section className="bg-light-surface border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                About the opportunity
              </h2>
              <p className="font-body text-body-lg text-light-on-surface-variant leading-relaxed whitespace-pre-line">
                {opp.description}
              </p>
            </section>

            <section className="bg-light-surface border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Eligibility &amp; requirements
              </h2>

              {opp.eligibility_text && (
                <p className="font-body text-body-md text-light-on-surface bg-light-surface-container-low border border-light-outline-variant rounded p-3.5">
                  {opp.eligibility_text}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-4">
                  <p className="font-label text-label-md text-light-on-surface-variant">
                    Eligible academic years
                  </p>
                  <p className="font-title text-title-md text-light-on-surface mt-1">
                    {opp.allowed_years && opp.allowed_years.length > 0
                      ? opp.allowed_years.map((y) => `Year ${y}`).join(', ')
                      : 'All undergraduate & graduate years'}
                  </p>
                </div>
                <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-4">
                  <p className="font-label text-label-md text-light-on-surface-variant">
                    Eligible departments
                  </p>
                  <p className="font-title text-title-md text-light-on-surface mt-1">
                    {opp.allowed_depts && opp.allowed_depts.length > 0
                      ? opp.allowed_depts.join(', ')
                      : 'All engineering & science departments'}
                  </p>
                </div>
              </div>

              {opp.strict_eligibility && (
                <div className="p-3.5 rounded bg-light-error-container border border-light-outline-variant font-label text-label-md text-light-on-error-container flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Strict verification enforced: applications are automatically blocked if your academic year or department does not match.
                  </span>
                </div>
              )}

              {opp.required_skills && opp.required_skills.length > 0 && (
                <div className="pt-2">
                  <p className="font-label text-label-lg text-light-on-surface mb-2.5">
                    Required competencies
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {opp.required_skills.map((skill, i) => {
                      const isMatched = fit?.matched_skills?.some(
                        (ms) => ms.toLowerCase() === skill.toLowerCase()
                      );
                      return (
                        <span
                          key={i}
                          className={`font-label text-label-md px-2.5 py-1 rounded-sm ${
                            isMatched
                              ? 'bg-light-primary-container text-light-on-primary-container'
                              : 'bg-light-surface-container text-light-on-surface-variant'
                          }`}
                        >
                          {skill}
                          {isMatched ? ' · Matched' : ''}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Right Sidebar (4 cols) */}
          <aside className="lg:col-span-4 flex flex-col gap-5 cf-enter" style={{ animationDelay: '80ms' }}>
            {/* Fit Breakdown */}
            {role === 'student' ? (
              <section className="bg-light-surface border border-light-outline-variant rounded-md p-5 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-title text-title-lg text-light-on-surface">
                    Fit Analysis
                  </h2>
                  {fit && (
                    <span
                      className={`font-mono text-mono-sm px-2.5 py-1 rounded-sm tabular-nums ${
                        fit.label === 'Strong'
                          ? 'bg-success-container text-on-success-container'
                          : fit.label === 'Partial'
                          ? 'bg-warning-container text-on-warning-container'
                          : 'bg-light-error-container text-light-on-error-container'
                      }`}
                    >
                      {fit.score}/100 · {fit.label}
                    </span>
                  )}
                </div>

                {fitLoading ? (
                  <div className="py-6 text-center font-label text-label-md text-light-on-surface-variant">
                    Computing profile match...
                  </div>
                ) : fit ? (
                  <>
                    <div className="w-full h-2 bg-light-surface-container rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          fit.label === 'Strong'
                            ? 'bg-success'
                            : fit.label === 'Partial'
                            ? 'bg-warning'
                            : 'bg-light-error'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, fit.score))}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between font-label text-label-md">
                      <span className="text-light-on-surface-variant">Academic eligibility</span>
                      <span
                        className={
                          fit.is_eligible ? 'text-on-success-container' : 'text-light-on-error-container'
                        }
                      >
                        {fit.is_eligible ? 'Verified' : 'Mismatch'}
                      </span>
                    </div>

                    <div className="border-t border-light-outline-variant pt-3 flex flex-col gap-2">
                      <p className="font-label text-label-md text-light-on-surface">
                        Matched skills ({fit.matched_skills.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {fit.matched_skills.length > 0 ? (
                          fit.matched_skills.map((s, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm font-label text-label-md bg-success-container text-on-success-container"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              {s}
                            </span>
                          ))
                        ) : (
                          <span className="font-label text-label-md text-light-on-surface-variant italic">
                            None matched yet
                          </span>
                        )}
                      </div>
                    </div>

                    {fit.missing_skills.length > 0 && (
                      <div className="flex flex-col gap-2">
                        <p className="font-label text-label-md text-light-on-surface">
                          Missing skills ({fit.missing_skills.length})
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {fit.missing_skills.map((s, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm font-label text-label-md bg-light-error-container text-light-on-error-container"
                            >
                              <XCircle className="w-3 h-3" />
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {fit.reasons && fit.reasons.length > 0 && (
                      <div className="border-t border-light-outline-variant pt-3">
                        <p className="font-label text-label-md text-light-on-surface mb-1.5">
                          Match explanation
                        </p>
                        <ul className="space-y-1 font-body text-body-md text-light-on-surface-variant">
                          {fit.reasons.map((r, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="text-light-primary mt-0.5">•</span>
                              <span>{r}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {fit.availability_note && (
                      <div className="p-2.5 rounded bg-light-surface-container-low border border-light-outline-variant font-label text-label-md text-light-on-surface-variant">
                        {fit.availability_note}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="py-3 text-center space-y-2">
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      Complete your student skills profile to see your personalized match analysis.
                    </p>
                    <Link
                      to="/profile"
                      className="inline-block font-label text-label-lg text-light-primary hover:underline"
                    >
                      Complete profile →
                    </Link>
                  </div>
                )}
              </section>
            ) : (
              <section className="bg-light-surface border border-light-outline-variant rounded-md p-5 text-center space-y-1.5">
                <h2 className="font-title text-title-md text-light-on-surface">Fit Intelligence</h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Sign in with a student account to evaluate your automated skill fit and eligibility.
                </p>
              </section>
            )}

            {/* Application / Registration Action Card */}
            <section className="bg-light-surface border border-light-outline-variant rounded-md p-5 flex flex-col gap-4">
              <h2 className="font-title text-title-lg text-light-on-surface">
                {opp.category === 'internship' ? 'Application Status' : 'Event Registration'}
              </h2>

              <div className="space-y-2 font-label text-label-md border-b border-light-outline-variant pb-3">
                <div className="flex justify-between">
                  <span className="text-light-on-surface-variant">Deadline</span>
                  <span className="font-mono text-light-on-surface tabular-nums">
                    {isNullDeadline
                      ? 'Not specified'
                      : opp.deadline_at
                      ? new Date(opp.deadline_at).toLocaleString()
                      : 'Open'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-light-on-surface-variant">Starts</span>
                  <span className="font-mono text-light-on-surface tabular-nums">
                    {new Date(opp.start_at).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {opp.category === 'internship' ? (
                opp.application_status ? (
                  <div className="p-3.5 bg-light-surface-container-low border border-light-outline-variant rounded flex items-center justify-between">
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      Application submitted
                    </span>
                    <StatusBadge status={opp.application_status} />
                  </div>
                ) : isNullDeadline ? (
                  <div className="p-3 bg-warning-container rounded font-label text-label-md text-on-warning-container flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Applications are blocked because no deadline was specified by the organizer.
                    </span>
                  </div>
                ) : isExpired ? (
                  <div className="p-3 bg-light-surface-container rounded font-label text-label-md text-light-on-surface-variant text-center">
                    Applications closed (deadline passed or listing closed).
                  </div>
                ) : role === 'student' ? (
                  <button
                    type="button"
                    onClick={() => setShowApplyModal(true)}
                    className="w-full py-2.5 px-4 rounded bg-light-primary text-light-on-primary hover:bg-light-on-primary-container active:scale-[0.98] font-label text-label-lg transition-all duration-state-change"
                  >
                    Apply for internship
                  </button>
                ) : (
                  <p className="font-body text-body-md text-light-on-surface-variant text-center">
                    Sign in with a student account to apply directly.
                  </p>
                )
              ) : myTicket ? (
                <div className="p-4 bg-success-container rounded space-y-2.5">
                  <div className="flex items-center gap-2 font-title text-title-md text-on-success-container">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>You&apos;re registered</span>
                  </div>
                  <div className="flex items-center justify-between font-label text-label-md">
                    <span className="text-on-success-container">Ticket code</span>
                    <span className="font-mono text-mono-sm bg-light-surface text-light-on-surface border border-light-outline-variant px-2 py-1 rounded-sm">
                      {myTicket.ticket_code}
                    </span>
                  </div>
                  {myTicket.payment_status === 'paid_upi' && (
                    <p className="font-mono text-mono-sm text-on-success-container bg-light-surface/80 rounded px-2.5 py-1.5">
                      ₹{myTicket.amount_paid} paid · Ref: {myTicket.payment_reference}
                    </p>
                  )}
                </div>
              ) : isNullDeadline ? (
                <div className="p-3 bg-warning-container rounded font-label text-label-md text-on-warning-container flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Registration blocked — no deadline was specified by the organizer.</span>
                </div>
              ) : isExpired ? (
                <div className="p-3 bg-light-surface-container rounded font-label text-label-md text-light-on-surface-variant text-center">
                  Registrations closed (event ended or deadline passed).
                </div>
              ) : role === 'student' ? (
                <div className="space-y-2.5">
                  {opp.is_paid && opp.fee_amount > 0 && (
                    <div className="flex items-center justify-between bg-warning-container rounded px-3 py-2 font-label text-label-md text-on-warning-container">
                      <span className="inline-flex items-center gap-1.5">
                        <CreditCard className="w-3.5 h-3.5" />
                        Registration fee
                      </span>
                      <span className="font-mono text-mono-sm tabular-nums">₹{opp.fee_amount}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowCheckoutModal(true)}
                    className="w-full py-2.5 px-4 rounded bg-light-primary text-light-on-primary hover:bg-light-on-primary-container active:scale-[0.98] font-label text-label-lg transition-all flex items-center justify-center gap-2"
                  >
                    <TicketIcon className="w-4 h-4" />
                    <span>
                      {opp.is_paid ? `Register & pay ₹${opp.fee_amount}` : 'Register for event'}
                    </span>
                  </button>

                  {opp.registration_link && (
                    <a
                      href={opp.registration_link}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full py-2 px-4 rounded border border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low text-light-on-surface font-label text-label-md transition-colors flex items-center justify-center gap-1.5"
                    >
                      <span>External Google Form</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              ) : (
                <p className="font-body text-body-md text-light-on-surface-variant text-center">
                  Sign in with a student account to register.
                </p>
              )}
            </section>
          </aside>
        </div>
      </div>

      {/* MODAL 1: Executive Summary */}
      {showSummaryModal && (
        <div
          className="fixed inset-0 bg-light-inverse-surface/40 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-light-surface border border-light-outline-variant rounded-md max-w-lg w-full p-6 shadow-xl cf-enter">
            <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-light-primary" />
                <h3 className="font-title text-title-lg text-light-on-surface">
                  Executive summary
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSummaryModal(false)}
                aria-label="Close summary"
                className="p-1 rounded text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {summaryLoading ? (
              <div className="py-8 text-center font-body text-body-md text-light-on-surface-variant">
                Generating structured summary...
              </div>
            ) : summary ? (
              <div className="space-y-3.5">
                <div>
                  <h4 className="font-label text-label-md text-light-on-surface-variant mb-1">
                    Purpose
                  </h4>
                  <p className="font-body text-body-md text-light-on-surface bg-light-surface-container-low p-3 rounded border border-light-outline-variant">
                    {summary.purpose}
                  </p>
                </div>
                <div>
                  <h4 className="font-label text-label-md text-light-on-surface-variant mb-1">
                    Eligibility requirements
                  </h4>
                  <p className="font-body text-body-md text-light-on-surface bg-light-surface-container-low p-3 rounded border border-light-outline-variant">
                    {summary.eligibility}
                  </p>
                </div>
                <div>
                  <h4 className="font-label text-label-md text-light-on-surface-variant mb-1">
                    Key benefits &amp; mentorship
                  </h4>
                  <p className="font-body text-body-md text-light-on-surface bg-light-surface-container-low p-3 rounded border border-light-outline-variant">
                    {summary.benefits}
                  </p>
                </div>
                <div>
                  <h4 className="font-label text-label-md text-light-on-surface-variant mb-1.5">
                    Required skills
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {summary.required_skills.map((s, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-0.5 bg-light-primary-container text-light-on-primary-container rounded-sm font-label text-label-md"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="font-label text-label-md text-light-on-surface-variant mb-1">
                    Key deadlines
                  </h4>
                  <p className="font-body text-body-md text-light-on-surface bg-light-surface-container-low p-3 rounded border border-light-outline-variant">
                    {summary.key_deadlines}
                  </p>
                </div>
              </div>
            ) : null}

            <div className="mt-6 pt-3 border-t border-light-outline-variant flex justify-end">
              <button
                type="button"
                onClick={() => setShowSummaryModal(false)}
                className="px-4 py-2 bg-light-surface border border-light-outline-variant hover:bg-light-surface-container-low text-light-on-surface font-label text-label-lg rounded"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Apply Modal */}
      {showApplyModal && (
        <div
          className="fixed inset-0 bg-light-inverse-surface/40 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-light-surface border border-light-outline-variant rounded-md max-w-lg w-full p-6 shadow-xl cf-enter">
            <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant mb-4">
              <h3 className="font-title text-title-lg text-light-on-surface">
                Apply to {opp.title}
              </h3>
              <button
                type="button"
                onClick={() => setShowApplyModal(false)}
                aria-label="Close application modal"
                className="p-1 rounded text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {applyError && (
              <div className="mb-4 p-3 rounded bg-light-error-container font-label text-label-md text-light-on-error-container">
                {applyError}
              </div>
            )}

            <form onSubmit={handleApplySubmit} className="space-y-4">
              <div className="p-3 bg-light-surface-container-low border border-light-outline-variant rounded font-body text-body-md text-light-on-surface-variant">
                <strong className="text-light-on-surface block mb-0.5">
                  Profile &amp; resume auto-attached
                </strong>
                Your verified skills, projects, and contact info will be shared directly with{' '}
                {opp.organizer_name}.
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  Short note / pitch (optional)
                </span>
                <textarea
                  rows={4}
                  value={applyNote}
                  onChange={(e) => setApplyNote(e.target.value)}
                  placeholder="Highlight a relevant project or motivation..."
                  className="w-full p-3 rounded border border-light-outline-variant bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
                />
              </label>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="px-4 py-2 bg-light-surface border border-light-outline-variant hover:bg-light-surface-container-low text-light-on-surface font-label text-label-lg rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingApply}
                  className="px-4 py-2 bg-light-primary hover:bg-light-on-primary-container text-light-on-primary font-label text-label-lg rounded disabled:opacity-50"
                >
                  {submittingApply ? 'Submitting...' : 'Submit application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Event Checkout */}
      {showCheckoutModal && opp && (
        <EventCheckoutModal
          opp={opp}
          currentUser={user}
          onClose={() => setShowCheckoutModal(false)}
          onSuccess={handleCheckoutSuccess}
        />
      )}
    </div>
  );
};
