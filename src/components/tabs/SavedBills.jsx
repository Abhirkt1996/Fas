import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  FileText, Search, Download, Eye, ChevronRight
} from 'lucide-react';
import html2pdf from 'html2pdf.js';
import { useAppContext } from '../../context/AppContext';

import ModernInvoiceFormatView from '../templates/ModernInvoiceFormatView';

const SavedBills = () => {
  const { business, clients, invoices, selectedInvoiceNum } = useAppContext();
  const [search, setSearch] = useState('');
  const [selectedInvoice, setSelected] = useState(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const printRef = useRef(null);

  useEffect(() => {
    if (selectedInvoiceNum && Array.isArray(invoices)) {
      const found = invoices.find(inv => inv && inv.invoiceNumber === selectedInvoiceNum);
      if (found) setSelected(found);
    }
  }, [selectedInvoiceNum, invoices]);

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
    <div className="flex flex-col h-full gap-4 animate-in fade-in duration-700">
      <div className="flex items-center gap-1 p-1 bg-white/50 dark:bg-slate-950/50 backdrop-blur-md rounded-2xl w-fit border border-[#E5E7EB] dark:border-slate-900 shadow-sm ml-auto mr-auto lg:ml-0 lg:mr-0">
        <div className="flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest text-primary bg-white dark:bg-slate-800 shadow-sm"><Eye size={14} /> Saved Bills</div>
      </div>

      <div className="flex-1 min-h-0 bg-white/30 dark:bg-black/20 rounded-[2rem] p-4 lg:p-6 shadow-2xl border border-white dark:border-slate-900/50 overflow-hidden">
        <div className="flex flex-col md:flex-row gap-6 h-full min-h-0">
          <div className="w-full md:w-72 bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col gap-3 overflow-hidden">
            <h3 className="text-[10px] font-black text-muted uppercase tracking-widest flex items-center gap-2"><FileText size={12} className="text-indigo-600" /> Archieved Bills</h3>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]" size={13} />
              <input type="text" placeholder="Search saved bills..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-8 pr-3 py-2 bg-white dark:bg-slate-800 rounded-xl text-xs outline-none border border-[#E5E7EB] focus:ring-1 focus:ring-indigo-500 font-bold text-primary shadow-inner" />
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 scrollbar-hide">
              {filtered.map((inv, idx) => (
                <button key={inv.invoiceNumber || idx} onClick={() => setSelected(inv)} className={`w-full p-4 rounded-xl border text-left transition-all ${selectedInvoice?.invoiceNumber === inv.invoiceNumber ? 'bg-indigo-600 border-indigo-600 text-white shadow-xl' : 'bg-white dark:bg-slate-800 border-[#E5E7EB] hover:border-indigo-300'}`}>
                  <div className="flex justify-between mb-1"><p className={`text-[10px] font-black uppercase tracking-tighter ${selectedInvoice?.invoiceNumber === inv.invoiceNumber ? 'text-indigo-200' : 'text-muted'}`}>{inv.invoiceDate || '--'}</p><ChevronRight size={13} className="opacity-50" /></div>
                  <p className="text-sm font-black truncate leading-tight mb-1">{inv.invoiceNumber || 'NO NUMBER'}</p>
                  <p className={`text-[10px] font-bold uppercase tracking-widest truncate ${selectedInvoice?.invoiceNumber === inv.invoiceNumber ? 'text-indigo-100' : 'text-secondary'}`}>{inv.clientName || 'UNKNOWN CLIENT'}</p>
                  <div className="mt-2 text-[9px] font-black flex justify-between"><span className={`${selectedInvoice?.invoiceNumber === inv.invoiceNumber ? 'text-indigo-200' : 'text-indigo-600'}`}>₹{(parseFloat(inv.grandTotal) || 0).toLocaleString()}</span><span className={`px-1 rounded ${selectedInvoice?.invoiceNumber === inv.invoiceNumber ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>{inv.paymentStatus || 'Created'}</span></div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 flex flex-col gap-4 min-h-0 bg-white dark:bg-[#0f0f12] rounded-3xl p-4 md:p-8 overflow-y-auto scrollbar-hide shadow-inner border border-[#E5E7EB] dark:border-slate-800">
            {selectedInvoice ? (
              <div className="flex flex-col items-center">
                <div className="w-full max-w-[210mm] flex items-center justify-between bg-white/90 dark:bg-slate-900/90 backdrop-blur p-4 rounded-2xl mb-8 border border-white dark:border-slate-800 shadow-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg"><Eye size={20} /></div>
                    <div><h2 className="text-base font-black text-primary uppercase tracking-tighter leading-none">{selectedInvoice.invoiceNumber || 'PREVIEW'}</h2><p className="text-[10px] font-bold text-muted uppercase mt-1">{selectedInvoice.clientName || 'Select Client'}</p></div>
                  </div>
                  <button onClick={downloadPDF} className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-black transition-all shadow-lg shadow-indigo-100"><Download size={18} /> EXPORT PDF</button>
                </div>

                <div ref={printRef} className={isPrinting ? '' : 'shadow-2xl ring-1 ring-slate-100'}>
                  <ModernInvoiceFormatView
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
                    selectedInvoiceItems={selectedInvoice.items || []}
                    projectName={selectedInvoice.projectName || ''}
                  />
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-12"><div className="w-24 h-24 bg-white dark:bg-slate-900/50 rounded-full flex items-center justify-center mb-6 shadow-xl shadow-slate-200/50"><Eye size={48} className="text-indigo-100 dark:text-indigo-900/40" /></div><h3 className="text-xl font-black text-primary uppercase tracking-tighter">No Invoice Selected</h3><p className="text-muted text-xs mt-2 uppercase tracking-widest font-bold leading-relaxed">Choose a bill from the left menu to preview.</p></div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SavedBills;
