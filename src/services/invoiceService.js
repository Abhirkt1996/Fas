/**
 * Invoice Service Layer
 * All invoice data operations go through here.
 * Cloud sync is handled centrally by AppContext.
 */

import { storage } from '../utils/storage';

const _getAll = () => {
  try {
    const data = storage.get('INVOICES');
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

const derivePaymentStatus = (receivedAmount, grandTotal) => {
  const received = parseFloat(receivedAmount) || 0;
  const total = parseFloat(grandTotal) || 0;
  if (received <= 0) return 'Invoice Created';
  if (received >= total) return 'Fully Paid';
  return 'Half Paid';
};

export const generateInvoiceNumber = () => {
  const invoices = _getAll();
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yy = String(now.getFullYear()).slice(-2);

  const prefix = `#INV-${mm}-${yy}-`;
  const existing = invoices
    .filter(inv => inv.invoiceNumber?.startsWith(prefix))
    .map(inv => parseInt(inv.invoiceNumber.replace(prefix, ''), 10))
    .filter(n => !isNaN(n));

  const nextSeq = existing.length > 0 ? Math.max(...existing) + 1 : 1;
  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
};

export const invoiceService = {
  getAll: _getAll,

  getById: (id) => _getAll().find(inv => inv.invoiceNumber === id) || null,

  create: async (data) => {
    const invoices = _getAll();
    const invNum = data.invoiceNumber || generateInvoiceNumber();
    
    // De-duplication
    if (invoices.some(inv => inv.invoiceNumber === invNum)) {
      return invoiceService.update(invNum, data);
    }

    const grandTotal = parseFloat(data.grandTotal) || 0;

    const newInvoice = {
      ...data,
      items: Array.isArray(data.items) ? JSON.stringify(data.items) : data.items,
      projectIDs: Array.isArray(data.items) ? JSON.stringify(data.items.map(p => p.projID)) : '[]',
      invoiceNumber: invNum,
      createdAt: new Date().toISOString().split('T')[0],
      receivedAmount: 0,
      balanceAmount: grandTotal,
      paymentStatus: 'Invoice Created',
      paymentHistory: JSON.stringify([]),
    };

    const updated = [...invoices, newInvoice];
    storage.set('INVOICES', updated);
    return { success: true, invoice: newInvoice };
  },

  update: async (invoiceNumber, data) => {
    const invoices = _getAll();
    const idx = invoices.findIndex(inv => inv.invoiceNumber === invoiceNumber);
    if (idx === -1) return invoiceService.create(data);

    const updated = [...invoices];
    updated[idx] = { ...updated[idx], ...data, invoiceNumber };
    storage.set('INVOICES', updated);
    return { success: true, invoice: updated[idx] };
  },

  updatePaymentStatus: async (invoiceNumber, paymentStatus) => {
    return invoiceService.update(invoiceNumber, { paymentStatus });
  },

  addPayment: async (invoiceNumber, paymentAmount, note = '') => {
    const invoices = _getAll();
    const idx = invoices.findIndex(inv => inv.invoiceNumber === invoiceNumber);
    if (idx === -1) return { success: false, message: 'Invoice not found.' };

    const inv = invoices[idx];
    const grandTotal = parseFloat(inv.grandTotal) || 0;
    const amount = parseFloat(paymentAmount) || 0;

    if (amount <= 0) return { success: false, message: 'Payment amount must be greater than 0.' };

    const currentReceived = parseFloat(inv.receivedAmount) || 0;
    const newReceived = currentReceived + amount;
    if (newReceived > grandTotal) {
      return { success: false, message: `Payment would exceed invoice total. Max allowed: ₹${(grandTotal - currentReceived).toLocaleString()}` };
    }

    const newBalance = grandTotal - newReceived;
    const newStatus = derivePaymentStatus(newReceived, grandTotal);

    let history = [];
    try {
      history = JSON.parse(inv.paymentHistory || '[]');
      if (!Array.isArray(history)) history = [];
    } catch { history = []; }

    history.push({
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      amount,
      note: note || '',
      runningBalance: newBalance,
    });

    const updated = [...invoices];
    updated[idx] = {
      ...inv,
      receivedAmount: newReceived,
      balanceAmount: newBalance,
      paymentStatus: newStatus,
      paymentHistory: JSON.stringify(history),
    };

    storage.set('INVOICES', updated);
    return { success: true, invoice: updated[idx] };
  },

  updatePaymentHistory: async (invoiceNumber, historyArray) => {
    const invoices = _getAll();
    const idx = invoices.findIndex(inv => inv.invoiceNumber === invoiceNumber);
    if (idx === -1) return { success: false, message: 'Invoice not found.' };

    const inv = invoices[idx];
    const grandTotal = parseFloat(inv.grandTotal) || 0;
    const newReceived = historyArray.reduce((sum, entry) => sum + (parseFloat(entry.amount) || 0), 0);

    const updated = [...invoices];
    updated[idx] = {
      ...inv,
      receivedAmount: newReceived,
      balanceAmount: grandTotal - newReceived,
      paymentStatus: derivePaymentStatus(newReceived, grandTotal),
      paymentHistory: JSON.stringify(historyArray),
    };

    storage.set('INVOICES', updated);
    return { success: true, invoice: updated[idx] };
  },

  delete: async (invoiceNumber) => {
    const invoices = _getAll();
    const updated = invoices.filter(inv => inv.invoiceNumber !== invoiceNumber);
    storage.set('INVOICES', updated);
    return { success: true };
  },

  getLedger: (filters = {}) => {
    const { clientID, subordinateID } = filters;
    const invoices = _getAll();

    const filtered = invoices.filter(inv => {
      if (clientID) return inv.clientID === clientID;
      if (subordinateID) return inv.subordinateID === subordinateID;
      return true;
    });

    const entries = [];
    filtered.forEach(inv => {
      entries.push({
        date: inv.invoiceDate || inv.createdAt,
        type: 'Invoice',
        refNo: inv.invoiceNumber,
        clientName: inv.clientName || '—',
        debit: parseFloat(inv.grandTotal) || 0,
        credit: 0,
        balance: 0,
        invoiceNumber: inv.invoiceNumber,
      });

      let history = [];
      try {
        history = JSON.parse(inv.paymentHistory || '[]');
        if (!Array.isArray(history)) history = [];
      } catch { history = []; }

      history.forEach((pay, pi) => {
        entries.push({
          date: pay.date,
          type: 'Payment',
          refNo: `${inv.invoiceNumber}-PMT-${pi + 1}`,
          clientName: inv.clientName || '—',
          debit: 0,
          credit: parseFloat(pay.amount) || 0,
          balance: 0,
          note: pay.note || '',
          invoiceNumber: inv.invoiceNumber,
        });
      });
    });

    entries.sort((a, b) => new Date(a.date) - new Date(b.date));
    let running = 0;
    entries.forEach(entry => {
      running += entry.debit - entry.credit;
      entry.balance = running;
    });
    return entries;
  },

  newTemplate: () => ({
    invoiceNumber: '',
    invoiceDate: new Date().toISOString().split('T')[0],
    clientName: '',
    clientID: '',
    projectID: '',
    projectName: '',
    taxableValue: 0,
    totalTax: 0,
    discount: 0,
    grandTotal: 0,
    paymentStatus: 'Invoice Created',
    receivedAmount: 0,
    balanceAmount: 0,
    paymentHistory: JSON.stringify([]),
    createdAt: new Date().toISOString().split('T')[0],
  }),
};
