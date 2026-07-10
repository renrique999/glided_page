import type { ReactNode } from "react";
import { toFriendlyError } from "@/lib/errors";

interface Props<T> {
  /** The data — `undefined` means still loading, `null` means loaded-but-empty. */
  data: T | null | undefined;
  /** Any error captured by the fetcher. */
  error?: unknown;
  /** Retry the fetch. Passed to the error surface. */
  onRetry?: () => void;
  /** Skeleton to show while loading. */
  loading: ReactNode;
  /** Warm empty state when data is `null` or an empty array. */
  empty?: ReactNode;
  /** Renders when data is present. */
  children: (data: NonNullable<T>) => ReactNode;
}

/**
 * Standardizes the loading / error / empty / ready branches for any async view.
 * Errors render inline (not as a boundary) so surrounding layout is preserved.
 */
export function AsyncState<T>({
  data,
  error,
  onRetry,
  loading,
  empty,
  children,
}: Props<T>) {
  if (error) {
    const friendly = toFriendlyError(error);
    return (
      <div
        role="alert"
        aria-live="polite"
        className="mx-auto flex max-w-md flex-col items-center px-6 py-10 text-center"
      >
        <h3 className="font-display text-xl text-ink">{friendly.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{friendly.message}</p>
        {friendly.retryable && onRetry && (
          <button
            onClick={onRetry}
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-5 text-sm text-paper transition hover:opacity-90"
          >
            Try again
          </button>
        )}
      </div>
    );
  }

  if (data === undefined) return <>{loading}</>;

  const isEmptyArray = Array.isArray(data) && data.length === 0;
  if (data === null || isEmptyArray) return <>{empty ?? loading}</>;

  return <>{children(data as NonNullable<T>)}</>;
}
