import { useState, useRef } from 'react';
import { Upload, FileSpreadsheet, CheckCircle2, AlertCircle, X, Download, ArrowRight } from 'lucide-react';
import { auth } from '../firebase';
import { API_BASE } from '../utils/api';

export default function ExcelUpload({ onImportComplete }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef(null);

  function handleFile(f) {
    if (!f) return;
    const ext = f.name.split('.').pop().toLowerCase();
    if (!['xlsx', 'xls'].includes(ext)) {
      setResult({ type: 'error', message: 'Please upload an Excel file (.xlsx or .xls)' });
      setTimeout(() => setResult(null), 4000);
      return;
    }
    setFile(f);
    setResult(null);
    setPreview({
      name: f.name,
      size: (f.size / 1024).toFixed(1) + ' KB',
    });
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  }

  async function handleUpload() {
    if (!file) return;
    setLoading(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const token = await auth.currentUser?.getIdToken();
      const res = await fetch(`${API_BASE}/export/import-excel`, {
        method: 'POST',
        headers: {
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: formData
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Import failed');

      setResult({
        type: 'success',
        message: data.message,
        created: data.created,
        skipped: data.skipped,
        errors: data.errors || [],
        mappedHeaders: data.mappedHeaders || [],
        unmappedHeaders: data.unmappedHeaders || []
      });

      if (data.created > 0 && onImportComplete) {
        onImportComplete();
      }
    } catch (err) {
      setResult({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }

  function handleClear() {
    setFile(null);
    setPreview(null);
    setResult(null);
    if (fileRef.current) fileRef.current.value = '';
  }

  async function downloadTemplate() {
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch(`${API_BASE}/export/template`, {
        headers: { ...(token ? { 'Authorization': `Bearer ${token}` } : {}) }
      });
      if (!res.ok) throw new Error('Failed to download template');
      const blob = await res.blob();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'projects_template.xlsx';
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (err) {
      console.error('Template download error:', err);
    }
  }

  return (
    <div className="glass-card p-6 animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-500" />
            Import Projects from Excel
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Upload an .xlsx file — headers are auto-mapped to fields</p>
        </div>
        <button
          onClick={downloadTemplate}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition-colors"
        >
          <Download className="w-3.5 h-3.5" /> Download Template
        </button>
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
        className={`
          relative border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200
          ${dragOver
            ? 'border-emerald-400 bg-emerald-50/50 dark:bg-emerald-500/10'
            : 'border-slate-300 dark:border-slate-600 hover:border-emerald-300 dark:hover:border-emerald-500 hover:bg-slate-50 dark:hover:bg-slate-800/50'}
        `}
      >
        <input
          ref={fileRef}
          type="file"
          accept=".xlsx,.xls"
          className="hidden"
          onChange={(e) => handleFile(e.target.files[0])}
        />
        <FileSpreadsheet className={`w-10 h-10 mx-auto mb-3 ${dragOver ? 'text-emerald-500' : 'text-slate-400'} transition-colors`} />
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
          {dragOver ? 'Drop Excel file here' : 'Click or drag & drop an Excel file'}
        </p>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">.xlsx and .xls files supported</p>
      </div>

      {/* File Preview */}
      {preview && !result && (
        <div className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 animate-fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center">
                <FileSpreadsheet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{preview.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{preview.size}</p>
              </div>
            </div>
            <button onClick={handleClear} className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={handleUpload}
            disabled={loading}
            className="mt-4 flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-sm font-semibold shadow-lg shadow-emerald-500/25 transition-all disabled:opacity-50"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            Import Projects
          </button>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className={`mt-4 p-4 rounded-xl border animate-fade-in ${
          result.type === 'success'
            ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800'
            : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {result.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
              )}
              <span className={`text-sm font-semibold ${
                result.type === 'success' ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
              }`}>
                {result.message}
              </span>
            </div>
            <button onClick={handleClear} className="text-xs font-medium text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors">
              Upload Another
            </button>
          </div>

          {/* Header Mapping Report */}
          {result.mappedHeaders?.length > 0 && (
            <div className="mt-3 pt-3 border-t border-emerald-200 dark:border-emerald-700">
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1.5">Mapped Headers ({result.mappedHeaders.length})</p>
              <div className="flex flex-wrap gap-1.5">
                {result.mappedHeaders.map((m, i) => (
                  <span key={i} className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                    {m.excel} <ArrowRight className="w-2.5 h-2.5" /> {m.db}
                  </span>
                ))}
              </div>
            </div>
          )}
          {result.unmappedHeaders?.length > 0 && (
            <div className="mt-2">
              <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 mb-1">Unmapped Headers (ignored)</p>
              <div className="flex flex-wrap gap-1.5">
                {result.unmappedHeaders.map((h, i) => (
                  <span key={i} className="text-xs px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400">{h}</span>
                ))}
              </div>
            </div>
          )}

          {/* Error Details */}
          {result.errors?.length > 0 && (
            <div className="mt-3 pt-3 border-t border-red-200 dark:border-red-700 space-y-0.5">
              {result.errors.slice(0, 10).map((err, i) => (
                <p key={i} className="text-xs text-red-600 dark:text-red-400">• {err}</p>
              ))}
              {result.errors.length > 10 && (
                <p className="text-xs text-red-500">... and {result.errors.length - 10} more</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
