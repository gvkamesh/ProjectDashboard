import { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle2, AlertCircle, X, Download } from 'lucide-react';

export default function CSVUpload({ onImportComplete }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef(null);

  function handleFile(f) {
    if (!f) return;
    if (!f.name.endsWith('.csv')) {
      setResult({ type: 'error', message: 'Please upload a .csv file' });
      setTimeout(() => setResult(null), 3000);
      return;
    }
    setFile(f);
    setResult(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      const lines = text.trim().split('\n');
      const headers = lines[0];
      const rowCount = lines.length - 1;
      const previewRows = lines.slice(1, 4).map(l => l.substring(0, 120));
      setPreview({ headers, rowCount, previewRows, fullText: text });
    };
    reader.readAsText(f);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    handleFile(f);
  }

  async function handleUpload() {
    if (!preview?.fullText) return;
    setLoading(true);
    setResult(null);

    try {
      const res = await fetch('/api/export/import-csv', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ csvText: preview.fullText })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Import failed');

      setResult({
        type: 'success',
        message: data.message,
        created: data.created,
        skipped: data.skipped,
        errors: data.errors || []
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

  function downloadTemplate() {
    const headers = 'project_code,project_name,project_type,senior_director,director,tech_manager,scrum_master,product_manager,aligned_mwow,budget,business_area,business_domain,total_members,sre_members,onsite_contractors,offshore_contractors,vendor_company,funding_type,key_objective';
    const sample = 'PRJ-100,Sample Project,Grow,Priya Balaji,John Doe,Jane Smith,Mike Ross,Sarah Lee,Yes,1500000,Supply Chain,Delivery,10,2,3,4,TCS,CapEx,Sample objective description';
    const blob = new Blob([headers + '\n' + sample + '\n'], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'projects_template.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <div className="glass-card p-6 animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-white">Import Projects from CSV</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Upload a CSV file to bulk-create projects</p>
        </div>
        <button
          onClick={downloadTemplate}
          className="flex items-center gap-1.5 text-xs font-medium text-indigo-500 hover:text-indigo-600 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors"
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
            ? 'border-indigo-400 bg-indigo-50/50 dark:bg-indigo-500/10'
            : 'border-slate-300 dark:border-slate-600 hover:border-indigo-300 dark:hover:border-indigo-500 hover:bg-slate-50 dark:hover:bg-slate-800/50'}
        `}
      >
        <input
          ref={fileRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(e) => handleFile(e.target.files[0])}
        />
        <Upload className={`w-8 h-8 mx-auto mb-3 ${dragOver ? 'text-indigo-500' : 'text-slate-400'} transition-colors`} />
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
          {dragOver ? 'Drop CSV file here' : 'Click or drag & drop a CSV file'}
        </p>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Only .csv files supported</p>
      </div>

      {/* File Preview */}
      {preview && (
        <div className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 animate-fade-in">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-500" />
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{file?.name}</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-medium">
                {preview.rowCount} row{preview.rowCount !== 1 ? 's' : ''}
              </span>
            </div>
            <button onClick={handleClear} className="p-1 rounded-lg text-slate-400 hover:text-red-500 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 overflow-x-auto space-y-1">
            <p className="text-indigo-600 dark:text-indigo-400 font-semibold">{preview.headers.substring(0, 200)}{preview.headers.length > 200 ? '...' : ''}</p>
            {preview.previewRows.map((row, i) => (
              <p key={i} className="truncate">{row}{row.length >= 120 ? '...' : ''}</p>
            ))}
            {preview.rowCount > 3 && <p className="text-slate-400">... and {preview.rowCount - 3} more rows</p>}
          </div>

          <button
            onClick={handleUpload}
            disabled={loading}
            className="mt-4 flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white text-sm font-semibold shadow-lg shadow-indigo-500/25 transition-all disabled:opacity-50"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            Import {preview.rowCount} Project{preview.rowCount !== 1 ? 's' : ''}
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
          <div className="flex items-center gap-2 mb-1">
            {result.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
            )}
            <span className={`text-sm font-semibold ${
              result.type === 'success' ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
            }`}>
              {result.message}
            </span>
          </div>
          {result.errors?.length > 0 && (
            <div className="mt-2 space-y-0.5">
              {result.errors.slice(0, 10).map((err, i) => (
                <p key={i} className="text-xs text-red-600 dark:text-red-400">• {err}</p>
              ))}
              {result.errors.length > 10 && (
                <p className="text-xs text-red-500">... and {result.errors.length - 10} more errors</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
