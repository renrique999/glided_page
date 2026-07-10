import { Component, type ErrorInfo, type ReactNode } from "react";
import { toFriendlyError } from "@/lib/errors";
import { reportLovableError } from "@/lib/lovable-error-reporting";

interface Props {
  /** Optional label for logs — e.g. "Bookshelf". */
  boundary?: string;
  children: ReactNode;
  /** Called when the user clicks Retry. Defaults to a soft state reset. */
  onReset?: () => void;
  /** Custom fallback renderer. */
  fallback?: (args: { title: string; message: string; retry: () => void }) => ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Paper-styled error boundary. Wrap async sections in this instead of showing
 * a blank screen when a render throws.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    reportLovableError(error, {
      boundary: this.props.boundary ?? "unnamed",
      componentStack: info.componentStack ?? undefined,
    });
  }

  private reset = () => {
    this.setState({ error: null });
    this.props.onReset?.();
  };

  render() {
    if (!this.state.error) return this.props.children;

    const friendly = toFriendlyError(this.state.error);

    if (this.props.fallback) {
      return this.props.fallback({
        title: friendly.title,
        message: friendly.message,
        retry: this.reset,
      });
    }

    return (
      <section
        role="alert"
        aria-live="polite"
        className="mx-auto flex min-h-[40dvh] max-w-md flex-col items-center justify-center px-6 py-12 text-center"
      >
        <p className="font-hand text-3xl text-ink-soft">a small pause</p>
        <h2 className="mt-3 font-display text-2xl text-ink">{friendly.title}</h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">{friendly.message}</p>
        {friendly.retryable && (
          <button
            onClick={this.reset}
            className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-6 text-sm text-paper transition hover:opacity-90"
          >
            Try again
          </button>
        )}
      </section>
    );
  }
}
