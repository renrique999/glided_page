import { useEffect, useState } from "react";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

/**
 * Quiet ribbon that appears when the browser loses connection.
 * Stays visible for a beat after reconnecting so the user sees it settle.
 */
export function OfflineBanner() {
  const online = useOnlineStatus();
  const [visible, setVisible] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    if (!online) {
      setVisible(true);
      setWasOffline(true);
      return;
    }
    if (wasOffline) {
      // Show "back online" briefly, then hide.
      const t = setTimeout(() => {
        setVisible(false);
        setWasOffline(false);
      }, 1800);
      return () => clearTimeout(t);
    }
  }, [online, wasOffline]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center px-4 pt-3"
    >
      <div
        className="pointer-events-auto flex items-center gap-2 rounded-full border border-border bg-paper/95 px-4 py-2 font-hand text-sm text-ink shadow-photo backdrop-blur"
        style={{
          transition: "opacity 400ms ease, transform 400ms ease",
        }}
      >
        <span
          aria-hidden
          className="h-2 w-2 rounded-full"
          style={{
            background: online ? "var(--sage)" : "var(--rose)",
            boxShadow: `0 0 8px ${online ? "var(--sage)" : "var(--rose)"}`,
          }}
        />
        {online
          ? "Back online — your memories are syncing."
          : "Offline — your memories are safe."}
      </div>
    </div>
  );
}
