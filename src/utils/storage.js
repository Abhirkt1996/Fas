const STORAGE_KEYS = {
  CLIENTS: 'fos_clients',
  SUBORDINATES: 'fos_subordinates',
  PROJECTS: 'fos_projects',
  INVOICES: 'fos_saved_invoices',
  BUSINESS: 'fos_business',
};

export const storage = {
  get(key, defaultValue = []) {
    try {
      const data = localStorage.getItem(STORAGE_KEYS[key] || key);
      if (!data) return defaultValue;
      return JSON.parse(data);
    } catch (e) {
      console.error(`Error getting storage ${key}:`, e);
      return defaultValue;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(STORAGE_KEYS[key] || key, JSON.stringify(value));
    } catch (e) {
      console.error(`Error setting storage ${key}:`, e);
    }
  },

  clearAll() {
    Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
  }
};

export const invoiceStorage = {
  async getAllInvoices() {
    const data = localStorage.getItem(STORAGE_KEYS.INVOICES);
    return data ? JSON.parse(data) : [];
  },

  async saveInvoice(invoiceData) {
    const invoices = await this.getAllInvoices();
    const exists = invoices.some(inv => inv.invoice_id === invoiceData.invoice_id);
    if (exists) return { success: false, message: `Invoice ID ${invoiceData.invoice_id} already exists!` };
    
    invoices.push(invoiceData);
    localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(invoices));
    return { success: true };
  },

  async deleteInvoice(invoiceId) {
    let invoices = await this.getAllInvoices();
    invoices = invoices.filter(inv => inv.invoice_id !== invoiceId);
    localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(invoices));
    return { success: true };
  },

  async updateInvoice(invoiceId, updatedData) {
    let invoices = await this.getAllInvoices();
    const index = invoices.findIndex(inv => inv.invoice_id === invoiceId);
    if (index === -1) return { success: false, message: "Invoice not found." };
    invoices[index] = { ...invoices[index], ...updatedData };
    localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(invoices));
    return { success: true };
  },

  async getInvoiceById(invoiceId) {
    const invoices = await this.getAllInvoices();
    return invoices.find(inv => inv.invoice_id === invoiceId) || null;
  }
};
