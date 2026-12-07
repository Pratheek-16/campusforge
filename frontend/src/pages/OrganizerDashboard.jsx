import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { Plus, Filter, X } from 'lucide-react';

export const OrganizerDashboard = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [dashboardData, setDashboardData] = useState(null);
  const [selectedOppId, setSelectedOppId] = useState(null);
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [appsLoading, setAppsLoading] = useState(false);

  // Create Listing Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: '',
    description: '',
    category: 'internship',
    eligibility_text: '',
    allowed_years: [2, 3, 4],
    allowed_depts: ['CSE', 'IT', 'ECE'],
    strict_eligibility: false,
    required_skills: [],
    start_at: '',
    end_at: '',
    deadline_at: '',
    venue: '',
    online_link: '',
    organizer_name: user?.name || 'TechCorp Talent',
    organizer_contact: user?.email || '',
    registration_link: '',
  });
  const [skillInput, setSkillInput] = useState('');
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const data = await api.getOrganizerDashboard();
      setDashboardData(data);
      if (data.listings && data.listings.length > 0 && !selectedOppId) {
        setSelectedOppId(data.listings[0].id);
      }
    } catch (err) {
      console.error('Failed to load organizer dashboard:', err);
      showToast('Failed to load organizer dashboard', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchApplications = async (oppId) => {
    if (!oppId) return;
    setAppsLoading(true);
    try {
      const apps = await api.getOrganizerApplications(oppId, statusFilter);
      setApplications(Array.isArray(apps) ? apps : []);
    } catch (err) {
      console.error('Failed to load applications:', err);
    } finally {
      setAppsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  useEffect(() => {
    if (selectedOppId) {
      fetchApplications(selectedOppId);
    }
  }, [selectedOppId, statusFilter]);

  const handleStatusChange = async (appId, newStatus) => {
    try {
      await api.updateApplicationStatus(appId, newStatus);
      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status: newStatus } : a))
      );
      fetchDashboard();
      showToast(`Candidate status updated to ${newStatus.replace('_', ' ')}`);
    } catch (err) {
      showToast(`Status update failed: ${err.message}`, 'error');
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setCreating(true);
    setCreateError('');
    try {
      await api.createOpportunity(createForm);
      setShowCreateModal(false);
      fetchDashboard();
      showToast('Internship listing published');
    } catch (err) {
      setCreateError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const addReqSkill = (e) => {
    e.preventDefault();
    const val = skillInput.trim();
    if (val && !createForm.required_skills.includes(val)) {
      setCreateForm({
        ...createForm,
        required_skills: [...createForm.required_skills, val],
      });
      setSkillInput('');
    }
  };

  const removeReqSkill = (skill) => {
    setCreateForm({
      ...createForm,
      required_skills: createForm.required_skills.filter((s) => s !== skill),
    });
  };

  if (loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
        <div className="h-24 bg-light-surface border border-light-outline-variant rounded-md cf-skeleton" />
        <div className="h-72 bg-light-surface border border-light-outline-variant rounded-md cf-skeleton" />
      </div>
    );
  }

  const metrics = dashboardData?.metrics || {
    total_listings: 0,
    active_listings: 0,
    total_applications: 0,
    status_counts: {},
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 cf-enter">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Applicant &amp; Opportunity Management
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant mt-1">
            Review incoming student applications, manage hiring stages, and publish new listings.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-light-primary hover:bg-light-on-primary-container text-light-on-primary font-label text-label-lg rounded transition-colors shrink-0 self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New internship</span>
        </button>
      </section>

      {/* Metrics Strip */}
      <section
        className="grid grid-cols-2 md:grid-cols-4 gap-3 cf-enter"
        style={{ animationDelay: '40ms' }}
      >
        <div className="bg-light-surface border border-light-outline-variant rounded p-4">
          <p className="font-label text-label-md text-light-on-surface-variant">Total postings</p>
          <p className="font-headline text-headline-md text-light-on-surface tabular-nums mt-1">
            {metrics.total_listings}
          </p>
        </div>
        <div className="bg-light-surface border border-light-outline-variant rounded p-4">
          <p className="font-label text-label-md text-light-on-surface-variant">Active listings</p>
          <p className="font-headline text-headline-md text-on-success-container tabular-nums mt-1">
            {metrics.active_listings}
          </p>
        </div>
        <div className="bg-light-surface border border-light-outline-variant rounded p-4">
          <p className="font-label text-label-md text-light-on-surface-variant">
            Total applications
          </p>
          <p className="font-headline text-headline-md text-light-primary tabular-nums mt-1">
            {metrics.total_applications}
          </p>
        </div>
        <div className="bg-light-surface border border-light-outline-variant rounded p-4">
          <p className="font-label text-label-md text-light-on-surface-variant">
            Shortlisted / Accepted
          </p>
          <p className="font-headline text-headline-md text-light-on-surface tabular-nums mt-1">
            {(metrics.status_counts?.shortlisted || 0) + (metrics.status_counts?.accepted || 0)}
          </p>
        </div>
      </section>

      {/* Main Workspace Grid */}
      <div
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start cf-enter"
        style={{ animationDelay: '80ms' }}
      >
        {/* Listings Selector (4 cols) */}
        <aside className="lg:col-span-4 bg-light-surface border border-light-outline-variant rounded-md p-4 flex flex-col gap-2">
          <div className="px-2 py-1 flex items-center justify-between border-b border-light-outline-variant pb-2.5 mb-1">
            <h2 className="font-title text-title-md text-light-on-surface">
              My Opportunities ({dashboardData?.listings?.length || 0})
            </h2>
          </div>

          {dashboardData?.listings?.length === 0 ? (
            <p className="font-body text-body-md text-light-on-surface-variant p-2">
              No listings published yet.
            </p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {dashboardData.listings.map((l) => {
                const selected = selectedOppId === l.id;
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setSelectedOppId(l.id)}
                    className={`w-full text-left p-3 rounded border transition-colors ${
                      selected
                        ? 'bg-light-primary-container border-light-primary text-light-on-primary-container'
                        : 'bg-light-surface border-transparent hover:bg-light-surface-container-low text-light-on-surface'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-title text-title-md truncate">{l.title}</span>
                      <StatusBadge status={l.computed_status} />
                    </div>
                    <div className="flex items-center justify-between font-label text-label-md text-light-on-surface-variant tabular-nums">
                      <span>{l.applications_count} candidate(s)</span>
                      <span>
                        {l.deadline_at ? new Date(l.deadline_at).toLocaleDateString() : 'Rolling'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Applicant Review Queue (8 cols) */}
        <section className="lg:col-span-8 bg-light-surface border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-light-outline-variant">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Applicant Review Queue
              </h2>
              <p className="font-label text-label-md text-light-on-surface-variant mt-0.5">
                Single source of truth: status changes reflect immediately on student dashboards.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Filter className="w-4 h-4 text-light-on-surface-variant" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter applications by status"
                className="py-1.5 pl-3 pr-8 bg-light-surface border border-light-outline-variant rounded font-label text-label-lg text-light-on-surface"
              >
                <option value="all">All statuses</option>
                <option value="submitted">Submitted</option>
                <option value="under_review">Under review</option>
                <option value="shortlisted">Shortlisted</option>
                <option value="accepted">Accepted</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          {appsLoading ? (
            <div className="py-12 text-center font-body text-body-md text-light-on-surface-variant">
              Loading applicants...
            </div>
          ) : applications.length === 0 ? (
            <EmptyState
              title="No applications for this opportunity"
              description="When students discover and apply to this listing, their profiles and skill matches will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant font-label text-label-md text-light-on-surface-variant">
                    <th className="pb-3 font-medium">Student</th>
                    <th className="pb-3 font-medium">Skill match</th>
                    <th className="pb-3 font-medium">Applied</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium text-right">Update stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant font-body text-body-md">
                  {applications.map((app) => (
                    <tr key={app.id} className="hover:bg-light-surface-container-low/60">
                      <td className="py-3.5 pr-3">
                        <p className="font-title text-title-md text-light-on-surface">
                          {app.student_name}
                        </p>
                        <p className="font-label text-label-md text-light-on-surface-variant">
                          {app.student_email}
                        </p>
                        {app.note && (
                          <p className="font-label text-label-md text-light-on-surface-variant italic mt-1 line-clamp-1">
                            &ldquo;{app.note}&rdquo;
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 pr-3">
                        <span className="font-mono text-mono-sm bg-success-container text-on-success-container px-2 py-0.5 rounded-sm tabular-nums inline-block">
                          {app.matched_skill_count} matched
                        </span>
                        <div className="font-label text-label-md text-light-on-surface-variant truncate max-w-[180px] mt-1">
                          {app.student_skills?.slice(0, 3).join(', ')}
                        </div>
                      </td>
                      <td className="py-3.5 pr-3 font-label text-label-md text-light-on-surface-variant tabular-nums">
                        {new Date(app.applied_at).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 pr-3">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="py-3.5 text-right">
                        <select
                          value={app.status}
                          onChange={(e) => handleStatusChange(app.id, e.target.value)}
                          aria-label={`Update status for ${app.student_name}`}
                          className="px-2.5 py-1.5 border border-light-outline-variant rounded bg-light-surface font-label text-label-md text-light-on-surface focus:outline-none focus:border-light-primary cursor-pointer"
                        >
                          <option value="submitted">Submitted</option>
                          <option value="under_review">Under review</option>
                          <option value="shortlisted">Shortlist</option>
                          <option value="accepted">Accept</option>
                          <option value="rejected">Reject</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* CREATE LISTING MODAL */}
      {showCreateModal && (
        <div
          className="fixed inset-0 bg-light-inverse-surface/40 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-light-surface border border-light-outline-variant rounded-md max-w-2xl w-full p-6 sm:p-7 shadow-xl max-h-[90vh] overflow-y-auto cf-enter">
            <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant mb-4">
              <h3 className="font-headline text-headline-md text-light-on-surface">
                Publish new internship listing
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Close modal"
                className="p-1 rounded text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createError && (
              <div className="mb-4 p-3 rounded bg-light-error-container font-label text-label-md text-light-on-error-container">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  Position title *
                </span>
                <input
                  type="text"
                  required
                  placeholder="e.g. Distributed Systems Engineering Intern"
                  value={createForm.title}
                  onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  Job description * (min 10 chars)
                </span>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe responsibilities, mentorship, and learning outcomes..."
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  className="w-full p-3 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">
                    Internship start date *
                  </span>
                  <input
                    type="datetime-local"
                    required
                    value={createForm.start_at}
                    onChange={(e) => setCreateForm({ ...createForm, start_at: e.target.value })}
                    className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">
                    Application deadline
                  </span>
                  <input
                    type="datetime-local"
                    value={createForm.deadline_at}
                    onChange={(e) => setCreateForm({ ...createForm, deadline_at: e.target.value })}
                    className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                  />
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    Leave blank to test E2 (null deadline handling)
                  </span>
                </label>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  Required skills
                </span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. Python, Docker, React"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') addReqSkill(e);
                    }}
                    className="flex-1 px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                  />
                  <button
                    type="button"
                    onClick={addReqSkill}
                    className="px-3 py-2 bg-light-surface-container hover:bg-light-surface-container-high border border-light-outline-variant rounded font-label text-label-md text-light-on-surface"
                  >
                    Add
                  </button>
                </div>
                {createForm.required_skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {createForm.required_skills.map((s, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-0.5 bg-light-primary-container text-light-on-primary-container rounded-sm font-label text-label-md inline-flex items-center gap-1"
                      >
                        {s}
                        <button type="button" onClick={() => removeReqSkill(s)}>
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2.5 p-3 bg-warning-container rounded border border-light-outline-variant cursor-pointer">
                <input
                  type="checkbox"
                  checked={createForm.strict_eligibility}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, strict_eligibility: e.target.checked })
                  }
                  className="rounded border-light-outline text-light-primary focus:ring-brand-indigo"
                />
                <span className="font-label text-label-md text-on-warning-container">
                  Enforce strict academic eligibility (reject applicants with non-matching year or department)
                </span>
              </label>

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
                  disabled={creating}
                  className="px-4 py-2 bg-light-primary hover:bg-light-on-primary-container text-light-on-primary rounded font-label text-label-lg disabled:opacity-50"
                >
                  {creating ? 'Publishing...' : 'Publish listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
