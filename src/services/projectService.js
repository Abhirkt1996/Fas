/**
 * Project Service Layer
 * All project data operations go through here.
 * Cloud sync is handled centrally by AppContext.
 */

import { storage } from '../utils/storage';

const _getAll = () => {
  try {
    const data = storage.get('PROJECTS');
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

/**
 * Generate next sequential Project ID: PRJ-0001, PRJ-0002, ...
 */
export const generateProjID = () => {
  const projects = _getAll();
  const prefix = 'PRJ-';
  const existing = projects
    .map(p => parseInt((p.projID || '').replace(prefix, ''), 10))
    .filter(n => !isNaN(n));
  const next = existing.length > 0 ? Math.max(...existing) + 1 : 1;
  return `${prefix}${String(next).padStart(4, '0')}`;
};

/** Compute reactive financial fields from raw inputs */
export const computeProjectFinancials = ({ budget, subCharge, deduction }) => {
  const b  = parseFloat(budget) || 0;
  const sc = parseFloat(subCharge) || 0;
  const d  = parseFloat(deduction) || 0;
  const netPayable      = sc - d;
  const estimatedProfit = b - sc + d;   // Budget − Net Payable
  return { netPayable, estimatedProfit };
};

export const projectService = {
  getAll: _getAll,

  getById: (id) => _getAll().find(p => p.projID === id) || null,

  create: async (data) => {
    const projects = _getAll();
    const id = data.projID || generateProjID();

    // De-duplication check
    if (projects.some(p => p.projID === id)) {
      return projectService.update(id, data);
    }

    const { netPayable, estimatedProfit } = computeProjectFinancials(data);
    const newProject = {
      ...data,
      projID: id,
      netPayable,
      estimatedProfit,
      createdDate: data.createdDate || new Date().toISOString().split('T')[0],
    };
    const updated = [...projects, newProject];
    storage.set('PROJECTS', updated);
    return newProject;
  },

  update: async (id, data) => {
    const projects = _getAll();
    const idx = projects.findIndex(p => p.projID === id);
    if (idx === -1) return projectService.create(data);

    const { netPayable, estimatedProfit } = computeProjectFinancials(data);
    const updated = [...projects];
    updated[idx] = { ...updated[idx], ...data, projID: id, netPayable, estimatedProfit };
    storage.set('PROJECTS', updated);
    return updated[idx];
  },

  delete: async (id) => {
    const projects = _getAll();
    const updated = projects.filter(p => p.projID !== id);
    storage.set('PROJECTS', updated);
    return true;
  },

  syncClientDetails: async (clientID, { clientName, company }) => {
    const projects = _getAll();
    let changed = false;
    const updated = projects.map(p => {
      if (p.clientID === clientID) {
        if (p.clientName !== clientName || p.company !== company) {
          changed = true;
          return { ...p, clientName, company };
        }
      }
      return p;
    });
    if (changed) storage.set('PROJECTS', updated);
    return changed;
  },

  syncSubordinateDetails: async (subID, { name }) => {
    const projects = _getAll();
    let changed = false;
    const updated = projects.map(p => {
      if (p.subID === subID) {
        if (p.subName !== name) {
          changed = true;
          return { ...p, subName: name };
        }
      }
      return p;
    });
    if (changed) storage.set('PROJECTS', updated);
    return changed;
  },

  newTemplate: () => ({
    projID: generateProjID(),
    title: '',
    status: 'Active',
    budget: '',
    createdDate: new Date().toISOString().split('T')[0],
    dueDate: '',
    clientID: '',
    clientName: '',
    company: '',
    subID: '',
    subName: '',
    subCharge: '',
    deduction: '',
    netPayable: 0,
    estimatedProfit: 0,
    notes: '',
  }),
};
