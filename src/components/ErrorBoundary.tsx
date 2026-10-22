import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Database } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error caught by ErrorBoundary:', error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleClearAndReload = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch (e) {
      // ignore
    }
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6 font-sans">
          <div className="max-w-xl w-full bg-slate-900 border-2 border-rose-500/40 p-8 rounded-sm shadow-2xl space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-rose-500/20 text-rose-400 border border-rose-500/40 rounded flex items-center justify-center flex-shrink-0">
                <AlertTriangle size={28} />
              </div>
              <div>
                <h1 className="text-xl font-black uppercase tracking-tight text-white">
                  Application Runtime Exception
                </h1>
                <p className="text-xs text-slate-400 font-mono">
                  The ERMS client encountered an unhandled error during startup.
                </p>
              </div>
            </div>

            <div className="bg-slate-950 p-4 rounded border border-slate-800 space-y-2">
              <p className="text-[11px] font-bold text-rose-400 font-mono uppercase tracking-wider">
                Error Message:
              </p>
              <pre className="text-xs font-mono text-slate-300 whitespace-pre-wrap break-all overflow-x-auto max-h-40">
                {this.state.error?.message || 'Unknown runtime error'}
              </pre>
            </div>

            <div className="bg-slate-800/60 p-4 rounded border border-slate-700/60 space-y-2 text-xs text-slate-300">
              <p className="text-[11px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-2">
                <Database size={14} /> If hosted on Vercel:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-400 text-[11px]">
                <li>
                  Verify <code className="text-slate-200 bg-slate-950 px-1 py-0.5 rounded">VITE_SUPABASE_URL</code> and <code className="text-slate-200 bg-slate-950 px-1 py-0.5 rounded">VITE_SUPABASE_ANON_KEY</code> are set in <span className="text-slate-200">Vercel &gt; Settings &gt; Environment Variables</span>.
                </li>
                <li>
                  Remember to trigger a <span className="text-slate-200 font-bold">Redeploy</span> in Vercel after adding variables so Vite can bake them in.
                </li>
              </ul>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={this.handleReload}
                className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider py-3 px-4 rounded transition-colors flex items-center justify-center gap-2"
              >
                <RefreshCw size={14} />
                Reload Application
              </button>
              <button
                onClick={this.handleClearAndReload}
                className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase tracking-wider py-3 px-4 rounded transition-colors"
              >
                Reset Cache &amp; Reload
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
