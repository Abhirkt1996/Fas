import React, { useState, useEffect } from 'react';
import {
  Users, Briefcase, Search,
  TrendingUp, Clock, CheckCircle2, PauseCircle,
  Rocket, User, FileBarChart2, ArrowRight, RefreshCw, XCircle
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';

const Dashboard = () => {
  const { projects, clients, subordinates, invoices, setActiveTab, syncStatus, pullFromCloud } = useAppContext();
  const [selectedStatus, setSelectedStatus] = useState('Active');
  const [search, setSearch] = useState('');
  const [stats, setStats] = useState({
    activeProjects: 0,
    pendingProjects: 0,
    onHoldProjects: 0,
    completedProjects: 0,
    clientsCount: 0,
    subordinatesCount: 0,
    projectsCount: 0,
    invoicesCount: 0
  });

  const [lastSyncTime, setLastSyncTime] = useState(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

  useEffect(() => {
    if (syncStatus === 'idle') {
      setLastSyncTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }
  }, [syncStatus]);

  useEffect(() => {
    const pList = Array.isArray(projects) ? projects : [];
    const cList = Array.isArray(clients) ? clients : [];
    const sList = Array.isArray(subordinates) ? subordinates : [];
    const iList = Array.isArray(invoices) ? invoices : [];

    setStats({
      activeProjects: pList.filter(p => p.status === 'Active' || p.status === 'Active Project').length,
      pendingProjects: pList.filter(p => p.status === 'Pending').length,
      onHoldProjects: pList.filter(p => p.status === 'On Hold').length,
      completedProjects: pList.filter(p => p.status === 'Completed').length,
      clientsCount: cList.length,
      subordinatesCount: sList.length,
      projectsCount: pList.length,
      invoicesCount: iList.length
    });
  }, [projects, clients, subordinates, invoices]);

  const metricCards = [
    { id: 'Active', label: 'ACTIVE PROJECTS', value: stats.activeProjects, icon: Rocket, color: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' },
    { id: 'Pending', label: 'PENDING PROJECTS', value: stats.pendingProjects, icon: Clock, color: 'bg-amber-500/10 text-amber-500 border-amber-500/20' },
    { id: 'On Hold', label: 'ON HOLD PROJECTS', value: stats.onHoldProjects, icon: PauseCircle, color: 'bg-rose-500/10 text-rose-500 border-rose-500/20' },
    { id: 'Completed', label: 'COMPLETED PROJECTS', value: stats.completedProjects, icon: CheckCircle2, color: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20' },
  ];

  const filteredProjects = (Array.isArray(projects) ? projects : []).filter(p => {
    const matchesStatus = p.status === selectedStatus || (selectedStatus === 'Active' && p.status === 'Active Project');
    const matchesSearch = [p.title, p.clientName, p.subName].some(v => v?.toLowerCase().includes(search.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  const masterCards = [
    { id: 'client-master', label: 'Client Master', count: stats.clientsCount, icon: User },
    { id: 'subordinate-master', label: 'Subordinate Master', count: stats.subordinatesCount, icon: Users },
    { id: 'project-master', label: 'Project Master', count: stats.projectsCount, icon: Briefcase },
    { id: 'invoice-master', label: 'Invoice Master', count: stats.invoicesCount, icon: FileBarChart2 },
  ];

  const getSyncStyles = () => {
    switch (syncStatus) {
      case 'loading':
      case 'syncing':
        return 'bg-amber-50 text-amber-600 border-amber-200 animate-pulse';
      case 'error':
        return 'bg-rose-50 text-rose-600 border-rose-200 shadow-lg shadow-rose-500/10';
      default:
        return 'bg-white dark:bg-[#161b33] text-muted border-slate-200 dark:border-slate-800';
    }
  };

  const getSyncIcon = () => {
    switch (syncStatus) {
      case 'loading':
      case 'syncing':
        return <RefreshCw size={14} className="text-amber-500 animate-spin" />;
      case 'error':
        return <XCircle size={14} className="text-rose-500" />;
      default:
        return <TrendingUp size={14} className="text-emerald-500" />;
    }
  };

  const getSyncLabel = () => {
    switch (syncStatus) {
      case 'loading': return 'Fetching Data...';
      case 'syncing': return 'Syncing Cloud...';
      case 'error':   return 'Connection Failed';
      default:        return `Last Synced: ${lastSyncTime}`;
    }
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-700 pb-10">
      {/* Top Header Row with Sync Status */}
      <div className="flex justify-between items-center sm:flex-row flex-col gap-4">
        <div>
          <h1 className="text-3xl font-black text-primary tracking-tight mb-1">Dashboard</h1>
          <p className="text-muted text-sm font-medium">Overview of your operations</p>
        </div>
        <div 
          onClick={() => syncStatus === 'error' && pullFromCloud()}
          title={syncStatus === 'error' ? 'Click to retry connection' : `Last updated at ${lastSyncTime}`}
          className={`flex items-center gap-2 text-[10px] font-bold px-4 py-2 rounded-full border transition-all duration-500 shadow-sm cursor-pointer ${getSyncStyles()}`}>
          <div className="relative flex items-center justify-center">
             {getSyncIcon()}
             {(syncStatus === 'loading' || syncStatus === 'syncing') && (
               <div className="absolute inset-0 bg-amber-400 blur-sm rounded-full opacity-50 animate-ping"></div>
             )}
          </div>
          <span className="uppercase tracking-widest flex items-center gap-1.5 leading-none">
            {getSyncLabel()}
          </span>
          {syncStatus === 'error' && (
            <div className="ml-1 px-1.5 py-0.5 bg-rose-600 text-white rounded text-[8px] animate-pulse">RETRY</div>
          )}
        </div>
      </div>

      {/* Metric Cards - Project Counts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {metricCards.map((card, index) => {
          const Icon = card.icon;
          const isActiveSelection = selectedStatus === card.id;
          return (
            <div
              key={index}
              onClick={() => setSelectedStatus(card.id)}
              className={`p-6 rounded-[2rem] border transition-all cursor-pointer group shadow-xl flex flex-col gap-4 ${isActiveSelection
                  ? 'bg-white dark:bg-slate-900 border-indigo-500 scale-[1.02] shadow-indigo-500/10'
                  : 'bg-white dark:bg-slate-900/40 border-slate-200 dark:border-slate-800/40 hover:border-indigo-400 dark:hover:border-slate-700 hover:bg-white shadow-sm transition-all'
                }`}
            >
              <div className="flex items-center gap-3">
                <div className={`${card.color} p-2.5 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform`}>
                  <Icon size={18} />
                </div>
                <span className={`text-[10px] font-black tracking-widest leading-none ${isActiveSelection ? 'text-primary' : 'text-muted'}`}>
                  {card.label}
                </span>
              </div>
              <h3 className={`text-4xl font-black ml-1 ${isActiveSelection ? 'text-indigo-600 dark:text-indigo-400' : 'text-primary'}`}>
                {card.value}
              </h3>
            </div>
          );
        })}
      </div>

      {/* Search Bar section starts here */}

      <div className="space-y-6">
        {/* Search Bar */}
        <div className="relative group">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-indigo-500 transition-colors" size={20} />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={`Search ${selectedStatus.toLowerCase()} projects...`}
            className="w-full bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl py-5 pl-16 pr-6 text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500/30 transition-all font-medium shadow-sm dark:shadow-inner"
          />
        </div>

        {/* Project Table */}
        <div className="bg-white dark:bg-slate-900/60 rounded-[2rem] overflow-hidden border border-[#E5E7EB] dark:border-slate-800/40 shadow-sm transition-all">
          <div className="grid grid-cols-5 p-6 text-[10px] font-black text-muted uppercase tracking-[0.2em] border-b border-[#F3F4F6] dark:border-white/5">
            <div>PROJECT NAME</div>
            <div>CLIENT NAME</div>
            <div>TEAM MEMBER</div>
            <div>BUDGET</div>
            <div className="text-right">DETAILS</div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-white/5">
            {filteredProjects.length > 0 ? (
              filteredProjects.map((p, i) => (
                <div key={p.projID || i} className="grid grid-cols-5 p-6 items-center text-sm font-medium hover:bg-white dark:hover:bg-indigo-500/5 transition-colors animate-in fade-in slide-in-from-left duration-300 border-b border-transparent hover:border-[#E5E7EB] hover:shadow-sm">
                  <div className="text-primary font-black uppercase tracking-tight truncate pr-4">{p.title}</div>
                  <div className="text-secondary font-bold truncate pr-4">{p.clientName}</div>
                  <div className="text-muted truncate pr-4">{p.subName || 'Unassigned'}</div>
                  <div className="text-indigo-600 dark:text-indigo-400 font-black">₹{(parseFloat(p.budget) || 0).toLocaleString()}</div>
                  <div className="flex justify-end">
                    <div className="px-3 py-1 bg-slate-100 dark:bg-slate-800/50 rounded-lg text-[10px] font-black text-secondary uppercase tracking-widest border border-slate-200 dark:border-slate-700/50">
                      {p.status}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-20 flex flex-col items-center justify-center gap-4">
                <Briefcase size={48} className="text-muted opacity-20 animate-pulse" />
                <p className="text-muted font-bold uppercase text-xs tracking-widest">No {selectedStatus.toLowerCase()} projects found</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Middle Grid: Invoices and Team */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900/60 rounded-[2rem] border border-slate-200 dark:border-slate-800/40 p-8 shadow-xl">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <FileBarChart2 size={20} className="text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-lg font-bold text-primary">Recent Invoices</h3>
            </div>
            <button
              onClick={() => setActiveTab('saved-bills')}
              className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 flex items-center gap-2 uppercase tracking-widest transition-colors font-bold group">
              VIEW ALL <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
          <div className="space-y-4">
            {(Array.isArray(invoices) ? invoices : []).length > 0 ? (
              (Array.isArray(invoices) ? invoices : []).slice(0, 5).map((inv, i) => (
                <div key={inv.invoiceNumber || i} className="flex items-center justify-between p-4 bg-white dark:bg-slate-800/40 rounded-2xl border border-[#E5E7EB] dark:border-slate-700/50 shadow-sm">
                  <div>
                    <p className="text-sm font-black text-primary leading-none">{inv.invoiceNumber}</p>
                    <p className="text-[10px] font-bold text-muted uppercase mt-1">{inv.clientName}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-black text-emerald-600">₹{(parseFloat(inv.grandTotal) || 0).toLocaleString()}</p>
                    <p className="text-[9px] font-bold text-muted uppercase tracking-widest mt-0.5">{inv.paymentStatus}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-muted opacity-50 gap-2">
                <p className="italic text-lg font-medium">No invoices yet</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900/60 rounded-[2rem] border border-slate-200 dark:border-slate-800/40 p-8 shadow-xl">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <Users size={20} className="text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-lg font-bold text-primary">Team Members</h3>
            </div>
            <button
              onClick={() => setActiveTab('subordinate-master')}
              className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 flex items-center gap-2 uppercase tracking-widest transition-colors font-bold group">
              VIEW ALL <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
          <div className="space-y-4">
            {(Array.isArray(subordinates) ? subordinates : []).length > 0 ? (
              (Array.isArray(subordinates) ? subordinates : []).slice(0, 5).map((sub, i) => (
                <div key={sub.subordinateID || i} className="flex items-center gap-3 p-4 bg-white dark:bg-slate-800/40 rounded-2xl border border-[#E5E7EB] dark:border-slate-700/50 shadow-sm">
                  <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black text-lg">
                    {sub.name?.[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-black text-primary leading-none">{sub.name}</p>
                    <p className="text-[10px] font-bold text-muted uppercase mt-1">{sub.role || 'Member'}</p>
                  </div>
                  <div className="ml-auto">
                    <p className="text-[9px] font-black font-mono text-indigo-500 uppercase tracking-widest">{sub.subordinateID}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-muted opacity-50 gap-2">
                <p className="italic text-lg font-medium">No team members yet</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Action Cards (Masters) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {masterCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div
              key={index}
              onClick={() => setActiveTab(card.id)}
              className="bg-white dark:bg-slate-900/60 p-8 rounded-[2rem] border border-slate-200 dark:border-slate-800/40 hover:bg-white hover:border-indigo-400 transition-all group cursor-pointer text-center flex flex-col items-center gap-4 shadow-xl"
            >
              <div className="w-20 h-20 rounded-full bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 group-hover:scale-105 transition-transform group-hover:bg-indigo-500/10 shadow-sm border border-[#E5E7EB] dark:border-slate-800 flex items-center justify-center">
                <Icon size={32} />
              </div>
              <div>
                <h4 className="font-bold text-primary text-md mb-0.5">{card.label}</h4>
                <p className="text-[10px] text-muted font-bold uppercase tracking-widest">{card.count} records</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Dashboard;


