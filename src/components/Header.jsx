import React, { useState, useRef, useEffect } from 'react';
import {
  Menu, Bolt, Moon, Sun, HelpCircle, User,
  ChevronDown, CheckCircle, XCircle, Loader2, RefreshCw, MoreVertical,
  AlertTriangle
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';

const Header = ({ toggleDrawer, setActiveTab, isDarkMode, toggleDarkMode, syncStatus }) => {
  const [isQuickActionsOpen, setIsQuickActionsOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const { business, pullFromCloud } = useAppContext();

  // Refs for closing dropdowns on outside click
  const quickActionsRef = useRef(null);
  const mobileMenuRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (quickActionsRef.current && !quickActionsRef.current.contains(e.target)) {
        setIsQuickActionsOpen(false);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target)) {
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const getSyncUI = () => {
    switch (syncStatus) {
      case 'loading': return { icon: <Loader2 size={14} className="text-blue-500 animate-spin" />, label: 'Fetching Data', color: 'text-blue-500' };
      case 'syncing': return { icon: <RefreshCw size={14} className="text-amber-500 animate-spin" />, label: 'Syncing Cloud', color: 'text-amber-500' };
      case 'error': return { icon: <XCircle size={14} className="text-rose-500" />, label: 'Connection Error', color: 'text-rose-500' };
      default: return { icon: <CheckCircle size={14} className="text-emerald-500" />, label: 'Cloud Up-to-date', color: 'text-emerald-500' };
    }
  };

  const syncUI = getSyncUI();

  return (
    <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-6 z-30 shadow-sm transition-colors duration-300">

      {/* ── Left: Hamburger + Logo ── */}
      <div className="flex items-center gap-4">
        <button onClick={toggleDrawer} className="flex items-center gap-4 hover:opacity-80 transition-opacity">
          <div className="w-10 h-10 bg-indigo-700 rounded-lg flex items-center justify-center text-white">
            <Menu size={20} />
          </div>
          <span className="text-xl font-bold text-primary whitespace-nowrap">{business?.name || 'FAS'}</span>
        </button>
      </div>

      {/* ── Right controls ── */}
      <div className="flex items-center gap-3">

        {/* ── DESKTOP (≥640px): all controls inline ── */}

        {/* Quick Actions dropdown — desktop */}
        <div className="hidden sm:block relative" ref={quickActionsRef}>
          <button
            onClick={() => setIsQuickActionsOpen(!isQuickActionsOpen)}
            aria-haspopup="true"
            aria-expanded={isQuickActionsOpen}
            className="flex items-center gap-2 px-3 py-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg hover:bg-indigo-100 transition-colors font-medium text-sm"
          >
            <Bolt size={16} />
            <span>Action</span>
            <ChevronDown size={12} className={`transition-transform duration-200 ${isQuickActionsOpen ? 'rotate-180' : ''}`} />
          </button>

          {isQuickActionsOpen && (
            <div className="absolute top-full right-0 mt-2 w-48 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg overflow-hidden z-50">
              {[
                { label: 'Add New Project', tab: 'project-master' },
                { label: 'Add Client', tab: 'client-master' },
                { label: 'Create Invoice', tab: 'create-invoice' },
                { label: 'Add Subordinate', tab: 'subordinate-master' },
              ].map(({ label, tab }) => (
                <button key={tab}
                  onClick={() => { setActiveTab(tab); setIsQuickActionsOpen(false); }}
                  className="w-full text-left px-4 py-2 text-sm text-secondary hover-item flex items-center gap-2">
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sync status pill — desktop only */}
        <div className="hidden sm:flex items-center gap-2">
          <div className="flex items-center gap-2 px-4 py-1.5 bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-full shadow-sm">
            {syncUI.icon}
            <span className={`text-[10px] font-black uppercase tracking-widest ${syncUI.color}`}>{syncUI.label}</span>
          </div>
          <button 
            onClick={pullFromCloud}
            disabled={syncStatus === 'loading' || syncStatus === 'syncing'}
            className="p-2 text-muted hover:text-indigo-600 transition-all active:rotate-180 disabled:opacity-50"
            title="Refresh Data from Cloud"
          >
            <RefreshCw size={18} className={syncStatus === 'loading' || syncStatus === 'syncing' ? 'animate-spin' : ''} />
          </button>
        </div>

        {/* Dark mode toggle — desktop only */}
        <button
          onClick={toggleDarkMode}
          aria-label="Toggle dark mode"
          className="hidden sm:block p-2 text-muted hover:text-indigo-600 transition-colors">
          {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
        </button>



        {/* Help — desktop only */}
        <button
          onClick={() => setIsHelpOpen(true)}
          aria-label="Help"
          className="hidden sm:block p-2 text-muted hover:text-indigo-600 transition-colors">
          <HelpCircle size={20} />
        </button>

        {/* ── Help Modal ── */}
        {isHelpOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-300">
            {/* Backdrop with Blur */}
            <div
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-md"
              onClick={() => setIsHelpOpen(false)}
            />

            {/* Modal Content */}
            <div className="relative bg-white dark:bg-slate-900 w-full max-w-4xl max-h-[90vh] rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col border border-white/20 animate-in zoom-in-95 duration-300">
              {/* Header */}
              <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-indigo-600 text-white">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
                    <HelpCircle size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black tracking-tight">System Guide & Features</h2>
                    <p className="text-white/70 text-sm font-medium">Master your Business Management System</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsHelpOpen(false)}
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors shadow-inner"
                >
                  <XCircle size={20} />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-10 space-y-12 custom-scrollbar">
                {/* Intro */}
                <div className="border-b border-slate-100 dark:border-slate-800 pb-10 space-y-6">
                  <div>
                    <h3 className="text-2xl font-black text-primary mb-4">Getting Started with FAS</h3>
                    <p className="text-secondary leading-relaxed text-lg">
                      This platform is designed to manage your entire business operation from a single interface.
                      Below is a detailed breakdown of how to use each core feature of the system.
                    </p>
                  </div>
                  
                  {/* Browser Recommendation */}
                  <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/50 p-5 rounded-2xl flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5">
                      <Bolt size={20} />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-primary uppercase tracking-tight">Important Browser Note</h4>
                      <p className="text-[13px] font-medium text-secondary leading-relaxed mt-1">
                        Certain security presets, visual customizations, and active sessions are inherently tied to the browser you set them up on. For the absolute best and most uninterrupted experience, <strong>we strongly recommend using Google Chrome</strong> and consistently returning to it.
                      </p>
                    </div>
                  </div>
                </div>

                {/* CRITICAL WARNING NOTE */}
                <div className="bg-rose-50 dark:bg-rose-900/10 border-2 border-rose-200 dark:border-rose-900/30 p-6 rounded-[2rem] flex items-center gap-6 animate-in zoom-in duration-500">
                  <div className="w-14 h-14 rounded-2xl bg-rose-100 dark:bg-rose-900/40 flex items-center justify-center text-rose-600 shrink-0 shadow-sm">
                    <AlertTriangle size={32} />
                  </div>
                  <div>
                    <h4 className="text-lg font-black text-rose-700 dark:text-rose-400 uppercase tracking-tight">Data Integrity Warning</h4>
                    <p className="text-sm font-medium text-rose-600/80 dark:text-rose-400/70 leading-relaxed">
                      Please exercise caution when modifying your database. <strong>Once a record is deleted or an existing entry is edited, the action is permanent and cannot be undone.</strong> Double-check all inputs before saving.
                    </p>
                  </div>
                </div>

                {/* Detailed Guide Sections */}
                <div className="space-y-12">
                  {/* 1. Dashboard Operations */}
                  <section className="animate-in slide-in-from-left duration-500">
                    <h4 className="text-xl font-black text-indigo-600 mb-6 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-sm">01</div>
                      Dashboard & Real-time Operations
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 ml-11">
                      <div className="space-y-3">
                        <p className="font-bold text-primary">Live Financial Metrics</p>
                        <p className="text-sm text-muted">The top section of the dashboard shows your <strong>Total Revenue</strong>, <strong>Received Cash Flow</strong>, and <strong>Pending Payments</strong>. These are calculated automatically from all your saved invoices.</p>
                      </div>
                      <div className="space-y-3">
                        <p className="font-bold text-primary">Project Tracking</p>
                        <p className="text-sm text-muted">Filter projects by <strong>Active</strong>, <strong>Pending</strong>, or <strong>On-Hold</strong> by clicking the metric cards. Use the search bar to find specific projects by title or team member name.</p>
                      </div>
                    </div>
                  </section>

                  {/* 2. Master Database */}
                  <section className="animate-in slide-in-from-left duration-700">
                    <h4 className="text-xl font-black text-violet-600 mb-6 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center text-sm">02</div>
                      Master Database Management
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 ml-11 text-sm text-muted leading-relaxed">
                      <div className="bg-slate-50 dark:bg-slate-800/40 p-6 rounded-3xl border border-slate-100 dark:border-slate-700/50">
                        <p className="font-bold text-primary mb-2">Adding Core Data</p>
                        <ul className="space-y-2 list-disc ml-4">
                          <li><strong>Client Master:</strong> Add your clients first to link them to projects and invoices.</li>
                          <li><strong>Subordinate Master:</strong> Register your team members or partners here.</li>
                          <li><strong>Project Master:</strong> Create detailed projects with specific budgets and assigned team members.</li>
                        </ul>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-800/40 p-6 rounded-3xl border border-slate-100 dark:border-slate-700/50">
                        <p className="font-bold text-primary mb-2">Data Relationships</p>
                        <p>The system is relational. This means once you add a client or team member, they become available globally. Updating a client's detail in the Master TAB will automatically reflect across all their linked projects and invoices.</p>
                      </div>
                    </div>
                  </section>

                  {/* 3. Invoicing & Billing */}
                  <section className="animate-in slide-in-from-left duration-1000">
                    <h4 className="text-xl font-black text-amber-600 mb-6 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center text-sm">03</div>
                      Billing, Invoicing & Financial Health
                    </h4>
                    <div className="space-y-6 ml-11">
                      <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl border border-amber-100 dark:border-amber-900/30 shadow-sm">
                        <p className="font-bold text-primary mb-3">Creating Professional Invoices</p>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
                          <div className="p-4 bg-amber-50 dark:bg-amber-900/10 rounded-2xl">
                            <p className="font-black text-amber-700 mb-1 leading-tight">STEP A: SELECT</p>
                            Choose a project. The system auto-loads client info and project details.
                          </div>
                          <div className="p-4 bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl">
                            <p className="font-black text-emerald-700 mb-1 leading-tight">STEP B: CALCULATE</p>
                            Add line items and set tax rates. The system handles the math instantly.
                          </div>
                          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/50 rounded-2xl">
                            <p className="font-black text-primary mb-1 leading-tight">STEP C: EXPORT</p>
                            Click "Save & Generate PDF" for a high-quality, professional invoice.
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                          <p className="font-bold text-primary mb-2 tracking-tight">P&L Tracker (Profit & Loss)</p>
                          <p className="text-sm text-muted">A monthly breakdown of your Earnings vs Expenses. Use this to verify your net monthly margin and identify operational costs.</p>
                        </div>
                        <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                          <p className="font-bold text-primary mb-2 tracking-tight">Ledger View</p>
                          <p className="text-sm text-muted">A centralized statement of all transactions. You can filter the ledger by specific clients or projects to track individual account status.</p>
                        </div>
                      </div>
                    </div>
                  </section>
                </div>
              </div>

              {/* Footer */}
              <div className="p-6 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex justify-center">
                <button
                  onClick={() => setIsHelpOpen(false)}
                  className="px-8 py-3 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest shadow-lg shadow-indigo-500/20 hover:scale-105 transition-all"
                >
                  Let's Get Started
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Profile avatar — always visible ── */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setActiveTab('my-business')}
          onKeyDown={(e) => e.key === 'Enter' && setActiveTab('my-business')}
          className="w-8 h-8 rounded-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 cursor-pointer overflow-hidden flex items-center justify-center hover:border-indigo-400 transition-all shadow-sm group"
        >
          {business?.logo_url ? (
            <img src={business.logo_url} className="w-full h-full object-cover group-hover:scale-110 transition-transform" alt="Business Logo" />
          ) : (
            <User size={16} className="text-slate-400" />
          )}
        </div>

        {/* ── MOBILE (<640px): 3-dot vertical menu ── */}
        <div className="relative sm:hidden" ref={mobileMenuRef}>
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="More options"
            aria-haspopup="true"
            aria-expanded={isMobileMenuOpen}
            className="p-2 rounded-lg text-muted hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <MoreVertical size={20} />
          </button>

          {isMobileMenuOpen && (
            <div className="absolute top-full right-0 mt-2 w-56 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">

              {/* Sync status row */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  {syncUI.icon}
                  <span className={`text-[10px] font-black uppercase tracking-widest ${syncUI.color}`}>{syncUI.label}</span>
                </div>
                <button onClick={() => { pullFromCloud(); setIsMobileMenuOpen(false); }} className="p-1 text-indigo-500">
                   <RefreshCw size={14} />
                </button>
              </div>

              {/* Quick actions */}
              <div className="border-b border-slate-100 dark:border-slate-700">
                <p className="px-4 pt-2.5 pb-1 text-[9px] font-black text-muted uppercase tracking-widest">Quick Actions</p>
                {[
                  { label: 'Add New Project', tab: 'project-master' },
                  { label: 'Add Client', tab: 'client-master' },
                  { label: 'Create Invoice', tab: 'invoice-master' },
                ].map(({ label, tab }) => (
                  <button key={tab}
                    onClick={() => { setActiveTab(tab); setIsMobileMenuOpen(false); }}
                    className="w-full text-left px-4 py-2 text-sm text-secondary hover-item flex items-center gap-2 shadow-inner border border-transparent hover:border-slate-100">
                    <Bolt size={13} className="text-indigo-400" /> {label}
                  </button>
                ))}
              </div>

              {/* Dark mode toggle */}
              <button
                onClick={() => { toggleDarkMode(); setIsMobileMenuOpen(false); }}
                className="w-full text-left px-4 py-3 text-sm text-secondary hover-item flex items-center gap-3 transition-colors">
                {isDarkMode ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} className="text-indigo-400" />}
                {isDarkMode ? 'Light Mode' : 'Dark Mode'}
              </button>

              {/* Help */}
              <button
                className="w-full text-left px-4 py-3 text-sm text-secondary hover-item flex items-center gap-3 transition-colors border-t border-slate-100 dark:border-slate-700">
                <HelpCircle size={16} className="text-muted" /> Help
              </button>


            </div>
          )}
        </div>

      </div>
    </header>
  );
};

export default Header;
