import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AuthLayout } from '../components/AuthLayout';
import {
  UserPlus,
  AlertCircle,
  GraduationCap,
  Building,
  ClipboardList,
  Briefcase,
  CheckCircle2,
} from 'lucide-react';

const ROLES = [
  {
    id: 'student',
    title: 'Student',
    desc: 'Discover events, check skill fit, form teams & apply',
    icon: GraduationCap,
  },
  {
    id: 'ambassador',
    title: 'Campus Ambassador',
    desc: 'Publish and broadcast college events across campuses',
    icon: Building,
  },
  {
    id: 'coordinator',
    title: 'Academic Coordinator',
    desc: 'Manage section opportunities and student cohorts',
    icon: ClipboardList,
  },
  {
    id: 'organizer',
    title: 'Organizer / Recruiter',
    desc: 'Post internships and review applicant pipelines',
    icon: Briefcase,
  },
];

export const Register = () => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    college: 'GnaN Institute of Technology',
    department: 'CSE',
    year: 3,
    section: 'CSE-A',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (!formData.name.trim()) throw new Error('Please enter your full name');
      if (!formData.email.trim()) throw new Error('Please enter a valid email address');
      if (formData.password.length < 6) throw new Error('Password must be at least 6 characters');

      if (formData.role === 'ambassador' && !formData.college.trim()) {
        throw new Error('Please provide the College / University you represent');
      }
      if (formData.role === 'coordinator' && !formData.section.trim()) {
        throw new Error('Please specify your assigned Academic Section (e.g. CSE-A)');
      }

      const user = await register(formData);
      showToast(`Account created for ${user.name}`);

      if (user.role === 'ambassador' || user.role === 'coordinator') {
        navigate('/staff');
      } else if (user.role === 'organizer') {
        navigate('/organizer');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const selectedRoleObj = ROLES.find((r) => r.id === formData.role) || ROLES[0];

  return (
    <AuthLayout>
      <div className="w-full max-w-lg bg-light-surface border border-light-outline-variant rounded-md p-6 sm:p-8 flex flex-col gap-5 cf-enter">
        <div className="border-b border-light-outline-variant pb-4">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Create your CampusForge account
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
            Join as a Student, Campus Ambassador, Coordinator, or Organizer.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded bg-light-surface-container border border-light-outline-variant">
          <Link
            to="/login"
            className="py-1.5 rounded-sm text-light-on-surface-variant hover:text-light-on-surface font-label text-label-lg text-center transition-colors"
          >
            Sign in
          </Link>
          <Link
            to="/register"
            className="py-1.5 rounded-sm bg-light-surface text-light-on-surface border border-light-outline-variant font-label text-label-lg text-center"
          >
            Create account
          </Link>
        </div>

        {/* Role Selector Grid */}
        <div className="flex flex-col gap-2">
          <span className="font-label text-label-md text-light-on-surface">Account role</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {ROLES.map((r) => {
              const Icon = r.icon;
              const isSelected = formData.role === r.id;
              return (
                <button
                  type="button"
                  key={r.id}
                  onClick={() => setFormData({ ...formData, role: r.id })}
                  className={`p-3 rounded border text-left transition-colors duration-state-change flex flex-col gap-2 ${
                    isSelected
                      ? 'border-light-primary bg-light-primary-container text-light-on-primary-container'
                      : 'border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low text-light-on-surface'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`p-1.5 rounded-sm ${
                        isSelected
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface-container text-light-on-surface-variant'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-light-primary" />}
                  </div>
                  <div>
                    <span className="font-title text-title-md block">{r.title}</span>
                    <span className="font-label text-label-md text-light-on-surface-variant line-clamp-1">
                      {r.desc}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Role Explanatory Banner */}
        <div className="px-3.5 py-2.5 bg-light-surface-container-low rounded border border-light-outline-variant font-body text-body-md text-light-on-surface-variant">
          <strong className="text-light-on-surface">{selectedRoleObj.title}: </strong>
          {formData.role === 'ambassador' &&
            'Publish hackathons, workshops, and college fests from your university so all students can discover them.'}
          {formData.role === 'coordinator' &&
            'Manage section opportunities, monitor cohort applications, and oversee student projects.'}
          {formData.role === 'organizer' &&
            'Create verified internships and manage student talent pipelines.'}
          {formData.role === 'student' &&
            'Discover curated opportunities, evaluate instant skill-fit matches, and form project teams.'}
        </div>

        {error && (
          <div className="p-3 rounded bg-light-error-container border border-light-outline-variant font-label text-label-md text-light-on-error-container flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-light-on-surface">Full name *</span>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder={
                  formData.role === 'coordinator'
                    ? 'e.g. Dr. Ramesh Gupta'
                    : formData.role === 'ambassador'
                    ? 'e.g. Sneha Reddy'
                    : 'e.g. Asha Sharma'
                }
                className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-light-on-surface">University email *</span>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder={
                  formData.role === 'ambassador'
                    ? 'ambassador@college.edu'
                    : formData.role === 'coordinator'
                    ? 'coordinator@university.edu'
                    : 'student@college.edu'
                }
                className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-light-on-surface">
              Password * (min 6 characters)
            </span>
            <input
              type="password"
              required
              minLength={6}
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder="••••••••"
              className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-light-on-surface">
              {formData.role === 'ambassador'
                ? 'Host college / institution you represent *'
                : formData.role === 'organizer'
                ? 'Organization / company name'
                : 'College / university *'}
            </span>
            <input
              type="text"
              required={formData.role !== 'organizer'}
              value={formData.college}
              onChange={(e) => setFormData({ ...formData, college: e.target.value })}
              placeholder="e.g. GnaN Institute of Technology"
              className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
            />
          </label>

          {formData.role !== 'organizer' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">Department</span>
                <input
                  type="text"
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  placeholder="e.g. CSE, ECE"
                  className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
                />
              </label>

              {formData.role === 'student' && (
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">Academic year</span>
                  <select
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value, 10) })}
                    className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
                  >
                    <option value={1}>1st Year</option>
                    <option value={2}>2nd Year</option>
                    <option value={3}>3rd Year</option>
                    <option value={4}>4th Year</option>
                  </select>
                </label>
              )}

              {(formData.role === 'coordinator' || formData.role === 'student') && (
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">
                    {formData.role === 'coordinator' ? 'Assigned section *' : 'Section (optional)'}
                  </span>
                  <input
                    type="text"
                    required={formData.role === 'coordinator'}
                    value={formData.section}
                    onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                    placeholder="e.g. CSE-A"
                    className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
                  />
                </label>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full py-2.5 px-4 rounded bg-light-primary text-light-on-primary hover:bg-light-on-primary-container active:scale-[0.98] font-label text-label-lg transition-all duration-state-change disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <UserPlus className="w-4 h-4" />
            <span>{loading ? 'Creating account...' : `Create ${selectedRoleObj.title} account`}</span>
          </button>
        </form>
      </div>
    </AuthLayout>
  );
};
