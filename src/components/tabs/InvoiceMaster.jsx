import React, { useState, useMemo } from 'react';
import {
  FileText, Search, Edit2,
  Trash2, X, IndianRupee, Printer, CheckCircle,
  Clock, AlertCircle, ChevronDown, ReceiptText, Eye, User,
  PlusCircle, Wallet, History, TrendingDown, CheckCheck, AlertTriangle
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { invoiceService, generateInvoiceNumber } from '../../services/invoiceService';
import { useSort } from '../../hooks/useSort';

// ─── Shared styles ──────────────────────────────────────────────────────────
const inputCls = "w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all dark:text-slate-200";
const calcdCls = "w-full px-4 py-2.5 bg-indigo-50/60 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-800 rounded-xl text-sm font-black text-indigo-700 dark:text-indigo-300 cursor-not-allowed";

const Field = ({ label, children, span2 = false, span3 = false }) => (
  <div className={`space-y-1 ${span2 ? 'md:col-span-2' : ''} ${span3 ? 'md:col-span-3' : ''}`}>
    <label className="text-[10px] font-black text-muted uppercase tracking-widest">{label}</label>
    {children}
  </div>
);

const SectionTitle = ({ icon: Icon, title, cols = 3 }) => (
  <div className={`md:col-span-${cols} flex items-center gap-2 pb-1 border-b border-slate-100 dark:border-slate-800 mt-2`}>
    <Icon size={14} className="text-indigo-500" />
    <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">{title}</span>
  </div>
);

// ─── Payment Status Config ───────────────────────────────────────────────────
const PAYMENT_STATUSES = ['Invoice Created', 'Fully Paid', 'Half Paid'];

const STATUS_BADGE = {
  'Invoice Created': 'badge-inv-created border',
  'Fully Paid':      'badge-inv-paid border',
  'Half Paid':       'badge-inv-half border',
};
const STATUS_ICON = {
  'Invoice Created': <Clock size={12} />,
  'Fully Paid':      <CheckCircle size={12} />,
  'Half Paid':       <AlertCircle size={12} />,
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

// ─── Add Payment Modal ───────────────────────────────────────────────────────
const AddPaymentModal = ({ invoice, onClose, onPay, onUpdateHistory }) => {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  
  // Edit state for payment history items
  const [editingIdx, setEditingIdx] = useState(null);
  const [editAmount, setEditAmount] = useState('');
  const [editNote, setEditNote] = useState('');

  const grandTotal     = parseFloat(invoice.grandTotal)    || 0;
  const received       = parseFloat(invoice.receivedAmount)|| 0;
  const balance        = grandTotal - received;
  const maxPayable     = balance;
  const enteredAmount  = parseFloat(amount) || 0;

  // Parse payment history
  let history = [];
  try { history = JSON.parse(invoice.paymentHistory || '[]'); if (!Array.isArray(history)) history = []; }
  catch { history = []; }

  const handleDeleteEntry = async (idx) => {
    if (!window.confirm('Delete this payment entry?')) return;
    const newHistory = history.filter((_, i) => i !== idx);
    setSaving(true);
    const res = await onUpdateHistory(invoice.invoiceNumber, newHistory);
    setSaving(false);
    if (res && !res.success) setError(res.message);
  };

  const startEdit = (idx, entry) => {
    setEditingIdx(idx);
    setEditAmount(String(entry.amount));
    setEditNote(entry.note || '');
  };

  const saveEdit = async (idx) => {
    const newHistory = [...history];
    const oldEntry = newHistory[idx];
    const newAmount = parseFloat(editAmount) || 0;
    
    if (newAmount <= 0) { setError('Amount must be > 0'); return; }
    const otherPaymentsTotal = history.reduce((sum, h, i) => i === idx ? sum : sum + (parseFloat(h.amount) || 0), 0);
    if (otherPaymentsTotal + newAmount > grandTotal) { setError('Total payments exceed invoice amount.'); return; }

    newHistory[idx] = { ...oldEntry, amount: newAmount, note: editNote };
    setSaving(true);
    const res = await onUpdateHistory(invoice.invoiceNumber, newHistory);
    setSaving(false);
    if (res && !res.success) setError(res.message);
    else setEditingIdx(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!amount || enteredAmount <= 0) { setError('Enter a valid payment amount.'); return; }
    if (enteredAmount > maxPayable) { setError(`Amount exceeds balance. Max payable: ₹${maxPayable.toLocaleString()}`); return; }
    setSaving(true);
    const res = await onPay(invoice.invoiceNumber, enteredAmount, note);
    setSaving(false);
    if (res && !res.success) { setError(res.message || 'Failed to record payment.'); }
    else onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 z-[80] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg flex flex-col animate-in zoom-in-95 duration-200 overflow-hidden border border-slate-200 dark:border-slate-800">
        {/* Header */}
        <div className="p-6 border-b border-[#E5E7EB] dark:border-slate-800 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/20 dark:to-teal-950/20 flex justify-between items-center">
          <div>
            <h3 className="text-lg font-black text-slate-800 dark:text-white flex items-center gap-2">
              <Wallet size={18} className="text-emerald-600" /> Add Payment
            </h3>
            <p className="text-[10px] font-mono text-emerald-600 mt-0.5">{invoice.invoiceNumber} · {invoice.clientName}</p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"><X size={18} /></button>
        </div>

        {/* Financial summary */}
        <div className="grid grid-cols-3 gap-3 p-5 bg-white dark:bg-slate-800/30 border-b border-[#E5E7EB] dark:border-slate-800 shadow-sm">
          <div className="text-center">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Invoice Total</p>
            <p className="text-lg font-black text-slate-800 dark:text-white">₹{grandTotal.toLocaleString()}</p>
          </div>
          <div className="text-center">
            <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">Received</p>
            <p className="text-lg font-black text-emerald-600">₹{received.toLocaleString()}</p>
          </div>
          <div className="text-center">
            <p className="text-[9px] font-black text-amber-500 uppercase tracking-widest">Balance Due</p>
            <p className="text-lg font-black text-amber-600">₹{balance.toLocaleString()}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Payment Amount ₹ *</label>
            <div className="relative">
              <IndianRupee size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="number"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder={`Max: ₹${maxPayable.toLocaleString()}`}
                min="1"
                max={maxPayable}
                step="0.01"
                className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 transition-all dark:text-slate-200"
                autoFocus
              />
            </div>
          </div>

          {/* Quick amount buttons */}
          <div className="flex gap-2 flex-wrap">
            {[25, 50, 75, 100].map(pct => {
              const val = Math.round((grandTotal * pct) / 100);
              const canPay = val <= maxPayable;
              return (
                <button
                  key={pct}
                  type="button"
                  disabled={!canPay}
                  onClick={() => setAmount(String(Math.min(val, maxPayable)))}
                  className={`px-3 py-1 rounded-lg text-[10px] font-black border uppercase tracking-wider transition-all ${canPay ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-700' : 'opacity-30 cursor-not-allowed bg-slate-50 text-slate-400 border-slate-200'}`}
                >
                  {pct}%
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setAmount(String(maxPayable))}
              className="px-3 py-1 rounded-lg text-[10px] font-black border bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700 uppercase tracking-wider transition-all"
            >
              Pay Full
            </button>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Note / Remarks (optional)</label>
            <input
              type="text"
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="e.g. Bank transfer, UPI, Cheque..."
              className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 transition-all dark:text-slate-200"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-900 rounded-xl text-rose-600 text-xs font-bold">
              <AlertTriangle size={14} /> {error}
            </div>
          )}

          {/* Payment history */}
          {history.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><History size={11} /> Payment History</p>
              <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                {history.map((h, i) => {
                  const isEditing = editingIdx === i;
                  return (
                    <div key={i} className="group p-2.5 bg-white dark:bg-slate-800 rounded-lg border border-transparent hover:border-[#E5E7EB] hover:shadow-sm transition-all shadow-sm">
                      {isEditing ? (
                        <div className="space-y-2">
                          <div className="flex gap-2">
                            <input
                              type="number"
                              value={editAmount}
                              onChange={e => setEditAmount(e.target.value)}
                              className="flex-1 px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs font-bold"
                            />
                            <div className="flex gap-1">
                              <button type="button" onClick={() => saveEdit(i)} className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"><CheckCheck size={14} /></button>
                              <button type="button" onClick={() => setEditingIdx(null)} className="p-1 text-slate-400 hover:bg-slate-100 rounded"><X size={14} /></button>
                            </div>
                          </div>
                          <input
                            type="text"
                            value={editNote}
                            onChange={e => setEditNote(e.target.value)}
                            placeholder="Edit note..."
                            className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-[10px]"
                          />
                        </div>
                      ) : (
                        <div className="flex justify-between items-center">
                          <div className="flex flex-col">
                            <span className="text-slate-500 font-medium text-[10px]">{h.date} {h.time && `· ${h.time}`}</span>
                            <span className="text-slate-700 dark:text-slate-300 font-bold max-w-[150px] truncate">{h.note || 'No note'}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-black text-emerald-600 text-sm">₹{parseFloat(h.amount).toLocaleString()}</span>
                            <div className="flex opacity-0 group-hover:opacity-100 transition-opacity">
                              <button type="button" onClick={() => startEdit(i, h)} className="p-1 text-slate-400 hover:text-indigo-600"><Edit2 size={13} /></button>
                              <button type="button" onClick={() => handleDeleteEntry(i)} className="p-1 text-slate-400 hover:text-rose-600"><Trash2 size={13} /></button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-600 dark:text-slate-400 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
              Cancel
            </button>
            <button type="submit" disabled={saving || editingIdx !== null || !amount || enteredAmount <= 0}
              className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-sm font-black shadow-lg shadow-emerald-200 dark:shadow-none transition-all active:scale-95">
              {saving ? 'Processing...' : `Record ₹${enteredAmount > 0 ? enteredAmount.toLocaleString() : '0'}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Invoice Form Modal ──────────────────────────────────────────────────────
const InvoiceModal = ({ invoice, clients, projects, onClose, onSave }) => {
  const [form, setForm] = useState(() => {
    if (invoice) return invoice;
    return { ...invoiceService.newTemplate(), invoiceNumber: generateInvoiceNumber() };
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (field, val) => setForm(prev => ({ ...prev, [field]: val }));

  const grandTotal = useMemo(() => {
    const taxable = parseFloat(form.taxableValue) || 0;
    const tax     = parseFloat(form.totalTax)     || 0;
    const disc    = parseFloat(form.discount)     || 0;
    return taxable + tax - disc;
  }, [form.taxableValue, form.totalTax, form.discount]);

  const handleClientSelect = (clientID) => {
    const client = clients.find(c => c.clientID === clientID);
    if (client) { set('clientID', client.clientID); set('clientName', client.clientName); }
    else { set('clientID', ''); set('clientName', ''); }
  };

  const handleProjectToggle = (project) => {
    let currentItems = [];
    try {
      currentItems = Array.isArray(form.items) ? form.items : JSON.parse(form.items || '[]');
    } catch { currentItems = []; }
    if (!Array.isArray(currentItems)) currentItems = [];

    const isSelected = currentItems.some(p => p.projID === project.projID);
    let newItems = [];
    if (isSelected) {
      newItems = currentItems.filter(p => p.projID !== project.projID);
    } else {
      newItems = [...currentItems, project];
    }

    const newTaxable = newItems.reduce((sum, p) => sum + (parseFloat(p.budget) || 0), 0);
    setForm(prev => ({
      ...prev,
      items: newItems,
      projectIDs: newItems.map(p => p.projID),
      taxableValue: newTaxable,
      projectID: newItems.length > 0 ? newItems[0].projID : '',
      projectName: newItems.length > 0 ? newItems.map(p => p.title).join(', ') : ''
    }));
  };

  const validate = () => {
    const e = {};
    if (!form.clientID) e.clientID = 'Select a client';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    await onSave({ ...form, grandTotal });
    setSaving(false);
    onClose();
  };

  const clientProjects = useMemo(() =>
    projects.filter(p => !form.clientID || p.clientID === form.clientID),
    [projects, form.clientID]
  );

  return (
    <div className="fixed inset-0 bg-slate-900/50 z-[70] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-4xl flex flex-col max-h-[95vh] animate-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-indigo-950/20 rounded-t-2xl">
          <div>
            <h3 className="text-lg font-black text-slate-800 dark:text-white">{invoice ? 'Edit Invoice' : 'Create Invoice'}</h3>
            <p className="text-[10px] font-mono text-indigo-500 mt-0.5">{form.invoiceNumber}</p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <SectionTitle icon={ReceiptText} title="Invoice Details" />
            <Field label="Invoice Number"><input type="text" value={form.invoiceNumber} readOnly className={calcdCls} /></Field>
            <Field label="Invoice Date"><input type="date" value={formatDateForInput(form.invoiceDate)} onChange={e => set('invoiceDate', e.target.value)} className={inputCls} /></Field>
            <Field label="Payment Status">
              <select value={form.paymentStatus} onChange={e => set('paymentStatus', e.target.value)} className={`${inputCls} font-bold`}>
                {PAYMENT_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>

            <SectionTitle icon={FileText} title="Client & Project Association" />
            <Field label="Select Client *">
              <select value={form.clientID} onChange={e => handleClientSelect(e.target.value)}
                className={`${inputCls} ${errors.clientID ? 'border-rose-400' : ''}`}>
                <option value="">— Select Client —</option>
                {clients.map(c => <option key={c.clientID} value={c.clientID}>{c.clientName}</option>)}
              </select>
              {errors.clientID && <p className="text-[10px] text-rose-500">{errors.clientID}</p>}
            </Field>
            <Field label="Client Name (auto-filled)"><input type="text" value={form.clientName} readOnly placeholder="Auto-filled" className={calcdCls} /></Field>
            <Field label="Link Projects (Select Multiple)" span3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                {clientProjects.length === 0 ? (
                  <p className="text-[10px] text-muted italic col-span-2 py-2">No projects found for this client.</p>
                ) : (
                  clientProjects.map(p => {
                    let isSelected = false;
                    try {
                      const items = Array.isArray(form.items) ? form.items : JSON.parse(form.items || '[]');
                      isSelected = items.some(item => item.projID === p.projID);
                    } catch { isSelected = false; }

                    return (
                      <label key={p.projID} className={`flex items-center gap-3 p-2 rounded-lg border cursor-pointer transition-all ${isSelected ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-800' : 'hover:bg-white dark:hover:bg-slate-800 border-transparent'}`}>
                        <input type="checkbox" checked={isSelected} onChange={() => handleProjectToggle(p)} className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-primary truncate max-w-[120px]">{p.title}</span>
                          <span className="text-[9px] font-black text-indigo-500">₹{(parseFloat(p.budget) || 0).toLocaleString()}</span>
                        </div>
                      </label>
                    );
                  })
                )}
              </div>
            </Field>

            <SectionTitle icon={IndianRupee} title="Financial Summary" />
            <Field label="Taxable Value ₹">
              <input type="number" value={form.taxableValue} onChange={e => set('taxableValue', e.target.value)} className={inputCls} placeholder="0.00" min="0" />
            </Field>
            <Field label="Total Tax (GST) ₹">
              <input type="number" value={form.totalTax} onChange={e => set('totalTax', e.target.value)} className={inputCls} placeholder="0.00" min="0" />
            </Field>
            <Field label="Discount ₹">
              <input type="number" value={form.discount} onChange={e => set('discount', e.target.value)} className={inputCls} placeholder="0.00" min="0" />
            </Field>
          </div>

          <div className="mt-6 bg-indigo-600 rounded-2xl p-6 flex justify-between items-center text-white shadow-xl shadow-indigo-200 dark:shadow-none">
            <div>
              <p className="text-[10px] font-black uppercase opacity-70 tracking-widest">Grand Total</p>
              <p className="text-4xl font-black mt-1">₹{grandTotal.toLocaleString()}</p>
            </div>
            <div className="text-right space-y-1">
              <p className="text-[10px] opacity-70 uppercase tracking-wider">Taxable: ₹{(parseFloat(form.taxableValue) || 0).toLocaleString()}</p>
              <p className="text-[10px] opacity-70 uppercase tracking-wider">Tax: ₹{(parseFloat(form.totalTax) || 0).toLocaleString()}</p>
              <p className="text-[10px] opacity-70 uppercase tracking-wider">Discount: -₹{(parseFloat(form.discount) || 0).toLocaleString()}</p>
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={onClose}
              className="px-6 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-600 dark:text-slate-400 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="px-8 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-200 dark:shadow-none transition-all active:scale-95 disabled:opacity-70">
              {saving ? 'Saving...' : (invoice ? 'Update Invoice' : 'Save Invoice')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Invoice Details View Modal ──────────────────────────────────────────────
const InvoiceDetailsModal = ({ invoice, onClose }) => {
  if (!invoice) return null;

  let history = [];
  try { history = JSON.parse(invoice.paymentHistory || '[]'); if (!Array.isArray(history)) history = []; }
  catch { history = []; }

  const grandTotal = parseFloat(invoice.grandTotal) || 0;
  const received   = parseFloat(invoice.receivedAmount) || 0;
  const balance    = parseFloat(invoice.balanceAmount)  ?? (grandTotal - received);

  // Safely parse items
  let items = [];
  try {
    items = typeof invoice.items === 'string' ? JSON.parse(invoice.items) : (invoice.items || []);
    if (!Array.isArray(items)) items = [];
  } catch { items = []; }

  const DetailItem = ({ label, value, icon: Icon }) => (
    <div className="flex items-start gap-3 p-3 bg-white dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800/50 shadow-sm">
      <div className="p-2 bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 rounded-lg"><Icon size={16} /></div>
      <div>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{label}</p>
        <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{value || '—'}</p>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-slate-900/50 z-[80] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200 overflow-hidden border border-white/10">
        <div className="p-8 pb-6 flex justify-between items-start bg-white dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-xl shadow-indigo-500/20"><ReceiptText size={32} /></div>
            <div>
              <h3 className="text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tighter leading-none">{invoice.invoiceNumber}</h3>
              <p className="text-sm font-bold text-indigo-500 mt-1 uppercase tracking-widest">{invoice.invoiceDate}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"><X size={20} /></button>
        </div>

        <div className="overflow-y-auto p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <DetailItem icon={User} label="Client Name" value={invoice.clientName} />
            <DetailItem
              icon={FileText}
              label="Linked Project(s)"
              value={items.length > 0
                ? items.map(it => `${it.title} (${it.projID})`).join(', ')
                : (invoice.projectName || '—')}
            />
          </div>

          {/* Financial breakdown */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-4 bg-white dark:bg-slate-800 rounded-xl text-center shadow-sm border border-slate-100 dark:border-slate-700">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Grand Total</p>
              <p className="text-xl font-black text-slate-800 dark:text-white mt-1">₹{grandTotal.toLocaleString()}</p>
            </div>
            <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl text-center">
              <p className="text-[9px] font-black text-emerald-500 uppercase tracking-wider">Received</p>
              <p className="text-xl font-black text-emerald-700 dark:text-emerald-400 mt-1">₹{received.toLocaleString()}</p>
            </div>
            <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl text-center">
              <p className="text-[9px] font-black text-amber-500 uppercase tracking-wider">Balance Due</p>
              <p className="text-xl font-black text-amber-700 dark:text-amber-400 mt-1">₹{balance.toLocaleString()}</p>
            </div>
          </div>

          {/* Payment history */}
          {history.length > 0 && (
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mb-3"><History size={11} /> Payment History</p>
              <div className="space-y-2">
                {history.map((h, i) => (
                  <div key={i} className="flex justify-between items-center p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 text-sm shadow-sm">
                    <div>
                      <span className="font-bold text-slate-600 dark:text-slate-300">{h.date}</span>
                      {h.time && <span className="text-slate-400 ml-2 text-xs">{h.time}</span>}
                      {h.note && <span className="text-slate-400 ml-2 text-xs italic">· {h.note}</span>}
                    </div>
                    <span className="font-black text-emerald-600">+₹{parseFloat(h.amount).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-indigo-600 rounded-3xl p-8 flex justify-between items-center text-white shadow-2xl shadow-indigo-500/20">
            <div>
              <p className="text-xs font-black uppercase opacity-70 tracking-widest mb-1">Status</p>
              <p className="text-2xl font-black">{invoice.paymentStatus}</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-black uppercase opacity-70 tracking-widest mb-1">Balance</p>
              <p className="text-3xl font-black">₹{balance.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <div className="p-6 bg-white dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
          <button onClick={onClose} className="px-8 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-black uppercase tracking-widest shadow-xl transition-all active:scale-95">Close View</button>
        </div>
      </div>
    </div>
  );
};

// ─── Status Badge component ──────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const badge = STATUS_BADGE[status] || STATUS_BADGE['Invoice Created'];
  const icon  = STATUS_ICON[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-black border uppercase tracking-wider ${badge}`}>
      {icon} {status}
    </span>
  );
};

// ─── Main Component ──────────────────────────────────────────────────────────
const InvoiceMaster = () => {
  const { invoices, clients, projects, createInvoice, updateInvoice, updateInvoicePaymentStatus, deleteInvoice, addPayment, updatePaymentHistory, setActiveTab, setSelectedInvoiceNum } = useAppContext();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalState, setModalState] = useState({ open: false, view: false, payment: false, invoice: null });

  const openAdd     = () => setModalState({ open: true,  view: false, payment: false, invoice: null });
  const openEdit    = (inv) => setModalState({ open: true,  view: false, payment: false, invoice: inv });
  const openView    = (inv) => setModalState({ open: false, view: true,  payment: false, invoice: inv });
  const openPayment = (inv) => setModalState({ open: false, view: false, payment: true,  invoice: inv });
  const closeModal  = () => setModalState({ open: false, view: false, payment: false, invoice: null });

  const handleSave = async (form) => {
    if (form.invoiceNumber && invoices.some(inv => inv.invoiceNumber === form.invoiceNumber)) {
      await updateInvoice(form.invoiceNumber, form);
    } else {
      await createInvoice(form);
    }
  };

  const handleDelete = async (invNum) => {
    if (window.confirm(`Delete invoice ${invNum}?`)) await deleteInvoice(invNum);
  };

  const handlePay = async (invoiceNumber, amount, note) => {
    return await addPayment(invoiceNumber, amount, note);
  };

  const handleUpdateHistory = async (invoiceNumber, historyArray) => {
    return await updatePaymentHistory(invoiceNumber, historyArray);
  };

  const filtered = useMemo(() => {
    const list = Array.isArray(invoices) ? invoices : [];
    return list.filter(inv => {
      const matchesSearch = [inv.invoiceNumber, inv.clientName, inv.projectName]
        .some(v => v?.toLowerCase().includes(search.toLowerCase()));
      const matchesStatus = statusFilter === 'All' || inv.paymentStatus === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [invoices, search, statusFilter]);

  const { sortedData, requestSort, sortConfig } = useSort(filtered);

  const SortIndicator = ({ columnKey }) => {
    if (sortConfig.key !== columnKey) return null;
    return <span className="ml-1 text-indigo-500 font-black">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>;
  };

  // Summary stats
  const stats = useMemo(() => {
    const list = Array.isArray(invoices) ? invoices : [];
    return {
      total:    list.length,
      revenue:  list.reduce((s, inv) => s + (parseFloat(inv.grandTotal)    || 0), 0),
      received: list.reduce((s, inv) => s + (parseFloat(inv.receivedAmount)|| 0), 0),
      pending:  list.reduce((s, inv) => s + (parseFloat(inv.balanceAmount) ?? Math.max(0, (parseFloat(inv.grandTotal)||0) - (parseFloat(inv.receivedAmount)||0))), 0),
    };
  }, [invoices]);

  const headers = ['Invoice No.', 'Date', 'Client', 'Project', 'Grand Total', 'Received', 'Balance', 'Status', 'Actions'];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-primary flex items-center gap-2">
            <FileText className="text-indigo-600" /> Invoice Master
          </h1>
          <p className="text-xs font-bold text-muted uppercase tracking-widest mt-1">
            {stats.total} invoice{stats.total !== 1 ? 's' : ''} · ₹{stats.received.toLocaleString()} received · ₹{stats.pending.toLocaleString()} pending
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input type="text" placeholder="Search invoices..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none w-full md:w-64 transition-all dark:text-slate-200" />
          </div>
          <button onClick={openAdd}
            className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-black shadow-lg shadow-indigo-200 dark:shadow-none transition-all active:scale-95 whitespace-nowrap">
            <PlusCircle size={16} /> New Invoice
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Invoiced', value: `₹${stats.revenue.toLocaleString()}`, icon: FileText, color: 'text-indigo-600', bg: 'bg-indigo-50 dark:bg-indigo-500/20' },
          { label: 'Total Received', value: `₹${stats.received.toLocaleString()}`, icon: CheckCheck, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
          { label: 'Total Pending', value: `₹${stats.pending.toLocaleString()}`, icon: TrendingDown, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-900/20' },
          { label: 'Invoices', value: stats.total, icon: ReceiptText, color: 'text-slate-600', bg: 'bg-white dark:bg-slate-800 shadow-sm' },
        ].map((card) => (
          <div key={card.label} className={`${card.bg} rounded-2xl p-4 flex items-center gap-3 border border-indigo-100/20 dark:border-slate-700/30 shadow-sm`}>
            <div className={`p-2.5 bg-white dark:bg-slate-800 rounded-xl shadow-sm ${card.color}`}><card.icon size={18} /></div>
            <div>
              <p className="text-[9px] font-black text-muted uppercase tracking-widest">{card.label}</p>
              <p className={`text-lg font-black ${card.color}`}>{card.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 flex-wrap">
        {['All', ...PAYMENT_STATUSES].map(s => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`px-4 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider border transition-all ${statusFilter === s
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
              : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 hover:border-indigo-300'}`}>
            {s}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white dark:bg-slate-800/50 border-b border-[#E5E7EB] dark:border-slate-800">
                <th onClick={() => requestSort('invoiceNumber')} className="px-4 py-4 text-[10px] font-black text-muted uppercase tracking-widest cursor-pointer hover:text-indigo-600 transition-colors">
                  Invoice No <SortIndicator columnKey="invoiceNumber" />
                </th>
                <th onClick={() => requestSort('invoiceDate')} className="px-4 py-4 text-[10px] font-black text-muted uppercase tracking-widest cursor-pointer hover:text-indigo-600 transition-colors">
                  Date <SortIndicator columnKey="invoiceDate" />
                </th>
                <th onClick={() => requestSort('clientName')} className="px-4 py-4 text-[10px] font-black text-muted uppercase tracking-widest cursor-pointer hover:text-indigo-600 transition-colors">
                  Client <SortIndicator columnKey="clientName" />
                </th>
                <th onClick={() => requestSort('projectName')} className="px-4 py-4 text-[10px] font-black text-muted uppercase tracking-widest cursor-pointer hover:text-indigo-600 transition-colors">
                  Project <SortIndicator columnKey="projectName" />
                </th>
                <th onClick={() => requestSort('grandTotal')} className="px-4 py-4 text-[10px] font-black text-muted uppercase tracking-widest cursor-pointer hover:text-indigo-600 transition-colors">
                  Total <SortIndicator columnKey="grandTotal" />
                </th>
                <th onClick={() => requestSort('receivedAmount')} className="px-4 py-4 text-[10px] font-black text-muted uppercase tracking-widest cursor-pointer hover:text-indigo-600 transition-colors">
                  Received <SortIndicator columnKey="receivedAmount" />
                </th>
                <th onClick={() => requestSort('balanceAmount')} className="px-4 py-4 text-[10px] font-black text-muted uppercase tracking-widest cursor-pointer hover:text-indigo-600 transition-colors">
                  Balance <SortIndicator columnKey="balanceAmount" />
                </th>
                <th onClick={() => requestSort('paymentStatus')} className="px-4 py-4 text-[10px] font-black text-muted uppercase tracking-widest cursor-pointer hover:text-indigo-600 transition-colors">
                  Status <SortIndicator columnKey="paymentStatus" />
                </th>
                <th className="px-4 py-4 text-[10px] font-black text-muted uppercase tracking-widest text-right whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {sortedData.map(inv => {
                const grandTotal = parseFloat(inv.grandTotal) || 0;
                const received   = parseFloat(inv.receivedAmount) || 0;
                const balance    = parseFloat(inv.balanceAmount) ??  Math.max(0, grandTotal - received);
                const isFullyPaid = inv.paymentStatus === 'Fully Paid';
                // Safely parse items for table display
                let rowItems = [];
                try {
                  rowItems = typeof inv.items === 'string' ? JSON.parse(inv.items) : (inv.items || []);
                  if (!Array.isArray(rowItems)) rowItems = [];
                } catch { rowItems = []; }

                return (
                  <tr key={inv.invoiceNumber} className="hover:bg-[#F3F4F6] dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-4">
                      <p className="text-sm font-black font-mono text-indigo-600 dark:text-indigo-400 whitespace-nowrap">{inv.invoiceNumber}</p>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-500 whitespace-nowrap">{inv.invoiceDate}</td>
                    <td className="px-4 py-4">
                      <p className="text-sm font-bold text-primary max-w-[120px] truncate">{inv.clientName || '—'}</p>
                    </td>
                    <td className="px-4 py-4">
                      {(() => {
                        let names = inv.projectName || '—';
                        if (Array.isArray(rowItems) && rowItems.length > 0) {
                          names = rowItems.map(it => it.title).join(', ');
                        }
                        return (
                          <p className="text-xs font-black text-slate-500 max-w-[140px] truncate leading-tight uppercase tracking-tighter" title={names}>
                            {rowItems.length > 1 ? `${rowItems.length} Projects` : names}
                          </p>
                        );
                      })()}
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm font-black text-primary whitespace-nowrap">₹{grandTotal.toLocaleString()}</span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm font-black text-emerald-600 whitespace-nowrap">₹{received.toLocaleString()}</span>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`text-sm font-black whitespace-nowrap ${balance > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                        ₹{balance.toLocaleString()}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={inv.paymentStatus} />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-end gap-1">
                        {/* Add Payment */}
                        {!isFullyPaid && (
                          <button onClick={() => openPayment(inv)}
                            className="p-1.5 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-emerald-600 rounded-lg transition-colors" title="Add Payment">
                            <Wallet size={15} />
                          </button>
                        )}
                        <button onClick={() => openView(inv)}
                          className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-indigo-600 rounded-lg transition-colors" title="View Details">
                          <Eye size={15} />
                        </button>
                        <button onClick={() => { setSelectedInvoiceNum(inv.invoiceNumber); setActiveTab('saved-bills'); }}
                          className="p-1.5 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 text-indigo-600 rounded-lg transition-colors" title="Print/View">
                          <Printer size={15} />
                        </button>
                        <button onClick={() => openEdit(inv)}
                          className="p-1.5 hover:bg-white dark:hover:bg-slate-800/30 text-slate-400 hover:text-indigo-900 rounded-lg transition-colors hover:shadow-sm" title="Edit">
                          <Edit2 size={15} />
                        </button>
                        <button onClick={() => handleDelete(inv.invoiceNumber)}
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
                  <td colSpan={headers.length} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-20 h-20 bg-indigo-50 dark:bg-indigo-950/20 rounded-full flex items-center justify-center border border-indigo-100 dark:border-indigo-800/30 shadow-inner">
                        <FileText size={40} className="text-indigo-600 dark:text-indigo-400 opacity-60" />
                      </div>
                      <p className="text-muted font-bold uppercase text-[11px] tracking-widest text-center">
                        {search ? 'No invoices match your search.' : 'No invoices yet. Click "New Invoice" to get started.'}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      {modalState.open && (
        <InvoiceModal invoice={modalState.invoice} clients={clients} projects={projects} onClose={closeModal} onSave={handleSave} />
      )}
      {modalState.view && (
        <InvoiceDetailsModal invoice={modalState.invoice} onClose={closeModal} />
      )}
      {modalState.payment && modalState.invoice && (
        <AddPaymentModal invoice={modalState.invoice} onClose={closeModal} onPay={handlePay} onUpdateHistory={handleUpdateHistory} />
      )}
    </div>
  );
};

export default InvoiceMaster;
