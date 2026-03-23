import { Filter, X } from 'lucide-react';

const BUSINESS_AREAS = ['Supply Chain', 'Merchandising & Pricing'];
const BUSINESS_DOMAINS = [
  'SCOperations', 'Delivery', 'Pricing', 'Transportation', 'Inventory',
  'Merch & Assortment Planning', 'Merch & EPC', 'Hazmat',
  'Private Brands & ESG', 'Reverse Logistics', 'Logistics Operations & EPT'
];
const PROJECT_TYPES = ['Run', 'Grow', 'Transform'];
const SENIOR_DIRECTORS = ['Priya Balaji', 'Satish Kulkarni', 'Ruth Minj'];

export default function FilterBar({ filters, onChange }) {
  const hasFilters = Object.values(filters).some(v => v);

  function clearAll() {
    onChange({
      business_area: '',
      business_domain: '',
      project_type: '',
      senior_director: ''
    });
  }

  function handleChange(key, value) {
    onChange({ ...filters, [key]: value });
  }

  return (
    <div className="glass-card p-4 mb-6 animate-fade-in">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Filters</span>
        </div>
        {hasFilters && (
          <button
            onClick={clearAll}
            className="flex items-center gap-1 text-xs font-medium text-red-500 hover:text-red-600 transition-colors"
          >
            <X className="w-3 h-3" /> Clear All
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <select
          id="filter-area"
          value={filters.business_area || ''}
          onChange={(e) => handleChange('business_area', e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
        >
          <option value="">All Business Areas</option>
          {BUSINESS_AREAS.map(a => <option key={a} value={a}>{a}</option>)}
        </select>

        <select
          id="filter-domain"
          value={filters.business_domain || ''}
          onChange={(e) => handleChange('business_domain', e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
        >
          <option value="">All Domains</option>
          {BUSINESS_DOMAINS.map(d => <option key={d} value={d}>{d}</option>)}
        </select>

        <select
          id="filter-type"
          value={filters.project_type || ''}
          onChange={(e) => handleChange('project_type', e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
        >
          <option value="">All Project Types</option>
          {PROJECT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>

        <select
          id="filter-director"
          value={filters.senior_director || ''}
          onChange={(e) => handleChange('senior_director', e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
        >
          <option value="">All Senior Directors</option>
          {SENIOR_DIRECTORS.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>
    </div>
  );
}
