import React, { useState, useMemo } from 'react';
import { 
  TrendingUp, TrendingDown, IndianRupee, 
  RotateCcw, Edit3
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';

const MONTHS = [
  'April', 'May', 'June', 'July', 'August', 'September', 
  'October', 'November', 'December', 'January', 'February', 'March'
];

const PnLTracker = () => {
  const { projects } = useAppContext();
  
  // Dynamically compute available Financial Years from project data
  const availableFYs = useMemo(() => {
    const fys = new Set();
    const pList = Array.isArray(projects) ? projects : [];
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentFY = now.getMonth() >= 3 
      ? `${currentYear}-${(currentYear + 1).toString().slice(-2)}`
      : `${currentYear - 1}-${currentYear.toString().slice(-2)}`;
    
    fys.add(currentFY);

    pList.forEach(p => {
      if (p && p.createdDate) {
        const d = new Date(p.createdDate);
        const y = d.getFullYear();
        const m = d.getMonth() + 1;
        const fy = m >= 4 
          ? `${y}-${(y + 1).toString().slice(-2)}`
          : `${y - 1}-${y.toString().slice(-2)}`;
        fys.add(fy);
      }
    });

    return Array.from(fys).sort((a, b) => b.localeCompare(a)); // Descending
  }, [projects]);

  const [selectedFY, setSelectedFY] = useState(availableFYs[0] || '2025-26');
  const [selectedMonths, setSelectedMonths] = useState(['April']);

  const toggleMonth = (m) => {
    setSelectedMonths(prev => 
      prev.includes(m) 
        ? (prev.length > 1 ? prev.filter(x => x !== m) : prev) 
        : [...prev, m].sort((a,b) => MONTHS.indexOf(a) - MONTHS.indexOf(b))
    );
  };

  // Compute Financials per month
  const financialsByMonth = useMemo(() => {
    const data = {};
    const pList = Array.isArray(projects) ? projects : [];
    const [fyStart] = selectedFY.split('-').map(Number);
    const fyEnd = fyStart + 1;

    selectedMonths.forEach(mName => {
      const monthMap = {
        'April': 4, 'May': 5, 'June': 6, 'July': 7, 
        'August': 8, 'September': 9, 'October': 10, 'November': 11, 'December': 12,
        'January': 1, 'February': 2, 'March': 3
      };
      const targetMonth = monthMap[mName];
      const targetYear = targetMonth >= 4 ? fyStart : fyEnd;

      const filtered = pList.filter(p => {
        if (!p || !p.createdDate) return false;
        const d = new Date(p.createdDate);
        return (d.getFullYear() === targetYear && (d.getMonth() + 1) === targetMonth);
      });

      const revenue = {
        projectBudget: filtered.reduce((sum, p) => sum + (parseFloat(p.budget) || 0), 0),
        otherIncome: 0,
      };
      revenue.total = revenue.projectBudget + revenue.otherIncome;

      const expenses = {
        subCharge: filtered.reduce((sum, p) => sum + (parseFloat(p.netPayable) || 0), 0),
        otherExpenses: 0,
      };
      expenses.total = expenses.subCharge + expenses.otherExpenses;

      data[mName] = { revenue, expenses, netIncome: revenue.total - expenses.total };
    });

    const grandTotals = {
      revenue: { projectBudget: 0, otherIncome: 0, total: 0 },
      expenses: { subCharge: 0, otherExpenses: 0, total: 0 },
      netIncome: 0
    };

    Object.values(data).forEach(m => {
      grandTotals.revenue.projectBudget += m.revenue.projectBudget;
      grandTotals.revenue.total += m.revenue.total;
      grandTotals.expenses.subCharge += m.expenses.subCharge;
      grandTotals.expenses.total += m.expenses.total;
      grandTotals.netIncome += m.netIncome;
    });

    return { monthly: data, total: grandTotals };
  }, [projects, selectedFY, selectedMonths]);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-primary tracking-tight">Comparative P&L Tracker</h1>
          <p className="text-sm font-bold text-muted mt-1 uppercase tracking-widest">Side-by-side performance analysis</p>
        </div>
        
        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-muted uppercase tracking-widest">Financial Year</label>
            <select 
              value={selectedFY} 
              onChange={(e) => setSelectedFY(e.target.value)}
              className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white text-xs font-bold rounded-lg px-4 py-2 outline-none focus:ring-1 focus:ring-indigo-500 w-32 shadow-sm"
            >
              {availableFYs.map(fy => <option key={fy} value={fy}>{fy}</option>)}
            </select>
          </div>
          <button onClick={() => setSelectedMonths(['April'])} className="p-2.5 bg-rose-600/20 text-rose-400 border border-rose-600/30 rounded-lg hover:bg-rose-600/30 transition-all">
            <RotateCcw size={18} />
          </button>
        </div>
      </div>

      {/* Month Selector Strip */}
      <div className="bg-white dark:bg-slate-900/40 p-1.5 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-wrap gap-1.5 overflow-x-auto scrollbar-hide shadow-sm shadow-indigo-500/5">
        {MONTHS.map(m => {
          const isActive = selectedMonths.includes(m);
          return (
            <button
              key={m}
              onClick={() => toggleMonth(m)}
              className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                isActive 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' 
                  : 'text-[#6B7280] bg-white dark:bg-transparent hover:bg-[#F3F4F6] dark:hover:bg-slate-800 hover:text-[#0F172A] dark:hover:text-slate-300'
              } shadow-sm border border-slate-100 dark:border-slate-800`}
            >
              {m}
            </button>
          );
        })}
      </div>

      {/* Comparative Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[1000px]">
          <thead>
            <tr className="bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
              <th className="px-6 py-4 text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest sticky left-0 bg-slate-50 dark:bg-slate-800 z-10 border-r border-slate-200 dark:border-slate-800">P&L Component</th>
              {selectedMonths.map(m => (
                <th key={m} className="px-6 py-4 text-[10px] font-black text-slate-600 dark:text-slate-300 uppercase tracking-widest text-center border-r border-slate-100 dark:border-slate-800">{m}</th>
              ))}
              <th className="px-6 py-4 text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest text-right">Grand Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/5">
            {/* Revenue Section */}
            <tr className="bg-white dark:bg-indigo-500/10 border-b border-slate-100 dark:border-indigo-900/50">
              <td className="px-6 py-3 text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.2em] sticky left-0 bg-white dark:bg-slate-900 z-20 border-r border-slate-100 dark:border-indigo-900/50">Revenue Summary</td>
              {selectedMonths.map(m => <td key={m} className="border-r border-slate-100 dark:border-indigo-900/10"></td>)}
              <td className="bg-slate-50/30 dark:bg-indigo-500/5"></td>
            </tr>
            <tr className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors group">
              <td className="px-6 py-4 text-xs font-bold text-slate-700 dark:text-slate-300 sticky left-0 bg-white dark:bg-slate-900 z-10 border-r border-slate-100 dark:border-slate-800 group-hover:bg-slate-50 dark:group-hover:bg-slate-800 transition-colors">Project Revenue</td>
              {selectedMonths.map(m => (
                <td key={m} className="px-6 py-4 text-xs text-center text-slate-600 dark:text-slate-400 border-r border-slate-100 dark:border-slate-800/50">₹{(financialsByMonth.monthly[m].revenue.projectBudget).toLocaleString()}</td>
              ))}
              <td className="px-6 py-4 text-xs font-black text-right text-indigo-600 dark:text-indigo-400">₹{financialsByMonth.total.revenue.projectBudget.toLocaleString()}</td>
            </tr>
            <tr className="bg-white dark:bg-indigo-500/5 border-t border-slate-100 dark:border-indigo-900/30">
              <td className="px-6 py-4 text-xs font-black text-indigo-600 dark:text-indigo-400 sticky left-0 bg-white dark:bg-[#1a1c2e] z-10 border-r border-slate-100 dark:border-indigo-900/30">Total Revenue</td>
              {selectedMonths.map(m => (
                <td key={m} className="px-6 py-4 text-xs font-black text-center text-indigo-600 dark:text-indigo-400 border-r border-slate-100 dark:border-indigo-900/10">₹{(financialsByMonth.monthly[m].revenue.total).toLocaleString()}</td>
              ))}
              <td className="px-6 py-4 text-xs font-black text-right text-indigo-600 dark:text-indigo-400 bg-indigo-50/20 dark:bg-indigo-900/20">₹{financialsByMonth.total.revenue.total.toLocaleString()}</td>
            </tr>

            {/* Expenses Section */}
            <tr className="bg-white dark:bg-rose-500/10 border-b border-slate-100 dark:border-rose-900/50">
              <td className="px-6 py-3 text-[10px] font-black text-rose-600 dark:text-rose-300 uppercase tracking-[0.2em] sticky left-0 bg-white dark:bg-slate-900/90 z-20 border-r border-slate-100 dark:border-rose-900/50">Operational Expenses</td>
              {selectedMonths.map(m => <td key={m} className="border-r border-slate-100 dark:border-rose-900/10"></td>)}
              <td className="bg-slate-50/30 dark:bg-rose-500/5"></td>
            </tr>
            <tr className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors group">
              <td className="px-6 py-4 text-xs font-bold text-slate-700 dark:text-slate-300 sticky left-0 bg-white dark:bg-slate-900 z-10 border-r border-slate-100 dark:border-slate-800 group-hover:bg-slate-50 dark:group-hover:bg-slate-800 transition-colors">Net Payable (Subordinate)</td>
              {selectedMonths.map(m => (
                <td key={m} className="px-6 py-4 text-xs text-center text-slate-600 dark:text-slate-400 border-r border-slate-100 dark:border-slate-800/50">₹{(financialsByMonth.monthly[m].expenses.subCharge).toLocaleString()}</td>
              ))}
              <td className="px-6 py-4 text-xs font-black text-right text-rose-600 dark:text-rose-400">₹{financialsByMonth.total.expenses.subCharge.toLocaleString()}</td>
            </tr>
            <tr className="bg-white dark:bg-rose-500/5 border-t border-slate-100 dark:border-rose-900/30">
              <td className="px-6 py-4 text-xs font-black text-rose-600 dark:text-rose-400 sticky left-0 bg-white dark:bg-[#2e1a1a] z-10 border-r border-slate-100 dark:border-rose-900/30">Total Expenses</td>
              {selectedMonths.map(m => (
                <td key={m} className="px-6 py-4 text-xs font-black text-center text-rose-600 dark:text-rose-400 border-r border-slate-100 dark:border-rose-900/10">₹{(financialsByMonth.monthly[m].expenses.total).toLocaleString()}</td>
              ))}
              <td className="px-6 py-4 text-xs font-black text-right text-rose-600 dark:text-rose-400 bg-rose-50/20 dark:bg-rose-900/20">₹{financialsByMonth.total.expenses.total.toLocaleString()}</td>
            </tr>

            {/* Net Income Section */}
            <tr className="bg-emerald-600 dark:bg-emerald-600 text-white border-t-4 border-slate-200 dark:border-slate-800 shadow-xl">
              <td className="px-6 py-6 text-sm font-black text-white sticky left-0 bg-emerald-600 dark:bg-emerald-600 z-30 border-r border-white/20 uppercase tracking-[0.2em]">Net Profit / Loss</td>
              {selectedMonths.map(m => (
                <td key={m} className="px-6 py-6 text-sm font-black text-center text-white border-r border-white/10">₹{(financialsByMonth.monthly[m].netIncome).toLocaleString()}</td>
              ))}
              <td className="px-6 py-6 text-base font-black text-right text-white bg-emerald-700 dark:bg-emerald-700">₹{financialsByMonth.total.netIncome.toLocaleString()}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PnLTracker;
