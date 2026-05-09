import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon, Link2, Cloud,
  RefreshCw, Copy, Check, Database,
  Smartphone, Shield, Bell, Moon, Sun,
  Layout, Eye, Code, Trash2, Save, Activity, Zap, Lock,
  Palette, RefreshCcw, Crown, Sparkles, ListTodo
} from 'lucide-react';
import { storage } from '../../utils/storage';
import { useAppearance } from '../../context/AppearanceContext';
import { useAppContext } from '../../context/AppContext';
import { useTaskStore } from '../../store/useTaskStore';

const Settings = () => {
  const [apiUrl, setApiUrl] = useState(localStorage.getItem('google_api_url') || '');
  const [sheetId, setSheetId] = useState(localStorage.getItem('google_sheet_id') || '');
  const [syncInterval, setSyncInterval] = useState(localStorage.getItem('google_sync_interval') || '60');
  const [isCopied, setIsCopied] = useState(false);
  const [testStatus, setTestStatus] = useState('idle'); // idle, testing, success, error
  const [testError, setTestError] = useState('');
  
  const { 
    business, updateBusiness
  } = useAppContext();

  
  const { 
    themeMode, setThemeMode, 
    primaryColor, setPrimaryColor, 
    isGoldenMode, setIsGoldenMode,
    goldenColor, setGoldenColor,
    resetToDefault 
  } = useAppearance();

  const presetColors = [
    { name: 'Indigo', hex: '#6366f1' },
    { name: 'Emerald', hex: '#10b981' },
    { name: 'Rose', hex: '#f43f5e' },
    { name: 'Amber', hex: '#f59e0b' },
    { name: 'Sky', hex: '#0ea5e9' },
    { name: 'Violet', hex: '#8b5cf6' },
  ];

  const goldenPresets = [
    { name: '24K Gold', hex: '#D4AF37' },
    { name: 'Soft Gold', hex: '#FFD700' },
    { name: 'Champagne', hex: '#F7E7CE' },
    { name: 'Rose Gold', hex: '#B76E79' },
    { name: 'Sahara', hex: '#C2B280' },
  ];

  const handleSaveSettings = () => {
    localStorage.setItem('google_api_url', apiUrl);
    localStorage.setItem('google_sheet_id', sheetId);
    localStorage.setItem('google_sync_interval', syncInterval);
    localStorage.setItem('google_sync_interval', syncInterval);
    alert('Settings saved successfully!');
    window.location.reload(); // Refresh to apply sync changes
  };

  const testConnection = async () => {
    if (!apiUrl) {
      alert('Please provide an API URL first.');
      return;
    }
    setTestStatus('testing');
    setTestError('');
    try {
      const resp = await fetch(apiUrl + (apiUrl.includes('?') ? '&' : '?') + 'test=true');
      const result = await resp.json();
      console.log('[Sync] Cloud Response Success:', result);

      if (!resp.ok) throw new Error('Push failed');
      
      setTestStatus('success');
      setTestError('');
      setTimeout(() => setTestStatus('idle'), 5000);
    } catch (e) {
      console.error('Connection failed:', e);
      setTestStatus('error');
      setTestError(e.message || 'Network Error: Check your URL or Internet connection.');
      // NO auto-reset to idle for errors, so user can read it.
    }
  };

  const googleAppsScript = `/**
 * FOS V7.0 Backend - Google Apps Script
 * Deploy as Web App -> Execute as: Me -> Access: Anyone
 */

const SPREADSHEET_ID = "${sheetId || 'YOUR_SPREADSHEET_ID'}";
const SHEETS = ['CLIENTS', 'SUBORDINATES', 'PROJECTS', 'INVOICES', 'BUSINESS', 'TASKS'];

function doGet(e) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  checkSheets(ss);
  
  if (e && e.parameter && e.parameter.test) {
    return ContentService.createTextOutput(JSON.stringify({ status: "ok", version: "2.1" })).setMimeType(ContentService.MimeType.JSON);
  }

  const result = { version: "2.1" };
  SHEETS.forEach(name => {
    const sheet = ss.getSheetByName(name);
    if (!sheet) return;
    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) {
      result[name.toLowerCase()] = [];
      return;
    }
    const headers = data.shift();
    result[name.toLowerCase()] = data.map(row => {
      const obj = {};
      headers.forEach((h, i) => obj[h] = row[i]);
      return obj;
    });
  });

  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let payload;
  try {
    payload = JSON.parse(e.postData.contents);
  } catch(err) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: "Invalid JSON" })).setMimeType(ContentService.MimeType.JSON);
  }
  
  const action = payload.action; 
  const updatedSheets = [];
  
  if (action === 'sync' && payload.data) {
    const data = payload.data;
    Object.keys(data).forEach(key => {
      const sheetName = key.toUpperCase();
      if (SHEETS.indexOf(sheetName) !== -1) {
        let sheet = ss.getSheetByName(sheetName);
        if (!sheet) sheet = ss.insertSheet(sheetName);
        sheet.clear();
        
        const rows = data[key];
        if (Array.isArray(rows) && rows.length > 0) {
          const headers = Object.keys(rows[0]);
          sheet.appendRow(headers);
          
          const rowsToSave = (sheetName === 'BUSINESS') ? [rows[0]] : rows;
          rowsToSave.forEach(row => {
            const rowData = headers.map(h => row[h]);
            sheet.appendRow(rowData);
          });
          updatedSheets.push(sheetName);
        }
      }
    });
  }

  return ContentService.createTextOutput(JSON.stringify({ 
    success: true, 
    version: "2.1",
    updated: updatedSheets,
    receivedKeys: Object.keys(payload.data || {})
  })).setMimeType(ContentService.MimeType.JSON);
}

function checkSheets(ss) {
  SHEETS.forEach(name => {
    if (!ss.getSheetByName(name)) {
      ss.insertSheet(name);
    }
  });
}
`;

  const copyAppsScript = () => {
    navigator.clipboard.writeText(googleAppsScript);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const clearCache = () => {
    if (window.confirm('Clear all local data? This cannot be undone.')) {
      storage.clearAll();
      window.location.reload();
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-primary flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600/10 flex items-center justify-center text-indigo-600 shadow-sm border border-indigo-100/50">
              <SettingsIcon size={24} />
            </div>
            System Core Settings
          </h1>
          <p className="text-xs font-bold text-muted uppercase tracking-widest mt-1">Infinite Cloud Storage & Sync Control</p>
        </div>
        <button
          onClick={handleSaveSettings}
          className="px-8 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-500/30 hover:bg-slate-900 transition-all flex items-center gap-2"
        >
          <Save size={16} /> Save Changes
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Cloud Sync Config */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2.5rem] p-8 shadow-sm flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black text-indigo-500 uppercase tracking-widest flex items-center gap-2">
              <Cloud size={16} /> Google Sheets Engine
            </h4>
            <div className="flex flex-col items-end gap-1">
              <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${testStatus === 'success' ? 'bg-emerald-500/10 text-emerald-500' : testStatus === 'error' ? 'bg-rose-500/10 text-rose-600 animate-bounce' : 'bg-slate-500/10 text-muted'}`}>
                {testStatus === 'testing' ? 'Testing...' : testStatus === 'success' ? 'Connection OK' : testStatus === 'error' ? 'Failed' : 'Ready'}
              </div>
              {testStatus === 'error' && (
                <span className="text-[10px] font-bold text-rose-500 italic max-w-[150px] text-right">
                  Reason: {testError}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-muted uppercase tracking-widest ml-1">Universal API Endpoint</label>
              <div className="group relative">
                <Link2 className="absolute left-4 top-1/2 -translate-y-1/2 text-muted group-focus-within:text-indigo-500 transition-colors" size={18} />
                <input
                  type="text"
                  placeholder="https://script.google.com/macros/s/..."
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 bg-white dark:bg-slate-800/50 border border-[#E5E7EB] dark:border-slate-800 rounded-2xl text-sm font-medium focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all outline-none text-[#0F172A]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-muted uppercase tracking-widest ml-1">Target Cloud Sheet ID</label>
              <div className="group relative">
                <Database className="absolute left-4 top-1/2 -translate-y-1/2 text-muted group-focus-within:text-indigo-500 transition-colors" size={18} />
                <input
                  type="text"
                  placeholder="Paste your Spreadsheet ID here"
                  value={sheetId}
                  onChange={(e) => setSheetId(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 bg-white dark:bg-slate-800/50 border border-[#E5E7EB] dark:border-slate-800 rounded-2xl text-sm font-medium focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all outline-none text-[#0F172A]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-muted uppercase tracking-widest ml-1">Auto-Sync (Sec)</label>
                <div className="group relative">
                  <RefreshCw className="absolute left-4 top-1/2 -translate-y-1/2 text-muted group-focus-within:text-indigo-500 transition-colors" size={18} />
                  <input
                    type="number"
                    value={syncInterval}
                    onChange={(e) => setSyncInterval(e.target.value)}
                    className="w-full pl-12 pr-4 py-3.5 bg-white dark:bg-slate-800/50 border border-[#E5E7EB] dark:border-slate-800 rounded-2xl text-sm font-medium focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all outline-none text-[#0F172A]"
                  />
                </div>
              </div>
              <div className="flex items-end">
                <button
                  onClick={testConnection}
                  disabled={testStatus === 'testing'}
                  className={`h-[52px] w-full rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-2 border ${testStatus === 'testing' ? 'bg-indigo-50 text-indigo-400 border-indigo-100' :
                      testStatus === 'success' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' :
                        testStatus === 'error' ? 'bg-rose-50 text-rose-600 border-rose-200' :
                          'bg-indigo-600 text-white border-transparent hover:bg-slate-900 shadow-lg shadow-indigo-500/20'
                    }`}
                >
                  {testStatus === 'testing' ? <Activity className="animate-spin" size={14} /> : testStatus === 'success' ? <Check size={14} /> : <Zap size={14} />}
                  {testStatus === 'testing' ? 'Verifying...' : 'Test Connection'}
                </button>
              </div>
            </div>
          </div>

          <div className="p-6 bg-slate-50 dark:bg-slate-950/20 border border-slate-200 dark:border-slate-800 rounded-[2.5rem] space-y-4 shadow-inner">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">Backend Deployment Script</p>
                <p className="text-[10px] text-muted mt-0.5">Copy and paste into Google Apps Script</p>
              </div>
              <button
                onClick={copyAppsScript}
                className="flex items-center gap-2 text-[10px] font-black text-secondary dark:text-white hover:text-indigo-600 transition-colors bg-white dark:bg-white/5 border border-indigo-100 dark:border-transparent px-3 py-1.5 rounded-lg shadow-sm dark:shadow-none"
              >
                {isCopied ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                {isCopied ? 'Copied' : 'Copy Script Code'}
              </button>
            </div>
            <div className="relative group">
              <pre className="text-[10px] font-mono text-secondary dark:text-muted p-4 bg-white dark:bg-black/40 border border-slate-200 dark:border-transparent rounded-xl overflow-hidden max-h-32 scrollbar-hide select-none">
                {googleAppsScript}
              </pre>
              <div className="absolute inset-0 bg-transparent flex items-center justify-center group-hover:bg-black/20 transition-all cursor-pointer rounded-xl group" onClick={copyAppsScript}>
                <span className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-all shadow-2xl">Copy Full Source</span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-indigo-100 dark:border-slate-800 space-y-3">
              <p className="text-[11px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">Deployment Steps:</p>
              <ol className="text-[10px] text-secondary dark:text-slate-400 font-medium space-y-2 list-decimal list-inside">
                <li>Create a new Google Sheet and click <span className="text-indigo-700 dark:text-white font-bold">Extensions &gt; Apps Script</span>.</li>
                <li>Delete any existing code and <span className="text-indigo-700 dark:text-white font-bold">Paste the copied script</span> from above.</li>
                <li>Click the <span className="text-indigo-700 dark:text-white font-bold">Deploy</span> button (top right) and select <span className="text-indigo-700 dark:text-white font-bold">New Deployment</span>.</li>
                <li>Under "Select type", choose the gear icon and pick <span className="text-indigo-700 dark:text-white font-bold">Web app</span>.</li>
                <li>Set "Execute as" to <span className="text-indigo-700 dark:text-white font-bold">Me</span>, and "Who has access" to <span className="text-indigo-700 dark:text-white font-bold">Anyone</span>.</li>
                <li>Click <span className="text-indigo-700 dark:text-white font-bold">Deploy</span>, authorize the permissions, and copy the generated Web App URL.</li>
                <li>Paste the URL into the <span className="text-indigo-700 dark:text-white font-bold">Universal API Endpoint</span> field above.</li>
                <li>Paste your Google Sheet's ID into the <span className="text-indigo-700 dark:text-white font-bold">Target Cloud Sheet ID</span> field. <br/><span className="text-muted italic mt-1 block">(You can find this ID in your browser address bar between <span className="font-mono text-indigo-400">/d/</span> and <span className="font-mono text-indigo-400">/edit</span>)</span></li>
              </ol>
            </div>
          </div>
        </div>

        {/* Maintenance & Appearance */}
        <div className="flex flex-col gap-8">
          {/* Appearance Settings */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2.5rem] p-8 shadow-sm flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-indigo-500 uppercase tracking-widest flex items-center gap-2">
                <Palette size={16} /> Appearance Settings
              </h4>
              <button 
                onClick={resetToDefault}
                className="p-2 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-xl transition-all"
                title="Reset to Defaults"
              >
                <RefreshCcw size={14} />
              </button>
            </div>

            <div className="space-y-6">
              {/* Theme Mode */}
              <div className="space-y-3">
                <label className="text-[10px] font-black text-muted uppercase tracking-widest ml-1">Theme Display Mode</label>
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    onClick={() => setThemeMode('light')}
                    className={`flex items-center justify-center gap-3 p-4 rounded-2xl border-2 transition-all ${themeMode === 'light' ? 'border-indigo-600 bg-white text-indigo-600 shadow-lg shadow-indigo-100' : 'border-[#E5E7EB] dark:border-slate-800 text-slate-400 hover:border-indigo-200'}`}
                  >
                    <Sun size={18} />
                    <span className="text-xs font-black uppercase tracking-widest">Light Mode</span>
                  </button>
                  <button 
                    onClick={() => setThemeMode('dark')}
                    className={`flex items-center justify-center gap-3 p-4 rounded-2xl border-2 transition-all ${themeMode === 'dark' ? 'border-indigo-600 bg-indigo-900/20 text-indigo-400' : 'border-[#E5E7EB] dark:border-slate-800 text-slate-400 hover:border-indigo-200'}`}
                  >
                    <Moon size={18} />
                    <span className="text-xs font-black uppercase tracking-widest">Dark Mode</span>
                  </button>
                </div>
              </div>

              {/* Golden Effect Setting */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h5 className="text-xs font-black text-slate-800 dark:text-white uppercase flex items-center gap-2">
                      <Crown size={14} className="text-amber-500" /> Golden Effect Mode
                    </h5>
                    <p className="text-[10px] text-muted font-bold uppercase mt-1">Enable Luxury Accents & Gradients</p>
                  </div>
                  <button 
                    onClick={() => setIsGoldenMode(!isGoldenMode)}
                    className={`w-14 h-7 rounded-full transition-all duration-300 relative ${isGoldenMode ? 'bg-[#D4AF37]' : 'bg-slate-200 dark:bg-slate-800'}`}
                  >
                    <div className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow-lg transition-all duration-300 ${isGoldenMode ? 'left-8' : 'left-1'}`}>
                      {isGoldenMode && <Sparkles size={8} className="absolute inset-0 m-auto text-amber-500" />}
                    </div>
                  </button>
                </div>

                {isGoldenMode && (
                  <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="flex items-center justify-between ml-1">
                      <label className="text-[10px] font-black text-muted uppercase tracking-widest">Select Golden Shade</label>
                      <span className="text-[10px] font-mono font-bold text-amber-600">{goldenColor.toUpperCase()}</span>
                    </div>
                    
                    <div className="flex flex-wrap gap-2.5">
                      {goldenPresets.map(c => (
                        <button
                          key={c.hex}
                          onClick={() => setGoldenColor(c.hex)}
                          className={`w-8 h-8 rounded-full border-2 transition-all hover:scale-110 active:scale-90 ${goldenColor === c.hex ? 'border-amber-500 scale-110 shadow-lg' : 'border-transparent'}`}
                          style={{ backgroundColor: c.hex }}
                          title={c.name}
                        />
                      ))}
                      <div className="relative group">
                        <input 
                          type="color" 
                          value={goldenColor}
                          onChange={(e) => setGoldenColor(e.target.value)}
                          className="w-8 h-8 rounded-full cursor-pointer opacity-0 absolute inset-0 z-10"
                        />
                        <div className="w-8 h-8 rounded-full border-2 border-slate-200 dark:border-slate-700 flex items-center justify-center bg-white dark:bg-slate-800">
                          <Palette size={14} className="text-slate-400" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Primary Color Selector */}
              <div className="space-y-3">
                <div className="flex items-center justify-between ml-1">
                  <label className="text-[10px] font-black text-muted uppercase tracking-widest">Global Accent Color</label>
                  <span className="text-[10px] font-mono font-bold text-indigo-500">{primaryColor.toUpperCase()}</span>
                </div>
                
                <div className="flex flex-wrap gap-2.5">
                  {presetColors.map(color => (
                    <button
                      key={color.hex}
                      onClick={() => setPrimaryColor(color.hex)}
                      className={`w-10 h-10 rounded-xl border-4 transition-all scale-100 hover:scale-110 active:scale-95 ${primaryColor === color.hex ? 'border-white dark:border-slate-700 shadow-lg' : 'border-transparent opacity-60 hover:opacity-100'}`}
                      style={{ backgroundColor: color.hex }}
                      title={color.name}
                    />
                  ))}
                  <div className="relative w-10 h-10 rounded-xl overflow-hidden border-2 border-slate-200 dark:border-slate-700 group">
                    <input 
                      type="color" 
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="absolute inset-0 w-[150%] h-[150%] translate-x-[-25%] translate-y-[-25%] cursor-pointer"
                    />
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Palette size={12} className="text-white" />
                    </div>
                  </div>
                </div>
                <p className="text-[9px] text-muted font-bold uppercase tracking-widest mt-2 leading-relaxed">
                  This color applies to buttons, highlights, active states and navigation items globally.
                </p>
              </div>
            </div>
          </div>



          {/* Task Widget Settings */}
          <TaskWidgetSettings />

          <div className="bg-rose-50/20 dark:bg-rose-900/5 border border-rose-100 dark:border-rose-900/10 rounded-[2.5rem] p-8 space-y-6">
            <div>
              <h4 className="text-xs font-black text-rose-500 uppercase tracking-widest flex items-center gap-2">
                <Trash2 size={16} /> Danger Zone
              </h4>
              <p className="text-[10px] text-slate-500 mt-2">Wiping local cache will disconnect the cloud sync and remove all unsynced data.</p>
            </div>

            <button
              onClick={clearCache}
              className="w-full p-6 border-2 border-dashed border-rose-200 dark:border-rose-900/30 rounded-3xl group hover:bg-rose-500 hover:border-transparent transition-all duration-500 text-left"
            >
              <h5 className="text-sm font-black text-rose-600 dark:text-rose-400 group-hover:text-white uppercase tracking-widest">Nuclear Reset</h5>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 group-hover:text-white/80 mt-1 uppercase font-bold">Wipe all local caching and disconnect cloud</p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * TaskWidgetSettings — inline sub-component for the Settings panel.
 * Extends the existing settings UI with task widget toggles.
 */
const TaskWidgetSettings = () => {
  const { settings, updateSettings } = useTaskStore();

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2.5rem] p-8 shadow-sm flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-black text-indigo-500 uppercase tracking-widest flex items-center gap-2">
          <ListTodo size={16} /> Task Widget
        </h4>
        <div className="flex items-center gap-2 text-[10px] font-black text-emerald-500 uppercase tracking-widest">
          <Check size={12} /> Cloud Synced
        </div>
      </div>

      <div className="space-y-4">
        {/* Enable / Disable Widget */}
        <div className="p-5 bg-white dark:bg-slate-800/50 rounded-3xl border border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between shadow-sm hover:border-indigo-500/30 transition-colors">
          <div className="flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${settings.widgetEnabled ? 'bg-indigo-600/10 text-indigo-600' : 'bg-slate-100 dark:bg-slate-700 text-slate-400'}`}>
              <ListTodo size={20} />
            </div>
            <div>
              <p className="text-xs font-black text-slate-800 dark:text-white uppercase">Floating Task Button</p>
              <p className="text-[10px] text-muted">Show draggable task widget on all screens</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => updateSettings({ widgetEnabled: !settings.widgetEnabled })}
            className={`w-14 h-7 rounded-full transition-all duration-300 relative ${settings.widgetEnabled ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700'}`}
          >
            <div className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow-lg transition-all duration-300 ${settings.widgetEnabled ? 'left-8' : 'left-1'}`} />
          </button>
        </div>

        {/* Auto-Expand on Load */}
        <div className="p-5 bg-white dark:bg-slate-800/50 rounded-3xl border border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${settings.defaultExpanded ? 'bg-amber-600/10 text-amber-600' : 'bg-slate-100 dark:bg-slate-700 text-slate-400'}`}>
              <Layout size={20} />
            </div>
            <div>
              <p className="text-xs font-black text-slate-800 dark:text-white uppercase">Auto-Open Panel</p>
              <p className="text-[10px] text-muted">Expand task panel automatically on page load</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => updateSettings({ defaultExpanded: !settings.defaultExpanded })}
            className={`w-14 h-7 rounded-full transition-all duration-300 relative ${settings.defaultExpanded ? 'bg-amber-500' : 'bg-slate-200 dark:bg-slate-700'}`}
          >
            <div className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow-lg transition-all duration-300 ${settings.defaultExpanded ? 'left-8' : 'left-1'}`} />
          </button>
        </div>
      </div>

      <p className="text-[9px] text-muted font-bold uppercase tracking-widest leading-relaxed">
        The FAB color follows your Global Accent Color setting above. Tasks are synced to the TASKS sheet in your Google Spreadsheet.
      </p>
    </div>
  );
};

export default Settings;

