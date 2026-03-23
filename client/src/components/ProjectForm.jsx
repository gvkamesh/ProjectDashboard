import { useState, useEffect } from 'react';
import { api } from '../utils/api';
import { Save, RotateCcw, CheckCircle2, AlertCircle } from 'lucide-react';

const BUSINESS_AREAS = ['Supply Chain', 'Merchandising & Pricing'];
const BUSINESS_DOMAINS = [
  'SCOperations', 'Delivery', 'Pricing', 'Transportation', 'Inventory',
  'Merch & Assortment Planning', 'Merch & EPC', 'Hazmat',
  'Private Brands & ESG', 'Reverse Logistics', 'Logistics Operations & EPT'
];
const PROJECT_TYPES = ['Run', 'Grow', 'Transform'];
const SENIOR_DIRECTORS = ['Priya Balaji', 'Satish Kulkarni', 'Ruth Minj'];
const FUNDING_TYPES = ['CapEx', 'OpEx'];

const INPUT_CLASS = "w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-800 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all";
const INPUT_ERROR_CLASS = "w-full px-3.5 py-2.5 rounded-xl border border-red-400 ring-2 ring-red-100 dark:ring-red-900/30 bg-white dark:bg-slate-800 text-sm text-slate-800 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all";

const initialForm = {
  project_code: '', project_name: '', project_type: '', senior_director: '', director: '',
  tech_manager: '', scrum_master: '', product_manager: '', aligned_mwow: false,
  budget: '', business_area: '', business_domain: '', total_members: '',
  sre_members: '', onsite_contractors: '', offshore_contractors: '', vendor_company: '',
  funding_type: '', key_objective: ''
};

export default function ProjectForm({ editProject, onComplete }) {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (editProject) {
      setForm({
        ...editProject,
        aligned_mwow: !!editProject.aligned_mwow,
        budget: editProject.budget?.toString() || '',
        total_members: editProject.total_members?.toString() || '',
        sre_members: editProject.sre_members?.toString() || '',
        onsite_contractors: editProject.onsite_contractors?.toString() || '',
        offshore_contractors: editProject.offshore_contractors?.toString() || '',
      });
    }
  }, [editProject]);

  function validate() {
    const e = {};
    if (!form.project_code.trim()) e.project_code = 'Project Code is required';
    if (!form.project_name.trim()) e.project_name = 'Project Name is required';
    if (!form.project_type) e.project_type = 'Project Type is required';
    if (!form.budget || isNaN(parseFloat(form.budget)) || parseFloat(form.budget) < 0)
      e.budget = 'Valid budget amount is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const payload = {
        ...form,
        budget: parseFloat(form.budget),
        total_members: parseInt(form.total_members) || 0,
        sre_members: parseInt(form.sre_members) || 0,
        onsite_contractors: parseInt(form.onsite_contractors) || 0,
        offshore_contractors: parseInt(form.offshore_contractors) || 0,
      };

      if (editProject) {
        await api.updateProject(editProject.id, payload);
        setToast({ type: 'success', message: 'Project updated successfully!' });
      } else {
        await api.createProject(payload);
        setToast({ type: 'success', message: 'Project created successfully!' });
        setForm(initialForm);
      }
      if (onComplete) setTimeout(onComplete, 1500);
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
      setTimeout(() => setToast(null), 4000);
    }
  }

  function handleReset() {
    setForm(editProject ? { ...editProject, aligned_mwow: !!editProject.aligned_mwow, budget: editProject.budget?.toString() || '' } : initialForm);
    setErrors({});
  }

  function handleChange(field, value) {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => { const n = { ...prev }; delete n[field]; return n; });
  }

  // Render helper (plain function, NOT a component — avoids remount/focus loss)
  function renderField(label, field, { type = 'text', required = false, placeholder = '' } = {}) {
    return (
      <div>
        <label htmlFor={`field-${field}`} className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        <input
          id={`field-${field}`}
          type={type}
          value={form[field]}
          onChange={(e) => handleChange(field, e.target.value)}
          placeholder={placeholder}
          className={errors[field] ? INPUT_ERROR_CLASS : INPUT_CLASS}
        />
        {errors[field] && (
          <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" /> {errors[field]}
          </p>
        )}
      </div>
    );
  }

  function renderSelect(label, field, options, { required = false, placeholder = 'Select...' } = {}) {
    return (
      <div>
        <label htmlFor={`field-${field}`} className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        <select
          id={`field-${field}`}
          value={form[field]}
          onChange={(e) => handleChange(field, e.target.value)}
          className={errors[field] ? INPUT_ERROR_CLASS : INPUT_CLASS}
        >
          <option value="">{placeholder}</option>
          {options.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        {errors[field] && (
          <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" /> {errors[field]}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {toast && <div className={`toast toast-${toast.type}`}>{toast.type === 'success' ? <CheckCircle2 className="w-4 h-4 inline mr-2" /> : <AlertCircle className="w-4 h-4 inline mr-2" />}{toast.message}</div>}

      <div className="glass-card p-6 lg:p-8 animate-fade-in">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-800 dark:text-white">
            {editProject ? 'Edit Project' : 'Create New Project'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Fill in the project details below. Fields marked with * are required.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Section: Project Info */}
          <fieldset>
            <legend className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <div className="w-1 h-4 rounded bg-indigo-500" />
              Project Information
            </legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderField('Project Code', 'project_code', { required: true, placeholder: 'e.g., PRJ-013' })}
              {renderField('Project Name', 'project_name', { required: true, placeholder: 'Enter project name' })}
              {renderSelect('Project Type', 'project_type', PROJECT_TYPES, { required: true, placeholder: 'Select type' })}
              {renderSelect('Funding Type', 'funding_type', FUNDING_TYPES, { placeholder: 'Select funding type' })}
            </div>
          </fieldset>

          {/* Section: Business */}
          <fieldset>
            <legend className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <div className="w-1 h-4 rounded bg-emerald-500" />
              Business Context
            </legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderSelect('Business Area', 'business_area', BUSINESS_AREAS, { placeholder: 'Select business area' })}
              {renderSelect('Business Domain', 'business_domain', BUSINESS_DOMAINS, { placeholder: 'Select domain' })}
              {renderField('Budget', 'budget', { type: 'number', required: true, placeholder: 'e.g., 1500000' })}
              <div className="flex items-end">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Aligned with Mwow</label>
                  <button
                    type="button"
                    id="field-aligned_mwow"
                    onClick={() => handleChange('aligned_mwow', !form.aligned_mwow)}
                    className={`relative w-14 h-7 rounded-full transition-colors duration-200 ${form.aligned_mwow ? 'bg-indigo-500' : 'bg-slate-300 dark:bg-slate-600'}`}
                  >
                    <div className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow-md transition-transform duration-200 ${form.aligned_mwow ? 'translate-x-7' : 'translate-x-0.5'}`} />
                  </button>
                  <span className="ml-2 text-sm text-slate-600 dark:text-slate-400">{form.aligned_mwow ? 'Yes' : 'No'}</span>
                </div>
              </div>
            </div>
          </fieldset>

          {/* Section: People */}
          <fieldset>
            <legend className="text-sm font-semibold text-violet-600 dark:text-violet-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <div className="w-1 h-4 rounded bg-violet-500" />
              Team & Leadership
            </legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderSelect('Senior Director', 'senior_director', SENIOR_DIRECTORS, { placeholder: 'Select director' })}
              {renderField('Director', 'director', { placeholder: 'Enter director name' })}
              {renderField('Tech Manager', 'tech_manager', { placeholder: 'Enter tech manager name' })}
              {renderField('Scrum Master', 'scrum_master', { placeholder: 'Enter scrum master name' })}
              {renderField('Product Manager', 'product_manager', { placeholder: 'Enter product manager name' })}
              {renderField('Vendor Company', 'vendor_company', { placeholder: 'e.g., TCS, Infosys' })}
            </div>
          </fieldset>

          {/* Section: Resources */}
          <fieldset>
            <legend className="text-sm font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <div className="w-1 h-4 rounded bg-amber-500" />
              Resource Allocation
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {renderField('Total Team Members', 'total_members', { type: 'number', placeholder: '0' })}
              {renderField('SRE Members', 'sre_members', { type: 'number', placeholder: '0' })}
              {renderField('Onsite Contractors', 'onsite_contractors', { type: 'number', placeholder: '0' })}
              {renderField('Offshore Contractors', 'offshore_contractors', { type: 'number', placeholder: '0' })}
            </div>
          </fieldset>

          {/* Section: Objective */}
          <fieldset>
            <legend className="text-sm font-semibold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <div className="w-1 h-4 rounded bg-cyan-500" />
              Key Objective
            </legend>
            <textarea
              id="field-key_objective"
              value={form.key_objective}
              onChange={(e) => handleChange('key_objective', e.target.value)}
              rows={4}
              className={`${INPUT_CLASS} resize-none`}
              placeholder="Describe the key objective of this project..."
            />
          </fieldset>

          {/* Buttons */}
          <div className="flex items-center gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
            <button
              type="submit"
              id="submit-project"
              disabled={loading}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/40 transition-all duration-200 disabled:opacity-50"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {editProject ? 'Update Project' : 'Save Project'}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium text-sm transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
