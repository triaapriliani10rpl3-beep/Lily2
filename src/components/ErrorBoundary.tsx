import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Terjadi kesalahan sistem.' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let parsedMsg = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          parsedMsg = `Akses database (${parsed.operationType || 'operasi'} pada ${parsed.path || 'koleksi'}): ${parsed.error}`;
        }
      } catch {
        // Keep plain message
      }

      return (
        <div className="min-h-screen bg-gradient-to-br from-[#190E18] via-[#241221] to-[#2F152A] flex items-center justify-center p-6">
          <div className="holo-modal max-w-md w-full rounded-3xl p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#F9B4D8]/25 to-[#F472B6]/25 border border-[#F9A8D4]/40 text-[#F9B4D8]">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="font-serif text-xl font-semibold text-white">
              Terjadi Gangguan Koneksi Data
            </h2>
            <p className="mt-2 text-sm text-[#FCE4EC]/80 leading-relaxed break-words">
              {parsedMsg}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="btn-holo-cute mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
            >
              <RefreshCw className="h-4 w-4" />
              Muat Ulang Aplikasi
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
