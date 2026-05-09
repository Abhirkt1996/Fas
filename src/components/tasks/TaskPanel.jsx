/**
 * TaskPanel — Floating panel with tabs for All / Today / Completed.
 * Follows the existing app's rounded card + Tailwind aesthetic.
 */
import React, { useState } from 'react';
import { Plus, ListTodo, CalendarDays, CheckCircle2, X, RefreshCw, AlertCircle } from 'lucide-react';
import { useTaskStore } from '../../store/useTaskStore';
import TaskItem from './TaskItem';

const TABS = [
  { id: 'all', label: 'All', icon: ListTodo },
  { id: 'today', label: 'Today', icon: CalendarDays },
  { id: 'done', label: 'Done', icon: CheckCircle2 },
];

const TaskPanel = () => {
  const { tasks, addTask, closePanel, isLoading, lastSyncError, fetchTasks } = useTaskStore();
  const [activeTab, setActiveTab] = useState('all');
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);

  const todayStr = new Date().toISOString().split('T')[0];

  const filteredTasks = tasks.filter(t => {
    if (activeTab === 'today') return t.date === todayStr;
    if (activeTab === 'done') return t.status === 'Completed';
    return true;
  });

  // Group by date
  const grouped = {};
  filteredTasks.forEach(t => {
    const key = t.date || 'No Date';
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(t);
  });
  const sortedDates = Object.keys(grouped).sort((a, b) => {
    if (a === 'No Date') return 1;
    if (b === 'No Date') return -1;
    return new Date(b) - new Date(a);
  });

  const handleAdd = () => {
    if (!newTitle.trim()) return;
    addTask({ title: newTitle, description: newDesc, date: newDate });
    setNewTitle('');
    setNewDesc('');
    setNewDate(new Date().toISOString().split('T')[0]);
    setIsAdding(false);
  };

  const formatDateLabel = (d) => {
    if (d === 'No Date') return 'No Date';
    if (d === todayStr) return 'Today';
    try {
      return new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    } catch { return d; }
  };

  const pendingCount = tasks.filter(t => t.status === 'Pending').length;
  const completedCount = tasks.filter(t => t.status === 'Completed').length;

  return (
    <div className="w-[360px] max-h-[520px] bg-white dark:bg-[#161b33] border border-slate-200 dark:border-slate-800 rounded-[2rem] shadow-2xl shadow-black/10 dark:shadow-black/40 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
        <div>
          <h3 className="text-sm font-black text-primary uppercase tracking-tight">My Tasks</h3>
          <p className="text-[10px] font-bold text-muted mt-0.5">
            {isLoading ? 'Syncing...' : `${pendingCount} pending · ${completedCount} done`}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {lastSyncError && (
            <span title={lastSyncError} className="p-1.5 text-amber-500">
              <AlertCircle size={14} />
            </span>
          )}
          <button
            onClick={fetchTasks}
            disabled={isLoading}
            className="p-2 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-xl transition-all disabled:opacity-40"
            title="Refresh from cloud"
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={closePanel}
            className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl transition-all"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-100 dark:border-slate-800 px-2">
        {TABS.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-[10px] font-black uppercase tracking-widest transition-all border-b-2 ${
                isActive
                  ? 'text-indigo-600 dark:text-indigo-400 border-indigo-600 dark:border-indigo-400'
                  : 'text-muted border-transparent hover:text-primary'
              }`}
            >
              <Icon size={13} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Task List */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1 scrollbar-hide" style={{ maxHeight: 310 }}>
        {sortedDates.length > 0 ? (
          sortedDates.map(date => (
            <div key={date}>
              <p className="text-[9px] font-black text-muted uppercase tracking-widest px-3 pt-3 pb-1">
                {formatDateLabel(date)}
              </p>
              {grouped[date].map(task => (
                <TaskItem key={task.id} task={task} />
              ))}
            </div>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center py-16 gap-2">
            <ListTodo size={32} className="text-slate-200 dark:text-slate-700" />
            <p className="text-xs font-bold text-muted">
              {activeTab === 'today' ? 'No tasks for today' : activeTab === 'done' ? 'Nothing completed yet' : 'No tasks yet'}
            </p>
          </div>
        )}
      </div>

      {/* Add Task Area */}
      <div className="border-t border-slate-100 dark:border-slate-800 p-3">
        {isAdding ? (
          <div className="space-y-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <input
              autoFocus
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAdd()}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-primary outline-none focus:ring-2 focus:ring-indigo-500/30 placeholder:text-slate-400"
              placeholder="What needs to be done?"
            />
            <div className="flex gap-2">
              <input
                type="date"
                value={newDate}
                onChange={e => setNewDate(e.target.value)}
                className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[11px] font-bold text-secondary outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
              <button
                onClick={handleAdd}
                disabled={!newTitle.trim()}
                className="px-5 py-2 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg shadow-indigo-500/20"
              >
                Add
              </button>
              <button
                onClick={() => { setIsAdding(false); setNewTitle(''); }}
                className="px-3 py-2 bg-slate-100 dark:bg-slate-800 text-muted rounded-xl text-[10px] font-black uppercase hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setIsAdding(true)}
            className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-600/5 hover:bg-indigo-600/10 border border-dashed border-indigo-300 dark:border-indigo-800 rounded-2xl text-indigo-600 dark:text-indigo-400 text-xs font-black uppercase tracking-widest transition-all hover:scale-[1.01] active:scale-[0.99]"
          >
            <Plus size={16} strokeWidth={3} /> Add Task
          </button>
        )}
      </div>
    </div>
  );
};

export default TaskPanel;
