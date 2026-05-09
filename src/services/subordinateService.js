/**
 * Subordinate Service Layer
 * All subordinate data operations go through here.
 * Cloud sync is handled centrally by AppContext.
 */

import { storage } from '../utils/storage';

const _getAll = () => {
  try {
    const data = storage.get('SUBORDINATES');
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

/**
 * Compute auto-calculated stats for a subordinate from all projects.
 */
export const computeSubStats = (subID, projects) => {
  const assigned = (projects || []).filter(p => p.subID === subID);
  const totalProjects = assigned.length;
  const assignedAmount = assigned.reduce((sum, p) => sum + (parseFloat(p.subCharge) || 0), 0);
  const deductedAmount = assigned.reduce((sum, p) => sum + (parseFloat(p.deduction) || 0), 0);
  const netPaidAmount = assigned.reduce((sum, p) => sum + (parseFloat(p.netPayable) || 0), 0);
  return { totalProjects, assignedAmount, deductedAmount, netPaidAmount };
};

/**
 * Generate next sequential Subordinate ID: SUB-0001, SUB-0002, ...
 */
export const generateSubID = () => {
  const subs = _getAll();
  const prefix = 'SUB-';
  const existing = subs
    .map(s => parseInt((s.subordinateID || '').replace(prefix, ''), 10))
    .filter(n => !isNaN(n));
  const next = existing.length > 0 ? Math.max(...existing) + 1 : 1;
  return `${prefix}${String(next).padStart(4, '0')}`;
};

export const subordinateService = {
  getAll: _getAll,

  getById: (id) => _getAll().find(s => s.subordinateID === id) || null,

  create: async (data) => {
    const subs = _getAll();
    const id = data.subordinateID || generateSubID();
    
    // Check for existing ID to prevent duplicates
    if (subs.some(s => s.subordinateID === id)) {
      return subordinateService.update(id, data);
    }

    const newSub = {
      ...data,
      subordinateID: id,
      createdDate: data.createdDate || new Date().toISOString().split('T')[0],
    };

    const updated = [...subs, newSub];
    storage.set('SUBORDINATES', updated);
    return newSub;
  },

  update: async (id, data) => {
    const subs = _getAll();
    const idx = subs.findIndex(s => s.subordinateID === id);
    if (idx === -1) return subordinateService.create(data);

    const updated = [...subs];
    updated[idx] = { ...updated[idx], ...data, subordinateID: id };
    storage.set('SUBORDINATES', updated);
    return updated[idx];
  },

  delete: async (id) => {
    const subs = _getAll();
    const updated = subs.filter(s => s.subordinateID !== id);
    storage.set('SUBORDINATES', updated);
    return true;
  },

  newTemplate: () => ({
    subordinateID: generateSubID(),
    name: '',
    email: '',
    mobile: '',
    role: '',
    createdDate: new Date().toISOString().split('T')[0],
  }),
};
