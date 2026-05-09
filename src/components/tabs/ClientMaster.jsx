import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus, Search, User, Mail, Phone, MapPin,
  Edit2, Trash2, X, Calendar, Building2, FileText,
  ChevronDown, Globe, Hash, Eye
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { clientService } from '../../services/clientService';

// ─── Reusable Field Input ───────────────────────────────────────────────────
const Field = ({ label, children, span2 = false }) => (
  <div className={`space-y-1 ${span2 ? 'md:col-span-2' : ''}`}>
    <label className="text-[10px] font-black text-muted uppercase tracking-widest">{label}</label>
    {children}
  </div>
);

const inputCls = "w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-primary";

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

// ─── Client Form Modal ──────────────────────────────────────────────────────
const ClientModal = ({ client, onClose, onSave }) => {
  const [form, setForm] = useState(() => ({
    ...clientService.newTemplate(),
    ...(client || {})
  }));

  useEffect(() => {
    if (client) {
      setForm(prev => ({
        ...prev,
        ...client
      }));
    }
  }, [client]);

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (field, val) => setForm(prev => ({ ...prev, [field]: val }));

  const validate = () => {
    const e = {};
    if (!form.clientName.trim()) e.clientName = 'Client name is required';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = 'Invalid email address';
    if (form.phone && !/^\d{7,15}$/.test(form.phone.replace(/[\s-+]/g, '')))
      e.phone = 'Invalid phone number';
    if (form.pincode && !/^\d{4,10}$/.test(form.pincode))
      e.pincode = 'Invalid pin code';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      alert('Please fill all required fields correctly.');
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
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-3xl flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-indigo-950/20 rounded-t-2xl">
          <div>
            <h3 className="text-lg font-black text-primary">
              {client ? 'Edit Client' : 'Add New Client'}
            </h3>
            <p className="text-[10px] font-mono text-indigo-500 mt-0.5 font-black tracking-wider">
              {form.clientID}
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-muted hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all">
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            {/* Section: Identity */}
            <div className="md:col-span-2 flex items-center gap-2 pb-1 border-b border-slate-100 dark:border-slate-800">
              <User size={14} className="text-indigo-500" />
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Client Identity</span>
            </div>

            {/* Auto-generated Client ID */}
            <Field label="Client ID (Auto-generated)" span2>
              <div className="flex items-center gap-3 px-4 py-2.5 bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-800 rounded-xl">
                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">ID</span>
                <span className="text-sm font-black font-mono text-indigo-700 dark:text-indigo-300">{form.clientID}</span>
              </div>
            </Field>

            <Field label="Client Name *">
              <input type="text" value={form.clientName} onChange={e => set('clientName', e.target.value)}
                className={`${inputCls} ${errors.clientName ? 'border-rose-400 focus:ring-rose-400' : ''}`} placeholder="e.g. Rahul Sharma" />
              {errors.clientName && <p className="text-[10px] text-rose-500 mt-0.5">{errors.clientName}</p>}
            </Field>

            <Field label="Company Name">
              <input type="text" value={form.company} onChange={e => set('company', e.target.value)}
                className={inputCls} placeholder="e.g. TechCorp Pvt. Ltd." />
            </Field>

            <Field label="Created Date">
              <input type="date" value={formatDateForInput(form.createdDate)} onChange={e => set('createdDate', e.target.value)}
                className={inputCls} />
            </Field>

            {/* Section: Contact */}
            <div className="md:col-span-2 flex items-center gap-2 pb-1 border-b border-slate-100 dark:border-slate-800 mt-2">
              <Phone size={14} className="text-indigo-500" />
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Contact Details</span>
            </div>

            <Field label="Email Address">
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)}
                className={`${inputCls} ${errors.email ? 'border-rose-400 focus:ring-rose-400' : ''}`} placeholder="email@example.com" />
              {errors.email && <p className="text-[10px] text-rose-500 mt-0.5">{errors.email}</p>}
            </Field>

            <Field label="Mobile No.">
              <input type="tel" value={form.phone} onChange={e => set('phone', e.target.value)}
                className={`${inputCls} ${errors.phone ? 'border-rose-400 focus:ring-rose-400' : ''}`} placeholder="+91 98765 43210" />
              {errors.phone && <p className="text-[10px] text-rose-500 mt-0.5">{errors.phone}</p>}
            </Field>

            {/* Section: Address */}
            <div className="md:col-span-2 flex items-center gap-2 pb-1 border-b border-slate-100 dark:border-slate-800 mt-2">
              <MapPin size={14} className="text-indigo-500" />
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Address</span>
            </div>

            <Field label="Street Address" span2>
              <input type="text" value={form.address} onChange={e => set('address', e.target.value)}
                className={inputCls} placeholder="123 Main Street, Suite 4" />
            </Field>

            <Field label="City">
              <input type="text" value={form.city} onChange={e => set('city', e.target.value)}
                className={inputCls} placeholder="Mumbai" />
            </Field>

            <Field label="State">
              <input type="text" value={form.state} onChange={e => set('state', e.target.value)}
                className={inputCls} placeholder="Maharashtra" />
            </Field>

            <Field label="Pin Code">
              <input type="text" value={form.pincode} onChange={e => set('pincode', e.target.value)}
                className={`${inputCls} ${errors.pincode ? 'border-rose-400 focus:ring-rose-400' : ''}`} placeholder="400001" />
              {errors.pincode && <p className="text-[10px] text-rose-500 mt-0.5">{errors.pincode}</p>}
            </Field>

            <Field label="Country">
              <input type="text" value={form.country} onChange={e => set('country', e.target.value)}
                className={inputCls} placeholder="India" />
            </Field>

            {/* Section: Notes */}
            <div className="md:col-span-2 flex items-center gap-2 pb-1 border-b border-slate-100 dark:border-slate-800 mt-2">
              <FileText size={14} className="text-indigo-500" />
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Notes</span>
            </div>

            <Field label="Client Notes" span2>
              <textarea rows={3} value={form.notes} onChange={e => set('notes', e.target.value)}
                className={inputCls} placeholder="Any notes about this client..." />
            </Field>
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={onClose}
              className="px-6 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-600 dark:text-slate-400 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="px-8 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-200 dark:shadow-none transition-all active:scale-95 disabled:opacity-70">
              {saving ? 'Saving...' : (client ? 'Update Client' : 'Add Client')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Client Details View Modal ──────────────────────────────────────────────
const ClientDetailsModal = ({ client, onClose }) => {
  if (!client) return null;

  const DetailItem = ({ label, value, icon: Icon }) => (
    <div className="flex items-start gap-3 p-3 bg-white dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800/50 shadow-sm">
      <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg">
        <Icon size={16} />
      </div>
      <div>
        <p className="text-[10px] font-black text-muted uppercase tracking-widest leading-none mb-1">{label}</p>
        <p className="text-sm font-bold text-primary">{value || '—'}</p>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-slate-900/50 z-[80] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200 overflow-hidden border border-white/10">
        {/* Header */}
        <div className="p-8 pb-6 flex justify-between items-start bg-white dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-indigo-600 text-white rounded-2xl flex items-center justify-center text-3xl font-black shadow-xl shadow-indigo-500/10">
              {client.clientName?.charAt(0)?.toUpperCase()}
            </div>
            <div>
              <h3 className="text-2xl font-black text-primary uppercase tracking-tighter leading-none">{client.clientName}</h3>
              <p className="text-sm font-bold text-indigo-500 mt-1 uppercase tracking-widest">{client.clientID}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-muted hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all">
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto px-8 pb-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <DetailItem icon={Building2} label="Company" value={client.company} />
            <DetailItem icon={Mail} label="Email Address" value={client.email} />
            <DetailItem icon={Phone} label="Contact Number" value={client.phone} />
            <DetailItem icon={Calendar} label="Registered On" value={client.createdDate} />
            <DetailItem icon={MapPin} label="Location" value={[client.city, client.state, client.country].filter(Boolean).join(', ')} />
            <DetailItem icon={Hash} label="Zip / Pincode" value={client.pincode} />
          </div>

          {client.address && (
            <div className="p-4 bg-white dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800/50 shadow-sm">
               <p className="text-[10px] font-black text-muted uppercase tracking-widest mb-2 flex items-center gap-2"><MapPin size={12} /> Full Address</p>
               <p className="text-sm text-secondary leading-relaxed font-medium">{client.address}</p>
            </div>
          )}

          {client.notes && (
            <div className="p-4 bg-indigo-50/50 dark:bg-indigo-900/10 rounded-2xl border border-indigo-100/50 dark:border-indigo-800/30">
               <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-2 flex items-center gap-2"><FileText size={12} /> Special Notes</p>
               <p className="text-sm text-secondary leading-relaxed italic">{client.notes}</p>
            </div>
          )}
        </div>

        <div className="p-6 bg-white dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex justify-end">
           <button onClick={onClose} className="px-8 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-black uppercase tracking-widest shadow-xl transition-all active:scale-95">Close View</button>
        </div>
      </div>
    </div>
  );
};

// ─── Status Badge ───────────────────────────────────────────────────────────
const Avatar = ({ name }) => (
  <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center font-black text-lg flex-shrink-0">
    {name?.charAt(0)?.toUpperCase() || 'C'}
  </div>
);

// ─── Main Component ─────────────────────────────────────────────────────────
const ClientMaster = () => {
  const { clients, createClient, updateClient, deleteClient, projects } = useAppContext();
  const [search, setSearch] = useState('');
  const [modalState, setModalState] = useState({ open: false, view: false, client: null });

  const openAdd = () => setModalState({ open: true, view: false, client: null });
  const openEdit = (c) => setModalState({ open: true, view: false, client: c });
  const openView = (c) => setModalState({ open: false, view: true, client: c });
  const closeModal = () => setModalState({ open: false, view: false, client: null });

  const handleSave = async (form) => {
    try {
      const isUpdate = form.clientID && clients.some(c => c.clientID === form.clientID);
      if (isUpdate) {
        await updateClient(form.clientID, form);
        alert('Client updated successfully!');
      } else {
        await createClient(form);
        alert('Client added successfully!');
      }
    } catch (error) {
      console.error('Failed to save client:', error);
      alert('Failed to save client: ' + (error.message || 'Check connection/sync'));
    }
  };

  const handleDelete = async (id) => {
    const linkedProjects = projects.filter(p => p.clientID === id).length;
    const msg = linkedProjects > 0
      ? `This client has ${linkedProjects} linked project(s). Delete anyway?`
      : 'Delete this client permanently?';
    if (window.confirm(msg)) await deleteClient(id);
  };

  const filtered = useMemo(() => {
    const list = Array.isArray(clients) ? clients : [];
    return list.filter(c =>
      [c.clientName, c.company, c.clientID, c.email, c.city]
        .some(v => v?.toLowerCase().includes(search.toLowerCase()))
    );
  }, [clients, search]);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-primary flex items-center gap-2">
            <User className="text-indigo-600" /> Client Master
          </h1>
          <p className="text-xs font-bold text-muted uppercase tracking-widest mt-1">
            {(clients || []).length} client{(clients || []).length !== 1 ? 's' : ''} registered
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]" size={16} />
            <input type="text" placeholder="Search clients..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none w-full md:w-64 transition-all text-primary" />
          </div>
          <button onClick={openAdd}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold flex items-center gap-2 shadow-lg shadow-indigo-200 dark:shadow-none transition-all active:scale-95 whitespace-nowrap">
            <Plus size={18} /> Add Client
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white dark:bg-slate-800/50 border-b border-[#E5E7EB] dark:border-slate-800">
                {['Client', 'Company', 'Contact', 'Location', 'Projects', 'Actions'].map(h => (
                  <th key={h} className="px-6 py-4 text-[10px] font-black text-muted uppercase tracking-widest last:text-right">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map(client => {
                const clientProjects = projects.filter(p => p.clientID === client.clientID);
                return (
                  <tr key={client.clientID} className="hover:bg-[#F3F4F6] dark:hover:bg-slate-800/30 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={client.clientName} />
                        <div>
                          <p className="text-sm font-bold text-primary">{client.clientName}</p>
                          <p className="text-[10px] font-mono text-indigo-400">{client.clientID}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-secondary font-medium">{client.company || '—'}</p>
                    </td>
                    <td className="px-6 py-4 space-y-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Mail size={11} className="text-indigo-400 flex-shrink-0" />
                        <span className="truncate max-w-[180px]">{client.email || '—'}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Phone size={11} className="text-emerald-400 flex-shrink-0" />
                        {client.phone || '—'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-xs text-slate-500">
                        <MapPin size={11} className="text-slate-400 flex-shrink-0" />
                        {[client.city, client.state, client.country].filter(Boolean).join(', ') || '—'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${clientProjects.length > 0 ? 'badge-active' : 'badge-zero'}`}>
                        {clientProjects.length} project{clientProjects.length !== 1 ? 's' : ''}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openView(client)}
                          className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-indigo-600 rounded-lg transition-colors" title="View Details">
                          <Eye size={15} />
                        </button>
                        <button onClick={() => openEdit(client)}
                          className="p-1.5 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 text-indigo-600 rounded-lg transition-colors" title="Edit">
                          <Edit2 size={15} />
                        </button>
                        <button onClick={() => handleDelete(client.clientID)}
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
                  <td colSpan={6} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-20 h-20 bg-indigo-50 dark:bg-indigo-950/20 rounded-full flex items-center justify-center border border-indigo-100 dark:border-indigo-800/30 shadow-inner">
                        <User size={40} className="text-indigo-600 dark:text-indigo-400 opacity-60" />
                      </div>
                      <p className="text-muted font-bold uppercase text-[11px] tracking-widest text-center">
                        {search ? 'No clients match your search.' : 'No clients yet. Click "Add Client" to get started.'}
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
        <ClientModal
          key={modalState.client?.clientID || 'new'}
          client={modalState.client}
          onClose={closeModal}
          onSave={handleSave}
        />
      )}

      {modalState.view && (
        <ClientDetailsModal
          client={modalState.client}
          onClose={closeModal}
        />
      )}
    </div>
  );
};

export default ClientMaster;
