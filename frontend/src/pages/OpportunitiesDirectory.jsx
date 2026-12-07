import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import {
  Search,
  Bookmark,
  Calendar,
  Building,
  AlertCircle,
  LayoutGrid,
  List as ListIcon,
  ArrowRight,
  Clock,
  Briefcase,
  ShieldAlert,
  Sparkles,
  X,
  CheckCircle2,
  XCircle,
  ExternalLink,
} from 'lucide-react';

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'internship', label: 'Internships' },
  { id: 'hackathon', label: 'Hackathons' },
  { id: 'workshop', label: 'Workshops' },
  { id: 'scholarship', label: 'Scholarships' },
  { id: 'project', label: 'Projects' },
  { id: 'technical_event', label: 'Tech Events' },
  { id: 'non_technical_event', label: 'Non-Tech' },
];

const PER_PAGE = 9;

function getInitials(name) {
  if (!name) return 'CF';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function formatDate(iso) {
  if (!iso) return 'Rolling';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export const OpportunitiesDirectory = () => {
  const { role } = useAuth();
  const { showToast } = useToast();

  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedCollege, setSelectedCollege] = useState('all');
  const [statusFilter, setStatusFilter] = useState('active');
  const [skillFilter, setSkillFilter] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [savedOnly, setSavedOnly] = useState(false);
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(1);

  // Quick Preview Drawer state
  const [drawerOpp, setDrawerOpp] = useState(null);
  const [drawerFit, setDrawerFit] = useState(null);
  const [drawerFitLoading, setDrawerFitLoading] = useState(false);

  const fetchOpportunities = async (overrides = {}) => {
    setLoading(true);
    const q = overrides.q !== undefined ? overrides.q : searchQuery;
    const cat = overrides.category !== undefined ? overrides.category : selectedCategory;
    const col = overrides.college !== undefined ? overrides.college : selectedCollege;
    const st = overrides.status_filter !== undefined ? overrides.status_filter : statusFilter;
    const sk = overrides.skill !== undefined ? overrides.skill : skillFilter;

    try {
      const data = await api.getOpportunities({
        q,
        category: cat === 'all' ? undefined : cat,
        college: col === 'all' ? undefined : col,
        status_filter: st,
        skill: sk || undefined,
      });
      setOpportunities(Array.isArray(data) ? data : []);
      setPage(1);
    } catch (err) {
      console.error('Failed to load opportunities:', err);
      showToast('Failed to load opportunities', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOpportunities();
  }, [selectedCategory, selectedCollege, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchOpportunities();
  };

  const handleToggleSave = async (e, opp) => {
    e.preventDefault();
    e.stopPropagation();
    if (role !== 'student') {
      showToast('Sign in as a student to save opportunities', 'info');
      return;
    }
    try {
      if (opp.is_saved) {
        await api.unsaveOpportunity(opp.id);
        showToast(`Removed "${opp.title}" from saved`, 'info');
      } else {
        await api.saveOpportunity(opp.id);
        showToast(`Saved "${opp.title}"`);
      }
      const nextSaved = !opp.is_saved;
      setOpportunities((prev) =>
        prev.map((item) => (item.id === opp.id ? { ...item, is_saved: nextSaved } : item))
      );
      if (drawerOpp?.id === opp.id) {
        setDrawerOpp((prev) => (prev ? { ...prev, is_saved: nextSaved } : null));
      }
    } catch (err) {
      showToast(`Save failed: ${err.message}`, 'error');
    }
  };

  const openQuickDrawer = async (opp) => {
    setDrawerOpp(opp);
    setDrawerFit(null);
    if (role === 'student') {
      setDrawerFitLoading(true);
      try {
        const fit = await api.getOpportunityFit(opp.id);
        setDrawerFit(fit);
      } catch (_) {
        setDrawerFit(null);
      } finally {
        setDrawerFitLoading(false);
      }
    }
  };

  const uniqueColleges = useMemo(
    () => Array.from(new Set(opportunities.map((o) => o.college).filter(Boolean))),
    [opportunities]
  );

  const savedCount = useMemo(
    () => opportunities.filter((o) => o.is_saved).length,
    [opportunities]
  );

  const closingSoonCount = useMemo(() => {
    const now = Date.now();
    const weekMs = 7 * 24 * 60 * 60 * 1000;
    return opportunities.filter((o) => {
      if (!o.deadline_at) return false;
      const diff = new Date(o.deadline_at).getTime() - now;
      return diff > 0 && diff <= weekMs;
    }).length;
  }, [opportunities]);

  const strictCount = useMemo(
    () => opportunities.filter((o) => o.strict_eligibility).length,
    [opportunities]
  );

  const displayedOpportunities = useMemo(() => {
    let list = savedOnly ? opportunities.filter((o) => o.is_saved) : [...opportunities];
    if (sortBy === 'deadline') {
      list.sort((a, b) => {
        if (!a.deadline_at && !b.deadline_at) return 0;
        if (!a.deadline_at) return 1;
        if (!b.deadline_at) return -1;
        return new Date(a.deadline_at) - new Date(b.deadline_at);
      });
    } else if (sortBy === 'title') {
      list.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    }
    return list;
  }, [opportunities, savedOnly, sortBy]);

  const totalPages = Math.max(1, Math.ceil(displayedOpportunities.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PER_PAGE;
  const pageItems = displayedOpportunities.slice(startIdx, startIdx + PER_PAGE);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedCollege('all');
    setStatusFilter('active');
    setSkillFilter('');
    setSavedOnly(false);
    setSortBy('default');
    fetchOpportunities({
      q: '',
      category: 'all',
      college: 'all',
      status_filter: 'active',
      skill: '',
    });
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      {/* Page Introduction & Top Controls */}
      <section className="flex flex-col gap-5 cf-enter">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
              Opportunities Directory
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant max-w-2xl text-pretty">
              Vetted internships, hackathons, workshops, scholarships, and academic projects with deterministic skill matching.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {role === 'student' && (
              <button
                type="button"
                onClick={() => {
                  setSavedOnly((prev) => !prev);
                  setPage(1);
                }}
                className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded border font-label text-label-lg tabular-nums transition-colors duration-state-change ${
                  savedOnly
                    ? 'border-light-primary bg-light-primary-container text-light-on-primary-container'
                    : 'bg-light-surface border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low'
                }`}
              >
                <Bookmark
                  className={`w-4 h-4 ${savedOnly ? 'fill-light-primary text-light-primary' : 'text-light-on-surface-variant'}`}
                />
                <span>Saved ({savedCount})</span>
              </button>
            )}

            <div className="inline-flex items-center p-0.5 rounded bg-light-surface-container border border-light-outline-variant">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
                className={`p-1.5 rounded-sm transition-colors duration-state-change ${
                  viewMode === 'grid'
                    ? 'bg-light-surface text-light-on-surface border border-light-outline-variant'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="List view"
                aria-pressed={viewMode === 'list'}
                className={`p-1.5 rounded-sm transition-colors duration-state-change ${
                  viewMode === 'list'
                    ? 'bg-light-surface text-light-on-surface border border-light-outline-variant'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                <ListIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Inline Catalog Metrics Strip (100% live counts) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-light-surface border border-light-outline-variant rounded px-4 py-3 flex items-center justify-between">
            <div>
              <p className="font-label text-label-md text-light-on-surface-variant">Matching listings</p>
              <p className="font-title text-title-lg text-light-on-surface tabular-nums mt-0.5">
                {opportunities.length} {opportunities.length === 1 ? 'role' : 'roles'}
              </p>
            </div>
            <Briefcase className="w-5 h-5 text-light-primary shrink-0" />
          </div>
          <div className="bg-light-surface border border-light-outline-variant rounded px-4 py-3 flex items-center justify-between">
            <div>
              <p className="font-label text-label-md text-light-on-surface-variant">Closing in 7 days</p>
              <p className="font-title text-title-lg text-light-on-surface tabular-nums mt-0.5">
                {closingSoonCount} {closingSoonCount === 1 ? 'deadline' : 'deadlines'}
              </p>
            </div>
            <Clock className="w-5 h-5 text-warning shrink-0" />
          </div>
          <div className="bg-light-surface border border-light-outline-variant rounded px-4 py-3 flex items-center justify-between">
            <div>
              <p className="font-label text-label-md text-light-on-surface-variant">Host campuses</p>
              <p className="font-title text-title-lg text-light-on-surface tabular-nums mt-0.5">
                {uniqueColleges.length} {uniqueColleges.length === 1 ? 'campus' : 'campuses'}
              </p>
            </div>
            <Building className="w-5 h-5 text-success shrink-0" />
          </div>
          <div className="bg-light-surface border border-light-outline-variant rounded px-4 py-3 flex items-center justify-between">
            <div>
              <p className="font-label text-label-md text-light-on-surface-variant">Strict eligibility</p>
              <p className="font-title text-title-lg text-light-on-surface tabular-nums mt-0.5">
                {strictCount} enforced
              </p>
            </div>
            <ShieldAlert className="w-5 h-5 text-light-on-surface-variant shrink-0" />
          </div>
        </div>
      </section>

      {/* Search & Filter Controls */}
      <section
        aria-label="Search and filters"
        className="bg-light-surface border border-light-outline-variant rounded-md p-4 flex flex-col gap-4 cf-enter"
        style={{ animationDelay: '40ms' }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} role="search" className="relative flex items-center w-full lg:max-w-md">
            <Search className="w-4 h-4 text-light-on-surface-variant absolute left-3.5 pointer-events-none" />
            <input
              type="search"
              aria-label="Search opportunities"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search role, organization, or keyword..."
              className="w-full pl-10 pr-20 py-2 bg-light-surface border border-light-outline-variant rounded text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo transition-colors"
            />
            <button
              type="submit"
              className="absolute right-1.5 px-2.5 py-1 rounded-sm bg-light-surface-container text-light-on-surface hover:bg-light-surface-container-high font-label text-label-md transition-colors"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedCollege}
              onChange={(e) => setSelectedCollege(e.target.value)}
              aria-label="Filter by college"
              className="py-2 pl-3 pr-8 bg-light-surface border border-light-outline-variant rounded font-label text-label-lg text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
            >
              <option value="all">All Colleges / Inter-Campus</option>
              {uniqueColleges.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="py-2 pl-3 pr-8 bg-light-surface border border-light-outline-variant rounded font-label text-label-lg text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
            >
              <option value="active">Active Opportunities</option>
              <option value="expired">Expired Only (E1 Edge Case)</option>
              <option value="all">All (Active &amp; Expired)</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              aria-label="Sort opportunities"
              className="py-2 pl-3 pr-8 bg-light-surface border border-light-outline-variant rounded font-label text-label-lg text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
            >
              <option value="default">Sort: Featured</option>
              <option value="deadline">Sort: Soonest deadline</option>
              <option value="title">Sort: Title A–Z</option>
            </select>
          </div>
        </div>

        {/* Category Tabs & Result Count */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-light-outline-variant">
          <div className="min-w-0">
            <div
              role="tablist"
              aria-label="Opportunity categories"
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded bg-light-surface-container border border-light-outline-variant"
            >
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1 rounded-sm font-label text-label-lg whitespace-nowrap transition-colors duration-state-change ${
                      active
                        ? 'bg-light-surface text-light-on-surface border border-light-outline-variant'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="font-label text-label-md text-light-on-surface-variant tabular-nums shrink-0">
            {displayedOpportunities.length === 0
              ? 'Showing 0 opportunities'
              : `Showing ${startIdx + 1}–${startIdx + pageItems.length} of ${displayedOpportunities.length} opportunities`}
          </p>
        </div>
      </section>

      {/* Opportunity Listings */}
      <section aria-label="Opportunities list" className="flex flex-col gap-6">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="bg-light-surface border border-light-outline-variant rounded-md p-5 h-56 cf-skeleton"
              />
            ))}
          </div>
        ) : displayedOpportunities.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No opportunities match your filter"
            description="Try switching categories, clearing search keywords, or toggling between active and expired opportunities."
            actionLabel="Reset filters"
            onAction={clearFilters}
          />
        ) : viewMode === 'list' ? (
          <div className="flex flex-col gap-3">
            {pageItems.map((opp, idx) => {
              const isExpired =
                opp.computed_status === 'expired' || opp.computed_status === 'closed';
              const isNullDeadline = opp.computed_status === 'invalid_deadline';

              return (
                <article
                  key={opp.id}
                  style={{ animationDelay: `${idx * 30}ms` }}
                  className={`cf-enter bg-light-surface border border-light-outline-variant hover:border-light-primary rounded-md px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors duration-card-hover ${
                    isExpired ? 'opacity-80' : ''
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0 font-title text-title-md">
                      {getInitials(opp.organizer_name || opp.title)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/opportunities/${opp.id}`}
                          className="font-title text-title-lg text-light-on-surface hover:text-light-primary truncate"
                        >
                          {opp.title}
                        </Link>
                        <StatusBadge status={opp.computed_status} />
                        {opp.strict_eligibility && (
                          <span className="font-label text-label-md px-2 py-0.5 rounded-sm bg-light-error-container text-light-on-error-container">
                            Strict eligibility
                          </span>
                        )}
                      </div>
                      <p className="font-label text-label-md text-light-on-surface-variant truncate mt-0.5">
                        {opp.organizer_name} · {(opp.category || '').replace('_', ' ')}
                        {opp.college ? ` · ${opp.college}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {isNullDeadline ? 'No deadline' : `Due ${formatDate(opp.deadline_at)}`}
                    </span>
                    {role === 'student' && (
                      <button
                        type="button"
                        onClick={(e) => handleToggleSave(e, opp)}
                        aria-label={opp.is_saved ? 'Remove bookmark' : 'Save opportunity'}
                        className="p-1.5 rounded border border-light-outline-variant text-light-on-surface-variant hover:text-light-primary transition-colors"
                      >
                        <Bookmark
                          className={`w-4 h-4 ${opp.is_saved ? 'fill-light-primary text-light-primary' : ''}`}
                        />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openQuickDrawer(opp)}
                      className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low font-label text-label-md text-light-on-surface transition-colors"
                    >
                      Quick view
                    </button>
                    <Link
                      to={`/opportunities/${opp.id}`}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded bg-light-primary text-light-on-primary hover:bg-light-on-primary-container font-label text-label-lg transition-colors"
                    >
                      <span>Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch">
            {pageItems.map((opp, idx) => {
              const isExpired =
                opp.computed_status === 'expired' || opp.computed_status === 'closed';
              const isNullDeadline = opp.computed_status === 'invalid_deadline';

              return (
                <article
                  key={opp.id}
                  style={{ animationDelay: `${idx * 30}ms` }}
                  className={`cf-enter bg-light-surface border border-light-outline-variant hover:border-light-primary hover:-translate-y-0.5 hover:shadow-sm rounded-md p-5 flex flex-col justify-between gap-4 transition-all duration-card-hover h-full ${
                    isExpired ? 'opacity-80 bg-light-surface-container-low' : ''
                  }`}
                >
                  <div className="flex flex-col gap-3">
                    <header className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0 font-title text-title-md">
                          {getInitials(opp.organizer_name || opp.title)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-label text-label-md text-light-on-surface-variant truncate capitalize">
                            {opp.organizer_name} · {(opp.category || '').replace('_', ' ')}
                          </p>
                          <Link
                            to={`/opportunities/${opp.id}`}
                            className="font-title text-title-lg text-light-on-surface hover:text-light-primary line-clamp-1 block"
                          >
                            {opp.title}
                          </Link>
                        </div>
                      </div>

                      {role === 'student' && (
                        <button
                          type="button"
                          onClick={(e) => handleToggleSave(e, opp)}
                          aria-label={opp.is_saved ? 'Remove bookmark' : 'Save opportunity'}
                          className="shrink-0 p-1.5 rounded text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low transition-colors"
                        >
                          <Bookmark
                            className={`w-[18px] h-[18px] ${
                              opp.is_saved ? 'fill-light-primary text-light-primary' : ''
                            }`}
                          />
                        </button>
                      )}
                    </header>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-label text-label-md text-light-on-surface-variant truncate">
                        {opp.college || 'Inter-Campus'}
                      </span>
                      <StatusBadge status={opp.computed_status} />
                    </div>

                    <p className="font-body text-body-md text-light-on-surface-variant line-clamp-3 text-pretty">
                      {opp.description}
                    </p>

                    {opp.required_skills && opp.required_skills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {opp.required_skills.slice(0, 3).map((skill, i) => (
                          <span
                            key={i}
                            className="font-label text-label-md bg-light-surface-container text-light-on-surface-variant px-2 py-0.5 rounded-sm"
                          >
                            {skill}
                          </span>
                        ))}
                        {opp.required_skills.length > 3 && (
                          <span className="font-mono text-mono-sm text-light-on-surface-variant px-1.5 py-0.5">
                            +{opp.required_skills.length - 3}
                          </span>
                        )}
                      </div>
                    )}

                    {opp.strict_eligibility && (
                      <div className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-error-container bg-light-error-container px-2 py-0.5 rounded-sm w-fit">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>Strict eligibility (Year &amp; Dept)</span>
                      </div>
                    )}
                  </div>

                  <footer className="pt-3.5 border-t border-light-outline-variant flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant tabular-nums">
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      {isNullDeadline ? (
                        <span className="text-warning">Deadline not specified</span>
                      ) : opp.deadline_at ? (
                        <span>Due {formatDate(opp.deadline_at)}</span>
                      ) : (
                        <span>Rolling</span>
                      )}
                    </span>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openQuickDrawer(opp)}
                        className="px-2.5 py-1.5 rounded border border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low font-label text-label-md text-light-on-surface transition-colors"
                      >
                        Preview
                      </button>
                      <Link
                        to={`/opportunities/${opp.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-light-primary text-light-on-primary hover:bg-light-on-primary-container font-label text-label-lg transition-colors"
                      >
                        <span>Details</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </footer>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination Bar */}
        {!loading && totalPages > 1 && (
          <nav
            aria-label="Pagination"
            className="flex items-center justify-between pt-3 border-t border-light-outline-variant"
          >
            <span className="font-label text-label-md text-light-on-surface-variant tabular-nums">
              Page {safePage} of {totalPages}
            </span>
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-light-on-surface disabled:bg-light-surface-container disabled:text-light-on-surface-variant disabled:cursor-not-allowed font-label text-label-md hover:bg-light-surface-container-low transition-colors"
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`px-3 py-1.5 rounded font-label text-label-md tabular-nums transition-colors ${
                    p === safePage
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low'
                  }`}
                >
                  {p}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-light-on-surface disabled:bg-light-surface-container disabled:text-light-on-surface-variant disabled:cursor-not-allowed font-label text-label-md hover:bg-light-surface-container-low transition-colors"
              >
                Next
              </button>
            </div>
          </nav>
        )}
      </section>

      {/* Slide-Over Quick Preview Drawer */}
      {drawerOpp && (
        <div
          className="fixed inset-0 z-50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-opp-title"
        >
          <div
            className="fixed inset-0 bg-light-inverse-surface/35"
            onClick={() => setDrawerOpp(null)}
          />
          <div className="fixed inset-y-0 right-0 w-full max-w-lg bg-light-surface border-l border-light-outline-variant shadow-xl flex flex-col justify-between z-50 cf-enter">
            <div className="p-6 flex flex-col gap-5 overflow-y-auto">
              <div className="flex items-start justify-between gap-4 border-b border-light-outline-variant pb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center font-title text-title-md shrink-0">
                    {getInitials(drawerOpp.organizer_name || drawerOpp.title)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-label text-label-md text-light-on-surface-variant capitalize truncate">
                      {drawerOpp.organizer_name} · {(drawerOpp.category || '').replace('_', ' ')}
                    </p>
                    <h2
                      id="drawer-opp-title"
                      className="font-headline text-headline-md text-light-on-surface"
                    >
                      {drawerOpp.title}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpp(null)}
                  aria-label="Close preview drawer"
                  className="p-1.5 rounded text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Fit Breakdown for Student */}
              {role === 'student' && (
                <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-title text-title-md text-light-on-surface flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-light-primary" />
                      Skill Fit Breakdown
                    </span>
                    {drawerFitLoading ? (
                      <span className="font-mono text-mono-sm text-light-on-surface-variant">
                        Evaluating...
                      </span>
                    ) : drawerFit ? (
                      <span className="font-mono text-mono-sm bg-success-container text-on-success-container px-2 py-0.5 rounded-sm tabular-nums">
                        {drawerFit.score}% fit · {drawerFit.label}
                      </span>
                    ) : null}
                  </div>
                  {drawerFit && (
                    <>
                      <div className="flex flex-wrap gap-1.5">
                        {drawerFit.matched_skills?.map((s, i) => (
                          <span
                            key={`m-${i}`}
                            className="inline-flex items-center gap-1 font-label text-label-md bg-success-container text-on-success-container px-2 py-0.5 rounded-sm"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            {s}
                          </span>
                        ))}
                        {drawerFit.missing_skills?.map((s, i) => (
                          <span
                            key={`x-${i}`}
                            className="inline-flex items-center gap-1 font-label text-label-md bg-light-error-container text-light-on-error-container px-2 py-0.5 rounded-sm"
                          >
                            <XCircle className="w-3 h-3" />
                            {s}
                          </span>
                        ))}
                      </div>
                      <p className="font-label text-label-md text-light-on-surface-variant">
                        {drawerFit.is_eligible
                          ? 'Academic eligibility verified for your profile.'
                          : 'Eligibility mismatch detected — check requirements.'}
                      </p>
                    </>
                  )}
                </div>
              )}

              <div className="flex flex-col gap-2">
                <h3 className="font-title text-title-md text-light-on-surface">Overview</h3>
                <p className="font-body text-body-md text-light-on-surface-variant leading-relaxed whitespace-pre-line">
                  {drawerOpp.description}
                </p>
              </div>

              {drawerOpp.required_skills && drawerOpp.required_skills.length > 0 && (
                <div className="flex flex-col gap-2">
                  <h3 className="font-title text-title-md text-light-on-surface">
                    Required competencies
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {drawerOpp.required_skills.map((s, i) => (
                      <span
                        key={i}
                        className="font-label text-label-md bg-light-surface-container text-light-on-surface-variant px-2 py-0.5 rounded-sm"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="bg-light-surface border border-light-outline-variant rounded p-3">
                  <p className="font-label text-label-md text-light-on-surface-variant">Deadline</p>
                  <p className="font-title text-title-md text-light-on-surface tabular-nums mt-0.5">
                    {drawerOpp.computed_status === 'invalid_deadline'
                      ? 'Not specified'
                      : formatDate(drawerOpp.deadline_at)}
                  </p>
                </div>
                <div className="bg-light-surface border border-light-outline-variant rounded p-3">
                  <p className="font-label text-label-md text-light-on-surface-variant">Campus scope</p>
                  <p className="font-title text-title-md text-light-on-surface mt-0.5 truncate">
                    {drawerOpp.college || 'Inter-Campus'}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 border-t border-light-outline-variant bg-light-surface-container-low flex items-center justify-between gap-3">
              {role === 'student' ? (
                <button
                  type="button"
                  onClick={(e) => handleToggleSave(e, drawerOpp)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded border font-label text-label-lg transition-colors ${
                    drawerOpp.is_saved
                      ? 'border-light-primary bg-light-primary-container text-light-on-primary-container'
                      : 'bg-light-surface border-light-outline-variant text-light-on-surface hover:bg-light-surface-container'
                  }`}
                >
                  <Bookmark
                    className={`w-4 h-4 ${drawerOpp.is_saved ? 'fill-light-primary text-light-primary' : ''}`}
                  />
                  <span>{drawerOpp.is_saved ? 'Saved' : 'Save for later'}</span>
                </button>
              ) : (
                <StatusBadge status={drawerOpp.computed_status} />
              )}

              <Link
                to={`/opportunities/${drawerOpp.id}`}
                onClick={() => setDrawerOpp(null)}
                className="inline-flex items-center gap-2 px-5 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-on-primary-container font-label text-label-lg transition-colors"
              >
                <span>Open full page</span>
                <ExternalLink className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
