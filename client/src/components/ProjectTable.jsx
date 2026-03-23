import { useState, useEffect, useCallback } from 'react';
import { api } from '../utils/api';
import {
  Search, Trash2, Edit3, ChevronLeft, ChevronRight,
  ChevronsLeft, ChevronsRight, DollarSign, Users, Building2,
  Briefcase, User, Target, CheckCircle, AlertCircle
} from 'lucide-react';

function formatCurrency(val) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);
}

const typeStyles = {
  Run: { bg: 'bg-blue-500', badge: 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400', accent: 'border-l-blue-500' },
  Grow: { bg: 'bg-emerald-500', badge: 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400', accent: 'border-l-emerald-500' },
  Transform: { bg: 'bg-violet-500', badge: 'bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-400', accent: 'border-l-violet-500' },
};

const fundingBadge = {
  CapEx: 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400',
  OpEx: 'bg-cyan-100 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-400',
};

export default function ProjectTable({ onEdit, onDelete, refreshKey }) {
  const [projects, setProjects] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 0 });
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('DESC');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page: pagination.page, limit: pagination.limit, sort_by: sortBy, sort_order: sortOrder };
      if (search) params.search = search;
      const data = await api.getProjects(params);
      setProjects(data.projects);
      setPagination(data.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, search, sortBy, sortOrder]);

  useEffect(() => { fetchProjects(); }, [fetchProjects, refreshKey]);

  async function handleDelete(id, name) {
    if (!window.confirm(`Delete project "${name}"? This action cannot be undone.`)) return;
    try {
      await api.deleteProject(id);
      setToast({ type: 'success', message: `"${name}" deleted successfully` });
      fetchProjects();
      if (onDelete) onDelete();
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    }
    setTimeout(() => setToast(null), 3000);
  }

  function Field({ label, value, icon: Icon }) {
    return (
      <div className="flex items-start gap-2">
        {Icon && <Icon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 mt-0.5 flex-shrink-0" />}
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-semibold">{label}</p>
          <p className="text-sm text-slate-700 dark:text-slate-300 font-medium truncate">{value || '—'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Toast */}
      {toast && (
        <div className={`toast toast-${toast.type} flex items-center gap-2`}>
          {toast.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {toast.message}
        </div>
      )}

      {/* Search & Sort Bar */}
      <div className="glass-card p-4 animate-fade-in">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              id="project-search"
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPagination(p => ({ ...p, page: 1 })); }}
              placeholder="Search projects by code, name, or tech manager..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-800 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              <option value="created_at">Sort: Newest</option>
              <option value="project_code">Sort: Code</option>
              <option value="project_name">Sort: Name</option>
              <option value="budget">Sort: Budget</option>
              <option value="business_area">Sort: Area</option>
            </select>
            <button
              onClick={() => setSortOrder(o => o === 'ASC' ? 'DESC' : 'ASC')}
              className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              {sortOrder === 'ASC' ? '↑ Asc' : '↓ Desc'}
            </button>
          </div>
        </div>
        <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">{pagination.total} project{pagination.total !== 1 ? 's' : ''} found</p>
      </div>

      {/* Project Cards — ONE PER ROW */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-48 skeleton rounded-2xl" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="glass-card p-12 text-center animate-fade-in">
          <Briefcase className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-lg font-semibold text-slate-500 dark:text-slate-400">No projects found</p>
          <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">Try adjusting your search or add a new project</p>
        </div>
      ) : (
        <div className="space-y-4">
          {projects.map((p) => {
            const style = typeStyles[p.project_type] || typeStyles.Run;
            return (
              <div
                key={p.id}
                className={`glass-card border-l-4 ${style.accent} p-5 lg:p-6 animate-fade-in hover:shadow-lg transition-shadow duration-200`}
              >
                {/* Card Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-xl ${style.bg} flex items-center justify-center flex-shrink-0`}>
                      <span className="text-white text-xs font-bold">{p.project_code?.slice(-3)}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-bold text-slate-800 dark:text-white truncate">{p.project_name}</h3>
                        <span className="text-xs font-mono text-indigo-500 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-0.5 rounded-md flex-shrink-0">{p.project_code}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-lg ${style.badge}`}>{p.project_type}</span>
                        {p.funding_type && (
                          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-lg ${fundingBadge[p.funding_type] || ''}`}>{p.funding_type}</span>
                        )}
                        {p.aligned_mwow ? (
                          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-lg bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400">Mwow ✓</span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 flex-shrink-0 ml-3">
                    <button
                      onClick={() => onEdit(p)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 hover:bg-amber-100 dark:hover:bg-amber-500/20 transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      onClick={() => handleDelete(p.id, p.project_name)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>

                {/* Card Body — All Fields */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-x-5 gap-y-3">
                  <Field label="Budget" value={formatCurrency(p.budget)} icon={DollarSign} />
                  <Field label="Business Area" value={p.business_area} icon={Building2} />
                  <Field label="Business Domain" value={p.business_domain} icon={Target} />
                  <Field label="Senior Director" value={p.senior_director} icon={User} />
                  <Field label="Director" value={p.director} icon={User} />
                  <Field label="Tech Manager" value={p.tech_manager} icon={User} />
                  <Field label="Scrum Master" value={p.scrum_master} icon={User} />
                  <Field label="Product Manager" value={p.product_manager} icon={User} />
                  <Field label="Vendor Company" value={p.vendor_company} icon={Briefcase} />
                  <Field label="Total Members" value={p.total_members} icon={Users} />
                  <Field label="SRE Members" value={p.sre_members} icon={Users} />
                  <Field label="Onsite Contractors" value={p.onsite_contractors} icon={Users} />
                  <Field label="Offshore Contractors" value={p.offshore_contractors} icon={Users} />
                  <Field label="Funding Type" value={p.funding_type} />
                  <Field label="Aligned Mwow" value={p.aligned_mwow ? 'Yes' : 'No'} />
                </div>

                {/* Key Objective */}
                {p.key_objective && (
                  <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-semibold mb-1">Key Objective</p>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{p.key_objective}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="glass-card px-5 py-3 flex items-center justify-between animate-fade-in">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Showing {((pagination.page - 1) * pagination.limit) + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
          </p>
          <div className="flex items-center gap-1">
            <button onClick={() => setPagination(p => ({ ...p, page: 1 }))} disabled={pagination.page === 1}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 disabled:opacity-30 transition-colors">
              <ChevronsLeft className="w-4 h-4" />
            </button>
            <button onClick={() => setPagination(p => ({ ...p, page: Math.max(1, p.page - 1) }))} disabled={pagination.page === 1}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 disabled:opacity-30 transition-colors">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 py-1 text-sm font-medium text-slate-700 dark:text-slate-300">
              {pagination.page} / {pagination.totalPages}
            </span>
            <button onClick={() => setPagination(p => ({ ...p, page: Math.min(p.totalPages, p.page + 1) }))} disabled={pagination.page === pagination.totalPages}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 disabled:opacity-30 transition-colors">
              <ChevronRight className="w-4 h-4" />
            </button>
            <button onClick={() => setPagination(p => ({ ...p, page: p.totalPages }))} disabled={pagination.page === pagination.totalPages}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 disabled:opacity-30 transition-colors">
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
