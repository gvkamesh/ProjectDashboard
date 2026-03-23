import { Download, FileSpreadsheet } from 'lucide-react';
import { useState } from 'react';
import { auth } from '../firebase';
import { API_BASE } from '../utils/api';

export default function ExportButton({ filters }) {
  const [loading, setLoading] = useState(false);

  async function handleExport() {
    setLoading(true);
    try {
      const cleanFilters = Object.fromEntries(Object.entries(filters).filter(([_, v]) => v));
      const qs = new URLSearchParams(cleanFilters).toString();
      const url = `${API_BASE}/export/excel${qs ? `?${qs}` : ''}`;

      const token = await auth.currentUser?.getIdToken();
      const res = await fetch(url, {
        headers: {
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
      });

      if (!res.ok) throw new Error('Export failed');

      const blob = await res.blob();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'projects_report.xlsx';
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (err) {
      console.error('Export error:', err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      id="export-excel"
      onClick={handleExport}
      disabled={loading}
      className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-sm font-semibold shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 transition-all duration-200 disabled:opacity-50"
    >
      {loading ? (
        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      ) : (
        <FileSpreadsheet className="w-4 h-4" />
      )}
      Export Excel
    </button>
  );
}
