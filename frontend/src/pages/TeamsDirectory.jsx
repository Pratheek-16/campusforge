import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EmptyState } from '../components/EmptyState';
import {
  Users,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  UserPlus,
  X,
} from 'lucide-react';

function getInitials(name) {
  if (!name) return 'TM';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const TeamsDirectory = () => {
  const { user, role } = useAuth();
  const { showToast } = useToast();

  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [capacityFilter, setCapacityFilter] = useState('all'); // all | open
  const [requestedIds, setRequestedIds] = useState([]);

  // Create Team Form State
  const [teamForm, setTeamForm] = useState({
    name: '',
    description: '',
    required_skills: [],
    max_size: 4,
  });
  const [skillInput, setSkillInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchTeams = async () => {
    setLoading(true);
    try {
      const data = await api.getTeams();
      setTeams(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load teams:', err);
      showToast('Failed to load teams', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();
  }, []);

  const filteredTeams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return teams.filter((t) => {
      const memberCount = t.members?.length || 0;
      const matchesCap = capacityFilter === 'all' || memberCount < t.max_size;
      const matchesQ =
        !q ||
        t.name?.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        t.owner_name?.toLowerCase().includes(q) ||
        (t.required_skills || []).some((s) => s.toLowerCase().includes(q)) ||
        (t.missing_skills || []).some((s) => s.toLowerCase().includes(q));
      return matchesCap && matchesQ;
    });
  }, [teams, searchQuery, capacityFilter]);

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      await api.createTeam(teamForm);
      setShowCreateModal(false);
      setTeamForm({ name: '', description: '', required_skills: [], max_size: 4 });
      await fetchTeams();
      showToast('Team created! You are the team leader.');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinRequest = async (team) => {
    try {
      await api.sendJoinRequest(team.id);
      setRequestedIds((prev) => [...prev, team.id]);
      showToast(`Join request sent to ${team.name}`);
    } catch (err) {
      showToast(err.message || 'Could not send join request', 'error');
    }
  };

  const addSkill = (e) => {
    e.preventDefault();
    const val = skillInput.trim();
    if (val && !teamForm.required_skills.includes(val)) {
      setTeamForm({
        ...teamForm,
        required_skills: [...teamForm.required_skills, val],
      });
      setSkillInput('');
    }
  };

  const removeSkill = (s) => {
    setTeamForm({
      ...teamForm,
      required_skills: teamForm.required_skills.filter((item) => item !== s),
    });
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 cf-enter">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Teams Directory
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant max-w-2xl">
            Collaborate with peers, detect missing skill bottlenecks, and recruit qualified candidates with rule-based verification.
          </p>
        </div>

        {role === 'student' && (
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-light-primary hover:bg-light-on-primary-container text-light-on-primary font-label text-label-lg rounded transition-colors shrink-0 self-start md:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Create team</span>
          </button>
        )}
      </section>

      {/* Search & Filter Bar */}
      <section
        className="bg-light-surface border border-light-outline-variant rounded-md p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 cf-enter"
        style={{ animationDelay: '40ms' }}
      >
        <div className="relative flex items-center w-full md:max-w-md">
          <Search className="w-4 h-4 text-light-on-surface-variant absolute left-3.5 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search teams, leaders, or required skills..."
            className="w-full pl-10 pr-4 py-2 bg-light-surface border border-light-outline-variant rounded text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
          />
        </div>

        <div className="flex items-center gap-3">
          <select
            value={capacityFilter}
            onChange={(e) => setCapacityFilter(e.target.value)}
            aria-label="Filter by availability"
            className="py-2 pl-3 pr-8 bg-light-surface border border-light-outline-variant rounded font-label text-label-lg text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
          >
            <option value="all">All Teams</option>
            <option value="open">Recruiting Only</option>
          </select>

          <span className="font-label text-label-md text-light-on-surface-variant tabular-nums">
            {filteredTeams.length} {filteredTeams.length === 1 ? 'team' : 'teams'}
          </span>
        </div>
      </section>

      {/* Teams Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-56 bg-light-surface border border-light-outline-variant rounded-md cf-skeleton"
            />
          ))}
        </div>
      ) : filteredTeams.length === 0 ? (
        <EmptyState
          icon={Users}
          title={teams.length === 0 ? 'No teams active yet' : 'No matching teams'}
          description={
            teams.length === 0
              ? 'Create a team to assemble members, detect missing skills, and build collaborative projects.'
              : 'Try clearing your search query or switching to All Teams.'
          }
          actionLabel={teams.length === 0 ? 'Create the first team' : 'Reset filters'}
          onAction={() => {
            if (teams.length === 0) setShowCreateModal(true);
            else {
              setSearchQuery('');
              setCapacityFilter('all');
            }
          }}
        />
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch">
          {filteredTeams.map((t, idx) => {
            const memberCount = t.members?.length || 0;
            const isFull = memberCount >= t.max_size;
            const isMember = t.members?.some((m) => m.user_id === user?.id);
            const isRequested = requestedIds.includes(t.id);

            return (
              <article
                key={t.id}
                style={{ animationDelay: `${idx * 30}ms` }}
                className="cf-enter bg-light-surface border border-light-outline-variant hover:border-light-primary rounded-md p-5 flex flex-col justify-between gap-4 transition-colors duration-card-hover h-full"
              >
                <div className="flex flex-col gap-3">
                  <header className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-label text-label-md text-light-on-surface-variant truncate">
                        Leader: {t.owner_name}
                      </p>
                      <Link
                        to={`/teams/${t.id}`}
                        className="font-title text-title-lg text-light-on-surface hover:text-light-primary transition-colors block mt-0.5 truncate"
                      >
                        {t.name}
                      </Link>
                    </div>
                    <span
                      className={`font-mono text-mono-sm px-2 py-0.5 rounded-sm tabular-nums shrink-0 ${
                        isFull
                          ? 'bg-light-surface-container text-light-on-surface-variant'
                          : 'bg-success-container text-on-success-container'
                      }`}
                    >
                      {memberCount}/{t.max_size} {isFull ? 'full' : 'spots'}
                    </span>
                  </header>

                  <p className="font-body text-body-md text-light-on-surface-variant line-clamp-2">
                    {t.description || 'No description provided.'}
                  </p>

                  {/* Skill Coverage Summary */}
                  <div className="pt-2 border-t border-light-outline-variant flex flex-col gap-2">
                    <div className="flex items-center justify-between font-label text-label-md">
                      <span className="inline-flex items-center gap-1 text-on-success-container">
                        <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                        {t.covered_skills?.length || 0} covered
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 ${
                          t.missing_skills?.length > 0 ? 'text-warning' : 'text-light-on-surface-variant'
                        }`}
                      >
                        <AlertCircle className="w-3.5 h-3.5" />
                        {t.missing_skills?.length || 0} missing
                      </span>
                    </div>

                    {t.missing_skills && t.missing_skills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {t.missing_skills.slice(0, 3).map((m, i) => (
                          <span
                            key={i}
                            className="font-label text-label-md bg-light-primary-container text-light-on-primary-container px-2 py-0.5 rounded-sm"
                          >
                            Need: {m}
                          </span>
                        ))}
                        {t.missing_skills.length > 3 && (
                          <span className="font-mono text-mono-sm text-light-on-surface-variant px-1">
                            +{t.missing_skills.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <footer className="pt-3.5 border-t border-light-outline-variant flex items-center justify-between gap-2">
                  {/* Member Avatars */}
                  <div className="flex items-center">
                    {(t.members || []).slice(0, 4).map((m) => (
                      <div
                        key={m.user_id}
                        title={m.name}
                        className="w-7 h-7 rounded-full bg-light-primary-container text-light-on-primary-container border border-light-surface flex items-center justify-center font-label text-label-md -ml-1.5 first:ml-0"
                      >
                        {getInitials(m.name)}
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {role === 'student' && !isMember && !isFull && (
                      <button
                        type="button"
                        disabled={isRequested}
                        onClick={() => handleJoinRequest(t)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded font-label text-label-md transition-colors ${
                          isRequested
                            ? 'bg-light-primary-container text-light-on-primary-container cursor-default'
                            : 'border border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low text-light-on-surface'
                        }`}
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>{isRequested ? 'Requested' : 'Join'}</span>
                      </button>
                    )}

                    <Link
                      to={`/teams/${t.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-light-primary text-light-on-primary hover:bg-light-on-primary-container font-label text-label-lg transition-colors"
                    >
                      <span>Workspace</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </footer>
              </article>
            );
          })}
        </section>
      )}

      {/* CREATE TEAM MODAL */}
      {showCreateModal && (
        <div
          className="fixed inset-0 bg-light-inverse-surface/40 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-light-surface border border-light-outline-variant rounded-md max-w-lg w-full p-6 shadow-xl cf-enter">
            <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant mb-4">
              <h3 className="font-title text-title-lg text-light-on-surface">
                Create project team
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Close modal"
                className="p-1 rounded text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="mb-4 p-3 rounded bg-light-error-container font-label text-label-md text-light-on-error-container">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">Team name *</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. SmartCampus Navigator"
                  value={teamForm.name}
                  onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  Project purpose / goal
                </span>
                <textarea
                  rows={2}
                  placeholder="What is your team building or competing for?"
                  value={teamForm.description}
                  onChange={(e) => setTeamForm({ ...teamForm, description: e.target.value })}
                  className="w-full p-3 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  Target team size (2–10)
                </span>
                <input
                  type="number"
                  min={2}
                  max={10}
                  value={teamForm.max_size}
                  onChange={(e) =>
                    setTeamForm({ ...teamForm, max_size: parseInt(e.target.value, 10) || 4 })
                  }
                  className="w-32 px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface font-mono tabular-nums"
                />
              </label>

              <div className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  Required skills for project
                </span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. Flutter, Rust, Python, UI/UX"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') addSkill(e);
                    }}
                    className="flex-1 px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                  />
                  <button
                    type="button"
                    onClick={addSkill}
                    className="px-3 py-2 bg-light-surface-container hover:bg-light-surface-container-high border border-light-outline-variant rounded font-label text-label-md text-light-on-surface"
                  >
                    Add
                  </button>
                </div>
                {teamForm.required_skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {teamForm.required_skills.map((s, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-0.5 bg-light-primary-container text-light-on-primary-container rounded-sm font-label text-label-md inline-flex items-center gap-1"
                      >
                        {s}
                        <button
                          type="button"
                          onClick={() => removeSkill(s)}
                          aria-label={`Remove ${s}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 bg-light-surface border border-light-outline-variant hover:bg-light-surface-container-low text-light-on-surface rounded font-label text-label-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-light-primary hover:bg-light-on-primary-container text-light-on-primary rounded font-label text-label-lg disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Create team'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
