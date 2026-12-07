import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import {
  Bookmark,
  Send,
  Users,
  CheckSquare,
  Clock,
  Calendar,
  ArrowRight,
  Inbox,
  Ticket,
  MapPin,
  Copy,
  CheckCircle2,
} from 'lucide-react';

export const PersonalDashboard = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState(null);
  const [myTickets, setMyTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedTicket, setCopiedTicket] = useState(null);

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const [data, tickets] = await Promise.all([
        api.getDashboard(),
        api.getMyTickets().catch(() => []),
      ]);
      setDashboard(data);
      setMyTickets(Array.isArray(tickets) ? tickets : []);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
      showToast('Failed to load personal dashboard', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleRequestAction = async (requestId, choice) => {
    try {
      await api.updateTeamRequest(requestId, choice);
      showToast(`Team request ${choice}`);
      fetchDashboard();
    } catch (err) {
      showToast(`Action failed: ${err.message}`, 'error');
    }
  };

  const handleCopyTicket = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedTicket(code);
    showToast(`Copied ticket ${code}`);
    setTimeout(() => setCopiedTicket(null), 2000);
  };

  if (loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
        <div className="h-20 bg-light-surface border border-light-outline-variant rounded-md cf-skeleton" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-72 bg-light-surface border border-light-outline-variant rounded-md cf-skeleton" />
          <div className="lg:col-span-4 h-72 bg-light-surface border border-light-outline-variant rounded-md cf-skeleton" />
        </div>
      </div>
    );
  }

  const {
    saved_opportunities = [],
    applications = [],
    teams = [],
    my_tasks = [],
    upcoming_deadlines = [],
    pending_actions = [],
  } = dashboard || {};

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      {/* Greeting Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 cf-enter">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Welcome back, {user?.name || 'Student'}
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant mt-1">
            {upcoming_deadlines.length} upcoming deadline{upcoming_deadlines.length === 1 ? '' : 's'} in the next 14 days ·{' '}
            {my_tasks.length} assigned task{my_tasks.length === 1 ? '' : 's'} ·{' '}
            {applications.length} application{applications.length === 1 ? '' : 's'}
          </p>
        </div>
        <Link
          to="/opportunities"
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-on-primary-container font-label text-label-lg transition-colors shrink-0 self-start md:self-auto"
        >
          <span>Browse opportunities</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </section>

      {/* Pending Team Invitations & Join Requests */}
      {pending_actions.length > 0 && (
        <section className="bg-light-primary-container border border-light-outline-variant rounded-md p-5 flex flex-col gap-3 cf-enter">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-primary-container flex items-center gap-2">
              <Inbox className="w-4 h-4 text-light-primary" />
              Pending team invitations &amp; requests ({pending_actions.length})
            </h2>
          </div>
          <div className="space-y-2.5">
            {pending_actions.map((act) => (
              <div
                key={act.request_id}
                className="bg-light-surface border border-light-outline-variant rounded p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="font-title text-title-md text-light-on-surface">
                    {act.type === 'invite' ? 'Invitation to join' : 'Join request for'}{' '}
                    {act.team_name}
                  </p>
                  <p className="font-label text-label-md text-light-on-surface-variant">
                    {act.user_name} · Requested {new Date(act.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleRequestAction(act.request_id, 'declined')}
                    className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low text-light-on-surface font-label text-label-md transition-colors"
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRequestAction(act.request_id, 'accepted')}
                    className="px-3 py-1.5 rounded bg-light-primary hover:bg-light-on-primary-container text-light-on-primary font-label text-label-md transition-colors"
                  >
                    Accept
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main 12-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns */}
        <div className="lg:col-span-8 flex flex-col gap-6 cf-enter" style={{ animationDelay: '40ms' }}>
          {/* Applications Table */}
          <section className="bg-light-surface border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-light-on-surface flex items-center gap-2">
                <Send className="w-5 h-5 text-light-primary" />
                My Applications
              </h2>
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                {applications.length} total
              </span>
            </div>

            {applications.length === 0 ? (
              <EmptyState
                icon={Send}
                title="No applications submitted yet"
                description="Discover an internship that matches your skills and submit your application."
                actionLabel="Browse opportunities"
                onAction={() => navigate('/opportunities')}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline-variant font-label text-label-md text-light-on-surface-variant">
                      <th className="pb-2.5 font-medium">Opportunity</th>
                      <th className="pb-2.5 font-medium">Skill match</th>
                      <th className="pb-2.5 font-medium">Applied</th>
                      <th className="pb-2.5 font-medium text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant font-body text-body-md">
                    {applications.map((app) => (
                      <tr key={app.id} className="hover:bg-light-surface-container-low/60">
                        <td className="py-3 pr-3 font-medium text-light-on-surface">
                          <Link
                            to={`/opportunities/${app.opportunity_id}`}
                            className="hover:text-light-primary transition-colors"
                          >
                            {app.opportunity_title}
                          </Link>
                        </td>
                        <td className="py-3 pr-3 font-mono text-mono-sm text-on-success-container tabular-nums">
                          {app.matched_skill_count} matched
                        </td>
                        <td className="py-3 pr-3 text-light-on-surface-variant tabular-nums">
                          {new Date(app.applied_at).toLocaleDateString()}
                        </td>
                        <td className="py-3 text-right">
                          <StatusBadge status={app.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* My Project Teams */}
          <section className="bg-light-surface border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-light-on-surface flex items-center gap-2">
                <Users className="w-5 h-5 text-light-primary" />
                My Project Teams ({teams.length})
              </h2>
              <Link to="/teams" className="font-label text-label-lg text-light-primary hover:underline">
                Explore teams →
              </Link>
            </div>

            {teams.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No active teams"
                description="Join an existing team or create your own project team to collaborate."
                actionLabel="Explore teams"
                onAction={() => navigate('/teams')}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {teams.map((t) => (
                  <Link
                    key={t.id}
                    to={`/teams/${t.id}`}
                    className="bg-light-surface-container-low border border-light-outline-variant hover:border-light-primary rounded p-4 flex flex-col justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-title text-title-md text-light-on-surface">{t.name}</span>
                      <span className="font-mono text-mono-sm bg-light-surface border border-light-outline-variant px-2 py-0.5 rounded-sm tabular-nums shrink-0">
                        {t.members?.length || 0}/{t.max_size}
                      </span>
                    </div>
                    <div className="flex items-center justify-between font-label text-label-md">
                      <span
                        className={
                          t.missing_skills?.length > 0
                            ? 'text-warning'
                            : 'text-on-success-container'
                        }
                      >
                        {t.missing_skills?.length || 0} missing skill(s)
                      </span>
                      <span className="text-light-primary">Open workspace →</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* My Event Tickets */}
          {myTickets.length > 0 && (
            <section className="bg-light-surface border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-md text-light-on-surface flex items-center gap-2">
                  <Ticket className="w-5 h-5 text-light-primary" />
                  My Event Tickets ({myTickets.length})
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {myTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="rounded border border-light-outline-variant bg-light-surface-container-low p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/opportunities/${ticket.opportunity_id}`}
                          className="font-title text-title-md text-light-on-surface hover:text-light-primary leading-snug"
                        >
                          {ticket.opportunity_title}
                        </Link>
                        <span
                          className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-sm font-label text-label-md capitalize ${
                            ticket.status === 'confirmed'
                              ? 'bg-success-container text-on-success-container'
                              : ticket.status === 'cancelled'
                              ? 'bg-light-error-container text-light-on-error-container'
                              : 'bg-warning-container text-on-warning-container'
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {ticket.status}
                        </span>
                      </div>

                      {ticket.event_venue && (
                        <div className="flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span>{ticket.event_venue}</span>
                        </div>
                      )}
                      {ticket.event_start_at && (
                        <div className="flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant">
                          <Calendar className="w-3.5 h-3.5 shrink-0" />
                          <span>{new Date(ticket.event_start_at).toLocaleDateString()}</span>
                        </div>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-light-outline-variant flex items-center justify-between gap-2">
                      <span className="font-label text-label-md text-light-on-surface-variant capitalize">
                        {ticket.payment_status?.replace('_', ' ')}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyTicket(ticket.ticket_code)}
                        className="inline-flex items-center gap-1.5 font-mono text-mono-sm bg-light-surface border border-light-outline-variant px-2 py-0.5 rounded-sm text-light-on-surface hover:border-light-primary"
                        title="Copy ticket code"
                      >
                        <span>{ticket.ticket_code}</span>
                        {copiedTicket === ticket.ticket_code ? (
                          <CheckCircle2 className="w-3 h-3 text-success" />
                        ) : (
                          <Copy className="w-3 h-3 text-light-on-surface-variant" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right 4 Columns */}
        <div className="lg:col-span-4 flex flex-col gap-6 cf-enter" style={{ animationDelay: '80ms' }}>
          {/* Critical Deadlines */}
          <section className="bg-light-surface border border-light-outline-variant rounded-md p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg text-light-on-surface flex items-center gap-2">
                <Clock className="w-4 h-4 text-warning" />
                Upcoming Deadlines
              </h2>
              <span className="font-mono text-mono-sm text-light-on-surface-variant">14d</span>
            </div>

            {upcoming_deadlines.length === 0 ? (
              <p className="font-body text-body-md text-light-on-surface-variant py-3 text-center">
                No upcoming deadlines in the next 14 days.
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-light-outline-variant">
                {upcoming_deadlines.map((item, idx) => (
                  <div key={idx} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-label text-label-lg text-light-on-surface truncate">
                        {item.title}
                      </p>
                      <p className="font-label text-label-md text-light-on-surface-variant capitalize">
                        {item.type} · {item.category}
                      </p>
                    </div>
                    <span className="font-mono text-mono-sm bg-warning-container text-on-warning-container px-2 py-0.5 rounded-sm tabular-nums shrink-0">
                      {new Date(item.deadline).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Saved Opportunities */}
          <section className="bg-light-surface border border-light-outline-variant rounded-md p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg text-light-on-surface flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-light-primary" />
                Saved ({saved_opportunities.length})
              </h2>
              <span className="font-label text-label-md text-light-on-surface-variant">
                Live status
              </span>
            </div>

            {saved_opportunities.length === 0 ? (
              <p className="font-body text-body-md text-light-on-surface-variant py-3 text-center">
                Bookmark opportunities to track deadlines here.
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {saved_opportunities.map((opp) => (
                  <Link
                    key={opp.id}
                    to={`/opportunities/${opp.id}`}
                    className="border border-light-outline-variant hover:border-light-primary rounded p-3.5 flex flex-col gap-1.5 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-md text-light-on-surface-variant truncate">
                        {opp.organizer_name}
                      </span>
                      <StatusBadge status={opp.computed_status} />
                    </div>
                    <p className="font-title text-title-md text-light-on-surface line-clamp-1">
                      {opp.title}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Assigned Tasks */}
          <section className="bg-light-surface border border-light-outline-variant rounded-md p-5 flex flex-col gap-3">
            <h2 className="font-title text-title-lg text-light-on-surface flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-light-primary" />
              Assigned Tasks ({my_tasks.length})
            </h2>

            {my_tasks.length === 0 ? (
              <p className="font-body text-body-md text-light-on-surface-variant py-3 text-center">
                No pending tasks assigned to you yet.
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-light-outline-variant">
                {my_tasks.map((task) => (
                  <div key={task.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-label text-label-lg text-light-on-surface truncate">
                        {task.title}
                      </p>
                      <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        Due {new Date(task.deadline).toLocaleDateString()}
                      </p>
                    </div>
                    <StatusBadge status={task.status} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
