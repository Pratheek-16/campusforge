import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, DEMO_USERS } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AuthLayout } from '../components/AuthLayout';
import { LogIn, AlertCircle, ArrowRight } from 'lucide-react';

export const Login = () => {
  const { login, switchDemoAccount } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const routeAfterAuth = (user) => {
    if (user?.role === 'organizer') navigate('/organizer');
    else if (user?.role === 'ambassador' || user?.role === 'coordinator') navigate('/staff');
    else navigate('/dashboard');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.name}`);
      routeAfterAuth(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (demoEmail) => {
    setLoading(true);
    setError('');
    try {
      const user = await switchDemoAccount(demoEmail);
      if (user) {
        showToast(`Signed in as ${user.name}`);
        routeAfterAuth(user);
      }
    } catch (err) {
      setError(err.message || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="w-full max-w-md bg-light-surface border border-light-outline-variant rounded-md p-6 sm:p-8 flex flex-col gap-5 cf-enter">
        <div className="border-b border-light-outline-variant pb-4">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Sign in to CampusForge
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
            Use your university or partner email to continue.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded bg-light-surface-container border border-light-outline-variant">
          <Link
            to="/login"
            className="py-1.5 rounded-sm bg-light-surface text-light-on-surface border border-light-outline-variant font-label text-label-lg text-center"
          >
            Sign in
          </Link>
          <Link
            to="/register"
            className="py-1.5 rounded-sm text-light-on-surface-variant hover:text-light-on-surface font-label text-label-lg text-center transition-colors"
          >
            Create account
          </Link>
        </div>

        {error && (
          <div className="p-3 rounded bg-light-error-container border border-light-outline-variant font-label text-label-md text-light-on-error-container flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-light-on-surface">University email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@university.edu"
              className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-light-on-surface">Password</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="mt-1 w-full py-2.5 px-4 rounded bg-light-primary text-light-on-primary hover:bg-light-on-primary-container active:scale-[0.98] font-label text-label-lg transition-all duration-state-change disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            <span>{loading ? 'Signing in...' : 'Sign in'}</span>
          </button>
        </form>

        {/* 1-Click Demo Personas */}
        <div className="pt-4 border-t border-light-outline-variant">
          <div className="flex items-center justify-between mb-2.5">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Quick 1-click demo personas
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">Demo@123</span>
          </div>
          <div className="grid grid-cols-1 gap-1.5 max-h-60 overflow-y-auto pr-0.5">
            {DEMO_USERS.map((demo) => (
              <button
                key={demo.email}
                type="button"
                disabled={loading}
                onClick={() => handleQuickDemo(demo.email)}
                className="w-full text-left px-3 py-2 rounded bg-light-surface-container-low hover:bg-light-primary-container border border-light-outline-variant hover:border-light-primary transition-colors duration-state-change flex items-center justify-between gap-2 group"
              >
                <div className="min-w-0">
                  <span className="font-label text-label-lg text-light-on-surface block truncate group-hover:text-light-on-primary-container">
                    {demo.label}
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant block truncate">
                    {demo.email}
                  </span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-light-outline group-hover:text-light-primary shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </AuthLayout>
  );
};
