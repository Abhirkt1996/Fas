/**
 * TaskItem — Single task row with checkbox, edit, delete.
 * Matches the existing app's Tailwind design language.
 */
import React, { useState } from 'react';
import { Check, Trash2, Pencil, X, Save, Calendar } from 'lucide-react';
import { useTaskStore } from '../../store/useTaskStore';

const TaskItem = ({ task }) => {
  const { toggleTaskStatus, updateTask, deleteTask } = useTaskStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);
  const [editDesc, setEditDesc] = useState(task.description);
  const [editDate, setEditDate] = useState(task.date);

  const isCompleted = task.status === 'Completed';

  const handleSave = () => {
    if (!editTitle.trim()) return;
    updateTask(task.id, { title: editTitle, description: editDesc, date: editDate });
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditTitle(task.title);
    setEditDesc(task.description);
    setEditDate(task.date);
    setIsEditing(false);
  };

  const formatDate = (d) => {
    if (!d) return '';
    try {
      return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    } catch { return d; }
  };

  if (isEditing) {
    return (
      <div className="p-3 bg-white dark:bg-slate-800 rounded-2xl border border-indigo-200 dark:border-indigo-800 space-y-2 animate-in fade-in duration-200">
        <input
          autoFocus
          value={editTitle}
          onChange={e => setEditTitle(e.target.value)}
          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-primary outline-none focus:ring-2 focus:ring-indigo-500/30"
          placeholder="Task title"
        />
        <textarea
          value={editDesc}
          onChange={e => setEditDesc(e.target.value)}
          rows={2}
          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-secondary outline-none focus:ring-2 focus:ring-indigo-500/30 resize-none"
          placeholder="Description (optional)"
        />
        <input
          type="date"
          value={editDate}
          onChange={e => setEditDate(e.target.value)}
          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-secondary outline-none focus:ring-2 focus:ring-indigo-500/30"
        />
        <div className="flex gap-2">
          <button onClick={handleSave} className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-colors">
            <Save size={12} /> Save
          </button>
          <button onClick={handleCancel} className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-slate-100 dark:bg-slate-700 text-secondary rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
            <X size={12} /> Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`group flex items-start gap-3 p-3 rounded-2xl transition-all duration-200 hover:bg-white dark:hover:bg-slate-800/60 ${isCompleted ? 'opacity-60' : ''}`}>
      {/* Checkbox */}
      <button
        onClick={() => toggleTaskStatus(task.id)}
        className={`mt-0.5 w-5 h-5 rounded-lg border-2 flex-shrink-0 flex items-center justify-center transition-all duration-300 ${
          isCompleted
            ? 'bg-emerald-500 border-emerald-500 text-white'
            : 'border-slate-300 dark:border-slate-600 hover:border-indigo-400'
        }`}
      >
        {isCompleted && <Check size={12} strokeWidth={3} />}
      </button>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-bold leading-tight transition-all ${
          isCompleted ? 'line-through text-muted' : 'text-primary'
        }`}>
          {task.title}
        </p>
        {task.description && (
          <p className="text-[11px] text-muted mt-0.5 line-clamp-2">{task.description}</p>
        )}
        {task.date && (
          <div className="flex items-center gap-1 mt-1.5">
            <Calendar size={10} className="text-indigo-400" />
            <span className="text-[9px] font-bold text-indigo-500 uppercase tracking-wider">{formatDate(task.date)}</span>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
        <button
          onClick={() => setIsEditing(true)}
          className="p-1.5 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-all"
        >
          <Pencil size={13} />
        </button>
        <button
          onClick={() => deleteTask(task.id)}
          className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-all"
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
};

export default TaskItem;
