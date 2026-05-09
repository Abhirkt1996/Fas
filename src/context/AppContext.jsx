/**
 * AppContext - Global State Management
 * Central store for all master data. Components read from here
 * so cross-module data is always fresh and reactive.
 *
 * Architecture note: All mutations go through services, which
 * update localStorage then call refreshXxx() here to re-sync state.
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { clientService } from '../services/clientService';
import { subordinateService } from '../services/subordinateService';
import { projectService } from '../services/projectService';
import { invoiceService } from '../services/invoiceService';
import { storage } from '../utils/storage';
import { useTaskStore } from '../store/useTaskStore';

const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const [clients, setClients] = useState([]);
  const [subordinates, setSubordinates] = useState([]);
  const [projects, setProjects] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [activeTab, setActiveTab] = useState('top-dash');
  const [selectedInvoiceNum, setSelectedInvoiceNum] = useState(null);
  const [business, setBusiness] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState('idle'); // idle, loading, syncing, error
  // --- Refresh functions ---
  const refreshClients = useCallback(() => setClients(clientService.getAll()), []);
  const refreshSubordinates = useCallback(() => setSubordinates(subordinateService.getAll()), []);
  const refreshProjects = useCallback(() => setProjects(projectService.getAll()), []);
  const refreshInvoices = useCallback(() => {
    const data = invoiceService.getAll();
    setInvoices(Array.isArray(data) ? data : []);
  }, []);
  const refreshBusiness = useCallback(() => {
    const biz = storage.get('BUSINESS', {});
    setBusiness(biz);
  }, []);

  const refreshAll = useCallback(() => {
    refreshClients();
    refreshSubordinates();
    refreshProjects();
    refreshInvoices();
    refreshBusiness();
  }, [refreshClients, refreshSubordinates, refreshProjects, refreshInvoices, refreshBusiness]);

  // --- Sync logic ---
  const pullFromCloud = useCallback(async () => {
    const url = localStorage.getItem('google_api_url');
    const sid = localStorage.getItem('google_sheet_id');
    if (!url || !sid) return;

    setSyncStatus('loading');
    try {
      const resp = await fetch(url + '?ts=' + Date.now());
      if (!resp.ok) throw new Error(`HTTP Error: ${resp.status}`);
      
      const text = await resp.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        if (text.includes('<!DOCTYPE html>')) {
          throw new Error('API returned HTML (Check App Script Deployment)');
        }
        throw new Error('Invalid JSON from Cloud');
      }
      
      if (data && typeof data === 'object') {
        const safeData = (key) => Array.isArray(data[key]) ? data[key] : [];
        
        if (data.clients) storage.set('CLIENTS', safeData('clients'));
        if (data.subordinates) storage.set('SUBORDINATES', safeData('subordinates'));
        if (data.projects) storage.set('PROJECTS', safeData('projects'));
        if (data.invoices) storage.set('INVOICES', safeData('invoices'));
        if (data.business) storage.set('BUSINESS', (Array.isArray(data.business) && data.business[0]) ? data.business[0] : {});
        
        // Populate Task Store from cloud
        if (data.tasks) {
          useTaskStore.setState({ tasks: Array.isArray(data.tasks) ? data.tasks : [] });
        }

        refreshAll();
      }
      setSyncStatus('idle');
    } catch (e) {
      console.error('Cloud pull crash prevented:', e);
      setSyncStatus('error');
    }
  }, [refreshAll]);

  const pushToCloud = useCallback(async () => {
    const url = localStorage.getItem('google_api_url');
    const sid = localStorage.getItem('google_sheet_id');
    if (!url || !sid) return;

    setSyncStatus('syncing');
    try {
      const payload = {
        action: 'sync',
        data: {
          clients: storage.get('CLIENTS'),
          subordinates: storage.get('SUBORDINATES'),
          projects: storage.get('PROJECTS'),
          invoices: storage.get('INVOICES'),
          business: [storage.get('BUSINESS') || {}],
          tasks: useTaskStore.getState().tasks
        }
      };
      console.log('[Sync] Pushing payload:', payload);

      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(payload),
        redirect: 'follow'
      });
      
      const result = await resp.json();
      console.log('[Sync] Cloud Response Success:', result);

      if (!resp.ok) throw new Error('Push failed');
      setSyncStatus('idle');
    } catch (e) {
      console.error('Cloud push error:', e);
      setSyncStatus('error');
    }
  }, []);

  // Register pushToCloud function with Task Store
  useEffect(() => {
    useTaskStore.getState().registerPush(pushToCloud);
  }, [pushToCloud]);

  // Initial load & Sync Interval
  useEffect(() => {
    let isSubscribed = true;
    const init = async () => {
      try {
        await pullFromCloud();
      } catch (e) {
        console.error('Init error:', e);
      } finally {
        if (isSubscribed) setIsLoading(false);
      }
    };
    init();

    const intervalSec = parseInt(localStorage.getItem('google_sync_interval')) || 60;
    const timer = setInterval(() => {
      if (isSubscribed) pullFromCloud();
    }, intervalSec * 1000);

    return () => {
      isSubscribed = false;
      clearInterval(timer);
    };
  }, [pullFromCloud]);

  // --- Wrapped Actions ---
  const withSync = (fn) => async (...args) => {
    const res = await fn(...args);
    await pushToCloud();
    return res;
  };

  const createClient = withSync(async (data) => {
    const res = await clientService.create(data);
    refreshClients();
    return res;
  });
  const updateClient = withSync(async (id, data) => {
    const res = await clientService.update(id, data);
    await projectService.syncClientDetails(id, data);
    refreshClients();
    refreshProjects();
    return res;
  });
  const deleteClient = withSync(async (id) => {
    await clientService.delete(id);
    refreshClients();
  });

  const createSubordinate = withSync(async (data) => {
    const res = await subordinateService.create(data);
    refreshSubordinates();
    return res;
  });
  const updateSubordinate = withSync(async (id, data) => {
    const res = await subordinateService.update(id, data);
    await projectService.syncSubordinateDetails(id, data);
    refreshSubordinates();
    refreshProjects();
    return res;
  });
  const deleteSubordinate = withSync(async (id) => {
    await subordinateService.delete(id);
    refreshSubordinates();
  });

  const createProject = withSync(async (data) => {
    const res = await projectService.create(data);
    refreshProjects();
    return res;
  });
  const updateProject = withSync(async (id, data) => {
    const res = await projectService.update(id, data);
    refreshProjects();
    return res;
  });
  const deleteProject = withSync(async (id) => {
    await projectService.delete(id);
    refreshProjects();
  });

  const createInvoice = withSync(async (data) => {
    const res = await invoiceService.create(data);
    refreshInvoices();
    return res;
  });
  const updateInvoice = withSync(async (num, data) => {
    const res = await invoiceService.update(num, data);
    refreshInvoices();
    return res;
  });
  const updateInvoicePaymentStatus = withSync(async (num, status) => {
    const res = await invoiceService.updatePaymentStatus(num, status);
    refreshInvoices();
    return res;
  });
  const deleteInvoice = withSync(async (num) => {
    await invoiceService.delete(num);
    refreshInvoices();
  });

  const addPayment = withSync(async (invoiceNumber, paymentAmount, note = '') => {
    const res = await invoiceService.addPayment(invoiceNumber, paymentAmount, note);
    refreshInvoices();
    return res;
  });

  const updatePaymentHistory = withSync(async (invoiceNumber, historyArray) => {
    const res = await invoiceService.updatePaymentHistory(invoiceNumber, historyArray);
    refreshInvoices();
    return res;
  });

  const getLedger = (filters = {}) => invoiceService.getLedger(filters);

  const updateBusiness = withSync(async (data) => {
    storage.set('BUSINESS', data);
    refreshBusiness();
  });

  return (
    <AppContext.Provider value={{
      clients, subordinates, projects, invoices, activeTab, selectedInvoiceNum, 
      business, isLoading, syncStatus,
      setActiveTab, setSelectedInvoiceNum, 
      refreshClients, refreshSubordinates, refreshProjects, refreshInvoices, refreshBusiness, refreshAll,
      createClient, updateClient, deleteClient,
      createSubordinate, updateSubordinate, deleteSubordinate,
      createProject, updateProject, deleteProject,
      createInvoice, updateInvoice, updateInvoicePaymentStatus, deleteInvoice,
      addPayment, updatePaymentHistory, getLedger,
      updateBusiness, pullFromCloud, pushToCloud
    }}>
      {children}
    </AppContext.Provider>
  );
};

/** Hook for easy context access */
export const useAppContext = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within AppProvider');
  return ctx;
};
