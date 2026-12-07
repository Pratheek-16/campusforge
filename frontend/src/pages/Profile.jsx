import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Upload,
  CheckCircle,
  AlertCircle,
  FileText,
  Save,
  Sparkles,
  ExternalLink,
  X,
} from 'lucide-react';

function getInitials(name) {
  if (!name) return 'ST';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const Profile = () => {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [analyzingResume, setAnalyzingResume] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [formData, setFormData] = useState({
    name: '',
    college: '',
    department: '',
    year: 1,
    section: '',
    phone: '',
    skills: [],
    nontech_skills: [],
    interests: [],
    career_goals: '',
    academic: {},
    projects: [],
    certifications: [],
    experience: [],
    availability: 'Available',
    resume_filename: null,
  });

  const [skillInput, setSkillInput] = useState('');
  const [interestInput, setInterestInput] = useState('');
  const [resumeReviewData, setResumeReviewData] = useState(null);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const data = await api.getProfile();
      setFormData({
        name: data.user?.name || '',
        college: data.user?.college || '',
        department: data.user?.department || '',
        year: data.user?.year || 1,
        section: data.user?.section || '',
        phone: data.phone || '',
        skills: data.skills || [],
        nontech_skills: data.nontech_skills || [],
        interests: data.interests || [],
        career_goals: data.career_goals || '',
        academic: data.academic || {},
        projects: data.projects || [],
        certifications: data.certifications || [],
        experience: data.experience || [],
        availability: data.availability || 'Available',
        resume_filename: data.resume_filename || null,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: `Failed to load profile: ${err.message}` });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const completionPct = useMemo(() => {
    const checks = [
      Boolean(formData.name?.trim()),
      Boolean(formData.college?.trim()),
      Boolean(formData.department?.trim()),
      Boolean(formData.phone?.trim()),
      (formData.skills || []).length > 0,
      Boolean(formData.career_goals?.trim()),
      Boolean(formData.resume_filename) || (formData.projects || []).length > 0,
    ];
    const done = checks.filter(Boolean).length;
    return Math.round((done / checks.length) * 100);
  }, [formData]);

  const handleManualSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', message: '' });

    if (!formData.name.trim()) {
      setFeedback({ type: 'error', message: 'Full name is required' });
      setSaving(false);
      return;
    }
    if (!formData.college.trim()) {
      setFeedback({ type: 'error', message: 'College name is required' });
      setSaving(false);
      return;
    }
    if (!formData.department.trim()) {
      setFeedback({ type: 'error', message: 'Department is required' });
      setSaving(false);
      return;
    }
    if (!formData.skills || formData.skills.length === 0) {
      setFeedback({ type: 'error', message: 'Please add at least one technical skill' });
      setSaving(false);
      return;
    }

    try {
      await api.updateProfile(formData);
      await refreshUser();
      setFeedback({ type: 'success', message: 'Profile updated successfully.' });
      showToast('Profile saved');
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'error', message: 'Resume file size exceeds the 5 MB limit' });
      return;
    }

    setAnalyzingResume(true);
    setFeedback({ type: '', message: '' });

    try {
      const extracted = await api.analyzeResume(file);
      setResumeReviewData(extracted);
      setFeedback({
        type: 'success',
        message: 'Resume parsed. Review the extracted fields below before confirming.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: `Resume analysis failed: ${err.message}. You can still edit the manual form below.`,
      });
    } finally {
      setAnalyzingResume(false);
    }
  };

  const handleConfirmExtractedData = async () => {
    if (!resumeReviewData) return;
    setSaving(true);
    try {
      const r = resumeReviewData;
      const updatedSkills = Array.from(
        new Set([...(formData.skills || []), ...(r.suggested_skills || [])])
      );
      const updatedNontechSkills = Array.from(
        new Set([...(formData.nontech_skills || []), ...(r.suggested_nontech_skills || [])])
      );
      const updatedProjects = [...(formData.projects || []), ...(r.suggested_projects || [])];
      const updatedExperience = [...(formData.experience || []), ...(r.suggested_experience || [])];
      const updatedCerts = Array.from(
        new Set([...(formData.certifications || []), ...(r.suggested_certifications || [])])
      );

      const mergedData = {
        ...formData,
        name: formData.name || r.suggested_name || formData.name,
        college: formData.college || r.suggested_college || formData.college,
        department: formData.department || r.suggested_department || formData.department,
        year: formData.year || r.suggested_year || formData.year,
        career_goals: formData.career_goals || r.suggested_career_goals || formData.career_goals,
        skills: updatedSkills,
        nontech_skills: updatedNontechSkills,
        projects: updatedProjects,
        experience: updatedExperience,
        certifications: updatedCerts,
        academic: { ...formData.academic, ...r.suggested_education },
        resume_filename: r.filename || formData.resume_filename,
      };

      await api.confirmResumeProfile(mergedData, r.filename);
      await refreshUser();
      setFormData(mergedData);
      setResumeReviewData(null);
      setFeedback({
        type: 'success',
        message: `Profile updated from resume (${updatedSkills.length} skills, ${updatedProjects.length} projects).`,
      });
      showToast('Resume merged into your profile');
    } catch (err) {
      setFeedback({ type: 'error', message: `Confirmation failed: ${err.message}` });
    } finally {
      setSaving(false);
    }
  };

  const addSkill = (e) => {
    e.preventDefault();
    const val = skillInput.trim();
    if (val && !formData.skills.includes(val)) {
      setFormData({ ...formData, skills: [...formData.skills, val] });
      setSkillInput('');
    }
  };

  const removeSkill = (skill) => {
    setFormData({ ...formData, skills: formData.skills.filter((s) => s !== skill) });
  };

  const addInterest = (e) => {
    e.preventDefault();
    const val = interestInput.trim();
    if (val && !formData.interests.includes(val)) {
      setFormData({ ...formData, interests: [...formData.interests, val] });
      setInterestInput('');
    }
  };

  const removeInterest = (interest) => {
    setFormData({ ...formData, interests: formData.interests.filter((i) => i !== interest) });
  };

  if (loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
        <div className="h-32 bg-light-surface border border-light-outline-variant rounded-md cf-skeleton" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-96 bg-light-surface border border-light-outline-variant rounded-md cf-skeleton" />
          <div className="lg:col-span-4 h-72 bg-light-surface border border-light-outline-variant rounded-md cf-skeleton" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      {/* Profile Hero Header */}
      <section className="bg-light-surface border border-light-outline-variant rounded-md p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 cf-enter">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-16 h-16 rounded-full bg-light-primary-container text-light-on-primary-container flex items-center justify-center font-headline text-headline-md shrink-0">
            {getInitials(formData.name)}
          </div>
          <div className="min-w-0">
            <h1 className="font-headline text-headline-lg text-light-on-surface truncate">
              {formData.name || 'Student Profile'}
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant truncate">
              {formData.department || 'Department'} · Year {formData.year}
              {formData.section ? ` · Section ${formData.section}` : ''}
            </p>
            <p className="font-label text-label-md text-light-on-surface-variant mt-1 truncate">
              {formData.college || 'University'} · Availability: {formData.availability}
              {formData.academic?.gpa ? ` · GPA ${formData.academic.gpa}` : ''}
            </p>
          </div>
        </div>

        <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-4 min-w-[230px] shrink-0">
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-label text-label-md text-light-on-surface">Profile strength</span>
            <span className="font-mono text-mono-sm text-light-primary tabular-nums">
              {completionPct}%
            </span>
          </div>
          <div className="w-full h-2 bg-light-surface-container-high rounded-full overflow-hidden">
            <div
              className="h-full bg-light-primary rounded-full transition-all duration-card-hover"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      </section>

      {feedback.message && (
        <div
          className={`p-3.5 rounded border font-label text-label-lg flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-success-container text-on-success-container border-light-outline-variant'
              : 'bg-light-error-container text-light-on-error-container border-light-outline-variant'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns: Resume Analyzer + Main Form + Extracted Portfolio */}
        <div className="lg:col-span-8 flex flex-col gap-6 cf-enter" style={{ animationDelay: '40ms' }}>
          {/* Resume Upload & Review */}
          <section className="bg-light-surface border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-light-primary" />
                  Resume Analyzer
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                  Upload a PDF or DOCX resume (≤5 MB) to extract skills, education, and projects for review before saving.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <label className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-light-primary-container hover:bg-light-surface-container-high text-light-on-primary-container border border-light-outline-variant font-label text-label-lg rounded cursor-pointer transition-colors">
                <Upload className="w-4 h-4" />
                <span>{analyzingResume ? 'Analyzing document...' : 'Upload resume (PDF / DOCX)'}</span>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt"
                  onChange={handleResumeUpload}
                  disabled={analyzingResume}
                  className="hidden"
                />
              </label>

              {formData.resume_filename && (
                <span className="font-label text-label-md text-light-on-surface-variant inline-flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-light-primary" />
                  On file: {formData.resume_filename.split('_').slice(2).join('_') || formData.resume_filename}
                </span>
              )}
            </div>

            {/* Review-Before-Save Card */}
            {resumeReviewData && (
              <div className="mt-2 rounded border border-light-primary bg-light-surface-container-low overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 bg-light-primary text-light-on-primary">
                  <div className="flex items-center gap-2 font-title text-title-md">
                    <CheckCircle className="w-4 h-4" />
                    <span>Resume parsed — review before saving</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setResumeReviewData(null)}
                    className="font-label text-label-md text-white/80 hover:text-white"
                  >
                    Dismiss
                  </button>
                </div>

                <div className="p-4 space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {[
                      { label: 'Name', val: resumeReviewData.suggested_name },
                      { label: 'Email', val: resumeReviewData.suggested_email },
                      { label: 'Phone', val: resumeReviewData.suggested_phone },
                      { label: 'College', val: resumeReviewData.suggested_college },
                      { label: 'Department', val: resumeReviewData.suggested_department },
                      {
                        label: 'Year',
                        val: resumeReviewData.suggested_year
                          ? `Year ${resumeReviewData.suggested_year}`
                          : null,
                      },
                      { label: 'Graduation', val: resumeReviewData.suggested_education?.graduation_year },
                      { label: 'CGPA', val: resumeReviewData.suggested_education?.gpa },
                    ]
                      .filter((f) => f.val)
                      .map((f, i) => (
                        <div
                          key={i}
                          className="bg-light-surface rounded border border-light-outline-variant px-3 py-2"
                        >
                          <div className="font-label text-label-md text-light-on-surface-variant">
                            {f.label}
                          </div>
                          <div className="font-title text-title-md text-light-on-surface truncate">
                            {f.val}
                          </div>
                        </div>
                      ))}
                  </div>

                  {resumeReviewData.suggested_skills?.length > 0 && (
                    <div>
                      <p className="font-label text-label-md text-light-on-surface-variant mb-1.5">
                        Technical skills ({resumeReviewData.suggested_skills.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {resumeReviewData.suggested_skills.map((s, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-0.5 rounded-sm font-label text-label-md bg-light-primary-container text-light-on-primary-container"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {resumeReviewData.suggested_nontech_skills?.length > 0 && (
                    <div>
                      <p className="font-label text-label-md text-light-on-surface-variant mb-1.5">
                        Soft skills ({resumeReviewData.suggested_nontech_skills.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {resumeReviewData.suggested_nontech_skills.map((s, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-0.5 rounded-sm font-label text-label-md bg-light-surface border border-light-outline-variant text-light-on-surface"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {resumeReviewData.suggested_projects?.length > 0 && (
                    <div>
                      <p className="font-label text-label-md text-light-on-surface-variant mb-1.5">
                        Projects ({resumeReviewData.suggested_projects.length})
                      </p>
                      <div className="space-y-2">
                        {resumeReviewData.suggested_projects.map((p, i) => (
                          <div
                            key={i}
                            className="bg-light-surface rounded border border-light-outline-variant p-3"
                          >
                            <div className="font-title text-title-md text-light-on-surface">
                              {p.title}
                            </div>
                            {p.description && (
                              <div className="font-body text-body-md text-light-on-surface-variant mt-0.5 line-clamp-2">
                                {p.description}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {resumeReviewData.suggested_experience?.length > 0 && (
                    <div>
                      <p className="font-label text-label-md text-light-on-surface-variant mb-1.5">
                        Experience ({resumeReviewData.suggested_experience.length})
                      </p>
                      <div className="space-y-2">
                        {resumeReviewData.suggested_experience.map((e, i) => (
                          <div
                            key={i}
                            className="bg-light-surface rounded border border-light-outline-variant p-3"
                          >
                            <div className="font-title text-title-md text-light-on-surface">
                              {e.title}
                            </div>
                            {e.company && (
                              <div className="font-label text-label-md text-light-on-surface-variant">
                                {e.company} {e.duration ? `· ${e.duration}` : ''}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {resumeReviewData.suggested_certifications?.length > 0 && (
                    <div>
                      <p className="font-label text-label-md text-light-on-surface-variant mb-1.5">
                        Certifications
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {resumeReviewData.suggested_certifications.map((c, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-0.5 rounded-sm font-label text-label-md bg-success-container text-on-success-container"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {(resumeReviewData.suggested_links?.linkedin ||
                    resumeReviewData.suggested_links?.github) && (
                    <div className="flex flex-wrap gap-2">
                      {resumeReviewData.suggested_links.linkedin && (
                        <a
                          href={resumeReviewData.suggested_links.linkedin}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1 rounded bg-light-surface border border-light-outline-variant font-label text-label-md text-light-primary hover:underline"
                        >
                          LinkedIn <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {resumeReviewData.suggested_links.github && (
                        <a
                          href={resumeReviewData.suggested_links.github}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1 rounded bg-light-surface border border-light-outline-variant font-label text-label-md text-light-on-surface hover:underline"
                        >
                          GitHub <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-light-outline-variant">
                    <p className="font-label text-label-md text-light-on-surface-variant">
                      Merges into your current profile. You can edit any field afterward.
                    </p>
                    <button
                      type="button"
                      onClick={handleConfirmExtractedData}
                      disabled={saving}
                      className="px-4 py-2 bg-light-primary hover:bg-light-on-primary-container text-light-on-primary font-label text-label-lg rounded inline-flex items-center gap-1.5 disabled:opacity-50 shrink-0"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>{saving ? 'Saving...' : 'Confirm & fill profile'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Academic & Contact Form */}
          <form
            onSubmit={handleManualSave}
            className="bg-light-surface border border-light-outline-variant rounded-md p-6 flex flex-col gap-5"
          >
            <div className="flex items-center justify-between border-b border-light-outline-variant pb-3">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Academic &amp; contact information
              </h2>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-light-primary hover:bg-light-on-primary-container text-light-on-primary font-label text-label-lg rounded transition-colors disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save profile'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">Full name *</span>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">Phone number</span>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">College *</span>
                <input
                  type="text"
                  required
                  value={formData.college}
                  onChange={(e) => setFormData({ ...formData, college: e.target.value })}
                  className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">Department *</span>
                <input
                  type="text"
                  required
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  placeholder="e.g. CSE, ECE, IT"
                  className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  Academic year *
                </span>
                <select
                  value={formData.year}
                  onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value, 10) })}
                  className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
                >
                  <option value={1}>1st Year</option>
                  <option value={2}>2nd Year</option>
                  <option value={3}>3rd Year</option>
                  <option value={4}>4th Year</option>
                  <option value={5}>5th Year (Dual Degree)</option>
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">Section</span>
                <input
                  type="text"
                  value={formData.section}
                  onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                  placeholder="e.g. CSE-A"
                  className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-light-on-surface">
                Career objective
              </span>
              <textarea
                rows={3}
                value={formData.career_goals}
                onChange={(e) => setFormData({ ...formData, career_goals: e.target.value })}
                placeholder="e.g. Aspiring Full-Stack Developer interested in distributed systems..."
                className="w-full p-3 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
              />
            </label>
          </form>

          {/* Projects & Experience Showcase (if populated) */}
          {(formData.projects?.length > 0 || formData.experience?.length > 0) && (
            <section className="bg-light-surface border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Projects &amp; Experience
              </h2>
              {formData.projects?.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {formData.projects.map((p, i) => (
                    <article
                      key={i}
                      className="border border-light-outline-variant rounded p-4 flex flex-col gap-2 bg-light-surface-container-low"
                    >
                      <h3 className="font-title text-title-md text-light-on-surface">{p.title}</h3>
                      {p.description && (
                        <p className="font-body text-body-md text-light-on-surface-variant line-clamp-3">
                          {p.description}
                        </p>
                      )}
                      {p.technologies?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {p.technologies.map((t, idx) => (
                            <span
                              key={idx}
                              className="font-label text-label-md bg-light-surface border border-light-outline-variant text-light-on-surface-variant px-2 py-0.5 rounded-sm"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}

              {formData.experience?.length > 0 && (
                <div className="space-y-2.5 pt-2">
                  {formData.experience.map((exp, i) => (
                    <div
                      key={i}
                      className="border border-light-outline-variant rounded p-3.5 bg-light-surface-container-low"
                    >
                      <div className="font-title text-title-md text-light-on-surface">
                        {exp.title}
                      </div>
                      {exp.company && (
                        <div className="font-label text-label-md text-light-on-surface-variant">
                          {exp.company} {exp.duration ? `· ${exp.duration}` : ''}
                        </div>
                      )}
                      {exp.description && (
                        <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                          {exp.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>

        {/* Right 4 Columns: Skills, Interests, Availability, Resume Status */}
        <div className="lg:col-span-4 flex flex-col gap-6 cf-enter" style={{ animationDelay: '80ms' }}>
          {/* Technical Skills Editor */}
          <section className="bg-light-surface border border-light-outline-variant rounded-md p-5 flex flex-col gap-3">
            <h2 className="font-title text-title-lg text-light-on-surface">
              Verified Technical Skills *
            </h2>
            <form onSubmit={addSkill} className="flex gap-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                placeholder="e.g. Python, React, Docker..."
                className="flex-1 min-w-0 px-3 py-1.5 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-light-surface-container hover:bg-light-surface-container-high border border-light-outline-variant text-light-on-surface font-label text-label-md rounded shrink-0"
              >
                Add
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5">
              {formData.skills.map((skill, index) => (
                <span
                  key={index}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-light-primary-container text-light-on-primary-container rounded-sm font-label text-label-md"
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={() => removeSkill(skill)}
                    aria-label={`Remove ${skill}`}
                    className="hover:text-light-error ml-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {formData.skills.length === 0 && (
                <p className="font-label text-label-md text-light-on-surface-variant">
                  Add at least one technical skill, then click Save profile.
                </p>
              )}
            </div>
          </section>

          {/* Interests Editor */}
          <section className="bg-light-surface border border-light-outline-variant rounded-md p-5 flex flex-col gap-3">
            <h2 className="font-title text-title-lg text-light-on-surface">Areas of Interest</h2>
            <form onSubmit={addInterest} className="flex gap-2">
              <input
                type="text"
                value={interestInput}
                onChange={(e) => setInterestInput(e.target.value)}
                placeholder="e.g. Distributed Systems, AI..."
                className="flex-1 min-w-0 px-3 py-1.5 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-light-surface-container hover:bg-light-surface-container-high border border-light-outline-variant text-light-on-surface font-label text-label-md rounded shrink-0"
              >
                Add
              </button>
            </form>
            <div className="flex flex-wrap gap-1.5">
              {formData.interests.map((interest, index) => (
                <span
                  key={index}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-light-surface-container text-light-on-surface-variant rounded-sm font-label text-label-md"
                >
                  <span>{interest}</span>
                  <button
                    type="button"
                    onClick={() => removeInterest(interest)}
                    aria-label={`Remove ${interest}`}
                    className="hover:text-light-error ml-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </section>

          {/* Availability */}
          <section className="bg-light-surface border border-light-outline-variant rounded-md p-5 flex flex-col gap-2.5">
            <h2 className="font-title text-title-lg text-light-on-surface">Availability Status</h2>
            <select
              value={formData.availability}
              onChange={(e) => setFormData({ ...formData, availability: e.target.value })}
              className="w-full px-3 py-2 border border-light-outline-variant rounded bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
            >
              <option value="Available">Available (Full capacity)</option>
              <option value="10-15 hrs/week">10-15 hrs/week</option>
              <option value="Busy">Busy (Reduced team match score)</option>
            </select>
            <p className="font-label text-label-md text-light-on-surface-variant">
              Setting status to Busy weights team candidate matching scores by 0.5x. Click Save profile to apply changes.
            </p>
          </section>

          {/* Parsed Resume Card */}
          <section className="bg-light-surface border border-light-outline-variant rounded-md p-5 flex flex-col gap-3">
            <h2 className="font-title text-title-lg text-light-on-surface">Attached Resume</h2>
            {formData.resume_filename ? (
              <div className="border border-light-outline-variant rounded p-3.5 flex items-center justify-between gap-2 bg-light-surface-container-low">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-5 h-5 text-light-primary shrink-0" />
                  <div className="min-w-0">
                    <p className="font-label text-label-lg text-light-on-surface truncate">
                      {formData.resume_filename.split('_').slice(2).join('_') ||
                        formData.resume_filename}
                    </p>
                    <p className="font-label text-label-md text-light-on-surface-variant">
                      Stored on profile
                    </p>
                  </div>
                </div>
                <span className="font-label text-label-md text-on-success-container bg-success-container px-2 py-0.5 rounded-sm shrink-0">
                  Synced
                </span>
              </div>
            ) : (
              <p className="font-body text-body-md text-light-on-surface-variant">
                No resume uploaded yet. Upload one on the left to extract skills automatically.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
