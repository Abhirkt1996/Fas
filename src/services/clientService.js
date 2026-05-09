/**
 * Client Service Layer
 * All client data operations go through here.
 * Cloud sync is handled centrally by AppContext.
 */

import { storage } from '../utils/storage';

const _getAll = () => {
  try {
    const data = storage.get('CLIENTS');
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

/**
 * Generate next sequential Client ID: CL-0001, CL-0002, ...
 */
export const generateClientID = () => {
  const clients = _getAll();
  const prefix = 'CL-';
  const existing = clients
    .map(c => parseInt((c.clientID || '').replace(prefix, ''), 10))
    .filter(n => !isNaN(n));
  const next = existing.length > 0 ? Math.max(...existing) + 1 : 1;
  return `${prefix}${String(next).padStart(4, '0')}`;
};

export const clientService = {
  getAll: _getAll,

  getById: (id) => _getAll().find(c => c.clientID === id) || null,

  create: async (data) => {
    const clients = _getAll();
    const id = data.clientID || generateClientID();
    
    // De-duplication check
    if (clients.some(c => c.clientID === id)) {
      return clientService.update(id, data);
    }

    const newClient = {
      ...data,
      clientID: id,
      createdDate: data.createdDate || new Date().toISOString().split('T')[0],
    };
    
    const updated = [...clients, newClient];
    storage.set('CLIENTS', updated);
    return newClient;
  },

  update: async (id, data) => {
    const clients = _getAll();
    const idx = clients.findIndex(c => c.clientID === id);
    if (idx === -1) return clientService.create(data);

    const updated = [...clients];
    updated[idx] = { ...updated[idx], ...data, clientID: id };
    storage.set('CLIENTS', updated);
    return updated[idx];
  },

  delete: async (id) => {
    const clients = _getAll();
    const updated = clients.filter(c => c.clientID !== id);
    storage.set('CLIENTS', updated);
    return true;
  },

  newTemplate: () => ({
    clientID: generateClientID(),
    clientName: '',
    company: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    country: '',
    notes: '',
    createdDate: new Date().toISOString().split('T')[0],
  }),
};
