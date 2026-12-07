import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Users,
  CheckCircle2,
  AlertCircle,
  UserPlus,
  Plus,
  User,
  Trash2,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Send,
  Sparkles,
  X,
} from 'lucide-react';

function getInitials(name) {
  if (!name) return 'TM';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const TeamDetail = () => {
  const { id } = useParams();
  const { user, role } = useAuth();
  const { showToast } = useToast();

  const [team, setTeam] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [joinSent, setJoinSent] = useState(false);

  // Missing Skill Candidate Search State
  const [selectedMissingSkill, setSelectedMissingSkill] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [showCandidateModal, setShowCandidateModal] = useState(false);

  // Add Task Modal State
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    owner_id: '',
    deadline: '',
    status: 'todo',
  });
  const [taskSubmitting, setTaskSubmitting] = useState(false);
  const [taskError, setTaskError] = useState('');

  const loadTeamData = async () => {
    setLoading(true);
    try {
      const teamData = await api.getTeam(id);
      setTeam(teamData);

      const isMember = teamData.members?.some((m) => m.user_id === user?.id);
      if (isMember) {
        const taskData = await api.getTeamTasks(id);
        setTasks(Array.isArray(taskData) ? taskData : []);
      } else {
        setTasks([]);
      }
    } catch (err) {
      console.error('Failed to load team:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeamData();
  }, [id, user]);

  const handleFindCandidates = async (skill) => {
    setSelectedMissingSkill(skill);
    setShowCandidateModal(true);
    setCandidatesLoading(true);
    try {
      const data = await api.getTeamCandidates(id, skill);
      setCandidates(Array.isArray(data) ? data : []);
    } catch (err) {
      showToast(`Candidate search failed: ${err.message}`, 'error');
    } finally {
      setCandidatesLoading(false);
    }
  };

  const handleInviteCandidate = async (candidateId) => {
    try {
      await api.sendInvite(id, candidateId);
      showToast('Invitation sent — student will see it on their dashboard');
    } catch (err) {
      showToast(`Invitation failed: ${err.message}`, 'error');
    }
  };

  const handleRequestJoin = async () => {
    try {
      await api.sendJoinRequest(id);
      setJoinSent(true);
      showToast(`Join request sent to ${team.name}`);
    } catch (err) {
      showToast(err.message || 'Could not send join request', 'error');
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (
      !window.confirm(
        'Remove this member? Any open tasks assigned to them will become Unassigned.'
      )
    ) {
      return;
    }
    try {
      const res = await api.removeTeamMember(id, memberId);
      showToast(res.message || 'Member removed');
      loadTeamData();
    } catch (err) {
      showToast(`Removal failed: ${err.message}`, 'error');
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    setTaskSubmitting(true);
    setTaskError('');

    if (!taskForm.owner_id) {
      setTaskError('Task owner is required. Please assign an active team member.');
      setTaskSubmitting(false);
      return;
    }

    try {
      await api.createTask(id, {
        title: taskForm.title,
        description: taskForm.description,
        owner_id: parseInt(taskForm.owner_id, 10),
        deadline: taskForm.deadline,
        status: taskForm.status,
      });
      setShowTaskModal(false);
      setTaskForm({ title: '', description: '', owner_id: '', deadline: '', status: 'todo' });
      const taskData = await api.getTeamTasks(id);
      setTasks(Array.isArray(taskData) ? taskData : []);
      showToast('Task added to sprint board');
    } catch (err) {
      setTaskError(err.message);
    } finally {
      setTaskSubmitting(false);
    }
  };

  const handleUpdateTaskStatus = async (taskId, newStatus) => {
    try {
      await api.updateTask(taskId, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)));
      showToast('Task status updated');
    } catch (err) {
      showToast(`Failed to update task: ${err.message}`, 'error');
    }
  };

  const handleAssignTask = async (taskId, newOwnerId) => {
    try {
      const updated = await api.updateTask(taskId, { owner_id: parseInt(newOwnerId, 10) });
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
      showToast('Task reassigned');
    } catch (err) {
      showToast(`Failed to assign task: ${err.message}`, 'error');
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
        <div className="h-32 bg-light-surface border border-light-outline-variant rounded-md cf-skeleton" />
        <div className="h-64 bg-light-surface border border-light-outline-variant rounded-md cf-skeleton" />
      </div>
    );
  }

  if (!team) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-3">
        <h2 className="font-headline text-headline-md text-light-on-surface">Team not found</h2>
        <Link to="/teams" className="font-label text-label-lg text-light-primary hover:underline">
          ← Back to teams
        </Link>
      </div>
    );
  }

  const isOwner = team.owner_id === user?.id;
  const isMember = team.members?.some((m) => m.user_id === user?.id);
  const isFull = (team.members?.length || 0) >= team.max_size;

  const totalReq = (team.covered_skills?.length || 0) + (team.missing_skills?.length || 0);
  const coveragePct =
    totalReq > 0 ? Math.round(((team.covered_skills?.length || 0) / totalReq) * 100) : 100;

  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const sprintPct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

  const tasksByStatus = {
    todo: tasks.filter((t) => t.status === 'todo'),
    in_progress: tasks.filter((t) => t.status === 'in_progress'),
    blocked: tasks.filter((t) => t.status === 'blocked'),
    done: tasks.filter((t) => t.status === 'done'),
  };

  return (
    <div className="flex flex-col">
      {/* Contextual Sub-Header */}
      <div className="bg-light-surface border-b border-light-outline-variant px-4 sm:px-6 lg:px-8 py-3">
        <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/teams"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-light-outline-variant bg-light-surface text-light-on-surface hover:bg-light-surface-container-low font-label text-label-lg transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Teams</span>
            </Link>
            <span className="text-light-outline-variant hidden sm:inline">/</span>
            <span className="font-label text-label-lg text-light-on-surface-variant truncate hidden sm:inline">
              {team.name}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {isMember ? (
              <button
                type="button"
                onClick={() => setShowTaskModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-light-primary text-light-on-primary hover:bg-light-on-primary-container font-label text-label-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add task</span>
              </button>
            ) : (
              role === 'student' &&
              !isFull && (
                <button
                  type="button"
                  disabled={joinSent}
                  onClick={handleRequestJoin}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-light-primary text-light-on-primary hover:bg-light-on-primary-container font-label text-label-lg transition-colors disabled:opacity-60"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{joinSent ? 'Request sent' : 'Request to join'}</span>
                </button>
              )
            )}
          </div>
        </div>
      </div>

      <div className="max-w-[1200px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
        {/* Team Overview Banner */}
        <section className="bg-light-surface border border-light-outline-variant rounded-md p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 cf-enter">
          <div className="flex flex-col gap-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {team.opportunity_title && (
                <span className="font-label text-label-md bg-light-primary-container text-light-on-primary-container px-2 py-0.5 rounded-sm">
                  {team.opportunity_title}
                </span>
              )}
              <span className="font-mono text-mono-sm bg-success-container text-on-success-container px-2 py-0.5 rounded-sm tabular-nums">
                {team.members?.length || 0} / {team.max_size} members
              </span>
              {isOwner && (
                <span className="font-label text-label-md bg-light-surface-container text-light-on-surface px-2 py-0.5 rounded-sm">
                  Team leader
                </span>
              )}
            </div>
            <h1 className="font-headline text-headline-lg text-light-on-surface">{team.name}</h1>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-2xl">
              {team.description || 'No project description provided.'}
            </p>
          </div>

          <div className="flex flex-col items-start md:items-end gap-1.5 shrink-0">
            <span className="font-label text-label-md text-light-on-surface-variant">
              {isMember && tasks.length > 0 ? 'Sprint progress' : 'Skill coverage'}
            </span>
            <span className="font-title text-title-lg text-light-on-surface tabular-nums">
              {isMember && tasks.length > 0
                ? `${sprintPct}% complete (${doneCount}/${tasks.length} tasks)`
                : `${coveragePct}% skills covered`}
            </span>
            <div className="w-48 h-2 bg-light-surface-container rounded-full overflow-hidden">
              <div
                className="h-full bg-light-primary rounded-full transition-all duration-card-hover"
                style={{ width: `${isMember && tasks.length > 0 ? sprintPct : coveragePct}%` }}
              />
            </div>
          </div>
        </section>

        {/* Skill Coverage & Missing Skill Detection + Members */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Skill Coverage Panel (7 cols) */}
          <section
            className="lg:col-span-7 bg-light-surface border border-light-outline-variant rounded-md p-6 flex flex-col gap-4 cf-enter"
            style={{ animationDelay: '40ms' }}
          >
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-light-primary" />
                Skill coverage &amp; bottlenecks
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
                Computed in real time against active member skill profiles.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Covered */}
              <div className="p-4 rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2.5">
                <span className="font-label text-label-lg text-on-success-container inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-success" />
                  Covered ({team.covered_skills?.length || 0})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {team.covered_skills && team.covered_skills.length > 0 ? (
                    team.covered_skills.map((s, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-0.5 bg-success-container text-on-success-container rounded-sm font-label text-label-md"
                      >
                        {s}
                      </span>
                    ))
                  ) : (
                    <span className="font-label text-label-md text-light-on-surface-variant italic">
                      No required skills covered yet
                    </span>
                  )}
                </div>
              </div>

              {/* Missing */}
              <div className="p-4 rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2.5">
                <span className="font-label text-label-lg text-warning inline-flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-warning" />
                  Missing ({team.missing_skills?.length || 0})
                </span>
                <div className="flex flex-wrap gap-2">
                  {team.missing_skills && team.missing_skills.length > 0 ? (
                    team.missing_skills.map((s, i) => (
                      <div
                        key={i}
                        className="inline-flex items-center gap-2 bg-light-surface px-2.5 py-1 rounded-sm border border-light-outline-variant font-label text-label-md text-light-on-surface"
                      >
                        <span>{s}</span>
                        <button
                          type="button"
                          onClick={() => handleFindCandidates(s)}
                          className="text-light-primary hover:underline font-medium"
                        >
                          Find candidates →
                        </button>
                      </div>
                    ))
                  ) : (
                    <span className="font-label text-label-md text-on-success-container">
                      Full skill coverage across all required competencies.
                    </span>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Team Members Panel (5 cols) */}
          <section
            className="lg:col-span-5 bg-light-surface border border-light-outline-variant rounded-md p-6 flex flex-col gap-4 cf-enter"
            style={{ animationDelay: '80ms' }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-light-on-surface flex items-center gap-2">
                <Users className="w-5 h-5 text-light-primary" />
                Team members
              </h2>
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                {team.members?.length || 0} active
              </span>
            </div>

            <div className="flex flex-col divide-y divide-light-outline-variant">
              {team.members?.map((m) => (
                <div key={m.user_id} className="py-3 first:pt-0 last:pb-0 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-light-primary-container text-light-on-primary-container flex items-center justify-center font-label text-label-md shrink-0">
                        {getInitials(m.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-title text-title-md text-light-on-surface truncate">
                          {m.name} {m.user_id === user?.id ? '(You)' : ''}
                        </p>
                        <p className="font-label text-label-md text-light-on-surface-variant truncate">
                          {m.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-label text-label-md bg-light-surface-container text-light-on-surface-variant px-2 py-0.5 rounded-sm capitalize">
                        {m.role}
                      </span>
                      {isOwner && m.role !== 'leader' && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(m.user_id)}
                          title="Remove member (reassigns open tasks)"
                          className="p-1.5 rounded text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {m.skills && m.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1 pl-12">
                      {m.skills.map((sk, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-sm font-label text-label-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Project Task Board */}
        <section
          className="bg-light-surface border border-light-outline-variant rounded-md p-6 flex flex-col gap-5 cf-enter"
          style={{ animationDelay: '100ms' }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-light-outline-variant">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Project Task Board
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
                Clear task ownership and status tracking. Tasks from departed members are flagged as unassigned.
              </p>
            </div>
            {isMember && (
              <button
                type="button"
                onClick={() => setShowTaskModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-light-primary hover:bg-light-on-primary-container text-light-on-primary font-label text-label-lg rounded self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                <span>Add task</span>
              </button>
            )}
          </div>

          {!isMember ? (
            <div className="py-8 text-center font-body text-body-md text-light-on-surface-variant">
              Only active team members can view and update the task execution board.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {['todo', 'in_progress', 'blocked', 'done'].map((col) => {
                const colTasks = tasksByStatus[col] || [];
                const colTitles = {
                  todo: 'To do',
                  in_progress: 'In progress',
                  blocked: 'Blocked',
                  done: 'Completed',
                };

                return (
                  <div
                    key={col}
                    className="bg-light-surface-container-low p-3.5 rounded border border-light-outline-variant flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between px-1">
                      <span className="font-label text-label-lg text-light-on-surface">
                        {colTitles[col]}
                      </span>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {colTasks.length}
                      </span>
                    </div>

                    <div className="space-y-2.5 flex-1">
                      {colTasks.length === 0 ? (
                        <div className="font-label text-label-md text-light-on-surface-variant text-center py-6 border border-dashed border-light-outline-variant rounded">
                          No tasks
                        </div>
                      ) : (
                        colTasks.map((t) => (
                          <div
                            key={t.id}
                            className={`bg-light-surface p-3.5 rounded border space-y-2.5 ${
                              t.is_unassigned
                                ? 'border-warning bg-warning-container/25'
                                : 'border-light-outline-variant'
                            }`}
                          >
                            <div className="font-title text-title-md text-light-on-surface leading-snug">
                              {t.title}
                            </div>

                            {t.description && (
                              <p className="font-body text-body-md text-light-on-surface-variant line-clamp-2">
                                {t.description}
                              </p>
                            )}

                            <div className="pt-2 border-t border-light-outline-variant flex items-center justify-between">
                              {t.is_unassigned ? (
                                <span className="inline-flex items-center gap-1 font-label text-label-md bg-warning-container text-on-warning-container px-2 py-0.5 rounded-sm">
                                  <AlertTriangle className="w-3 h-3" />
                                  Unassigned — needs owner
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface">
                                  <User className="w-3.5 h-3.5 text-light-primary" />
                                  {t.owner_name}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1">
                              <span className="inline-flex items-center gap-1 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                                <Calendar className="w-3 h-3" />
                                {new Date(t.deadline).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </span>

                              <select
                                value={t.status}
                                onChange={(e) => handleUpdateTaskStatus(t.id, e.target.value)}
                                aria-label="Task status"
                                className="px-2 py-1 border border-light-outline-variant rounded-sm bg-light-surface-container-low font-label text-label-md text-light-on-surface cursor-pointer"
                              >
                                <option value="todo">To do</option>
                                <option value="in_progress">In progress</option>
                                <option value="blocked">Blocked</option>
                                <option value="done">Done</option>
                              </select>
                            </div>

                            {t.is_unassigned && (
                              <select
                                onChange={(e) => handleAssignTask(t.id, e.target.value)}
                                defaultValue=""
                                className="w-full px-2 py-1 border border-warning rounded-sm bg-light-surface font-label text-label-md text-light-on-surface"
                              >
                                <option value="" disabled>
                                  Assign to member...
                                </option>
                                {team.members?.map((mem) => (
                                  <option key={mem.user_id} value={mem.user_id}>
                                    {mem.name}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* MODAL 1: Qualified Candidates */}
      {showCandidateModal && (
        <div
          className="fixed inset-0 bg-light-inverse-surface/40 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-light-surface border border-light-outline-variant rounded-md max-w-xl w-full p-6 shadow-xl max-h-[85vh] overflow-y-auto cf-enter">
            <div className="flex items-start justify-between pb-3 border-b border-light-outline-variant mb-4">
              <div>
                <h3 className="font-title text-title-lg text-light-on-surface">
                  Qualified candidates for{' '}
                  <span className="text-light-primary">{selectedMissingSkill}</span>
                </h3>
                <p className="font-label text-label-md text-light-on-surface-variant mt-0.5">
                  Rule-based matching: only students with verified competence are listed.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCandidateModal(false)}
                aria-label="Close modal"
                className="p-1 rounded text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {candidatesLoading ? (
              <div className="py-8 text-center font-body text-body-md text-light-on-surface-variant">
                Scanning eligible candidate pool...
              </div>
            ) : candidates.length === 0 ? (
              <div className="py-8 px-4 text-center space-y-2">
                <AlertCircle className="w-9 h-9 text-warning mx-auto" />
                <h4 className="font-title text-title-md text-light-on-surface">
                  No match currently available
                </h4>
                <p className="font-body text-body-md text-light-on-surface-variant max-w-sm mx-auto pb-2">
                  No registered student currently holds verified competence in &ldquo;
                  {selectedMissingSkill}&rdquo;. Your team requirement will remain open.
                </p>
                <button
                  type="button"
                  onClick={() => setShowCandidateModal(false)}
                  className="px-4 py-2 bg-light-surface border border-light-outline-variant hover:bg-light-surface-container-low text-light-on-surface font-label text-label-lg rounded"
                >
                  Keep requirement open
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {candidates.map((cand) => (
                  <div
                    key={cand.user_id}
                    className="p-4 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-title text-title-md text-light-on-surface">{cand.name}</p>
                        <p className="font-label text-label-md text-light-on-surface-variant">
                          {cand.email}
                        </p>
                      </div>
                      <span className="font-mono text-mono-sm bg-light-primary-container text-light-on-primary-container px-2 py-0.5 rounded-sm tabular-nums">
                        {cand.score} pts
                      </span>
                    </div>

                    <p className="font-body text-body-md text-light-on-surface-variant bg-light-surface p-2.5 rounded border border-light-outline-variant">
                      {cand.explanation}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {cand.matched_skills.map((s, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-sm font-label text-label-md bg-success-container text-on-success-container"
                        >
                          {s}
                        </span>
                      ))}
                    </div>

                    {isOwner && (
                      <div className="pt-2 border-t border-light-outline-variant flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleInviteCandidate(cand.user_id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-light-primary hover:bg-light-on-primary-container text-light-on-primary font-label text-label-md rounded"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Invite to team</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 2: Add Task */}
      {showTaskModal && (
        <div
          className="fixed inset-0 bg-light-inverse-surface/40 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-light-surface border border-light-outline-variant rounded-md max-w-md w-full p-6 shadow-xl cf-enter">
            <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant mb-4">
              <h3 className="font-title text-title-lg text-light-on-surface">Add project task</h3>
              <button
                type="button"
                onClick={() => setShowTaskModal(false)}
                aria-label="Close modal"
                className="p-1 rounded text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {taskError && (
              <div className="mb-4 p-3 rounded bg-light-error-container font-label text-label-md text-light-on-error-container">
                {taskError}
              </div>
            )}

            <form onSubmit={handleCreateTask} className="space-y-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">Task title *</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. Design BLE beacon signal filter"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  Description (optional)
                </span>
                <textarea
                  rows={2}
                  placeholder="Specific deliverables and acceptance criteria..."
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  className="w-full p-3 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  Assigned owner * (must be active team member)
                </span>
                <select
                  required
                  value={taskForm.owner_id}
                  onChange={(e) => setTaskForm({ ...taskForm, owner_id: e.target.value })}
                  className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                >
                  <option value="" disabled>
                    Select active team member...
                  </option>
                  {team.members?.map((mem) => (
                    <option key={mem.user_id} value={mem.user_id}>
                      {mem.name} ({mem.role})
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">
                    Task deadline *
                  </span>
                  <input
                    type="datetime-local"
                    required
                    value={taskForm.deadline}
                    onChange={(e) => setTaskForm({ ...taskForm, deadline: e.target.value })}
                    className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">
                    Initial status
                  </span>
                  <select
                    value={taskForm.status}
                    onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })}
                    className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface"
                  >
                    <option value="todo">To do</option>
                    <option value="in_progress">In progress</option>
                    <option value="blocked">Blocked</option>
                    <option value="done">Done</option>
                  </select>
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setShowTaskModal(false)}
                  className="px-4 py-2 bg-light-surface border border-light-outline-variant hover:bg-light-surface-container-low text-light-on-surface font-label text-label-lg rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={taskSubmitting}
                  className="px-4 py-2 bg-light-primary hover:bg-light-on-primary-container text-light-on-primary font-label text-label-lg rounded disabled:opacity-50"
                >
                  {taskSubmitting ? 'Creating...' : 'Create task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
