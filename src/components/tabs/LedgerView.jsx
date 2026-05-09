import React, { useState, useMemo, useCallback } from 'react';
import {
  BookOpen, User, Users, Search,
  ArrowUpRight, ArrowDownLeft, IndianRupee, Calendar, Filter,
  ChevronRight, ReceiptText, Wallet, AlertCircle, Printer
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';

// ─── Helpers ─────────────────────────────────────────────────────────────────
const fmt = (n) =>
  (parseFloat(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const TYPE_CONFIG = {
  Invoice: {
    icon: ReceiptText,
    rowBg: 'hover:bg-rose-50/40 dark:hover:bg-rose-900/10',
    badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/20 dark:text-rose-400 dark:border-rose-800',
  },
  Payment: {
    icon: Wallet,
    rowBg: 'hover:bg-emerald-50/40 dark:hover:bg-emerald-900/10',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800',
  },
};

// ─── Print helper ─────────────────────────────────────────────────────────────
const triggerPrint = ({ entity, entityType, entries, summary, dateFrom, dateTo, business }) => {
  const businessName = business?.businessName || business?.name || 'BOS — Business OS';
  const periodLabel  = dateFrom || dateTo
    ? `Period: ${dateFrom || '—'} to ${dateTo || '—'}`
    : 'All Periods';
  const printDate = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const entityLabel = entityType === 'client' ? 'Client' : 'Subordinate';

  const rows = entries.map((e, i) => {
    const typeColor = e.type === 'Invoice' ? '#dc2626' : '#059669';
    const balColor  = e.balance > 0 ? '#d97706' : '#059669';
    return `
      <tr style="border-bottom:1px solid #e2e8f0; ${i % 2 === 0 ? 'background:#f8fafc;' : ''}">
        <td style="padding:8px 10px; font-size:11px; white-space:nowrap;">${e.date}</td>
        <td style="padding:8px 10px;">
          <span style="display:inline-block; padding:2px 8px; border-radius:4px; font-size:9px; font-weight:900; letter-spacing:.05em; text-transform:uppercase; color:${typeColor}; background:${e.type === 'Invoice' ? '#fff1f2' : '#ecfdf5'}; border:1px solid ${e.type === 'Invoice' ? '#fecaca' : '#bbf7d0'}">
            ${e.type}
          </span>
        </td>
        <td style="padding:8px 10px; font-family:monospace; font-size:11px; font-weight:700; color:#4f46e5;">${e.refNo}</td>
        <td style="padding:8px 10px; font-size:11px; color:#94a3b8; font-style:italic;">${e.note || '—'}</td>
        <td style="padding:8px 10px; text-align:right; font-size:12px; font-weight:900; color:${e.debit > 0 ? '#dc2626' : '#cbd5e1'};">${e.debit > 0 ? '₹' + fmt(e.debit) : '—'}</td>
        <td style="padding:8px 10px; text-align:right; font-size:12px; font-weight:900; color:${e.credit > 0 ? '#059669' : '#cbd5e1'};">${e.credit > 0 ? '₹' + fmt(e.credit) : '—'}</td>
        <td style="padding:8px 10px; text-align:right; font-size:12px; font-weight:900; color:${balColor};">
          ₹${fmt(Math.abs(e.balance))} <span style="font-size:9px; opacity:.7;">${e.balance > 0 ? 'Dr' : 'Cr'}</span>
        </td>
      </tr>`;
  }).join('');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <title>Ledger — ${entity?.name || entity?.clientName || ''}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Segoe UI', Arial, sans-serif;
      color: #1e293b;
      background: #fff;
      padding: 32px 40px;
    }
    @media print {
      body { padding: 16px; }
      .no-print { display: none; }
    }
    .header-bar { background: #4f46e5; color: #fff; border-radius: 12px; padding: 20px 28px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-start; }
    .header-bar h1 { font-size: 22px; font-weight: 900; letter-spacing: -.5px; }
    .header-bar p  { font-size: 11px; opacity: .75; margin-top: 4px; }
    .header-bar .right { text-align: right; }
    .header-bar .right .entity { font-size: 18px; font-weight: 900; letter-spacing: -.3px; }
    .header-bar .right .id { font-size: 10px; opacity: .7; margin-top: 2px; font-family: monospace; }
    .summary { display: grid; grid-template-columns: repeat(3,1fr); gap: 12px; margin-bottom: 24px; }
    .sum-card { border-radius: 10px; padding: 14px 18px; }
    .sum-card.debit  { background: #fff1f2; border: 1px solid #fecaca; }
    .sum-card.credit { background: #ecfdf5; border: 1px solid #bbf7d0; }
    .sum-card.net    { background: #fffbeb; border: 1px solid #fde68a; }
    .sum-card .lbl { font-size: 9px; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; color: #94a3b8; }
    .sum-card .val { font-size: 20px; font-weight: 900; margin-top: 4px; }
    .sum-card.debit  .val { color: #dc2626; }
    .sum-card.credit .val { color: #059669; }
    .sum-card.net    .val { color: #d97706; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    thead tr { background: #1e293b; }
    thead th { padding: 11px 10px; text-align: left; font-size: 9px; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; color: #94a3b8; }
    thead th:last-child, thead th:nth-child(5), thead th:nth-child(6) { text-align: right; }
    .totals td { background: #0f172a; color: #fff; padding: 10px; font-weight: 900; font-size: 12px; }
    .footer { margin-top: 24px; text-align: right; font-size: 10px; color: #94a3b8; }
    .period-badge { display: inline-block; margin-bottom: 16px; padding: 4px 12px; background: #f1f5f9; border-radius: 6px; font-size: 10px; color: #64748b; font-weight: 700; }
    .print-btn { display: block; margin: 0 auto 24px; padding: 10px 28px; background: #4f46e5; color: #fff; border: none; border-radius: 8px; font-size: 13px; font-weight: 700; cursor: pointer; letter-spacing: .05em; }
    .print-btn:hover { background: #4338ca; }
  </style>
</head>
<body>
  <button class="print-btn no-print" onclick="window.print()">🖨️ Print / Save as PDF</button>

  <div class="header-bar">
    <div>
      <h1>${businessName}</h1>
      <p>Ledger Statement · ${entityLabel} Account</p>
    </div>
    <div class="right">
      <div class="entity">${entity?.[Object.keys(entity || {}).find(k => k.toLowerCase().includes('name'))] || '—'}</div>
      <div class="id">${entries[0]?.clientName || ''} · ID: ${entity?.[entityType === 'client' ? 'clientID' : 'subordinateID'] || ''}</div>
      <div class="id" style="margin-top:4px;">Printed: ${printDate}</div>
    </div>
  </div>

  <div class="period-badge">📅 ${periodLabel} · ${entries.length} Entries</div>

  <div class="summary">
    <div class="sum-card debit">
      <div class="lbl">Total Debit (Invoiced)</div>
      <div class="val">₹${fmt(summary.totalDebit)}</div>
    </div>
    <div class="sum-card credit">
      <div class="lbl">Total Credit (Received)</div>
      <div class="val">₹${fmt(summary.totalCredit)}</div>
    </div>
    <div class="sum-card net">
      <div class="lbl">Net Balance Due</div>
      <div class="val">₹${fmt(Math.abs(summary.netBalance))} <span style="font-size:12px;">${summary.netBalance > 0 ? 'Dr' : 'Cr'}</span></div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Type</th>
        <th>Reference No</th>
        <th>Note</th>
        <th style="text-align:right">Debit (₹)</th>
        <th style="text-align:right">Credit (₹)</th>
        <th style="text-align:right">Running Balance</th>
      </tr>
    </thead>
    <tbody>
      ${rows || '<tr><td colspan="7" style="text-align:center;padding:24px;color:#94a3b8;">No entries found.</td></tr>'}
      ${entries.length > 0 ? `
      <tr class="totals">
        <td colspan="4" style="font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#94a3b8;">Total / Closing Balance</td>
        <td style="text-align:right;color:#f87171;">₹${fmt(summary.totalDebit)}</td>
        <td style="text-align:right;color:#34d399;">₹${fmt(summary.totalCredit)}</td>
        <td style="text-align:right;color:${summary.netBalance > 0 ? '#fbbf24' : '#34d399'};">
          ₹${fmt(Math.abs(summary.netBalance))} <span style="font-size:9px;opacity:.7;">${summary.netBalance > 0 ? 'Dr' : 'Cr'}</span>
        </td>
      </tr>` : ''}
    </tbody>
  </table>

  <div class="footer">
    Generated by ${businessName} · ${printDate}
  </div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=1000,height=700');
  if (win) {
    win.document.write(html);
    win.document.close();
    win.focus();
  }
};

// ─── Ledger View ─────────────────────────────────────────────────────────────
const LedgerView = () => {
  const { clients, subordinates, getLedger, business } = useAppContext();

  const [entityType, setEntityType] = useState('client');
  const [selectedID, setSelectedID] = useState('');
  const [dateFrom,   setDateFrom]   = useState('');
  const [dateTo,     setDateTo]     = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [search,     setSearch]     = useState('');

  const entityList    = entityType === 'client' ? clients : subordinates;
  const entityIdKey   = entityType === 'client' ? 'clientID'   : 'subordinateID';
  const entityNameKey = entityType === 'client' ? 'clientName' : 'name';

  const selectedEntity = useMemo(
    () => entityList.find(e => e[entityIdKey] === selectedID),
    [entityList, selectedID, entityIdKey]
  );

  const rawEntries = useMemo(() => {
    if (!selectedID) return [];
    const filters = {};
    if (entityType === 'client') filters.clientID = selectedID;
    else filters.subordinateID = selectedID;
    return getLedger(filters);
  }, [selectedID, entityType, getLedger]);

  const entries = useMemo(() => rawEntries.filter(entry => {
    if (dateFrom && entry.date < dateFrom) return false;
    if (dateTo   && entry.date > dateTo)   return false;
    if (typeFilter !== 'All' && entry.type !== typeFilter) return false;
    if (search && ![entry.refNo, entry.clientName, entry.note]
      .some(v => v?.toLowerCase().includes(search.toLowerCase()))) return false;
    return true;
  }), [rawEntries, dateFrom, dateTo, typeFilter, search]);

  const summary = useMemo(() => {
    const totalDebit  = entries.reduce((s, e) => s + e.debit,  0);
    const totalCredit = entries.reduce((s, e) => s + e.credit, 0);
    const netBalance  = totalDebit - totalCredit;
    return { totalDebit, totalCredit, netBalance };
  }, [entries]);

  const clearFilters = () => { setDateFrom(''); setDateTo(''); setTypeFilter('All'); setSearch(''); };

  const handlePrint = useCallback(() => {
    triggerPrint({ entity: selectedEntity, entityType, entries, summary, dateFrom, dateTo, business });
  }, [selectedEntity, entityType, entries, summary, dateFrom, dateTo, business]);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* ── Page Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-violet-600 flex items-center justify-center text-white shadow-lg shadow-violet-500/20">
            <BookOpen size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-primary tracking-tight">Ledger View</h1>
            <p className="text-xs font-bold text-muted uppercase tracking-widest mt-0.5">
              Transaction Register · Tally-Style
            </p>
          </div>
        </div>

        {/* Print button — only shown when an account is selected with data */}
        {selectedID && entries.length > 0 && (
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-6 py-2.5 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-sm font-black shadow-lg shadow-violet-200 dark:shadow-none transition-all active:scale-95 whitespace-nowrap"
          >
            <Printer size={16} /> Print Ledger
          </button>
        )}
      </div>

      {/* ── Entity Selector ── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <p className="text-[10px] font-black text-muted uppercase tracking-widest flex items-center gap-1.5">
          <Filter size={11} /> Select Ledger Account
        </p>

        <div className="flex gap-2">
          {[
            { id: 'client',      label: 'Client',     icon: User  },
            { id: 'subordinate', label: 'Subordinate', icon: Users },
          ].map(opt => (
            <button
              key={opt.id}
              onClick={() => { setEntityType(opt.id); setSelectedID(''); }}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-black border transition-all ${
                entityType === opt.id
                  ? 'bg-violet-600 text-white border-violet-600 shadow-md shadow-violet-200 dark:shadow-none'
                  : 'bg-white dark:bg-slate-800 text-[#0F172A] dark:text-slate-400 border-[#E5E7EB] dark:border-slate-700 hover:border-violet-400'
              }`}
            >
              <opt.icon size={15} /> {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          {/* Entity dropdown */}
          <div className="relative flex-1">
            <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={selectedID}
              onChange={e => setSelectedID(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-violet-500 transition-all appearance-none font-bold shadow-inner"
            >
              <option value="">— {entityType === 'client' ? 'Select Client' : 'Select Subordinate'} —</option>
              {entityList.map(e => (
                <option key={e[entityIdKey]} value={e[entityIdKey]}>
                  {e[entityNameKey]} ({e[entityIdKey]})
                </option>
              ))}
            </select>
          </div>

          {/* Date from */}
          <div className="relative">
            <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
              className="pl-9 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-violet-500 transition-all shadow-inner"
              title="Date From" />
          </div>

          {/* Date to */}
          <div className="relative">
            <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
              className="pl-9 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-violet-500 transition-all shadow-inner"
              title="Date To" />
          </div>

          {(dateFrom || dateTo || typeFilter !== 'All' || search) && (
            <button onClick={clearFilters}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-black text-slate-500 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-600 transition-all">
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* ── No entity selected prompt ── */}
      {!selectedID && (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <div className="w-20 h-20 bg-indigo-50 dark:bg-indigo-950/20 rounded-full flex items-center justify-center border border-indigo-100 dark:border-indigo-800/30 shadow-inner">
            <BookOpen size={40} className="text-indigo-600 dark:text-indigo-400 opacity-60" />
          </div>
          <div className="text-center">
            <p className="text-primary font-black text-lg">Select an account to view ledger</p>
            <p className="text-muted font-bold uppercase text-[11px] tracking-widest mt-1">Choose a client or subordinate above to view history</p>
          </div>
        </div>
      )}

      {selectedID && (
        <>
          {/* ── Entity Info Banner ── */}
          {selectedEntity && (
            <div className="flex items-center gap-4 p-4 bg-white dark:bg-violet-900/10 border border-[#E5E7EB] dark:border-violet-800 rounded-2xl shadow-sm">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 dark:bg-violet-600 text-white flex items-center justify-center font-black text-lg shadow-lg shadow-indigo-500/20">
                {(selectedEntity[entityNameKey] || '?')[0].toUpperCase()}
              </div>
              <div>
                <p className="font-black text-slate-800 dark:text-white text-lg leading-tight">{selectedEntity[entityNameKey]}</p>
                <p className="text-[11px] font-mono text-indigo-600 dark:text-violet-500 mt-0.5">{selectedID}</p>
              </div>
              <div className="ml-auto flex items-center gap-3">
                <span className="flex items-center gap-1.5 text-violet-600 text-xs font-black uppercase tracking-widest">
                  <ChevronRight size={14} /> {rawEntries.length} transactions
                </span>
                {entries.length > 0 && (
                  <button
                    onClick={handlePrint}
                    className="flex items-center gap-1.5 px-4 py-1.5 bg-violet-100 dark:bg-violet-900/30 hover:bg-violet-600 hover:text-white text-violet-700 dark:text-violet-300 rounded-xl text-xs font-black border border-violet-200 dark:border-violet-800 hover:border-violet-600 transition-all"
                    title="Print Ledger"
                  >
                    <Printer size={13} /> Print
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ── Summary Cards ── */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-rose-50 dark:bg-rose-900/10 border border-rose-200 dark:border-rose-900 rounded-2xl p-5 flex items-center gap-4">
              <div className="p-3 bg-rose-100 dark:bg-rose-900/30 rounded-xl">
                <ArrowUpRight size={20} className="text-rose-600" />
              </div>
              <div>
                <p className="text-[9px] font-black text-rose-400 uppercase tracking-widest">Total Debit (Invoiced)</p>
                <p className="text-2xl font-black text-rose-700 dark:text-rose-400 mt-0.5">₹{fmt(summary.totalDebit)}</p>
              </div>
            </div>
            <div className="bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-900 rounded-2xl p-5 flex items-center gap-4">
              <div className="p-3 bg-emerald-100 dark:bg-emerald-900/30 rounded-xl">
                <ArrowDownLeft size={20} className="text-emerald-600" />
              </div>
              <div>
                <p className="text-[9px] font-black text-emerald-400 uppercase tracking-widest">Total Credit (Received)</p>
                <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-0.5">₹{fmt(summary.totalCredit)}</p>
              </div>
            </div>
            <div className={`border rounded-2xl p-5 flex items-center gap-4 ${
              summary.netBalance > 0
                ? 'bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-900'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 shadow-sm'
            }`}>
              <div className={`p-3 rounded-xl ${summary.netBalance > 0 ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-slate-200 dark:bg-slate-700'}`}>
                {summary.netBalance > 0
                  ? <AlertCircle size={20} className="text-amber-600" />
                  : <IndianRupee size={20} className="text-slate-500" />}
              </div>
              <div>
                <p className={`text-[9px] font-black uppercase tracking-widest ${summary.netBalance > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
                  Net Balance Due
                </p>
                <p className={`text-2xl font-black mt-0.5 ${summary.netBalance > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-600'}`}>
                  ₹{fmt(Math.abs(summary.netBalance))}
                  {summary.netBalance <= 0 && <span className="text-sm ml-1">(Settled)</span>}
                </p>
              </div>
            </div>
          </div>

          {/* ── Table Controls ── */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex gap-2">
              {['All', 'Invoice', 'Payment'].map(t => (
                <button key={t} onClick={() => setTypeFilter(t)}
                  className={`px-4 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider border transition-all ${
                    typeFilter === t
                      ? 'bg-violet-600 text-white border-violet-600 shadow-md'
                      : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 hover:border-violet-300'
                  }`}>
                  {t}
                </button>
              ))}
            </div>
            <div className="relative sm:ml-auto">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Search reference, notes..."
                value={search} onChange={e => setSearch(e.target.value)}
                className="pl-9 pr-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 outline-none w-full sm:w-56 transition-all"
              />
            </div>
          </div>

          {/* ── Ledger Table ── */}
          <div className="bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white dark:bg-slate-800/50 border-b border-[#E5E7EB] dark:border-slate-800">
                    {['Date', 'Type', 'Reference No', 'Note', 'Debit (₹)', 'Credit (₹)', 'Running Balance'].map(h => (
                      <th key={h} className="px-5 py-4 text-[10px] font-black text-muted uppercase tracking-widest whitespace-nowrap last:text-right">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {entries.map((entry, idx) => {
                    const cfg = TYPE_CONFIG[entry.type] || TYPE_CONFIG.Invoice;
                    const TypeIcon = cfg.icon;
                    return (
                      <tr key={idx} className={`transition-colors cursor-default ${cfg.rowBg}`}>
                        <td className="px-5 py-3.5 text-xs font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap">{entry.date}</td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-black border uppercase tracking-wider ${cfg.badge}`}>
                            <TypeIcon size={10} /> {entry.type}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="text-sm font-black font-mono text-indigo-700 dark:text-indigo-400 whitespace-nowrap">{entry.refNo}</p>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400 max-w-[160px] truncate italic">{entry.note || '—'}</td>
                        <td className="px-5 py-3.5">
                          {entry.debit > 0
                            ? <span className="text-sm font-black text-rose-600 dark:text-rose-400 block text-right">₹{fmt(entry.debit)}</span>
                            : <span className="text-xs text-slate-200 dark:text-slate-700 block text-right">—</span>}
                        </td>
                        <td className="px-5 py-3.5">
                          {entry.credit > 0
                            ? <span className="text-sm font-black text-emerald-600 dark:text-emerald-400 block text-right">₹{fmt(entry.credit)}</span>
                            : <span className="text-xs text-slate-200 dark:text-slate-700 block text-right">—</span>}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <span className={`text-sm font-black whitespace-nowrap ${entry.balance > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                            ₹{fmt(Math.abs(entry.balance))}
                            {entry.balance < 0 && <span className="text-[9px] ml-1 font-bold opacity-70 dark:opacity-50">Cr</span>}
                            {entry.balance > 0 && <span className="text-[9px] ml-1 font-bold opacity-70 dark:opacity-50">Dr</span>}
                          </span>
                        </td>
                      </tr>
                    );
                  })}

                  {/* Totals row */}
                  {entries.length > 0 && (
                    <tr className="bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white border-t-2 border-[#E5E7EB] dark:border-slate-800 shadow-lg">
                      <td colSpan={4} className="px-5 py-4">
                        <span className="text-[11px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">Total / Closing Balance</span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <span className="text-sm font-black text-rose-600 dark:text-rose-400">₹{fmt(summary.totalDebit)}</span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">₹{fmt(summary.totalCredit)}</span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <span className={`text-sm font-black ${summary.netBalance > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                          ₹{fmt(Math.abs(summary.netBalance))}
                          <span className="text-[9px] ml-1 opacity-70">{summary.netBalance > 0 ? 'Dr' : 'Cr'}</span>
                        </span>
                      </td>
                    </tr>
                  )}

                  {entries.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-20 h-20 bg-indigo-50 dark:bg-indigo-950/20 rounded-full flex items-center justify-center border border-indigo-100 dark:border-indigo-800/30 shadow-inner">
                        <BookOpen size={40} className="text-indigo-600 dark:text-indigo-400 opacity-60" />
                      </div>
                      <p className="text-muted font-bold uppercase text-[11px] tracking-widest text-center">
                        {rawEntries.length === 0 ? 'No transactions found for this account.' : 'No entries match the current filters.'}
                      </p>
                    </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default LedgerView;
