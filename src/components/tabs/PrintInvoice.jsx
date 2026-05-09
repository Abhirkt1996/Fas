import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  FileText, Search, Download, Plus, Save, Eye, ChevronRight
} from 'lucide-react';
import html2pdf from 'html2pdf.js';
import { useAppContext } from '../../context/AppContext';
import { generateInvoiceNumber } from '../../services/invoiceService';
import { storage } from '../../utils/storage';

// ─── IMPORT INVOICE FORMAT ──────────────────────────────────────────────────
// To change the invoice design in the future, simply swap this component.
import ModernInvoiceFormat from '../templates/ModernInvoiceFormat';

const MODE_CREATE = 'create';
const MODE_VIEW = 'view';

// ─── NEW INVOICE PANEL ──────────────────────────────────────────────────────
const NewInvoicePanel = ({ clients, projects, invoices, onSaved }) => {
  const { createInvoice, business } = useAppContext();
  const printRef = useRef(null);

  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [clientID, setClientID] = useState('');
  const [selectedProjects, setSelectedProjects] = useState([]);
  const [taxableValue, setTaxableValue] = useState(0);
  const [totalTax, setTotalTax] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [paymentStatus, setPaymentStatus] = useState('Invoice Created');
  const [saving, setSaving] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [invoiceNumber] = useState(() => generateInvoiceNumber());

  const selectedClient = useMemo(() => clients.find(c => c.clientID === clientID) || null, [clients, clientID]);

  const availableProjects = useMemo(() => {
    const invoicedIDs = new Set();
    const invoiceList = Array.isArray(invoices) ? invoices : [];

    invoiceList.forEach(inv => {
      if (!inv) return;
      if (inv.projectID) invoicedIDs.add(inv.projectID);
      if (Array.isArray(inv.items)) {
        inv.items.forEach(item => {
          if (item && item.projID) invoicedIDs.add(item.projID);
        });
      }
      if (Array.isArray(inv.projectIDs)) {
        inv.projectIDs.forEach(id => invoicedIDs.add(id));
      }
    });

    const projectList = Array.isArray(projects) ? projects : [];
    const clientSelected = clientID;

    return projectList.filter(p =>
      p.status === 'Completed' &&
      (!clientSelected || p.clientID === clientSelected) &&
      !invoicedIDs.has(p.projID) &&
      !selectedProjects.some(sp => sp.projID === p.projID)
    );
  }, [projects, clientID, invoices, selectedProjects]);

  const grandTotal = useMemo(() => {
    return (parseFloat(taxableValue) || 0) + (parseFloat(totalTax) || 0) - (parseFloat(discount) || 0);
  }, [taxableValue, totalTax, discount]);

  const handleAddProject = (projID) => {
    const proj = availableProjects.find(p => p.projID === projID);
    if (!proj) return;
    const next = [...selectedProjects, { ...proj, taxRate: 0 }];
    setSelectedProjects(next);
    recalc(next);
  };

  const handleRemoveProject = (projID) => {
    const next = selectedProjects.filter(p => p.projID !== projID);
    setSelectedProjects(next);
    recalc(next);
  };

  const handleUpdateProjectTax = (projID, rate) => {
    const next = selectedProjects.map(p => p.projID === projID ? { ...p, taxRate: parseFloat(rate) || 0 } : p);
    setSelectedProjects(next);
    recalc(next);
  };

  const recalc = (list) => {
    const taxable = list.reduce((sum, p) => sum + (parseFloat(p.budget) || 0), 0);
    const tax = list.reduce((sum, p) => sum + ((parseFloat(p.budget) || 0) * (parseFloat(p.taxRate) || 0) / 100), 0);
    setTaxableValue(taxable);
    setTotalTax(tax);
  };

  const handleSave = async () => {
    if (!clientID) { alert('Please select a client.'); return; }
    setSaving(true);
    const payload = {
      invoiceNumber, invoiceDate, clientID,
      clientName: selectedClient?.clientName || '',
      items: selectedProjects.map(p => ({
        projID: p.projID,
        title: p.title,
        budget: p.budget,
        taxRate: p.taxRate || 0
      })),
      projectName: selectedProjects.map(p => p.title).join(', '),
      projectsDescription: selectedProjects.map(p => `• ${p.title}`).join('\n'),
      taxableValue: parseFloat(taxableValue) || 0,
      totalTax: parseFloat(totalTax) || 0,
      discount: parseFloat(discount) || 0,
      grandTotal, paymentStatus,
      createdAt: new Date().toISOString().split('T')[0],
    };
    const result = await createInvoice(payload);
    setSaving(false);
    if (result?.success === false) { alert(result.message || 'Failed to save.'); }
    else { setSavedMsg(`✓ Saved!`); onSaved && onSaved(payload); }
  };

  const downloadPDF = async () => {
    if (!printRef.current) return;
    setIsPrinting(true);
    await new Promise(r => setTimeout(r, 2000));
    const opt = {
      margin: 0,
      filename: `${invoiceNumber}.pdf`,
      image: { type: 'jpeg', quality: 1.0 },
      html2canvas: { scale: 2, useCORS: true, allowTaint: false, logging: false, letterRendering: true },
      jsPDF: { unit: 'px', format: [800, 1122], orientation: 'portrait' }
    };
    try {
      await html2pdf().set(opt).from(printRef.current).save();
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <div className="h-full flex flex-col items-center overflow-y-auto px-4 py-8 bg-slate-100 dark:bg-black scrollbar-hide">
      <div className="sticky top-0 z-50 mb-8 w-full max-w-[210mm] flex flex-wrap items-center justify-between gap-4 p-4 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl">
        <div className="flex items-center gap-4">
          <select value={paymentStatus} onChange={e => setPaymentStatus(e.target.value)}
            className="bg-transparent text-sm font-black outline-none border-b-2 border-indigo-200 focus:border-indigo-600 px-1">
            <option value="Invoice Created">Invoice Created</option>
            <option value="Half Paid">Half Paid</option>
            <option value="Fully Paid">Fully Paid</option>
          </select>
        </div>
        <div className="flex items-center gap-3">
          {savedMsg && <span className="text-xs font-black text-emerald-600">{savedMsg}</span>}
          <button onClick={downloadPDF} className="flex items-center gap-2 px-5 py-2.5 bg-slate-800 text-white rounded-xl text-sm font-bold shadow-lg"><Download size={18} /> Export PDF</button>
          <button onClick={handleSave} disabled={saving || !!savedMsg} className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold shadow-lg disabled:opacity-50"><Save size={18} /> {saving ? 'Saving...' : 'Save Invoice'}</button>
        </div>
      </div>

      <div ref={printRef} className={isPrinting ? '' : 'shadow-2xl ring-1 ring-slate-200'}>
        <ModernInvoiceFormat
          isPrinting={isPrinting}
          isEditMode={true}
          business={business}
          invoiceNumber={invoiceNumber}
          invoiceDate={invoiceDate}
          selectedClient={selectedClient}
          selectedProjects={selectedProjects}
          taxableValue={taxableValue}
          totalTax={totalTax}
          discount={discount}
          grandTotal={grandTotal}
          paymentStatus={paymentStatus}
          availableProjects={availableProjects}
          onDateChange={setInvoiceDate}
          onClientChange={id => setClientID(id)}
          onAddProject={handleAddProject}
          onRemoveProject={handleRemoveProject}
          onUpdateProjectTax={handleUpdateProjectTax}
          onValueChange={(f, v) => {
            if (f === 'taxableValue') setTaxableValue(v);
            if (f === 'totalTax') setTotalTax(v);
            if (f === 'discount') setDiscount(v);
          }}
          clients={clients}
        />
      </div>
    </div>
  );
};

// ─── VIEW EXISTING INVOICES PANEL ─────────────────────────────────────────────
const ViewInvoicesPanel = ({ invoices, initialInvoiceNum }) => {
  const { business, clients } = useAppContext();
  const [search, setSearch] = useState('');
  const [selectedInvoice, setSelected] = useState(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const printRef = useRef(null);

  useEffect(() => {
    if (initialInvoiceNum && Array.isArray(invoices)) {
      const found = invoices.find(inv => inv && inv.invoiceNumber === initialInvoiceNum);
      if (found) setSelected(found);
    }
  }, [initialInvoiceNum, invoices]);

  const selectedClient = useMemo(() => {
    const clientList = Array.isArray(clients) ? clients : [];
    return clientList.find(c => c.clientID === selectedInvoice?.clientID) || {};
  }, [clients, selectedInvoice]);

  const filtered = useMemo(() => {
    const invoiceList = Array.isArray(invoices) ? invoices : [];
    return invoiceList.filter(inv => {
      if (!inv || !inv.invoiceNumber) return false;
      const term = search.toLowerCase();
      return inv.invoiceNumber.toLowerCase().includes(term) ||
        (inv.clientName && inv.clientName.toLowerCase().includes(term));
    });
  }, [invoices, search]);

  const downloadPDF = async () => {
    if (!printRef.current || !selectedInvoice) return;
    setIsPrinting(true);
    await new Promise(r => setTimeout(r, 2000));
    const opt = {
      margin: 0,
      filename: `${selectedInvoice.invoiceNumber || 'invoice'}.pdf`,
      image: { type: 'jpeg', quality: 1.0 },
      html2canvas: { scale: 2, useCORS: true, allowTaint: false, logging: false, letterRendering: true },
      jsPDF: { unit: 'px', format: [800, 1122], orientation: 'portrait' }
    };
    try {
      await html2pdf().set(opt).from(printRef.current).save();
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <div className="flex flex-col md:flex-row gap-6 h-full min-h-0">
      <div className="w-full md:w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col gap-3 overflow-hidden">
        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><FileText size={12} className="text-indigo-600" /> Saved Invoices</h3>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={13} />
          <input type="text" placeholder="Search saved bills..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs outline-none border-none focus:ring-1 focus:ring-indigo-500 font-bold" />
        </div>
        <div className="flex-1 overflow-y-auto space-y-2 scrollbar-hide">
          {filtered.map((inv, idx) => (
            <button key={inv.invoiceNumber || idx} onClick={() => setSelected(inv)} className={`w-full p-4 rounded-xl border text-left transition-all ${selectedInvoice?.invoiceNumber === inv.invoiceNumber ? 'bg-indigo-600 border-indigo-600 text-white shadow-xl' : 'bg-white dark:bg-slate-800 border-slate-100 hover:border-indigo-300'}`}>
              <div className="flex justify-between mb-1"><p className={`text-[10px] font-black uppercase tracking-tighter ${selectedInvoice?.invoiceNumber === inv.invoiceNumber ? 'text-indigo-200' : 'text-slate-400'}`}>{inv.invoiceDate || '--'}</p><ChevronRight size={13} className="opacity-50" /></div>
              <p className="text-sm font-black truncate leading-tight mb-1">{inv.invoiceNumber || 'NO NUMBER'}</p>
              <p className={`text-[10px] font-bold uppercase tracking-widest truncate ${selectedInvoice?.invoiceNumber === inv.invoiceNumber ? 'text-indigo-100' : 'text-slate-500'}`}>{inv.clientName || 'UNKNOWN CLIENT'}</p>
              <div className="mt-2 text-[9px] font-black flex justify-between"><span className={`${selectedInvoice?.invoiceNumber === inv.invoiceNumber ? 'text-indigo-200' : 'text-indigo-600'}`}>₹{(parseFloat(inv.grandTotal) || 0).toLocaleString()}</span><span className={`px-1 rounded ${selectedInvoice?.invoiceNumber === inv.invoiceNumber ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>{inv.paymentStatus || 'Created'}</span></div>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col gap-4 min-h-0 bg-slate-100 dark:bg-black rounded-3xl p-4 md:p-8 overflow-y-auto scrollbar-hide shadow-inner border border-slate-200 dark:border-slate-800">
        {selectedInvoice ? (
          <div className="flex flex-col items-center">
            <div className="w-full max-w-[210mm] flex items-center justify-between bg-white/90 dark:bg-slate-900/90 backdrop-blur p-4 rounded-2xl mb-8 border border-white dark:border-slate-800 shadow-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg"><Eye size={20} /></div>
                <div><h2 className="text-base font-black text-slate-800 dark:text-white uppercase tracking-tighter leading-none">{selectedInvoice.invoiceNumber || 'PREVIEW'}</h2><p className="text-[10px] font-bold text-slate-400 uppercase mt-1">{selectedInvoice.clientName || 'Select Client'}</p></div>
              </div>
              <button onClick={downloadPDF} className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-black transition-all shadow-lg shadow-indigo-100"><Download size={18} /> EXPORT PDF</button>
            </div>

            <div ref={printRef} className={isPrinting ? '' : 'shadow-2xl ring-1 ring-slate-100'}>
              <ModernInvoiceFormat
                isPrinting={isPrinting}
                isEditMode={false}
                business={business}
                invoiceNumber={selectedInvoice.invoiceNumber || ''}
                invoiceDate={selectedInvoice.invoiceDate || ''}
                selectedClient={selectedClient}
                taxableValue={selectedInvoice.taxableValue || 0}
                totalTax={selectedInvoice.totalTax || 0}
                discount={selectedInvoice.discount || 0}
                grandTotal={selectedInvoice.grandTotal || 0}
                paymentStatus={selectedInvoice.paymentStatus || ''}
                selectedInvoiceItems={(() => {
                  try {
                    const items = typeof selectedInvoice.items === 'string' ? JSON.parse(selectedInvoice.items) : (selectedInvoice.items || []);
                    return Array.isArray(items) ? items : [];
                  } catch { return []; }
                })()}
              />
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center p-12"><div className="w-24 h-24 bg-white dark:bg-slate-900/50 rounded-full flex items-center justify-center mb-6 shadow-xl shadow-slate-200/50"><Eye size={48} className="text-slate-100 dark:text-slate-800" /></div><h3 className="text-xl font-black text-slate-800 dark:text-white uppercase tracking-tighter">No Invoice Selected</h3><p className="text-slate-400 text-xs mt-2 uppercase tracking-widest font-bold leading-relaxed">Choose a bill from the left menu to preview.</p></div>
        )}
      </div>
    </div>
  );
};

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
const PrintInvoice = () => {
  const { clients, projects, invoices, refreshInvoices, selectedInvoiceNum, setSelectedInvoiceNum } = useAppContext();
  const [mode, setMode] = useState(MODE_CREATE);

  useEffect(() => {
    if (selectedInvoiceNum) {
      setMode(MODE_VIEW);
    }
  }, [selectedInvoiceNum]);

  const handleSaved = (payload) => {
    refreshInvoices();
    if (payload?.invoiceNumber) setSelectedInvoiceNum(payload.invoiceNumber);
    setTimeout(() => setMode(MODE_VIEW), 1000);
  };

  return (
    <div className="flex flex-col h-full gap-4 animate-in fade-in duration-700">
      <div className="flex items-center gap-1 p-1 bg-white/50 dark:bg-slate-950/50 backdrop-blur-md rounded-2xl w-fit border border-white dark:border-slate-900 shadow-sm ml-auto mr-auto lg:ml-0 lg:mr-0">
        <button onClick={() => { setMode(MODE_CREATE); setSelectedInvoiceNum(null); }} className={`flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-500 ${mode === MODE_CREATE ? 'bg-slate-900 text-white shadow-xl translate-y-[-1px]' : 'text-slate-400 hover:text-slate-600'}`}><Plus size={14} /> Create NEW</button>
        <button onClick={() => setMode(MODE_VIEW)} className={`flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-500 ${mode === MODE_VIEW ? 'bg-slate-900 text-white shadow-xl translate-y-[-1px]' : 'text-slate-400 hover:text-slate-600'}`}><Eye size={14} /> Saved Bills ({invoices?.length || 0})</button>
      </div>
      <div className="flex-1 min-h-0 bg-white/30 dark:bg-black/20 rounded-[2rem] p-4 lg:p-6 shadow-2xl border border-white dark:border-slate-900/50 overflow-hidden">
        {mode === MODE_CREATE
          ? <NewInvoicePanel clients={clients} projects={projects} invoices={invoices} onSaved={handleSaved} />
          : <ViewInvoicesPanel invoices={invoices} initialInvoiceNum={selectedInvoiceNum} />
        }
      </div>
    </div>
  );
};

export default PrintInvoice;
