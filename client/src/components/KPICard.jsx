import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export default function KPICard({ title, value, icon: Icon, color = 'indigo', subtitle, format = 'number' }) {
  const colorMap = {
    indigo: { bg: 'from-indigo-500 to-indigo-600', light: 'bg-indigo-50 dark:bg-indigo-500/10', text: 'text-indigo-600 dark:text-indigo-400' },
    emerald: { bg: 'from-emerald-500 to-emerald-600', light: 'bg-emerald-50 dark:bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400' },
    violet: { bg: 'from-violet-500 to-violet-600', light: 'bg-violet-50 dark:bg-violet-500/10', text: 'text-violet-600 dark:text-violet-400' },
    amber: { bg: 'from-amber-500 to-amber-600', light: 'bg-amber-50 dark:bg-amber-500/10', text: 'text-amber-600 dark:text-amber-400' },
    cyan: { bg: 'from-cyan-500 to-cyan-600', light: 'bg-cyan-50 dark:bg-cyan-500/10', text: 'text-cyan-600 dark:text-cyan-400' },
  };

  const c = colorMap[color] || colorMap.indigo;

  function formatValue(val) {
    if (format === 'currency') {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);
    }
    if (format === 'number') {
      return new Intl.NumberFormat('en-US').format(val);
    }
    return val;
  }

  return (
    <div className="glass-card p-5 hover:shadow-lg transition-shadow duration-300 animate-fade-in group">
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2.5 rounded-xl ${c.light} transition-transform group-hover:scale-110 duration-300`}>
          <Icon className={`w-5 h-5 ${c.text}`} />
        </div>
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
        <p className="text-2xl font-bold text-slate-800 dark:text-white">{formatValue(value)}</p>
        {subtitle && (
          <p className="text-xs text-slate-400 dark:text-slate-500">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
