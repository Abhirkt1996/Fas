/**
 * FloatingButton — Draggable FAB for opening the Task Panel.
 * Uses native pointer events (no react-draggable → React 19 safe).
 * Position persists in localStorage.
 */
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { ListTodo, X } from 'lucide-react';
import { useTaskStore } from '../../store/useTaskStore';
import { useAppearance } from '../../context/AppearanceContext';
import TaskPanel from './TaskPanel';

const POSITION_KEY = 'fos_fab_position';

const FloatingButton = () => {
  const { isPanelOpen, togglePanel, closePanel, settings } = useTaskStore();
  const { primaryColor } = useAppearance();

  // Load persisted position
  const [pos, setPos] = useState(() => {
    try {
      const saved = localStorage.getItem(POSITION_KEY);
      return saved ? JSON.parse(saved) : { right: 24, bottom: 24 };
    } catch { return { right: 24, bottom: 24 }; }
  });

  const fabRef = useRef(null);
  const dragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0, right: 0, bottom: 0 });
  const hasMoved = useRef(false);
  const panelRef = useRef(null);

  // Persist position
  useEffect(() => {
    localStorage.setItem(POSITION_KEY, JSON.stringify(pos));
  }, [pos]);

  // Fetch tasks from cloud + auto-open on load
  useEffect(() => {
    useTaskStore.getState().fetchTasks();
    if (settings.defaultExpanded) {
      useTaskStore.getState().openPanel();
    }
  }, []);

  // Click-outside handler
  useEffect(() => {
    if (!isPanelOpen) return;
    const handleClickOutside = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target) &&
          fabRef.current && !fabRef.current.contains(e.target)) {
        closePanel();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isPanelOpen, closePanel]);

  // Drag handlers
  const onPointerDown = useCallback((e) => {
    dragging.current = true;
    hasMoved.current = false;
    dragStart.current = { x: e.clientX, y: e.clientY, right: pos.right, bottom: pos.bottom };
    e.currentTarget.setPointerCapture(e.pointerId);
  }, [pos]);

  const onPointerMove = useCallback((e) => {
    if (!dragging.current) return;
    const dx = dragStart.current.x - e.clientX;
    const dy = dragStart.current.y - e.clientY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) hasMoved.current = true;
    const newRight = Math.max(8, Math.min(window.innerWidth - 72, dragStart.current.right + dx));
    const newBottom = Math.max(8, Math.min(window.innerHeight - 72, dragStart.current.bottom + dy));
    setPos({ right: newRight, bottom: newBottom });
  }, []);

  const onPointerUp = useCallback((e) => {
    dragging.current = false;
    if (!hasMoved.current) {
      togglePanel();
    }
  }, [togglePanel]);

  if (!settings.widgetEnabled) return null;

  return (
    <>
      {/* Task Panel */}
      {isPanelOpen && (
        <div
          ref={panelRef}
          className="fixed z-[9998] animate-in fade-in slide-in-from-bottom-4 zoom-in-95 duration-300"
          style={{ right: pos.right - 4, bottom: pos.bottom + 72 }}
        >
          <TaskPanel />
        </div>
      )}

      {/* FAB */}
      <button
        ref={fabRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        className="fixed z-[9999] w-14 h-14 rounded-2xl text-white shadow-2xl flex items-center justify-center transition-all duration-300 hover:scale-105 active:scale-95 select-none touch-none"
        style={{
          right: pos.right,
          bottom: pos.bottom,
          backgroundColor: primaryColor,
          boxShadow: `0 8px 32px ${primaryColor}40`,
          cursor: dragging.current ? 'grabbing' : 'grab',
        }}
        title="Tasks"
      >
        {isPanelOpen ? <X size={24} /> : <ListTodo size={24} />}
      </button>
    </>
  );
};

export default FloatingButton;
