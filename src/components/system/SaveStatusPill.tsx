import { useEffect, useState } from "react";
import { subscribeSyncStatus, type SyncStatus } from "@/lib/sync-queue";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

export type SaveStatus = "idle" | "saving" | "saved" | "offline" | "error";

interface Props {
  status: SaveStatus;
}

/**
 * Warm, unobtrusive indicator of whether the current page is safe.
 * Reads the shared sync queue so it stays honest even while the user
 * is offline or the network is retrying in the background.
 */
export function SaveStatusPill({ status }: Props) {
  const online = useOnlineStatus();
  const [sync, setSync] = useState<SyncStatus>({ phase: "idle", pending: 0 });

  useEffect(() => subscribeSyncStatus(setSync), []);

  let label = "";
  let dot: "pulse" | "amber" | "sage" | "rose" | "quiet" = "quiet";

  if (!online) {
    label = "Offline — we'll deliver this when you're back online.";
    dot = "amber";
  } else if (sync.phase === "syncing" || (sync.pending > 0 && sync.phase !== "error")) {
    label = "Syncing your memories…";
    dot = "pulse";
  } else if (sync.phase === "error") {
    label = "Trying again in a moment…";
    dot = "amber";
  } else if (status === "saving") {
    label = "Saving…";
    dot = "pulse";
  } else if (status === "saved") {
    label = "Safely stored.";
    dot = "sage";
  } else if (status === "error") {
    label = "Trying again in a moment…";
    dot = "amber";
  }

  if (!label) return null;

  const dotClass =
    dot === "pulse"
      ? "animate-pulse bg-ink/40"
      : dot === "sage"
        ? "bg-emerald-700/60"
        : dot === "amber"
          ? "bg-amber-600/70"
          : "bg-ink/30";


  return (
    <span
      aria-live="polite"
      className="pointer-events-none inline-flex items-center gap-2 font-hand text-sm text-ink-soft/80"
    >
      <span aria-hidden className={`inline-block h-1.5 w-1.5 rounded-full ${dotClass}`} />
      {label}
    </span>
  );
}
