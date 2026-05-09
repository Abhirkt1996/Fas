import { useState, useEffect } from 'react'
import Header from './components/Header'
import Sidebar from './components/Sidebar'
import Dashboard from './components/tabs/Dashboard'
import ClientMaster from './components/tabs/ClientMaster'
import ProjectMaster from './components/tabs/ProjectMaster'
import InvoiceMaster from './components/tabs/InvoiceMaster'
import SubordinateMaster from './components/tabs/SubordinateMaster'
import CreateInvoice from './components/tabs/CreateInvoice'
import SavedBills from './components/tabs/SavedBills'
import MyBusiness from './components/tabs/MyBusiness'
import Settings from './components/tabs/Settings'
import PnLTracker from './components/tabs/PnLTracker'
import LedgerView from './components/tabs/LedgerView'
import { storage } from './utils/storage'
import { useAppContext } from './context/AppContext'
import { useAppearance } from './context/AppearanceContext'
import FloatingButton from './components/tasks/FloatingButton'
import './App.css'

import {
  Users, User, ClipboardList, FileText,
  ArrowRight, Layout, Loader2
} from 'lucide-react'

function App() {
  const { activeTab, setActiveTab, isLoading, syncStatus: ctxSyncStatus } = useAppContext()
  const { themeMode, setThemeMode } = useAppearance()
  const isDarkMode = themeMode === 'dark'
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const { business } = useAppContext()



  useEffect(() => {
    document.title = business?.name ? `${business.name} | Dashboard` : 'FAS - Professional Management';
  }, [business?.name]);

  if (isLoading) {
    return (
      <div className={`min-h-screen flex items-center justify-center bg-white dark:bg-[#0f0f12] ${isDarkMode ? 'dark' : ''}`}>
        <div className="flex flex-col items-center gap-6 animate-in fade-in zoom-in duration-500">
          <div className="relative">
            <div className="w-24 h-24 rounded-[2rem] bg-indigo-600/10 flex items-center justify-center animate-pulse">
              <Loader2 className="text-indigo-600 animate-spin" size={48} />
            </div>
            <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-emerald-500 border-4 border-white dark:border-[#0f0f12] shadow-lg shadow-emerald-500/20" />
          </div>
          <div className="text-center">
            <h2 className="text-xl font-black text-primary uppercase tracking-tighter">{business?.name || 'FAS'}</h2>
            <p className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.3em] mt-2 animate-pulse">Syncing Cloud Database...</p>
          </div>
        </div>
      </div>
    );
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case 'master-tab':
        return (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
                <Layout size={24} />
              </div>
              <div>
                <h1 className="text-3xl font-black text-primary tracking-tight">Master Database Overview</h1>
                <p className="text-sm font-bold text-muted uppercase tracking-widest mt-1">Management Launchpad</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { id: 'client-master', label: 'Client Master', desc: 'Manage client profiles and history', icon: User, color: 'text-blue-500', bg: 'bg-blue-500/10' },
                { id: 'subordinate-master', label: 'Subordinate Master', desc: 'Track team and business data', icon: Users, color: 'text-purple-500', bg: 'bg-purple-500/10' },
                { id: 'project-master', label: 'Project Master', desc: 'Control project budgets and status', icon: ClipboardList, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
                { id: 'invoice-master', label: 'Invoice Master', desc: 'Monitor payments and receivables', icon: FileText, color: 'text-rose-500', bg: 'bg-rose-500/10' },
                { id: 'create-invoice', label: 'Create Invoice', desc: 'Generate new bills and receipts', icon: ClipboardList, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
              ].map((card, i) => (
                <button
                  key={card.id}
                  onClick={() => setActiveTab(card.id)}
                  style={{ animationDelay: `${i * 100}ms` }}
                  className="group p-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2.5rem] text-left hover:border-indigo-500/50 hover:shadow-2xl hover:shadow-indigo-500/10 transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 zoom-in-95 fill-mode-both"
                >
                  <div className={`w-14 h-14 rounded-2xl ${card.bg} ${card.color} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                    <card.icon size={28} />
                  </div>
                  <h3 className="text-lg font-black text-primary mb-2 group-hover:text-indigo-500 transition-colors">{card.label}</h3>
                  <p className="text-sm text-secondary font-medium mb-6 leading-relaxed">{card.desc}</p>
                  <div className="flex items-center gap-2 text-xs font-black text-indigo-500 uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-all translate-x-[-10px] group-hover:translate-x-0">
                    Open Module <ArrowRight size={14} />
                  </div>
                </button>
              ))}
            </div>

            <div className="p-8 bg-indigo-600/5 border border-indigo-500/20 rounded-[3rem] flex items-center justify-between animate-in fade-in slide-in-from-bottom-2 duration-1000">
              <div className="flex items-center gap-6">
                <div className="p-4 bg-indigo-600 rounded-2xl text-white">
                  <FileText size={24} />
                </div>
                <div>
                  <p className="text-sm font-bold text-indigo-400 uppercase tracking-widest">Financial Health</p>
                  <p className="text-xs text-secondary mt-1">Check P&L Tracker for detailed historical performance analysis</p>
                </div>
              </div>
              <button onClick={() => setActiveTab('pnl-tracker-tab')} className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-[0.2em] shadow-lg shadow-indigo-500/30 hover:bg-indigo-700 transition-all">
                Open P&L
              </button>
            </div>
          </div>
        )
      case 'top-dash': return <Dashboard />
      case 'client-master': return <ClientMaster />
      case 'project-master': return <ProjectMaster />
      case 'invoice-master': return <InvoiceMaster />
      case 'subordinate-master': return <SubordinateMaster />
      case 'create-invoice': return <CreateInvoice />
      case 'saved-bills': return <SavedBills />
      case 'my-business': return <MyBusiness />
      case 'settings-tab': return <Settings />
      case 'pnl-tracker-tab': return <PnLTracker />
      case 'ledger-view': return <LedgerView />
      default: return null
    }
  }

  return (
    <div className={`main-wrapper h-screen flex flex-col overflow-hidden ${isDarkMode ? 'dark' : ''}`}>
      <Header
        toggleDrawer={() => setIsDrawerOpen(!isDrawerOpen)}
        setActiveTab={setActiveTab}
        isDarkMode={isDarkMode}
        toggleDarkMode={() => setThemeMode(isDarkMode ? 'light' : 'dark')}
        syncStatus={ctxSyncStatus}
      />

      <Sidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab)
          setIsDrawerOpen(false)
        }}
      />

      <div className="content-container flex-1 flex overflow-hidden">
        <main className="results-area flex-1 overflow-y-auto p-4 md:p-8 transition-colors duration-300">
          <div className="max-w-7xl mx-auto h-full">
            {renderTabContent()}
          </div>
        </main>
      </div>

      <FloatingButton />
    </div>
  )
}

export default App
