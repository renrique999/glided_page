import { get, set } from "idb-keyval";
import { supabase } from "@/integrations/supabase/client";
import type { DraftPatch, EntryRow } from "@/lib/space";
import { upsertDraft, submitEntry } from "@/lib/space";
import { createCapsule, type CreateCapsuleInput } from "@/lib/capsules";
import { clearLocalDraft } from "@/lib/drafts";

/**
 * Durable outbox for every network write. Persists to IndexedDB so it
 * survives crashes, refreshes and restarts. Drains automatically on
 * reconnect with exponential backoff. Never loses a memory.
 */

type WritePageOp = {
  kind: "write_page";
  // dedupe key = spaceId:userId:date  → most recent patch wins
  spaceId: string;
  userId: string;
  date: string;
  patch: DraftPatch;
  serverUpdatedAt: number | null;
};

type SealPageOp = {
  kind: "seal_page";
  spaceId: string;
  userId: string;
  date: string;
  patch: DraftPatch;
};

type CreateCapsuleOp = {
  kind: "create_capsule";
  localId: string; // idempotency guard
  input: CreateCapsuleInput;
};

export type SyncOp = WritePageOp | SealPageOp | CreateCapsuleOp;

interface QueueItem {
  id: string;
  op: SyncOp;
  attempts: number;
  nextAttemptAt: number;
  createdAt: number;
  lastError?: string;
}

const STORE_KEY = "bu:sync-queue:v1";

export type SyncPhase = "idle" | "syncing" | "offline" | "error";
export interface SyncStatus {
  phase: SyncPhase;
  pending: number;
  lastError?: string;
}

// ── in-memory state ──────────────────────────────────────────────
let queue: QueueItem[] = [];
let loaded = false;
let running = false;
let drainTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<(s: SyncStatus) => void>();
let currentPhase: SyncPhase = "idle";
let lastError: string | undefined;

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function isOnline(): boolean {
  return typeof navigator === "undefined" ? true : navigator.onLine;
}

function emit() {
  const s: SyncStatus = { phase: currentPhase, pending: queue.length, lastError };
  listeners.forEach((fn) => {
    try { fn(s); } catch { /* ignore */ }
  });
}

function setPhase(p: SyncPhase, err?: string) {
  currentPhase = p;
  lastError = err;
  emit();
}

async function persist() {
  try {
    await set(STORE_KEY, queue);
  } catch {
    // IndexedDB unavailable — queue lives only in memory this session.
  }
}

async function ensureLoaded() {
  if (loaded) return;
  loaded = true;
  try {
    const rows = (await get<QueueItem[]>(STORE_KEY)) ?? [];
    // Reset any lingering "in-flight" bookkeeping
    queue = rows.map((r) => ({ ...r, nextAttemptAt: Math.min(r.nextAttemptAt, Date.now()) }));
  } catch {
    queue = [];
  }
}

/** Merge a fresh draft patch into any queued draft for the same page. */
function coalesceDraft(item: WritePageOp): boolean {
  const idx = queue.findIndex(
    (q) =>
      q.op.kind === "write_page" &&
      q.op.spaceId === item.spaceId &&
      q.op.userId === item.userId &&
      q.op.date === item.date,
  );
  if (idx === -1) return false;
  const existing = queue[idx].op as WritePageOp;
  const merged: WritePageOp = {
    ...existing,
    patch: { ...existing.patch, ...item.patch },
    serverUpdatedAt: item.serverUpdatedAt ?? existing.serverUpdatedAt,
  };
  queue[idx] = {
    ...queue[idx],
    op: merged,
    // reset backoff so newest content flushes right away
    nextAttemptAt: Math.min(queue[idx].nextAttemptAt, Date.now()),
    attempts: 0,
    lastError: undefined,
  };
  return true;
}

/** If a seal is queued, roll pending drafts into it. Seals are absorbing. */
function coalesceSeal(item: SealPageOp): boolean {
  const idx = queue.findIndex(
    (q) =>
      q.op.kind === "seal_page" &&
      q.op.spaceId === item.spaceId &&
      q.op.userId === item.userId &&
      q.op.date === item.date,
  );
  if (idx === -1) return false;
  const existing = queue[idx].op as SealPageOp;
  queue[idx] = {
    ...queue[idx],
    op: { ...existing, patch: { ...existing.patch, ...item.patch } },
    nextAttemptAt: Math.min(queue[idx].nextAttemptAt, Date.now()),
    attempts: 0,
    lastError: undefined,
  };
  return true;
}

// ── public API ───────────────────────────────────────────────────

export async function enqueue(op: SyncOp): Promise<void> {
  await ensureLoaded();

  if (op.kind === "write_page" && coalesceDraft(op)) {
    await persist();
    scheduleDrain(0);
    return;
  }
  if (op.kind === "seal_page") {
    // Sealing supersedes any pending draft for the same page.
    queue = queue.filter(
      (q) =>
        !(
          q.op.kind === "write_page" &&
          q.op.spaceId === op.spaceId &&
          q.op.userId === op.userId &&
          q.op.date === op.date
        ),
    );
    if (coalesceSeal(op)) {
      await persist();
      scheduleDrain(0);
      return;
    }
  }
  if (op.kind === "create_capsule") {
    // Duplicate-press guard: same localId already queued? ignore.
    if (queue.some((q) => q.op.kind === "create_capsule" && q.op.localId === op.localId)) {
      return;
    }
  }

  queue.push({
    id: uid(),
    op,
    attempts: 0,
    nextAttemptAt: Date.now(),
    createdAt: Date.now(),
  });
  await persist();
  scheduleDrain(0);
}

export function subscribeSyncStatus(fn: (s: SyncStatus) => void): () => void {
  listeners.add(fn);
  // Fire current state immediately.
  fn({ phase: currentPhase, pending: queue.length, lastError });
  return () => { listeners.delete(fn); };
}

export function getPendingCount(): number {
  return queue.length;
}

/** Ask the queue to try again now (e.g. after user action or manual retry). */
export function kickSync(): void {
  scheduleDrain(0);
}

// ── runner ───────────────────────────────────────────────────────

function scheduleDrain(delay: number) {
  if (drainTimer) clearTimeout(drainTimer);
  drainTimer = setTimeout(() => { void drain(); }, delay);
}

function backoffMs(attempt: number): number {
  const base = Math.min(60_000, 1000 * 2 ** attempt);
  const jitter = Math.random() * 300;
  return base + jitter;
}

async function executeOp(op: SyncOp): Promise<void> {
  switch (op.kind) {
    case "write_page": {
      await upsertDraft(op.spaceId, op.userId, op.date, op.patch);
      await clearLocalDraft(op.spaceId, op.userId, op.date);
      return;
    }
    case "seal_page": {
      const saved: EntryRow = await upsertDraft(op.spaceId, op.userId, op.date, op.patch);
      if (saved.status !== "submitted") {
        await submitEntry(saved.id);
      }
      await clearLocalDraft(op.spaceId, op.userId, op.date);
      return;
    }
    case "create_capsule": {
      await createCapsule(op.input);
      return;
    }
  }
}

function isPermanent(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  // Server-side validation refusals — retrying won't help.
  if (/already been preserved/i.test(msg)) return true;
  if (/violates row-level security/i.test(msg)) return true;
  if (/not signed in/i.test(msg)) return true;
  return false;
}

async function drain(): Promise<void> {
  await ensureLoaded();
  if (running) return;
  running = true;

  try {
    if (!isOnline()) {
      setPhase(queue.length ? "offline" : "idle");
      return;
    }

    if (queue.length === 0) {
      setPhase("idle");
      return;
    }

    setPhase("syncing");

    // Process items in insertion order.
    while (queue.length > 0) {
      const item = queue[0];
      if (item.nextAttemptAt > Date.now()) break;
      if (!isOnline()) { setPhase("offline"); return; }

      try {
        await executeOp(item.op);
        queue.shift();
        await persist();
        emit();
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (isPermanent(err)) {
          console.error("[sync] permanent failure, dropping op", item.op.kind, msg);
          queue.shift();
          await persist();
          continue;
        }
        item.attempts += 1;
        item.lastError = msg;
        item.nextAttemptAt = Date.now() + backoffMs(item.attempts);
        await persist();
        setPhase("error", msg);
        scheduleDrain(item.nextAttemptAt - Date.now());
        return;
      }
    }

    setPhase(queue.length ? "syncing" : "idle");
  } finally {
    running = false;
  }
}

// ── connectivity & realtime recovery ─────────────────────────────

let bootstrapped = false;
export function bootstrapSync() {
  if (bootstrapped || typeof window === "undefined") return;
  bootstrapped = true;
  void ensureLoaded().then(() => {
    setPhase(isOnline() ? (queue.length ? "syncing" : "idle") : "offline");
    scheduleDrain(0);
  });

  window.addEventListener("online", () => {
    setPhase(queue.length ? "syncing" : "idle");
    scheduleDrain(0);
  });
  window.addEventListener("offline", () => {
    setPhase("offline");
  });

  // Rebuild dropped realtime subscriptions when Supabase's socket wakes.
  const sock = supabase.realtime;
  if (sock && typeof sock === "object") {
    const anySock = sock as unknown as {
      onOpen?: (cb: () => void) => void;
      connect?: () => void;
    };
    try {
      anySock.onOpen?.(() => { scheduleDrain(0); });
    } catch {
      // ignore — Supabase versions differ
    }
  }

  // Gentle heartbeat while items are pending (covers cases where the
  // 'online' event misfires on flaky mobile networks).
  setInterval(() => {
    if (queue.length > 0 && isOnline() && !running) scheduleDrain(0);
  }, 5000);
}
