import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus, Search, ClipboardList, User, Calendar,
  IndianRupee, Edit2, Trash2, X, TrendingUp,
  TrendingDown, Users, AlertCircle, Eye, FileText, Building2
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { projectService, computeProjectFinancials } from '../../services/projectService';
import { useSort } from '../../hooks/useSort';

// ─── Shared styles ──────────────────────────────────────────────────────────
const inputCls = "w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-primary";
const calcdCls = "w-full px-4 py-2.5 bg-white dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-800 rounded-xl text-sm font-black text-indigo-700 dark:text-indigo-300 cursor-not-allowed shadow-inner";

const Field = ({ label, children, span2 = false, span3 = false }) => (
  <div className={`space-y-1 ${span2 ? 'md:col-span-2' : ''} ${span3 ? 'md:col-span-3' : ''}`}>
    <label className="text-[10px] font-black text-muted uppercase tracking-widest">{label}</label>
    {children}
  </div>
);

const SectionTitle = ({ icon: Icon, title }) => (
  <div className="md:col-span-3 flex items-center gap-2 pb-1 border-b border-slate-100 dark:border-slate-800 mt-2">
    <Icon size={14} className="text-indigo-500" />
    <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">{title}</span>
  </div>
);

// ─── Status styles ────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  'Active':    { badge: 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900/30' },
  'Pending':   { badge: 'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-900/30' },
  'On Hold':   { badge: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700' },
  'Completed': { badge: 'bg-indigo-50 text-indigo-700 border-indigo-100 dark:bg-indigo-900/20 dark:text-indigo-400 dark:border-indigo-900/30' },
};

const formatDateForInput = (d) => {
  if (!d) return '';
  if (typeof d !== 'string') return '';
  if (d.includes('T')) return d.split('T')[0];
  if (d.includes('/')) {
    const parts = d.split('/');
    if (parts.length === 3 && parts[2].length === 4) {
      return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
    }
  }
  const dateObj = new Date(d);
  if (!isNaN(dateObj.getTime())) return dateObj.toISOString().split('T')[0];
  return d;
};

// ─── Project Form Modal ──────────────────────────────────────────────────────
const ProjectModal = ({ project, clients, subordinates, onClose, onSave }) => {
  const [form, setForm] = useState(project || projectService.newTemplate());
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (field, val) => setForm(prev => ({ ...prev, [field]: val }));

  // Reactive financial calculations
  useEffect(() => {
    const { netPayable, estimatedProfit } = computeProjectFinancials({
      budget: form.budget,
      subCharge: form.subCharge,
      deduction: form.deduction,
    });
    setForm(prev => ({ ...prev, netPayable, estimatedProfit }));
  }, [form.budget, form.subCharge, form.deduction]);

  // Linked dropdown: Client
  const handleClientSelect = (clientID) => {
    const client = clients.find(c => c.clientID === clientID);
    if (client) {
      setForm(prev => ({
        ...prev,
        clientID: client.clientID,
        clientName: client.clientName,
        company: client.company || '',
      }));
    } else {
      setForm(prev => ({ ...prev, clientID: '', clientName: '', company: '' }));
    }
  };

  // Linked dropdown: Subordinate
  const handleSubSelect = (subID) => {
    const sub = subordinates.find(s => s.subordinateID === subID);
    if (sub) {
      setForm(prev => ({
        ...prev,
        subID: sub.subordinateID,
        subName: sub.name,
      }));
    } else {
      setForm(prev => ({ ...prev, subID: '', subName: '' }));
    }
  };

  const validate = () => {
    const e = {};
    if (!form.title?.trim()) e.title = 'Project title is required';
    if (!form.budget || isNaN(form.budget)) e.budget = 'Valid budget is required';
    if (!form.clientID) e.clientID = 'Please select a client';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    await onSave(form);
    setSaving(false);
    onClose();
  };

  const profit = form.estimatedProfit || 0;
  const netPay = form.netPayable || 0;

  return (
    <div className="fixed inset-0 bg-slate-900/50 z-[70] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-4xl flex flex-col max-h-[95vh] animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-indigo-950/20 rounded-t-2xl">
          <div>
            <h3 className="text-lg font-black text-primary">
              {project ? 'Edit Project' : 'Assign New Project'}
            </h3>
            <p className="text-[10px] font-mono text-indigo-500 mt-0.5 font-black tracking-wider">
              {form.projID}
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all">
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

            {/* A. Core Info */}
            <SectionTitle icon={ClipboardList} title="Core Project Info" />

            {/* Auto-generated Project ID */}
            <Field label="Project ID (Auto-generated)">
              <div className="flex items-center gap-3 px-4 py-2.5 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-xl">
                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">ID</span>
                <span className="text-sm font-black font-mono text-indigo-700 dark:text-indigo-300">{form.projID}</span>
              </div>
            </Field>

            <Field label="Project Title *" span2>
              <input type="text" value={form.title} onChange={e => set('title', e.target.value)}
                className={`${inputCls} font-bold ${errors.title ? 'border-rose-400' : ''}`}
                placeholder="e.g. E-commerce Website Redesign" />
              {errors.title && <p className="text-[10px] text-rose-500">{errors.title}</p>}
            </Field>

            <Field label="Project Status">
              <select value={form.status} onChange={e => set('status', e.target.value)} className={inputCls}>
                {Object.keys(STATUS_CONFIG).map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>

            <Field label="Budget (₹) *">
              <input type="number" value={form.budget} onChange={e => set('budget', e.target.value)}
                className={`${inputCls} ${errors.budget ? 'border-rose-400' : ''}`}
                placeholder="0.00" min="0" />
              {errors.budget && <p className="text-[10px] text-rose-500">{errors.budget}</p>}
            </Field>

            <Field label="Created Date">
              <input type="date" value={formatDateForInput(form.createdDate)} onChange={e => set('createdDate', e.target.value)}
                className={inputCls} />
            </Field>

            <Field label="Due Date">
              <input type="date" value={formatDateForInput(form.dueDate)} onChange={e => set('dueDate', e.target.value)}
                className={inputCls} />
            </Field>

            {/* B. Client Association - 3-way interdependent dropdowns */}
            <SectionTitle icon={User} title="Client Association" />

            {/* Select by Client ID */}
            <Field label="Client ID">
              <select
                value={form.clientID}
                onChange={e => handleClientSelect(e.target.value)}
                className={`${inputCls} ${errors.clientID ? 'border-rose-400' : ''}`}
              >
                <option value="">— Select by ID —</option>
                {clients.map(c => (
                  <option key={c.clientID} value={c.clientID}>{c.clientID}</option>
                ))}
              </select>
              {errors.clientID && <p className="text-[10px] text-rose-500">{errors.clientID}</p>}
            </Field>

            {/* Select by Client Name */}
            <Field label="Client Name">
              <select
                value={form.clientID}
                onChange={e => handleClientSelect(e.target.value)}
                className={`${inputCls} ${errors.clientID ? 'border-rose-400' : ''}`}
              >
                <option value="">— Select by Name —</option>
                {clients.map(c => (
                  <option key={c.clientID} value={c.clientID}>{c.clientName}</option>
                ))}
              </select>
            </Field>

            {/* Select by Company Name */}
            <Field label="Company Name">
              <select
                value={form.clientID}
                onChange={e => handleClientSelect(e.target.value)}
                className={inputCls}
              >
                <option value="">— Select by Company —</option>
                {clients.filter(c => c.company).map(c => (
                  <option key={c.clientID} value={c.clientID}>{c.company}</option>
                ))}
                {clients.filter(c => !c.company).map(c => (
                  <option key={c.clientID} value={c.clientID} disabled className="text-slate-400">{c.clientName} (no company)</option>
                ))}
              </select>
            </Field>

            {/* Selected Client Confirmation Strip */}
            {form.clientID && (
              <div className="md:col-span-3 flex items-center gap-4 px-4 py-3 bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-800/40 rounded-xl">
                <div className="w-8 h-8 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 rounded-lg flex items-center justify-center font-black text-sm flex-shrink-0">
                  {form.clientName?.charAt(0)?.toUpperCase() || 'C'}
                </div>
                <div className="flex gap-6 flex-wrap">
                  <div>
                    <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">Client ID</p>
                    <p className="text-xs font-black font-mono text-emerald-700 dark:text-emerald-400">{form.clientID}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">Client Name</p>
                    <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">{form.clientName}</p>
                  </div>
                  {form.company && (
                    <div>
                      <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">Company</p>
                      <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">{form.company}</p>
                    </div>
                  )}
                </div>
                <button type="button" onClick={() => setForm(prev => ({ ...prev, clientID: '', clientName: '', company: '' }))}
                  className="ml-auto text-emerald-400 hover:text-emerald-600 text-[10px] font-bold uppercase tracking-wider">
                  Clear
                </button>
              </div>
            )}

            {/* C. Subordinate & Payment - 3-way interdependent dropdowns */}
            <SectionTitle icon={Users} title="Subordinate & Payment" />

            {/* Select by Subordinate ID */}
            <Field label="Subordinate ID">
              <select value={form.subID} onChange={e => handleSubSelect(e.target.value)} className={inputCls}>
                <option value="">— Select by ID —</option>
                {subordinates.map(s => (
                  <option key={s.subordinateID} value={s.subordinateID}>{s.subordinateID}</option>
                ))}
              </select>
            </Field>

            {/* Select by Subordinate Name */}
            <Field label="Subordinate Name">
              <select value={form.subID} onChange={e => handleSubSelect(e.target.value)} className={inputCls}>
                <option value="">— Select by Name —</option>
                {subordinates.map(s => (
                  <option key={s.subordinateID} value={s.subordinateID}>{s.name}</option>
                ))}
              </select>
            </Field>

            {/* Select by Role */}
            <Field label="Role / Designation">
              <select value={form.subID} onChange={e => handleSubSelect(e.target.value)} className={inputCls}>
                <option value="">— Select by Role —</option>
                {subordinates.map(s => (
                  <option key={s.subordinateID} value={s.subordinateID}>{s.role || 'Business'} — {s.name}</option>
                ))}
              </select>
            </Field>

            {/* Selected Subordinate Confirmation Strip */}
            {form.subID && (
              <div className="md:col-span-3 flex items-center gap-4 px-4 py-3 bg-violet-50 dark:bg-violet-900/10 border border-violet-200 dark:border-violet-800/40 rounded-xl">
                <div className="w-8 h-8 bg-violet-100 dark:bg-violet-900/30 text-violet-600 rounded-lg flex items-center justify-center font-black text-sm flex-shrink-0">
                  {form.subName?.charAt(0)?.toUpperCase() || 'S'}
                </div>
                <div className="flex gap-6 flex-wrap">
                  <div>
                    <p className="text-[9px] font-black text-violet-500 uppercase tracking-widest">Sub ID</p>
                    <p className="text-xs font-black font-mono text-violet-700 dark:text-violet-400">{form.subID}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-violet-500 uppercase tracking-widest">Name</p>
                    <p className="text-xs font-bold text-violet-700 dark:text-violet-400">{form.subName}</p>
                  </div>
                  {(() => { const s = subordinates.find(s => s.subordinateID === form.subID); return s?.role ? (
                    <div>
                      <p className="text-[9px] font-black text-violet-500 uppercase tracking-widest">Role</p>
                      <p className="text-xs font-bold text-violet-700 dark:text-violet-400">{s.role}</p>
                    </div>
                  ) : null; })()}
                </div>
                <button type="button"
                  onClick={() => setForm(prev => ({ ...prev, subID: '', subName: '' }))}
                  className="ml-auto text-violet-400 hover:text-violet-600 text-[10px] font-bold uppercase tracking-wider">
                  Clear
                </button>
              </div>
            )}

            <Field label="Subordinate Charge (To Pay) ₹">
              <input type="number" value={form.subCharge} onChange={e => set('subCharge', e.target.value)}
                className={inputCls} placeholder="0.00" min="0" />
            </Field>

            <Field label="Deduction ₹">
              <input type="number" value={form.deduction} onChange={e => set('deduction', e.target.value)}
                className={inputCls} placeholder="0.00" min="0" />
            </Field>

            {/* Auto-computed fields */}
            <Field label="Net Payable ₹ (auto)">
              <input type="text" value={`₹ ${Number(netPay).toLocaleString()}`} readOnly className={calcdCls} />
            </Field>

            <Field label="Estimated Profit ₹ (auto)">
              <input type="text"
                value={`₹ ${Number(profit).toLocaleString()}`}
                readOnly
                className={`w-full px-4 py-2.5 rounded-xl text-sm font-black cursor-not-allowed border ${profit >= 0
                  ? 'bg-emerald-50/60 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                  : 'bg-rose-50/60 dark:bg-rose-900/10 border-rose-100 dark:border-rose-900/30 text-rose-700 dark:text-rose-400'}`}
              />
            </Field>

            {/* Notes */}
            <Field label="Project Notes" span3>
              <textarea rows={2} value={form.notes} onChange={e => set('notes', e.target.value)}
                className={inputCls} placeholder="Any additional details..." />
            </Field>

          </div>

          <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={onClose}
              className="px-6 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-600 dark:text-slate-400 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="px-8 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-200 dark:shadow-none transition-all active:scale-95 disabled:opacity-70">
              {saving ? 'Saving...' : (project ? 'Update Project' : 'Save Project')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Project Details View Modal ──────────────────────────────────────────────
const ProjectDetailsModal = ({ project, onClose }) => {
  if (!project) return null;

  const DetailItem = ({ label, value, icon: Icon, color = 'text-slate-800' }) => (
    <div className="flex items-start gap-3 p-3 bg-white dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800/50 shadow-sm">
      <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg">
        <Icon size={16} />
      </div>
      <div>
        <p className="text-[10px] font-black text-muted uppercase tracking-widest leading-none mb-1">{label}</p>
        <p className={`text-sm font-bold ${color} dark:text-slate-200`}>{value || '—'}</p>
      </div>
    </div>
  );

  const profit = parseFloat(project.estimatedProfit) || 0;

  return (
    <div className="fixed inset-0 bg-slate-900/50 z-[80] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl w-full max-w-3xl flex flex-col max-h-[95vh] animate-in zoom-in-95 duration-200 overflow-hidden border border-white/10">
        <div className="p-8 pb-6 flex justify-between items-start bg-white dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-xl shadow-indigo-500/20">
              <ClipboardList size={32} />
            </div>
            <div>
              <h3 className="text-2xl font-black text-primary uppercase tracking-tighter leading-none">{project.title}</h3>
              <p className="text-sm font-bold text-indigo-500 mt-1 uppercase tracking-widest">{project.projID}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-muted hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all">
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto p-8 space-y-8">
           <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <DetailItem icon={Calendar} label="Created Date" value={project.createdDate} />
              <DetailItem icon={Calendar} label="Due Date" value={project.dueDate} />
              <div className="p-3 bg-indigo-600 rounded-xl text-white flex flex-col justify-center items-center shadow-lg shadow-indigo-200 dark:shadow-none">
                 <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80 mb-1">Current Status</p>
                 <p className="text-sm font-black uppercase tracking-widest">{project.status}</p>
              </div>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                 <p className="text-[10px] font-black text-muted uppercase tracking-widest px-1">Assignment</p>
                 <DetailItem icon={User} label="Client Name" value={project.clientName} />
                 <DetailItem icon={Building2} label="Company" value={project.company} />
                 <DetailItem icon={Users} label="Team Member" value={project.subName} />
              </div>
              
              <div className="space-y-4">
                 <p className="text-[10px] font-black text-muted uppercase tracking-widest px-1">Financial Summary</p>
                 <div className="grid grid-cols-2 gap-3">
                    <DetailItem icon={IndianRupee} label="Budget" value={`₹${(parseFloat(project.budget)||0).toLocaleString()}`} />
                    <DetailItem icon={IndianRupee} label="Sub Charge" value={`₹${(parseFloat(project.subCharge)||0).toLocaleString()}`} />
                    <DetailItem icon={IndianRupee} label="Net Payable" value={`₹${(parseFloat(project.netPayable)||0).toLocaleString()}`} color="text-indigo-600" />
                    <DetailItem 
                       icon={profit >= 0 ? TrendingUp : TrendingDown} 
                       label="Est. Profit" 
                       value={`₹${Math.abs(profit).toLocaleString()}`} 
                       color={profit >= 0 ? 'text-emerald-600' : 'text-rose-600'} 
                    />
                 </div>
              </div>
           </div>

           {project.notes && (
             <div className="p-6 bg-white dark:bg-slate-800/50 rounded-2xl border border-[#E5E7EB] dark:border-slate-800/50 shadow-sm">
                <p className="text-[10px] font-black text-muted uppercase tracking-widest mb-2 flex items-center gap-2 px-1"><FileText size={12} /> Project Notes</p>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium">{project.notes}</p>
             </div>
           )}
        </div>

        <div className="p-6 bg-white dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex justify-end">
           <button onClick={onClose} className="px-8 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-black uppercase tracking-widest shadow-xl transition-all active:scale-95">Close Details</button>
        </div>
      </div>
    </div>
  );
};

// ─── Avatar Component ────────────────────────────────────────────────────────
const Avatar = ({ name, small = false }) => {
  const sizeCls = small ? 'w-8 h-8 text-sm' : 'w-9 h-9 text-base';
  return (
    <div className={`${sizeCls} bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center font-black flex-shrink-0`}>
      {name?.charAt(0)?.toUpperCase() || '?'}
    </div>
  );
};

// ─── Main Component ──────────────────────────────────────────────────────────
const ProjectMaster = () => {
  const { projects, clients, subordinates, createProject, updateProject, deleteProject, invoices } = useAppContext();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [modalState, setModalState] = useState({ open: false, view: false, project: null });

  const openAdd = () => setModalState({ open: true, view: false, project: null });
  const openEdit = (p) => setModalState({ open: true, view: false, project: p });
  const openView = (p) => setModalState({ open: false, view: true, project: p });
  const closeModal = () => setModalState({ open: false, view: false, project: null });

  const handleSave = async (form) => {
    if (form.projID && projects.some(p => p.projID === form.projID)) {
      await updateProject(form.projID, form);
    } else {
      await createProject(form);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this project permanently?')) await deleteProject(id);
  };

  const availableYears = useMemo(() => {
    const defaultYears = [new Date().getFullYear().toString(), (new Date().getFullYear() - 1).toString()];
    const list = Array.isArray(projects) ? projects : [];
    list.forEach(p => {
        if (p.createdDate && p.createdDate.length >= 4) {
            defaultYears.push(p.createdDate.substring(0, 4));
        }
    });
    return [...new Set(defaultYears)].sort().reverse();
  }, [projects]);

  const filtered = useMemo(() => {
    const list = Array.isArray(projects) ? projects : [];
    const invList = Array.isArray(invoices) ? invoices : [];

    return list.filter(p => {
      const matchesSearch = [p.title, p.clientName, p.projID, p.subName]
        .some(v => v?.toLowerCase().includes(search.toLowerCase()));
      const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
      
      let matchesMonth = true;
      let matchesYear = true;
      
      if (filterMonth || filterYear) {
        const dateStr = p.createdDate || p.dueDate;
        if (dateStr) {
          const dateObj = new Date(dateStr);
          if (!isNaN(dateObj.getTime())) {
            if (filterMonth) matchesMonth = (dateObj.getMonth() + 1).toString() === filterMonth;
            if (filterYear) matchesYear = dateObj.getFullYear().toString() === filterYear;
          } else {
            if (filterMonth) matchesMonth = false;
            if (filterYear) matchesYear = false;
          }
        } else {
          if (filterMonth) matchesMonth = false;
          if (filterYear) matchesYear = false;
        }
      }

      return matchesSearch && matchesStatus && matchesMonth && matchesYear;
    }).map(p => {
      const linkedInv = invList.find(inv => {
        if (inv.projectID === p.projID) return true;
        try {
          const ids = typeof inv.projectIDs === 'string' ? JSON.parse(inv.projectIDs || '[]') : inv.projectIDs;
          return Array.isArray(ids) && ids.includes(p.projID);
        } catch { return false; }
      });
      return {
        ...p,
        billingStatus: linkedInv ? (linkedInv.paymentStatus || 'Created') : 'Not Created'
      };
    });
  }, [projects, invoices, search, statusFilter, filterMonth, filterYear]);

  const counts = useMemo(() => {
    const list = Array.isArray(projects) ? projects : [];
    return {
      All: list.length,
      Active: list.filter(p => p.status === 'Active').length,
      Pending: list.filter(p => p.status === 'Pending').length,
      'On Hold': list.filter(p => p.status === 'On Hold').length,
      Completed: list.filter(p => p.status === 'Completed').length,
    };
  }, [projects]);
  
  const { sortedData, requestSort, sortConfig } = useSort(filtered);

  const SortIndicator = ({ columnKey }) => {
    if (sortConfig.key !== columnKey) return null;
    return <span className="ml-1 text-indigo-500 font-black">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>;
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-primary flex items-center gap-2">
            <ClipboardList className="text-indigo-600" /> Project Master
          </h1>
          <p className="text-xs font-bold text-muted uppercase tracking-widest mt-1">
            {(projects || []).length} project{(projects || []).length !== 1 ? 's' : ''} total
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]" size={16} />
            <input type="text" placeholder="Search projects..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none w-full md:w-64 transition-all text-primary" />
          </div>
          <button onClick={openAdd}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold flex items-center gap-2 shadow-lg shadow-indigo-200 dark:shadow-none transition-all active:scale-95 whitespace-nowrap">
            <Plus size={18} /> New Project
          </button>
        </div>
      </div>

      {/* Filters (Status & Date) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Status Filter Tabs */}
        <div className="flex gap-2 flex-wrap">
          {['All', 'Active', 'Pending', 'On Hold', 'Completed'].map(s => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`px-4 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider border transition-all ${statusFilter === s
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                : 'bg-white dark:bg-slate-800 text-muted border-slate-200 dark:border-slate-700 hover:border-indigo-300'}`}>
              {s} <span className={`ml-1 ${statusFilter === s ? 'opacity-80' : 'opacity-60'}`}>({counts[s] || 0})</span>
            </button>
          ))}
        </div>

        {/* Date Filter Dropdowns */}
        <div className="flex items-center gap-2">
          <select 
            value={filterMonth} 
            onChange={e => setFilterMonth(e.target.value)}
            className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="">All Months</option>
            <option value="1">Jan</option>
            <option value="2">Feb</option>
            <option value="3">Mar</option>
            <option value="4">Apr</option>
            <option value="5">May</option>
            <option value="6">Jun</option>
            <option value="7">Jul</option>
            <option value="8">Aug</option>
            <option value="9">Sep</option>
            <option value="10">Oct</option>
            <option value="11">Nov</option>
            <option value="12">Dec</option>
          </select>

          <select 
            value={filterYear} 
            onChange={e => setFilterYear(e.target.value)}
            className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="">All Years</option>
            {availableYears.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white dark:bg-slate-800/50 border-b border-[#E5E7EB] dark:border-slate-800">
                <th onClick={() => requestSort('title')} className="px-5 py-4 text-[10px] font-black text-muted uppercase tracking-widest cursor-pointer hover:text-indigo-600 transition-colors">
                  Project <SortIndicator columnKey="title" />
                </th>
                <th onClick={() => requestSort('clientName')} className="px-5 py-4 text-[10px] font-black text-muted uppercase tracking-widest cursor-pointer hover:text-indigo-600 transition-colors">
                  Client <SortIndicator columnKey="clientName" />
                </th>
                <th onClick={() => requestSort('subName')} className="px-5 py-4 text-[10px] font-black text-muted uppercase tracking-widest cursor-pointer hover:text-indigo-600 transition-colors">
                  Team Member <SortIndicator columnKey="subName" />
                </th>
                <th onClick={() => requestSort('budget')} className="px-5 py-4 text-[10px] font-black text-muted uppercase tracking-widest cursor-pointer hover:text-indigo-600 transition-colors">
                  Budget <SortIndicator columnKey="budget" />
                </th>
                <th onClick={() => requestSort('subCharge')} className="px-5 py-4 text-[10px] font-black text-muted uppercase tracking-widest cursor-pointer hover:text-indigo-600 transition-colors">
                  Sub Charge <SortIndicator columnKey="subCharge" />
                </th>
                <th onClick={() => requestSort('netPayable')} className="px-5 py-4 text-[10px] font-black text-muted uppercase tracking-widest cursor-pointer hover:text-indigo-600 transition-colors">
                  Net Payable <SortIndicator columnKey="netPayable" />
                </th>
                <th onClick={() => requestSort('estimatedProfit')} className="px-5 py-4 text-[10px] font-black text-muted uppercase tracking-widest cursor-pointer hover:text-indigo-600 transition-colors">
                  Profit <SortIndicator columnKey="estimatedProfit" />
                </th>
                <th onClick={() => requestSort('status')} className="px-5 py-4 text-[10px] font-black text-muted uppercase tracking-widest cursor-pointer hover:text-indigo-600 transition-colors">
                  Status <SortIndicator columnKey="status" />
                </th>
                <th onClick={() => requestSort('billingStatus')} className="px-5 py-4 text-[10px] font-black text-muted uppercase tracking-widest cursor-pointer hover:text-indigo-600 transition-colors">
                  Billing Status <SortIndicator columnKey="billingStatus" />
                </th>
                <th onClick={() => requestSort('createdDate')} className="px-5 py-4 text-[10px] font-black text-muted uppercase tracking-widest cursor-pointer hover:text-indigo-600 transition-colors whitespace-nowrap">
                  Created <SortIndicator columnKey="createdDate" />
                </th>
                <th onClick={() => requestSort('dueDate')} className="px-5 py-4 text-[10px] font-black text-muted uppercase tracking-widest cursor-pointer hover:text-indigo-600 transition-colors whitespace-nowrap">
                  Due <SortIndicator columnKey="dueDate" />
                </th>
                <th className="px-5 py-4 text-[10px] font-black text-muted uppercase tracking-widest text-right whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {sortedData.map(project => {
                const { badge } = STATUS_CONFIG[project.status] || STATUS_CONFIG['Active'];
                const profit = parseFloat(project.estimatedProfit) || 0;
                const budget = parseFloat(project.budget) || 0;
                const subCharge = parseFloat(project.subCharge) || 0;
                const netPayable = parseFloat(project.netPayable) || 0;
                return (
                  <tr key={project.projID} className="hover:bg-[#F3F4F6] dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={project.clientName} />
                        <div>
                          <p className="text-sm font-bold text-primary max-w-[150px] truncate">{project.clientName}</p>
                          <p className="text-[10px] font-mono text-indigo-400">{project.projID}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-secondary max-w-[120px] truncate">{project.clientName || '—'}</p>
                      <p className="text-[10px] text-muted truncate max-w-[120px]">{project.company || ''}</p>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <Avatar name={project.subName} small />
                        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-[100px] truncate">{project.subName || '—'}</p>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      ₹{budget.toLocaleString()}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      ₹{subCharge.toLocaleString()}
                    </td>
                    <td className="px-5 py-4 text-sm font-bold text-indigo-700 dark:text-indigo-400 whitespace-nowrap">
                      ₹{netPayable.toLocaleString()}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className={`text-sm font-black flex items-center gap-1 ${profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {profit >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                        ₹{Math.abs(profit).toLocaleString()}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 rounded-md text-[10px] font-bold border uppercase tracking-wider ${badge}`}>
                        {project.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      {(() => {
                        const status = project.billingStatus;
                        let bCls = 'badge-zero';
                        if (status === 'Created') bCls = 'badge-inv-created';
                        if (status === 'Fully Paid') bCls = 'badge-inv-paid';
                        if (status === 'Half Paid') bCls = 'badge-inv-half';
                        
                        return (
                          <span className={`px-2 py-1 rounded-md text-[10px] font-bold border uppercase tracking-wider ${bCls}`}>
                            {status}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="px-5 py-4 text-xs text-muted whitespace-nowrap">
                      {project.createdDate || '—'}
                    </td>
                    <td className="px-5 py-4 text-xs text-muted whitespace-nowrap">
                      {project.dueDate || '—'}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openView(project)} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-indigo-600 rounded-lg transition-colors" title="View Details">
                          <Eye size={15} />
                        </button>
                        <button onClick={() => openEdit(project)} className="p-1.5 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 text-indigo-600 rounded-lg transition-colors" title="Edit">
                          <Edit2 size={15} />
                        </button>
                        <button onClick={() => handleDelete(project.projID)} className="p-1.5 hover:bg-rose-50 dark:hover:bg-rose-900/20 text-rose-600 rounded-lg transition-colors" title="Delete">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={12} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-20 h-20 bg-indigo-50 dark:bg-indigo-950/20 rounded-full flex items-center justify-center border border-indigo-100 dark:border-indigo-800/30 shadow-inner">
                        <ClipboardList size={40} className="text-indigo-600 dark:text-indigo-400 opacity-60" />
                      </div>
                      <p className="text-muted font-bold uppercase text-[11px] tracking-widest text-center">
                        {search || statusFilter !== 'All' ? 'No projects match your filters.' : 'No projects yet. Click "New Project" to get started.'}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalState.open && (
        <ProjectModal
          project={modalState.project}
          clients={clients}
          subordinates={subordinates}
          onClose={closeModal}
          onSave={handleSave}
        />
      )}

      {modalState.view && (
        <ProjectDetailsModal
          project={modalState.project}
          onClose={closeModal}
        />
      )}
    </div>
  );
};

export default ProjectMaster;
