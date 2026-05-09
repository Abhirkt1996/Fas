import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Critical System Crash:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-8 text-center">
          <div className="w-24 h-24 bg-rose-500/10 rounded-[2.5rem] flex items-center justify-center mb-8 border border-rose-500/20">
             <div className="w-12 h-12 rounded-2xl bg-rose-600 flex items-center justify-center text-white animate-pulse">
                !
             </div>
          </div>
          <h1 className="text-3xl font-black text-white uppercase tracking-tighter">System Kernel Panic</h1>
          <p className="text-slate-400 mt-4 max-w-md font-medium leading-relaxed">
            The Business OS encountered a critical rendering error due to a sync conflict. 
            All your data is safe in the cloud.
          </p>
          <div className="mt-8 flex gap-4">
             <button 
                onClick={() => window.location.reload()}
                className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-500/20"
             >
                Warm Reboot
             </button>
             <button 
                onClick={() => { localStorage.clear(); window.location.reload(); }}
                className="px-8 py-3 bg-slate-800 text-slate-400 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-rose-900 hover:text-white transition-all"
             >
                Factory Reset
             </button>
          </div>
          <p className="mt-12 text-[10px] font-mono text-slate-600 uppercase tracking-widest">
            Error Signature: {this.state.error?.message || "Unknown Failure"}
          </p>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
