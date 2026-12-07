import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Search,
  Compass,
  Users,
  LayoutDashboard,
  Sparkles,
  User,
  Briefcase,
  Building,
  ArrowRight,
  X,
} from 'lucide-react';

export const CommandPalette = ({ open, onClose }) => {
  const { role } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setTimeout(() => inputRef.current?.focus(), 20);

    let cancelled = false;
    setLoading(true);
    api
      .getOpportunities({ status_filter: 'all' })
      .then((data) => {
        if (!cancelled) setOpportunities(Array.isArray(data) ? data : []);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  const navItems = [
    { label: 'Opportunities Directory', path: '/opportunities', icon: Compass, show: true },
    { label: 'Project Teams', path: '/teams', icon: Users, show: role === 'student' },
    { label: 'Personal Dashboard', path: '/dashboard', icon: LayoutDashboard, show: role === 'student' },
    { label: 'AI Fit & Daily Feed', path: '/recommendations', icon: Sparkles, show: role === 'student' },
    { label: 'Student Profile & Resume', path: '/profile', icon: User, show: role === 'student' },
    { label: 'Organizer Workspace', path: '/organizer', icon: Briefcase, show: role === 'organizer' },
    {
      label: role === 'ambassador' ? 'Ambassador Portal' : 'Coordinator Portal',
      path: '/staff',
      icon: Building,
      show: role === 'ambassador' || role === 'coordinator',
    },
  ].filter((item) => item.show);

  const q = query.trim().toLowerCase();
  const filteredNav = navItems.filter((item) => !q || item.label.toLowerCase().includes(q));
  const filteredOpps = opportunities
    .filter(
      (o) =>
        !q ||
        o.title?.toLowerCase().includes(q) ||
        o.organizer_name?.toLowerCase().includes(q) ||
        o.category?.toLowerCase().includes(q) ||
        (o.required_skills || []).some((s) => s.toLowerCase().includes(q))
    )
    .slice(0, 6);

  const goTo = (path) => {
    onClose();
    navigate(path);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Quick find"
    >
      <div className="fixed inset-0 bg-light-inverse-surface/35" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-light-surface border border-light-outline-variant rounded-md shadow-xl overflow-hidden cf-enter">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-light-outline-variant">
          <Search className="w-4 h-4 text-light-on-surface-variant shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to workspace or search opportunities by skill, title..."
            className="flex-1 bg-transparent text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick find"
            className="p-1 rounded text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3">
          {filteredNav.length > 0 && (
            <div>
              <p className="px-2.5 py-1 font-label text-label-md text-light-on-surface-variant">
                Navigation
              </p>
              <div className="space-y-0.5">
                {filteredNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => goTo(item.path)}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded text-left hover:bg-light-surface-container-low transition-colors duration-state-change group"
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4 text-light-on-surface-variant group-hover:text-light-primary" />
                        <span className="font-label text-label-lg text-light-on-surface">{item.label}</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-light-outline opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <div className="px-2.5 py-1 flex items-center justify-between">
              <p className="font-label text-label-md text-light-on-surface-variant">
                Opportunities
              </p>
              {loading && (
                <span className="font-mono text-mono-sm text-light-on-surface-variant">Loading...</span>
              )}
            </div>
            {filteredOpps.length === 0 && !loading ? (
              <p className="px-2.5 py-3 font-body text-body-md text-light-on-surface-variant">
                No matching opportunities found.
              </p>
            ) : (
              <div className="space-y-0.5">
                {filteredOpps.map((opp) => (
                  <button
                    key={opp.id}
                    type="button"
                    onClick={() => goTo(`/opportunities/${opp.id}`)}
                    className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded text-left hover:bg-light-surface-container-low transition-colors duration-state-change group"
                  >
                    <div className="min-w-0">
                      <p className="font-label text-label-lg text-light-on-surface truncate group-hover:text-light-primary">
                        {opp.title}
                      </p>
                      <p className="font-label text-label-md text-light-on-surface-variant truncate">
                        {opp.organizer_name} · {(opp.category || '').replace('_', ' ')}
                      </p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-light-outline shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-4 py-2 bg-light-surface-container-low border-t border-light-outline-variant flex items-center justify-between font-label text-label-md text-light-on-surface-variant">
          <span>Select an item to navigate</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
};
