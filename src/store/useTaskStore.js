/**
 * Task Store — Zustand (Google Sheets Backend)
 * 
 * Tasks sync through the SAME proven mechanism as clients/projects/invoices.
 * On every mutation, we trigger the app's existing pushToCloud.
 */
import { create } from 'zustand';

const SETTINGS_KEY = 'fos_task_settings';

const loadSettings = () => {
  try {
    const data = localStorage.getItem(SETTINGS_KEY);
    return data ? JSON.parse(data) : { widgetEnabled: true, defaultExpanded: false };
  } catch { return { widgetEnabled: true, defaultExpanded: false }; }
};

const saveSettings = (settings) => {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
};

const generateId = () => 'T-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);

export const useTaskStore = create((set, get) => ({
  tasks: [],
  settings: loadSettings(),
  isLoading: false,
  isPanelOpen: false,
  lastSyncError: null,

  // ── Panel controls ──
  togglePanel: () => set(s => ({ isPanelOpen: !s.isPanelOpen })),
  openPanel: () => set({ isPanelOpen: true }),
  closePanel: () => set({ isPanelOpen: false }),

  // ── Settings (local UI prefs only) ──
  updateSettings: (patch) => {
    const updated = { ...get().settings, ...patch };
    saveSettings(updated);
    set({ settings: updated });
  },

  // ── Fetch tasks from Google Sheets (piggybacked on doGet) ──
  fetchTasks: async () => {
    const url = localStorage.getItem('google_api_url');
    if (!url) return;

    set({ isLoading: true, lastSyncError: null });
    try {
      const resp = await fetch(url + '?ts=' + Date.now());
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();

      if (data && Array.isArray(data.tasks)) {
        set({ tasks: data.tasks });
      }
    } catch (e) {
      console.error('[Tasks] Fetch failed:', e);
      set({ lastSyncError: e.message });
    } finally {
      set({ isLoading: false });
    }
  },

  // ── Sync: triggers the EXISTING full pushToCloud from AppContext ──
  // This is the key change: instead of a separate POST, we call the
  // same pushToCloud function that already works for other sheets.
  _pushToCloudFn: null,
  registerPush: (fn) => set({ _pushToCloudFn: fn }),

  triggerSync: async () => {
    const pushFn = get()._pushToCloudFn;
    if (pushFn) {
      console.log('[Tasks] Triggering full cloud sync...');
      await pushFn();
      set({ lastSyncError: null });
    } else {
      console.warn('[Tasks] No push function registered');
      set({ lastSyncError: 'Sync not connected' });
    }
  },

  // ── CRUD ──
  addTask: async (taskData) => {
    const newTask = {
      id: generateId(),
      title: taskData.title,
      description: taskData.description || '',
      date: taskData.date || new Date().toISOString().split('T')[0],
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };
    set(s => ({ tasks: [newTask, ...s.tasks] }));
    await get().triggerSync();
    return newTask;
  },

  updateTask: async (id, patch) => {
    set(s => ({ tasks: s.tasks.map(t => t.id === id ? { ...t, ...patch } : t) }));
    await get().triggerSync();
  },

  toggleTaskStatus: async (id) => {
    const task = get().tasks.find(t => t.id === id);
    if (!task) return;
    const newStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    set(s => ({ tasks: s.tasks.map(t => t.id === id ? { ...t, status: newStatus } : t) }));
    await get().triggerSync();
  },

  deleteTask: async (id) => {
    set(s => ({ tasks: s.tasks.filter(t => t.id !== id) }));
    await get().triggerSync();
  },
}));
