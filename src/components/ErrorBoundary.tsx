import { Component } from "react";
import type { ReactNode } from "react";

interface Props {
  children: ReactNode;
}
interface State {
  message: string | null;
}

// Shows a readable message instead of a black screen if a screen crashes while drawing.
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { message: null };

  static getDerivedStateFromError(error: unknown): State {
    return { message: error instanceof Error ? error.message : String(error) };
  }

  componentDidCatch(error: unknown) {
    console.error("Screen crashed:", error);
  }

  render() {
    if (this.state.message === null) return this.props.children;
    return (
      <div className="min-h-screen bg-[#020617] text-gray-200 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-[#0b0f19] border border-white/10 p-6 text-center space-y-4">
          <h1 className="font-display text-lg font-bold text-white">Something went wrong on this screen</h1>
          <p className="text-sm text-gray-400 leading-relaxed">
            Your progress is safe. Reload the page. If it keeps happening, retake the assessment to build a fresh path.
          </p>
          <p className="font-mono text-[11px] text-gray-600 break-words">{this.state.message}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-display text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            Reload
          </button>
        </div>
      </div>
    );
  }
}