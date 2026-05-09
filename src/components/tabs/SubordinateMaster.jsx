import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus, Search, Users, Mail, Phone,
  Edit2, Trash2, X, Shield, TrendingUp,
  IndianRupee, Briefcase, Minus, Eye, FileText, Calendar, Building2
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { subordinateService, computeSubStats } from '../../services/subordinateService';

// ─── Reusable Field ─────────────────────────────────────────────────────────
const Field = ({ label, children, span2 = false }) => (
  <div className={`space-y-1 ${span2 ? 'md:col-span-2' : ''}`}>
    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</label>
    {children}
  </div>
);
const inputCls = "w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-primary";

// ─── Role Suggestions ────────────────────────────────────────────────────────
const ROLE_SUGGESTIONS = [
  'Business', 'Developer', 'Designer', 'Content Writer',
  'SEO Specialist', 'Social Media Manager', 'Project Manager',
  'Data Analyst', 'Video Editor', 'Accountant'
];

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

// ─── Subordinate Form Modal ─────────────────────────────────────────────────
const SubordinateModal = ({ sub, onClose, onSave }) => {
  const [form, setForm] = useState(() => ({
    ...subordinateService.newTemplate(),
    ...(sub || {})
  }));

  useEffect(() => {
    if (sub) {
      setForm(prev => ({
        ...prev,
        ...sub
      }));
    }
  }, [sub]);

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [showRoleSuggestions, setShowRoleSuggestions] = useState(false);

  const set = (field, val) => setForm(prev => ({ ...prev, [field]: val }));

  const validate = () => {
    const e = {};
    if (!form.name?.trim()) e.name = 'Name is required';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = 'Invalid email address';
    if (form.mobile && !/^\d{7,15}$/.test(form.mobile.replace(/[\s-+]/g, '')))
      e.mobile = 'Invalid mobile number';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      alert('Please check required fields.');
      return;
    }
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } catch (error) {
      console.error('Save failed:', error);
      alert('Error during save: ' + (error.message || 'Unknown error'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 z-[70] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-[#E5E7EB] dark:border-slate-800 flex justify-between items-center bg-white dark:bg-indigo-950/20 rounded-t-2xl">
          <div>
            <h3 className="text-lg font-black text-slate-800 dark:text-white">
              {sub ? 'Edit Team Member' : 'Add Team Member'}
            </h3>
            <p className="text-[10px] font-mono text-indigo-500 mt-0.5 font-black tracking-wider">
              {form.subordinateID}
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            {/* Identity */}
            <div className="md:col-span-2 flex items-center gap-2 pb-1 border-b border-slate-100 dark:border-slate-800">
              <Users size={14} className="text-indigo-500" />
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Team Member Details</span>
            </div>

            {/* Auto-generated Subordinate ID */}
            <Field label="Subordinate ID (Auto-generated)" span2>
              <div className="flex items-center gap-3 px-4 py-2.5 bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-800 rounded-xl">
                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">ID</span>
                <span className="text-sm font-black font-mono text-indigo-700 dark:text-indigo-300">{form.subordinateID}</span>
              </div>
            </Field>

            <Field label="Full Name *">
              <input type="text" value={form.name} onChange={e => set('name', e.target.value)}
                className={`${inputCls} ${errors.name ? 'border-rose-400' : ''}`} placeholder="e.g. Priya Patel" />
              {errors.name && <p className="text-[10px] text-rose-500">{errors.name}</p>}
            </Field>

            <Field label="Role / Designation">
              <div className="relative">
                <input type="text" value={form.role}
                  onChange={e => { set('role', e.target.value); setShowRoleSuggestions(true); }}
                  onFocus={() => setShowRoleSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowRoleSuggestions(false), 150)}
                  className={inputCls} placeholder="e.g. Developer, Designer..." />
                {showRoleSuggestions && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-10 overflow-hidden max-h-48 overflow-y-auto">
                    {ROLE_SUGGESTIONS
                      .filter(r => r.toLowerCase().includes(form.role?.toLowerCase() || ''))
                      .map(r => (
                        <button key={r} type="button"
                          onMouseDown={() => { set('role', r); setShowRoleSuggestions(false); }}
                          className="w-full text-left px-4 py-2 text-sm hover:bg-indigo-50 dark:hover:bg-indigo-500/20 transition-colors">
                          {r}
                        </button>
                      ))
                    }
                  </div>
                )}
              </div>
            </Field>

            <Field label="Email Address">
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)}
                className={`${inputCls} ${errors.email ? 'border-rose-400' : ''}`} placeholder="email@example.com" />
              {errors.email && <p className="text-[10px] text-rose-500">{errors.email}</p>}
            </Field>

            <Field label="Mobile Number">
              <input type="tel" value={form.mobile} onChange={e => set('mobile', e.target.value)}
                className={`${inputCls} ${errors.mobile ? 'border-rose-400' : ''}`} placeholder="+91 98765 43210" />
              {errors.mobile && <p className="text-[10px] text-rose-500">{errors.mobile}</p>}
            </Field>

            <Field label="Created Date">
              <input type="date" value={formatDateForInput(form.createdDate)} onChange={e => set('createdDate', e.target.value)}
                className={inputCls} />
            </Field>
          </div>

          <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-[#E5E7EB] dark:border-slate-800">
            <button type="button" onClick={onClose}
              className="px-6 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-600 dark:text-slate-400 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="px-8 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-200 dark:shadow-none transition-all active:scale-95 disabled:opacity-70">
              {saving ? 'Saving...' : (sub ? 'Update Member' : 'Add Member')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
// ─── Subordinate Details View Modal ──────────────────────────────────────────────
const SubordinateDetailsModal = ({ sub, onClose }) => {
  if (!sub) return null;

  const DetailItem = ({ label, value, icon: Icon, color = 'text-slate-800' }) => (
    <div className="flex items-start gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800/50">
      <div className="p-2 bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 rounded-lg">
        <Icon size={16} />
      </div>
      <div>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{label}</p>
        <p className={`text-sm font-bold ${color} dark:text-slate-200`}>{value || '—'}</p>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-slate-900/50 z-[80] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200 overflow-hidden border border-white/10">
        <div className="p-8 pb-6 flex justify-between items-start bg-white dark:bg-slate-800/50 border-b border-[#E5E7EB] dark:border-slate-800">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-indigo-600 text-white rounded-2xl flex items-center justify-center text-3xl font-black shadow-xl shadow-indigo-500/20">
              {sub.name?.charAt(0)?.toUpperCase()}
            </div>
            <div>
              <h3 className="text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tighter leading-none">{sub.name}</h3>
              <p className="text-sm font-bold text-indigo-500 mt-1 uppercase tracking-widest">{sub.subordinateID}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all">
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto px-8 pb-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <DetailItem icon={Shield} label="Role" value={sub.role} />
            <DetailItem icon={Mail} label="Email Address" value={sub.email} />
            <DetailItem icon={Phone} label="Mobile Number" value={sub.mobile} />
            <DetailItem icon={Calendar} label="Joined Date" value={sub.createdDate} />
          </div>

          <div className="p-6 bg-slate-900/5 dark:bg-slate-800/50 rounded-[2rem] border border-slate-100 dark:border-slate-800/50">
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2 px-1"><TrendingUp size={12} /> Financial Overview</p>
             <div className="grid grid-cols-3 gap-6">
                <div>
                   <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Assigned</p>
                   <p className="text-xl font-black text-indigo-600">₹{sub._stats.assignedAmount.toLocaleString()}</p>
                </div>
                <div>
                   <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Deducted</p>
                   <p className="text-xl font-black text-rose-600">₹{sub._stats.deductedAmount.toLocaleString()}</p>
                </div>
                <div>
                   <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Net Paid</p>
                   <p className="text-xl font-black text-emerald-600">₹{sub._stats.netPaidAmount.toLocaleString()}</p>
                </div>
             </div>
          </div>
        </div>

        <div className="p-6 bg-white dark:bg-slate-800/50 border-t border-[#E5E7EB] dark:border-slate-800 flex justify-end">
           <button onClick={onClose} className="px-8 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-black uppercase tracking-widest shadow-xl transition-all active:scale-95">Close View</button>
        </div>
      </div>
    </div>
  );
};
// ─── Avatar Component ────────────────────────────────────────────────────────
const Avatar = ({ name }) => (
  <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center font-black text-lg flex-shrink-0">
    {name?.charAt(0)?.toUpperCase() || 'S'}
  </div>
);

// ─── Stat Cell ───────────────────────────────────────────────────────────────
const StatCell = ({ label, value, color = 'text-slate-700 dark:text-slate-300' }) => (
  <div className="text-center">
    <p className={`text-sm font-black ${color}`}>{value}</p>
    <p className="text-[9px] text-slate-400 uppercase tracking-wider mt-0.5">{label}</p>
  </div>
);

// ─── Main Component ──────────────────────────────────────────────────────────
const SubordinateMaster = () => {
  const { subordinates, projects, createSubordinate, updateSubordinate, deleteSubordinate } = useAppContext();
  const [search, setSearch] = useState('');
  const [modalState, setModalState] = useState({ open: false, view: false, sub: null });

  const openAdd = () => setModalState({ open: true, view: false, sub: null });
  const openEdit = (s) => setModalState({ open: true, view: false, sub: s });
  const openView = (s) => setModalState({ open: false, view: true, sub: s });
  const closeModal = () => setModalState({ open: false, view: false, sub: null });

  const handleSave = async (form) => {
    try {
      const isUpdate = form.subordinateID && subordinates.some(s => s.subordinateID === form.subordinateID);
      if (isUpdate) {
        await updateSubordinate(form.subordinateID, form);
        alert('Member updated successfully!');
      } else {
        await createSubordinate(form);
        alert('Member added successfully!');
      }
    } catch (error) {
      console.error('Failed to save subordinate:', error);
      alert('Failed to save team member: ' + (error.message || 'Check connection/sync'));
    }
  };

  const handleDelete = async (id) => {
    const linkedCount = projects.filter(p => p.subID === id).length;
    const msg = linkedCount > 0
      ? `This member has ${linkedCount} linked project(s). Delete anyway?`
      : 'Delete this team member?';
    if (window.confirm(msg)) await deleteSubordinate(id);
  };

  const enriched = useMemo(() => {
    const sList = Array.isArray(subordinates) ? subordinates : [];
    const pList = Array.isArray(projects) ? projects : [];
    return sList.map(s => ({
      ...s,
      _stats: computeSubStats(s.subordinateID, pList),
    }));
  }, [subordinates, projects]);

  const filtered = useMemo(() => {
    return enriched.filter(s =>
      [s.name, s.role, s.subordinateID, s.email]
        .some(v => v?.toLowerCase().includes(search.toLowerCase()))
    );
  }, [enriched, search]);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-primary flex items-center gap-2">
            <Users className="text-indigo-600" /> Subordinate Master
          </h1>
          <p className="text-xs font-bold text-muted uppercase tracking-widest mt-1">
            {(subordinates || []).length} member{(subordinates || []).length !== 1 ? 's' : ''} registered
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input type="text" placeholder="Search team..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none w-full md:w-64 transition-all text-primary" />
          </div>
          <button onClick={openAdd}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold flex items-center gap-2 shadow-lg shadow-indigo-200 dark:shadow-none transition-all active:scale-95 whitespace-nowrap">
            <Plus size={18} /> Add Member
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white dark:bg-slate-800/50 border-b border-[#E5E7EB] dark:border-slate-800">
                {['Team Member', 'Role & Contact', 'Projects', 'Assigned', 'Deducted', 'Net Paid', 'Actions'].map(h => (
                  <th key={h} className="px-6 py-4 text-[10px] font-black text-muted uppercase tracking-widest last:text-right">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map(sub => {
                const { totalProjects, assignedAmount, deductedAmount, netPaidAmount } = sub._stats;
                return (
                  <tr key={sub.subordinateID} className="hover:bg-[#F3F4F6] dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={sub.name} />
                        <div>
                          <p className="text-sm font-bold text-primary">{sub.name}</p>
                          <p className="text-[10px] font-mono text-indigo-400">{sub.subordinateID}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 mb-1">
                        <Shield size={11} className="text-indigo-500" />
                        <p className="text-xs font-bold text-secondary uppercase tracking-tight">{sub.role || '—'}</p>
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 text-[10px] text-slate-500"><Mail size={10} /> {sub.email || '—'}</div>
                        <div className="flex items-center gap-2 text-[10px] text-slate-500"><Phone size={10} /> {sub.mobile || '—'}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-black ${totalProjects > 0 ? 'badge-active' : 'badge-zero'}`}>
                        {totalProjects}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-slate-700 dark:text-slate-300">
                      ₹{assignedAmount.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-rose-600 dark:text-rose-400">
                      ₹{deductedAmount.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-sm font-black text-emerald-600 dark:text-emerald-400">
                      ₹{netPaidAmount.toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openView(sub)}
                          className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-indigo-600 rounded-lg transition-colors" title="View Details">
                          <Eye size={15} />
                        </button>
                        <button onClick={() => openEdit(sub)}
                          className="p-1.5 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 text-indigo-600 rounded-lg transition-colors" title="Edit">
                          <Edit2 size={15} />
                        </button>
                        <button onClick={() => handleDelete(sub.subordinateID)}
                          className="p-1.5 hover:bg-rose-50 dark:hover:bg-rose-900/20 text-rose-600 rounded-lg transition-colors" title="Delete">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-20 h-20 bg-indigo-50 dark:bg-indigo-950/20 rounded-full flex items-center justify-center border border-indigo-100 dark:border-indigo-800/30 shadow-inner">
                        <Users size={40} className="text-indigo-600 dark:text-indigo-400 opacity-60" />
                      </div>
                      <p className="text-muted font-bold uppercase text-[11px] tracking-widest text-center">
                        {search ? 'No members match your search.' : 'No team members yet. Click "Add Member" to get started.'}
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
        <SubordinateModal
          key={modalState.sub?.subordinateID || 'new'}
          sub={modalState.sub}
          onClose={closeModal}
          onSave={handleSave}
        />
      )}

      {modalState.view && (
        <SubordinateDetailsModal
          sub={modalState.sub}
          onClose={closeModal}
        />
      )}
    </div>
  );
};

export default SubordinateMaster;
