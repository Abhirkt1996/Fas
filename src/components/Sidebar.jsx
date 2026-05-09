import React, { useState } from 'react';
import {
  X, Home, Layers, User, Users, ClipboardList, FileText,
  Printer, Briefcase, Settings, BarChart2, BookOpen
} from 'lucide-react';

// ─── Individual menu item ─────────────────────────────────────────────────────
const MenuItem = ({ id, label, icon: Icon, isActive, isSubItem = false, onClick }) => (
  <button
    onClick={() => onClick(id)}
    className={`
      w-full flex items-center gap-3 rounded-xl transition-all duration-200 text-left
      ${isSubItem
        ? 'py-2 px-3 text-sm'
        : 'py-2.5 px-3 font-semibold text-[15px]'}
      ${isActive
        ? 'bg-violet-600 text-white shadow-lg shadow-violet-900/40'
        : isSubItem
          ? 'text-secondary hover:text-indigo-600'
          : 'text-primary hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800/60'}
    `}
  >
    <Icon
      size={isSubItem ? 15 : 18}
      className={
        isActive
          ? 'text-white'
          : isSubItem
            ? 'text-secondary'
            : 'text-muted'
      }
      strokeWidth={isSubItem ? 1.6 : 1.8}
    />
    <span className="leading-none">{label}</span>
  </button>
);

// ─── Master TAB hover group ───────────────────────────────────────────────────
const MasterTabGroup = ({ activeTab, setActiveTab }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const subItems = [
    { id: 'client-master', label: 'Client Master', icon: User },
    { id: 'subordinate-master', label: 'Subordinate Master', icon: Users },
    { id: 'project-master', label: 'Project Master', icon: ClipboardList },
    { id: 'invoice-master', label: 'Invoice Master', icon: FileText },
    { id: 'create-invoice', label: 'Create Invoice', icon: ClipboardList },
  ];

  const isMasterActive = activeTab === 'master-tab';
  const isChildActive = subItems.some(s => s.id === activeTab);

  return (
    <div
      onMouseEnter={() => setIsExpanded(true)}
      onMouseLeave={() => setIsExpanded(false)}
    >
      {/* Master TAB parent row */}
      <button
        onClick={() => setActiveTab('master-tab')}
        className={`
          w-full flex items-center gap-3 py-2.5 px-3 rounded-xl font-semibold text-[15px]
          transition-all duration-200 text-left
          ${isMasterActive || isChildActive
            ? 'text-violet-600 dark:text-violet-400'
            : 'text-primary hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800/60'}
        `}
      >
        <Layers
          size={18}
          strokeWidth={1.8}
          className={isMasterActive || isChildActive ? 'text-violet-400' : 'text-muted'}
        />
        <span className="leading-none">Master Database</span>
      </button>

      {/* Submenu — animated expand/collapse via max-height */}
      <div
        style={{
          maxHeight: isExpanded ? '280px' : '0px',
          overflow: 'hidden',
          transition: 'max-height 0.28s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        <div className="mt-1 ml-4 pl-3 border-l border-slate-700/60 space-y-0.5 pb-1">
          {subItems.map(item => (
            <MenuItem
              key={item.id}
              {...item}
              isActive={activeTab === item.id}
              isSubItem
              onClick={setActiveTab}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

// ─── Sidebar ──────────────────────────────────────────────────────────────────
const Sidebar = ({ isOpen, onClose, activeTab, setActiveTab }) => {

  const handleNav = (id) => {
    setActiveTab(id);
    onClose();
  };

  // Top-level items in order (excluding Master TAB group which is rendered separately)
  const topItems = [
    { id: 'top-dash', label: 'Dashboard', icon: Home },
  ];

  const bottomItems = [
    { id: 'my-business', label: 'My Business', icon: Briefcase },
    { id: 'saved-bills', label: 'Saved Bills', icon: Printer },
    { id: 'pnl-tracker-tab', label: 'P&L Tracker', icon: BarChart2 },
    { id: 'ledger-view', label: 'Ledger View', icon: BookOpen },
    { id: 'settings-tab', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* Drawer */}
      <aside
        className={`
          fixed top-0 left-0 h-full w-[17rem] z-50 flex flex-col
          bg-white dark:bg-[#12121a] shadow-2xl border-r border-[#E5E7EB] dark:border-slate-800/60
          rounded-r-3xl transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 dark:border-slate-800/60">
          <span className="font-black text-slate-800 dark:text-indigo-600 text-lg uppercase tracking-[0.15em]">Menu</span>
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="w-8 h-8 rounded-full border border-slate-700 flex items-center justify-center text-muted hover:text-primary hover:border-slate-500 transition-all"
          >
            <X size={16} />
          </button>
        </div>

        {/* ── Nav ── */}
        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto overflow-x-hidden scrollbar-hide">

          {/* Dashboard */}
          {topItems.map(item => (
            <MenuItem
              key={item.id}
              {...item}
              isActive={activeTab === item.id}
              onClick={handleNav}
            />
          ))}

          {/* Master TAB hover group */}
          <MasterTabGroup
            activeTab={activeTab}
            setActiveTab={(id) => handleNav(id)}
          />

          {/* Bottom items */}
          {bottomItems.map(item => (
            <MenuItem
              key={item.id}
              {...item}
              isActive={activeTab === item.id}
              onClick={handleNav}
            />
          ))}
        </nav>

        {/* ── Footer ── */}
        <div className="px-6 py-4 border-t border-[#E5E7EB] dark:border-slate-800/60">
          <p className="text-[10px] text-muted">Version 7.0.0 (Beta)</p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
