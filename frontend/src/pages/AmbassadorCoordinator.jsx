import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import {
  Building,
  Plus,
  MapPin,
  ExternalLink,
  Trash2,
  Globe,
  Radio,
  CheckCircle2,
  AlertCircle,
  X,
  Tag,
  Sparkles,
  Users,
  IndianRupee,
} from 'lucide-react';

export const AmbassadorCoordinator = () => {
  const { user, role } = useAuth();
  const { showToast } = useToast();

  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryTab, setCategoryTab] = useState('all'); // all | events | workshops | academic
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Create Event Modal
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [skillInput, setSkillInput] = useState('');

  // Attendee Modal
  const [attendeeModal, setAttendeeModal] = useState({
    open: false,
    oppTitle: '',
    attendees: [],
    loading: false,
  });

  const isAmbassador = role === 'ambassador';

  const makeDefaultForm = () => ({
    title: '',
    category: 'hackathon',
    college: user?.college || 'GnaN Institute of Technology',
    section: user?.section || '',
    description: '',
    venue: '',
    online_link: '',
    start_at: '',
    end_at: '',
    deadline_at: '',
    required_skills: [],
    organizer_name: user?.name
      ? `${user.name} (${role === 'ambassador' ? 'Ambassador' : 'Coordinator'})`
      : 'Campus Ambassador',
    organizer_contact: user?.email || '',
    allowed_years: [1, 2, 3, 4],
    allowed_depts: ['CSE', 'IT', 'ECE', 'MECH', 'CIVIL'],
    strict_eligibility: false,
    is_paid: false,
    fee_amount: 0,
    host_upi_id: '',
    registration_type: 'both',
    registration_link: '',
  });

  const [form, setForm] = useState(makeDefaultForm);

  const resetForm = () => {
    setForm(makeDefaultForm());
    setSkillInput('');
    setErrorMessage('');
  };

  const fetchStaffOpportunities = async () => {
    setLoading(true);
    try {
      const data = await api.getStaffOpportunities();
      setOpportunities(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load staff opportunities:', err);
      showToast('Failed to load staff opportunities', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaffOpportunities();
    resetForm();
  }, [role, user]);

  const filteredOpportunities = useMemo(() => {
    if (categoryTab === 'all') return opportunities;
    if (categoryTab === 'events') {
      return opportunities.filter((o) =>
        ['hackathon', 'technical_event', 'non_technical_event', 'other'].includes(o.category)
      );
    }
    if (categoryTab === 'workshops') {
      return opportunities.filter((o) => o.category === 'workshop');
    }
    if (categoryTab === 'academic') {
      return opportunities.filter((o) => ['project', 'scholarship'].includes(o.category));
    }
    return opportunities;
  }, [opportunities, categoryTab]);

  const handleAddSkill = (e) => {
    e.preventDefault();
    const trimmed = skillInput.trim();
    if (trimmed && !form.required_skills.includes(trimmed)) {
      setForm({
        ...form,
        required_skills: [...form.required_skills, trimmed],
      });
      setSkillInput('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setForm({
      ...form,
      required_skills: form.required_skills.filter((s) => s !== skillToRemove),
    });
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      if (!form.title.trim() || form.title.trim().length < 3) {
        throw new Error('Event title must be at least 3 characters');
      }
      if (!form.description.trim() || form.description.trim().length < 10) {
        throw new Error('Event description must be at least 10 characters');
      }
      if (!form.organizer_name.trim() || form.organizer_name.trim().length < 2) {
        throw new Error('Please enter an organizer name (at least 2 characters)');
      }
      if (!form.start_at) throw new Error('Please specify the event start date');
      if (form.end_at && new Date(form.end_at) < new Date(form.start_at)) {
        throw new Error('End date & time cannot be earlier than start date & time');
      }
      if (form.deadline_at && form.end_at && new Date(form.deadline_at) > new Date(form.end_at)) {
        throw new Error('Registration deadline cannot be after the end date & time');
      }

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        college: form.college.trim() || undefined,
        section: !isAmbassador && form.section ? form.section.trim() : undefined,
        venue: form.venue.trim() || undefined,
        online_link: form.online_link.trim() || undefined,
        registration_link: form.registration_link.trim() || undefined,
        start_at: new Date(form.start_at).toISOString(),
        end_at: form.end_at ? new Date(form.end_at).toISOString() : undefined,
        deadline_at: form.deadline_at ? new Date(form.deadline_at).toISOString() : undefined,
        required_skills: form.required_skills,
        organizer_name: form.organizer_name.trim(),
        organizer_contact: form.organizer_contact.trim() || undefined,
        allowed_years: form.allowed_years,
        allowed_depts: form.allowed_depts,
        strict_eligibility: form.strict_eligibility,
        is_paid: form.is_paid,
        fee_amount: form.is_paid ? parseFloat(form.fee_amount) || 0 : 0,
        host_upi_id:
          form.is_paid && form.host_upi_id.trim() ? form.host_upi_id.trim() : undefined,
        registration_type: form.registration_type || 'both',
        resources: [],
      };

      await api.createOpportunity(payload);
      setShowModal(false);
      resetForm();
      const msg =
        'Event published and visible in the central directory for students across campuses.';
      setSuccessMessage(msg);
      showToast('Event published live');
      fetchStaffOpportunities();
      setTimeout(() => setSuccessMessage(''), 6000);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to create event. Please check required fields.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (oppId, oppTitle) => {
    if (!window.confirm(`Withdraw and remove "${oppTitle}"?`)) {
      return;
    }
    try {
      await api.deleteOpportunity(oppId);
      setOpportunities((prev) => prev.filter((o) => o.id !== oppId));
      setSuccessMessage('Event removed from listings.');
      showToast('Event removed', 'info');
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      showToast(`Delete failed: ${err.message}`, 'error');
    }
  };

  const openAttendees = async (opp) => {
    setAttendeeModal({ open: true, oppTitle: opp.title, attendees: [], loading: true });
    try {
      const data = await api.getEventAttendees(opp.id);
      setAttendeeModal({
        open: true,
        oppTitle: opp.title,
        attendees: Array.isArray(data) ? data : [],
        loading: false,
      });
    } catch (_) {
      setAttendeeModal({ open: true, oppTitle: opp.title, attendees: [], loading: false });
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
        <div className="h-24 bg-light-surface border border-light-outline-variant rounded-md cf-skeleton" />
        <div className="h-72 bg-light-surface border border-light-outline-variant rounded-md cf-skeleton" />
      </div>
    );
  }

  const scopeDescription = isAmbassador
    ? `Manage and broadcast campus opportunities for ${user?.college || 'Assigned College'}.`
    : `Oversee section-scoped programs and schedules for Section ${user?.section || 'Assigned Section'}.`;

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      {successMessage && (
        <div className="p-3.5 rounded bg-success-container border border-light-outline-variant text-on-success-container flex items-center justify-between font-label text-label-lg">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            className="text-on-success-container/70 hover:text-on-success-container"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 cf-enter">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="font-label text-label-md bg-light-primary-container text-light-on-primary-container px-2.5 py-0.5 rounded-sm">
              {isAmbassador ? 'Campus Ambassador Portal' : 'Academic Coordinator Portal'}
            </span>
            {user?.college && (
              <span className="font-label text-label-md bg-light-surface border border-light-outline-variant text-light-on-surface-variant px-2.5 py-0.5 rounded-sm">
                {user.college}
              </span>
            )}
            {!isAmbassador && user?.section && (
              <span className="font-mono text-mono-sm bg-light-surface-container text-light-on-surface px-2 py-0.5 rounded-sm">
                Section {user.section}
              </span>
            )}
          </div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            {isAmbassador ? 'Campus Event & Broadcast Hub' : 'College & Section Operations'}
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant mt-1">
            {scopeDescription}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-light-primary hover:bg-light-on-primary-container text-light-on-primary font-label text-label-lg rounded transition-colors shrink-0 self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{isAmbassador ? 'Add college event' : 'Add section opportunity'}</span>
        </button>
      </section>

      {/* Cross-Campus Broadcast Banner */}
      <section
        className="bg-light-surface border border-light-outline-variant rounded-md p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cf-enter"
        style={{ animationDelay: '40ms' }}
      >
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 bg-light-primary-container text-light-primary rounded shrink-0">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-title text-title-md text-light-on-surface">
                Cross-College Opportunity Network
              </h2>
              <span className="font-label text-label-md bg-success-container text-on-success-container px-2 py-0.5 rounded-sm">
                Live broadcast
              </span>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant mt-1">
              Events, workshops, and hackathons published here appear across the central student directory for skill-fit evaluation and registration.
            </p>
          </div>
        </div>

        <Link
          to="/opportunities"
          className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 font-label text-label-lg text-light-on-surface bg-light-surface border border-light-outline-variant rounded hover:bg-light-surface-container-low transition-colors"
        >
          <Globe className="w-4 h-4 text-light-primary" />
          <span>View central directory</span>
        </Link>
      </section>

      {/* Category Tabs */}
      <div
        className="inline-flex items-center gap-1 p-1 rounded bg-light-surface-container border border-light-outline-variant self-start overflow-x-auto cf-enter"
        style={{ animationDelay: '60ms' }}
      >
        {[
          { id: 'all', label: `All (${opportunities.length})` },
          { id: 'events', label: 'Hackathons & Events' },
          { id: 'workshops', label: 'Workshops' },
          { id: 'academic', label: 'Academic Projects & Scholarships' },
        ].map((tab) => {
          const active = categoryTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryTab(tab.id)}
              className={`px-3 py-1.5 rounded-sm font-label text-label-lg whitespace-nowrap transition-colors ${
                active
                  ? 'bg-light-surface text-light-on-surface border border-light-outline-variant'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Managed Events Table */}
      {filteredOpportunities.length === 0 ? (
        <EmptyState
          icon={Building}
          title={
            opportunities.length === 0
              ? 'No events currently published'
              : 'No programs in this category'
          }
          description={
            opportunities.length === 0
              ? 'Publish a hackathon, workshop, or academic program for students in your scope.'
              : 'Switch to All or publish a new program in this category.'
          }
          actionLabel={opportunities.length === 0 ? 'Add first event' : 'Show all'}
          onAction={() => {
            if (opportunities.length === 0) setShowModal(true);
            else setCategoryTab('all');
          }}
        />
      ) : (
        <section
          className="bg-light-surface border border-light-outline-variant rounded-md p-6 flex flex-col gap-4 cf-enter"
          style={{ animationDelay: '80ms' }}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Scheduled &amp; Published Programs ({filteredOpportunities.length})
            </h2>
            <span className="font-label text-label-md text-light-on-surface-variant">
              {isAmbassador ? 'College-scoped publishing' : 'Section-level access enforced'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant font-label text-label-md text-light-on-surface-variant">
                  <th className="pb-3 font-medium">Program</th>
                  <th className="pb-3 font-medium">Category</th>
                  <th className="pb-3 font-medium">Scope</th>
                  <th className="pb-3 font-medium">Timeline</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant font-body text-body-md">
                {filteredOpportunities.map((opp) => (
                  <tr key={opp.id} className="hover:bg-light-surface-container-low/60">
                    <td className="py-3.5 pr-3 max-w-xs">
                      <Link
                        to={`/opportunities/${opp.id}`}
                        className="font-title text-title-md text-light-on-surface hover:text-light-primary block"
                      >
                        {opp.title}
                      </Link>
                      <span className="font-label text-label-md text-light-on-surface-variant line-clamp-1 mt-0.5">
                        {opp.description}
                      </span>
                      {opp.venue && (
                        <span className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant mt-1">
                          <MapPin className="w-3 h-3" />
                          {opp.venue}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 pr-3">
                      <span className="px-2 py-0.5 rounded-sm font-label text-label-md bg-light-surface-container text-light-on-surface-variant capitalize">
                        {(opp.category || '').replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 pr-3 font-label text-label-md text-light-on-surface">
                      <div>{opp.college || 'Inter-College'}</div>
                      {opp.section && (
                        <div className="text-light-on-surface-variant">Section {opp.section}</div>
                      )}
                    </td>
                    <td className="py-3.5 pr-3 font-label text-label-md text-light-on-surface-variant tabular-nums">
                      <div>Start: {new Date(opp.start_at).toLocaleDateString()}</div>
                      {opp.deadline_at && (
                        <div className="text-warning mt-0.5">
                          Due: {new Date(opp.deadline_at).toLocaleDateString()}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 pr-3">
                      <StatusBadge status={opp.computed_status} />
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openAttendees(opp)}
                          title="View attendees"
                          className="p-1.5 rounded text-light-on-surface-variant hover:text-light-primary hover:bg-light-primary-container transition-colors"
                        >
                          <Users className="w-4 h-4" />
                        </button>
                        <Link
                          to={`/opportunities/${opp.id}`}
                          title="View in directory"
                          className="p-1.5 rounded text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low transition-colors"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(opp.id, opp.title)}
                          title="Withdraw event"
                          className="p-1.5 rounded text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* MODAL: Add College Event / Section Opportunity */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-light-inverse-surface/40 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-light-surface border border-light-outline-variant rounded-md max-w-2xl w-full p-6 sm:p-7 shadow-xl max-h-[90vh] overflow-y-auto cf-enter">
            <div className="flex items-center justify-between pb-4 border-b border-light-outline-variant mb-5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-light-primary-container text-light-primary rounded">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-headline text-headline-md text-light-on-surface">
                    {isAmbassador ? 'Publish college event' : 'Publish section opportunity'}
                  </h2>
                  <p className="font-label text-label-md text-light-on-surface-variant">
                    Broadcasted to students across the central directory
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Close modal"
                className="p-1.5 rounded text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMessage && (
              <div className="mb-4 p-3 rounded bg-light-error-container font-label text-label-md text-light-on-error-container flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  Event title *
                </span>
                <input
                  type="text"
                  required
                  minLength={3}
                  placeholder="e.g. National Inter-College Hackathon 2026"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">
                    Event category *
                  </span>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                  >
                    <option value="hackathon">Hackathon</option>
                    <option value="workshop">Workshop</option>
                    <option value="technical_event">Technical Event</option>
                    <option value="non_technical_event">
                      Non-Technical / Cultural / Leadership
                    </option>
                    <option value="project">Academic / Research Project</option>
                    <option value="scholarship">Scholarship</option>
                    <option value="other">Other Campus Initiative</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">
                    Host college / institution *
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. GnaN Institute of Technology"
                    value={form.college}
                    onChange={(e) => setForm({ ...form, college: e.target.value })}
                    className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  Event description &amp; agenda *{' '}
                  <span className="text-light-on-surface-variant font-normal">(min 10 chars)</span>
                </span>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  placeholder="Provide details about the event, rules, eligibility, and participant outcomes..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full p-3 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">
                    Start date &amp; time *
                  </span>
                  <input
                    type="datetime-local"
                    required
                    value={form.start_at}
                    onChange={(e) => setForm({ ...form, start_at: e.target.value })}
                    className="w-full px-2.5 py-2 border border-light-outline-variant rounded bg-light-surface font-label text-label-md text-light-on-surface"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">
                    End date &amp; time
                  </span>
                  <input
                    type="datetime-local"
                    value={form.end_at}
                    onChange={(e) => setForm({ ...form, end_at: e.target.value })}
                    className="w-full px-2.5 py-2 border border-light-outline-variant rounded bg-light-surface font-label text-label-md text-light-on-surface"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">
                    Registration deadline
                  </span>
                  <input
                    type="datetime-local"
                    value={form.deadline_at}
                    onChange={(e) => setForm({ ...form, deadline_at: e.target.value })}
                    className="w-full px-2.5 py-2 border border-light-outline-variant rounded bg-light-surface font-label text-label-md text-light-on-surface"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">
                    Venue / campus hall
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. Main Auditorium"
                    value={form.venue}
                    onChange={(e) => setForm({ ...form, venue: e.target.value })}
                    className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">
                    Online stream link
                  </span>
                  <input
                    type="url"
                    placeholder="https://meet.google.com/..."
                    value={form.online_link}
                    onChange={(e) => setForm({ ...form, online_link: e.target.value })}
                    className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">
                    External URL
                  </span>
                  <input
                    type="url"
                    placeholder="https://forms.gle/..."
                    value={form.registration_link}
                    onChange={(e) => setForm({ ...form, registration_link: e.target.value })}
                    className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                  />
                </label>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  Required / relevant skills (used for student fit matching)
                </span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. Python, React, UI/UX"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSkill(e);
                      }
                    }}
                    className="flex-1 px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                  />
                  <button
                    type="button"
                    onClick={handleAddSkill}
                    className="px-3 py-2 bg-light-surface-container hover:bg-light-surface-container-high border border-light-outline-variant rounded font-label text-label-md text-light-on-surface"
                  >
                    Add
                  </button>
                </div>
                {form.required_skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {form.required_skills.map((skill, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm font-label text-label-md bg-light-primary-container text-light-on-primary-container"
                      >
                        <Tag className="w-3 h-3" />
                        {skill}
                        <button type="button" onClick={() => handleRemoveSkill(skill)}>
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-light-outline-variant">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">
                    Organizer / host name
                  </span>
                  <input
                    type="text"
                    required
                    value={form.organizer_name}
                    onChange={(e) => setForm({ ...form, organizer_name: e.target.value })}
                    className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">
                    Organizer contact email
                  </span>
                  <input
                    type="email"
                    value={form.organizer_contact}
                    onChange={(e) => setForm({ ...form, organizer_contact: e.target.value })}
                    className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                  />
                </label>
              </div>

              {/* Registration & Payment Settings */}
              <div className="space-y-3 pt-3 border-t border-light-outline-variant">
                <h3 className="font-title text-title-md text-light-on-surface">
                  Registration &amp; ticketing settings
                </h3>

                <div className="flex items-center justify-between p-3 bg-light-surface-container-low rounded border border-light-outline-variant">
                  <div>
                    <p className="font-label text-label-lg text-light-on-surface">Paid event</p>
                    <p className="font-label text-label-md text-light-on-surface-variant">
                      Collect registration fee via UPI QR &amp; UTR
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, is_paid: !form.is_paid })}
                    aria-pressed={form.is_paid}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      form.is_paid ? 'bg-light-primary' : 'bg-light-outline'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        form.is_paid ? 'translate-x-4' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {form.is_paid && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-md text-light-on-surface">
                        Registration fee (₹) *
                      </span>
                      <input
                        type="number"
                        min="1"
                        placeholder="e.g. 150"
                        value={form.fee_amount}
                        onChange={(e) => setForm({ ...form, fee_amount: e.target.value })}
                        className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-md text-light-on-surface">
                        Host UPI ID *
                      </span>
                      <input
                        type="text"
                        placeholder="e.g. yourname@upi"
                        value={form.host_upi_id}
                        onChange={(e) => setForm({ ...form, host_upi_id: e.target.value })}
                        className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface font-mono"
                      />
                    </label>
                  </div>
                )}

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">
                    Registration mode
                  </span>
                  <select
                    value={form.registration_type}
                    onChange={(e) => setForm({ ...form, registration_type: e.target.value })}
                    className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                  >
                    <option value="both">Both — In-App + Google Form</option>
                    <option value="native">In-App Registration Only</option>
                    <option value="external_link">Google Form Only</option>
                  </select>
                </label>

                {(form.registration_type === 'both' ||
                  form.registration_type === 'external_link') && (
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-light-on-surface">
                      Google Form URL {form.registration_type === 'external_link' ? '*' : ''}
                    </span>
                    <input
                      type="url"
                      placeholder="https://forms.gle/..."
                      value={form.registration_link}
                      onChange={(e) => setForm({ ...form, registration_link: e.target.value })}
                      className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                    />
                  </label>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-light-surface border border-light-outline-variant hover:bg-light-surface-container-low text-light-on-surface rounded font-label text-label-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-light-primary hover:bg-light-on-primary-container text-light-on-primary rounded font-label text-label-lg disabled:opacity-50"
                >
                  {submitting ? 'Publishing...' : 'Publish event live'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Attendees */}
      {attendeeModal.open && (
        <div
          className="fixed inset-0 z-50 bg-light-inverse-surface/40 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-light-surface border border-light-outline-variant rounded-md max-w-2xl w-full p-6 shadow-xl max-h-[80vh] overflow-y-auto cf-enter">
            <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant mb-4">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">Attendees</h2>
                <p className="font-label text-label-md text-light-on-surface-variant line-clamp-1">
                  {attendeeModal.oppTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setAttendeeModal({ open: false, oppTitle: '', attendees: [], loading: false })
                }
                aria-label="Close attendees modal"
                className="p-1.5 rounded text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {attendeeModal.loading ? (
              <div className="py-8 text-center font-body text-body-md text-light-on-surface-variant">
                Loading attendees...
              </div>
            ) : attendeeModal.attendees.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <Users className="w-9 h-9 text-light-outline mx-auto" />
                <p className="font-body text-body-md text-light-on-surface-variant">
                  No registrations yet.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="font-label text-label-md text-light-on-surface-variant tabular-nums">
                  {attendeeModal.attendees.length} registered
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-light-outline-variant font-label text-label-md text-light-on-surface-variant">
                        <th className="pb-2.5 font-medium">Name</th>
                        <th className="pb-2.5 font-medium">Email</th>
                        <th className="pb-2.5 font-medium">College</th>
                        <th className="pb-2.5 font-medium">Payment</th>
                        <th className="pb-2.5 font-medium">Ticket</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant font-body text-body-md">
                      {attendeeModal.attendees.map((a) => (
                        <tr key={a.id} className="hover:bg-light-surface-container-low/60">
                          <td className="py-2.5 pr-3 font-medium text-light-on-surface">
                            {a.attendee_name}
                          </td>
                          <td className="py-2.5 pr-3 font-label text-label-md text-light-on-surface-variant">
                            {a.attendee_email}
                          </td>
                          <td className="py-2.5 pr-3 font-label text-label-md text-light-on-surface-variant">
                            {a.attendee_college || '—'}
                          </td>
                          <td className="py-2.5 pr-3">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm font-label text-label-md capitalize ${
                                a.payment_status === 'paid' || a.payment_status === 'paid_upi'
                                  ? 'bg-success-container text-on-success-container'
                                  : a.payment_status === 'free'
                                  ? 'bg-light-tertiary-container text-light-on-tertiary-container'
                                  : a.payment_status === 'external_form'
                                  ? 'bg-light-primary-container text-light-on-primary-container'
                                  : 'bg-warning-container text-on-warning-container'
                              }`}
                            >
                              {(a.payment_status === 'paid' ||
                                a.payment_status === 'paid_upi') && (
                                <IndianRupee className="w-3 h-3" />
                              )}
                              {a.payment_status?.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="py-2.5 font-mono text-mono-sm text-light-on-surface-variant">
                            {a.ticket_code}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
