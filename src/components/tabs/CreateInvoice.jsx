import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  FileText, Search, Download, Plus, Save, Eye, ChevronRight
} from 'lucide-react';
import html2pdf from 'html2pdf.js';
import { useAppContext } from '../../context/AppContext';
import { generateInvoiceNumber } from '../../services/invoiceService';
import { storage } from '../../utils/storage';

import ModernInvoiceFormat from '../templates/ModernInvoiceFormat';

const CreateInvoice = () => {
  const { clients, projects, invoices, createInvoice, business, setActiveTab } = useAppContext();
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
    const invoicedTitles = new Set(); // For older invoices that only saved a string.
    const invoiceList = Array.isArray(invoices) ? invoices : [];

    invoiceList.forEach(inv => {
      if (!inv) return;
      
      if (inv.projectID) invoicedIDs.add(String(inv.projectID));
      if (inv.projID) invoicedIDs.add(String(inv.projID));

      // Extract titles if available
      if (typeof inv.projectName === 'string') {
        inv.projectName.split(',').map(s => s.trim()).forEach(t => t && invoicedTitles.add(t.toLowerCase()));
      }
      if (typeof inv.project_name === 'string') {
        inv.project_name.split(',').map(s => s.trim()).forEach(t => t && invoicedTitles.add(t.toLowerCase()));
      }
      
      let itemsList = [];
      if (Array.isArray(inv.items)) itemsList = inv.items;
      else if (typeof inv.items === 'string' && inv.items.startsWith('[')) {
        try { itemsList = JSON.parse(inv.items); } catch (e) { }
      }
      itemsList.forEach(item => {
        if (item && item.projID) invoicedIDs.add(String(item.projID));
        if (item && item.projectID) invoicedIDs.add(String(item.projectID));
        if (item && item.title) invoicedTitles.add(String(item.title).trim().toLowerCase());
      });
      
      let pIDsList = [];
      if (Array.isArray(inv.projectIDs)) pIDsList = inv.projectIDs;
      else if (typeof inv.projectIDs === 'string' && inv.projectIDs.startsWith('[')) {
        try { pIDsList = JSON.parse(inv.projectIDs); } catch (e) { }
      }
      pIDsList.forEach(id => {
        if (id) invoicedIDs.add(String(id));
      });
    });

    const projectList = Array.isArray(projects) ? projects : [];
    const clientSelected = clientID;

    return projectList.filter(p => {
      if (!p || !p.projID) return false;
      
      const isCorrectClient = !clientSelected || String(p.clientID) === String(clientSelected);
      
      // Match by ID
      const isAlreadyInvoicedByID = invoicedIDs.has(String(p.projID));
      // Match by exact title string (for legacy records missing IDs)
      const isAlreadyInvoicedByTitle = invoicedTitles.has(String(p.title || p.projectName).trim().toLowerCase());
      
      const isAlreadySelected = selectedProjects.some(sp => String(sp.projID) === String(p.projID));

      const isCompleted = p.status === 'Completed';

      return isCorrectClient && isCompleted && !(isAlreadyInvoicedByID || isAlreadyInvoicedByTitle) && !isAlreadySelected;
    });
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
      projectName: selectedProjects.map(p => {
        const itemBudget = parseFloat(p.budget) || 0;
        const itemTaxRate = parseFloat(p.taxRate) || 0;
        const itemTotal = itemBudget + (itemBudget * itemTaxRate / 100);
        return `${p.title} (₹${itemTotal.toLocaleString()})`;
      }).join(' | '),
      projectsDescription: selectedProjects.map(p => {
        const itemBudget = parseFloat(p.budget) || 0;
        const itemTaxRate = parseFloat(p.taxRate) || 0;
        const itemTotal = itemBudget + (itemBudget * itemTaxRate / 100);
        return `• ${p.title} = ₹${itemTotal.toLocaleString()}`;
      }).join('\n'),
      taxableValue: parseFloat(taxableValue) || 0,
      totalTax: parseFloat(totalTax) || 0,
      discount: parseFloat(discount) || 0,
      grandTotal, paymentStatus,
      createdAt: new Date().toISOString().split('T')[0],
    };
    const result = await createInvoice(payload);
    setSaving(false);
    if (result?.success === false) { alert(result.message || 'Failed to save.'); }
    else { 
      setSavedMsg(`✓ Saved!`); 
      setTimeout(() => setActiveTab('saved-bills'), 1000);
    }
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
    <div className="flex flex-col h-full gap-4 animate-in fade-in duration-700">
      <div className="flex items-center gap-1 p-1 bg-white/50 dark:bg-slate-950/50 backdrop-blur-md rounded-2xl w-fit border border-[#E5E7EB] dark:border-slate-900 shadow-sm">
        <div className="flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest text-primary bg-white dark:bg-slate-800 shadow-sm"><Plus size={14} /> Create Invoice</div>
      </div>
      
      <div className="flex-1 min-h-0 bg-white dark:bg-black/20 rounded-[2rem] p-4 lg:p-6 shadow-2xl border border-[#E5E7EB] dark:border-slate-900/50 overflow-hidden">
        <div className="h-full flex flex-col items-center overflow-y-auto px-4 py-8 bg-white dark:bg-[#0f0f12] scrollbar-hide">
          <div className="sticky top-0 z-50 mb-8 w-full max-w-[210mm] flex flex-wrap items-center justify-between gap-4 p-4 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-2xl border border-[#E5E7EB] dark:border-slate-800 shadow-xl">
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
      </div>
    </div>
  );
};

export default CreateInvoice;
