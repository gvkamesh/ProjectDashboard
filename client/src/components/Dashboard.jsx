import { useState, useEffect, useCallback } from 'react';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { DollarSign, FolderKanban, Users, TrendingUp, Zap, Rocket, RefreshCw } from 'lucide-react';
import { api } from '../utils/api';
import KPICard from './KPICard';
import FilterBar from './FilterBar';
import ExportButton from './ExportButton';

const PIE_COLORS = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899'];
const BAR_COLORS = { Run: '#3b82f6', Grow: '#10b981', Transform: '#8b5cf6' };
const TYPE_ICONS = { Run: RefreshCw, Grow: Rocket, Transform: Zap };

function formatCurrency(val) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl p-3 shadow-lg text-sm">
      <p className="font-semibold text-slate-800 dark:text-white mb-1">{label || payload[0]?.name}</p>
      {payload.map((p, i) => (
        <p key={i} className="text-slate-600 dark:text-slate-400">
          <span style={{ color: p.color || p.fill }}>●</span> {p.name || p.dataKey}: {formatCurrency(p.value)}
        </p>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const [kpis, setKpis] = useState(null);
  const [agg, setAgg] = useState(null);
  const [filters, setFilters] = useState({ business_area: '', business_domain: '', project_type: '', senior_director: '' });
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const cleanFilters = Object.fromEntries(Object.entries(filters).filter(([_, v]) => v));
      const [kpiData, aggData] = await Promise.all([
        api.getKPIs(cleanFilters),
        api.getAggregation(cleanFilters)
      ]);
      setKpis(kpiData);
      setAgg(aggData);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading && !kpis) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 skeleton rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-80 skeleton rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  // Build per-type KPI data
  const typeData = (agg?.byType || []).map(t => ({
    name: t.name,
    budget: t.value,
    count: t.count,
    avg: t.count > 0 ? Math.round(t.value / t.count) : 0,
  }));

  return (
    <div className="space-y-8">
      {/* ─── Filters + Export ─── */}
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        <div className="flex-1">
          <FilterBar filters={filters} onChange={setFilters} />
        </div>
        <div className="flex-shrink-0">
          <ExportButton filters={filters} />
        </div>
      </div>

      {/* ─── Overall KPI Cards ─── */}
      <div>
        <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Overall Summary</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            title="Total Budget"
            value={kpis?.total_budget || 0}
            icon={DollarSign}
            color="indigo"
            format="currency"
            subtitle="Across all projects"
          />
          <KPICard
            title="Total Projects"
            value={kpis?.total_projects || 0}
            icon={FolderKanban}
            color="emerald"
            subtitle="Active projects"
          />
          <KPICard
            title="Avg Budget"
            value={Math.round(kpis?.avg_budget || 0)}
            icon={TrendingUp}
            color="violet"
            format="currency"
            subtitle="Per project"
          />
          <KPICard
            title="Team Members"
            value={kpis?.total_members || 0}
            icon={Users}
            color="amber"
            subtitle="Total headcount"
          />
        </div>
      </div>

      {/* ─── Classification by Project Type ─── */}
      {typeData.length > 0 && (
        <div>
          <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Breakdown by Project Type</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {typeData.map((t) => {
              const Icon = TYPE_ICONS[t.name] || FolderKanban;
              const color = BAR_COLORS[t.name] || '#6366f1';
              const pct = kpis?.total_budget > 0 ? ((t.budget / kpis.total_budget) * 100).toFixed(1) : 0;
              return (
                <div key={t.name} className="glass-card p-5 animate-fade-in border-t-4" style={{ borderTopColor: color }}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${color}18` }}>
                        <Icon className="w-5 h-5" style={{ color }} />
                      </div>
                      <div>
                        <h4 className="text-base font-bold text-slate-800 dark:text-white">{t.name}</h4>
                        <p className="text-xs text-slate-400 dark:text-slate-500">{t.count} project{t.count !== 1 ? 's' : ''}</p>
                      </div>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full" style={{ backgroundColor: `${color}18`, color }}>
                      {pct}%
                    </span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500 dark:text-slate-400">Total Budget</span>
                      <span className="font-bold text-slate-800 dark:text-white">{formatCurrency(t.budget)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500 dark:text-slate-400">Avg per Project</span>
                      <span className="font-medium text-slate-700 dark:text-slate-300">{formatCurrency(t.avg)}</span>
                    </div>
                    {/* Progress bar */}
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: color }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── Charts ─── */}
      <div>
        <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Budget Analytics</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pie Chart: Budget by Project Type */}
          <div className="glass-card p-5 animate-fade-in">
            <h3 className="text-base font-semibold text-slate-800 dark:text-white mb-4">Budget Distribution by Type</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={agg?.byType || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={110}
                  paddingAngle={4}
                  dataKey="value"
                  nameKey="name"
                  strokeWidth={0}
                >
                  {(agg?.byType || []).map((entry, i) => (
                    <Cell key={entry.name} fill={BAR_COLORS[entry.name] || PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  verticalAlign="bottom"
                  iconType="circle"
                  iconSize={10}
                  formatter={(value) => <span className="text-sm text-slate-600 dark:text-slate-400">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Bar Chart: Budget by Business Area */}
          <div className="glass-card p-5 animate-fade-in">
            <h3 className="text-base font-semibold text-slate-800 dark:text-white mb-4">Budget by Business Area</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={agg?.byArea || []} barCategoryGap="20%">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:stroke-slate-700" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v/1e6).toFixed(1)}M`} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" fill="#6366f1" radius={[8, 8, 0, 0]} maxBarSize={60} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Stacked Bar: Budget by Domain vs Project Type */}
          <div className="glass-card p-5 lg:col-span-2 animate-fade-in">
            <h3 className="text-base font-semibold text-slate-800 dark:text-white mb-4">Budget by Domain & Project Type</h3>
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={agg?.byDomainType || []} barCategoryGap="15%">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:stroke-slate-700" />
                <XAxis dataKey="domain" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} angle={-30} textAnchor="end" height={80} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v/1e6).toFixed(1)}M`} />
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" iconSize={10}
                  formatter={(value) => <span className="text-sm text-slate-600 dark:text-slate-400">{value}</span>}
                />
                <Bar dataKey="Run" stackId="a" fill={BAR_COLORS.Run} radius={[0, 0, 0, 0]} />
                <Bar dataKey="Grow" stackId="a" fill={BAR_COLORS.Grow} radius={[0, 0, 0, 0]} />
                <Bar dataKey="Transform" stackId="a" fill={BAR_COLORS.Transform} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
