/**
 * Map raw errors (Supabase, network, thrown strings) to warm, human sentences.
 * Never leak stack traces or provider names to end users.
 */

export type FriendlyError = {
  title: string;
  message: string;
  /** True when a Retry action is likely to help. */
  retryable: boolean;
  /** Original error, for logging only. */
  cause: unknown;
};

const NET_MSG =
  "The page couldn't reach the library just now. Check your connection and try again.";

export function toFriendlyError(err: unknown): FriendlyError {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const lower = raw.toLowerCase();

  // Network / offline
  if (
    lower.includes("failed to fetch") ||
    lower.includes("networkerror") ||
    lower.includes("network request failed") ||
    lower.includes("load failed") ||
    (typeof navigator !== "undefined" && !navigator.onLine)
  ) {
    return {
      title: "A quiet moment offline",
      message: NET_MSG,
      retryable: true,
      cause: err,
    };
  }

  // Auth
  if (lower.includes("jwt") || lower.includes("not signed in") || lower.includes("unauthorized")) {
    return {
      title: "You've been signed out",
      message: "Please sign in again to continue writing.",
      retryable: false,
      cause: err,
    };
  }

  // Permission / RLS
  if (lower.includes("row-level security") || lower.includes("permission denied") || lower.includes("policy")) {
    return {
      title: "This page is private",
      message: "You don't have access to this memory. If it belongs to your diary, try refreshing.",
      retryable: true,
      cause: err,
    };
  }

  // Capacity / storage
  if (lower.includes("quota") || lower.includes("storage full") || lower.includes("payload too large")) {
    return {
      title: "This photograph is too heavy",
      message: "Try a smaller image, or write the memory in words instead.",
      retryable: false,
      cause: err,
    };
  }

  // Invite / join
  if (lower.includes("invite not found")) {
    return {
      title: "That invitation didn't open",
      message: "Double-check the code with your partner — even one letter matters.",
      retryable: false,
      cause: err,
    };
  }
  if (lower.includes("already full")) {
    return {
      title: "This diary already has two writers",
      message: "A shared diary is for two people. Ask your partner to open a new one together.",
      retryable: false,
      cause: err,
    };
  }

  // Fallback — never expose raw provider errors.
  return {
    title: "A page slipped from the binding",
    message: "Something didn't load quite right. Try turning the page again.",
    retryable: true,
    cause: err,
  };
}

/** Small helper for `.catch(logError)` — logs the raw cause but returns nothing. */
export function logError(err: unknown, context?: string) {
  if (context) console.error(`[${context}]`, err);
  else console.error(err);
}
