import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface TypingState {
  user_id: string;
  at: number; // ms epoch
}

/**
 * Realtime presence: broadcast typing pulses and receive them.
 * Returns the set of *other* user ids currently typing (last pulse < TTL ms).
 */
export function useTypingPresence(spaceId: string | null, myUserId: string | null, ttlMs = 4000) {
  const [typing, setTyping] = useState<string[]>([]);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const lastByUser = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    if (!spaceId || !myUserId) return;
    const channel = supabase.channel(`presence:${spaceId}`, {
      config: { broadcast: { self: false } },
    });
    channelRef.current = channel;

    channel.on("broadcast", { event: "typing" }, ({ payload }) => {
      const p = payload as TypingState;
      if (!p?.user_id || p.user_id === myUserId) return;
      lastByUser.current.set(p.user_id, Date.now());
      recompute();
    });

    channel.subscribe();

    const sweep = setInterval(recompute, 1000);

    function recompute() {
      const now = Date.now();
      const active: string[] = [];
      for (const [uid, at] of lastByUser.current) {
        if (now - at < ttlMs) active.push(uid);
        else lastByUser.current.delete(uid);
      }
      setTyping((prev) => (prev.length === active.length && prev.every((u, i) => u === active[i]) ? prev : active));
    }

    return () => {
      clearInterval(sweep);
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [spaceId, myUserId, ttlMs]);

  const lastSent = useRef(0);
  function pulse() {
    if (!channelRef.current || !myUserId) return;
    const now = Date.now();
    if (now - lastSent.current < 1200) return; // throttle
    lastSent.current = now;
    channelRef.current.send({
      type: "broadcast",
      event: "typing",
      payload: { user_id: myUserId, at: now } satisfies TypingState,
    });
  }

  return { typing, pulse };
}
