# Production Readiness — Between Us

This phase is large. Rather than one massive commit, I'll ship it in **six focused batches** so each is reviewable, testable, and doesn't destabilize the app. You approve the plan once; I'll build the batches in order and check in briefly between them.

Nothing here redesigns existing screens or adds a new "feature area" — everything strengthens what already exists.

---

## Batch 1 — Foundations (error boundaries, skeletons, empty states, network status)

Reusable primitives every later batch depends on.

- `src/components/system/ErrorBoundary.tsx` — paper-styled boundary with **Retry**. Wrap route root + every async section (Bookshelf, Diary page, TimeCapsules, Frontispiece, CoverEditor).
- `src/components/system/AsyncState.tsx` — small helper: `{ loading, error, empty, retry, children }`. Standardizes every fetch surface.
- `src/components/system/skeletons/` — `PaperSkeleton`, `BookSpineSkeleton`, `PolaroidSkeleton`, `CapsuleSkeleton`. Each mimics the real thing (paper grain, leather color band, tape corner) with a slow shimmer, not a grey box.
- `src/components/system/EmptyState.tsx` — warm handwritten copy + illustration slot. Replaces every "no data" text.
- `src/hooks/useOnlineStatus.ts` + `src/components/system/OfflineBanner.tsx` — quiet ribbon: *"Offline — your memories are safe."*
- `src/lib/errors.ts` — `toFriendlyError(err)` maps Supabase / network errors to warm sentences ("The page fluttered away — try again"). Used by all retry surfaces.

## Batch 2 — Auto-recovery & local drafts

Never lose writing.

- `src/lib/drafts.ts` — IndexedDB (via `idb-keyval`, ~1KB) keyed by `spaceId + date`. Autosave every 800ms of idle typing.
- `Diary.tsx` — on mount, if a local draft is newer than the server row, offer *"Restore your unsaved writing?"* toast (Restore / Discard). Silent success once saved.
- Beforeunload guard when there are unsynced changes.
- Same mechanism used by CoverEditor and TimeCapsule composer.

## Batch 3 — Offline queue & sync

Extends Batch 2 into a proper outbox.

- `src/lib/sync-queue.ts` — persisted queue of `{ op, table, payload, attempt }`. On `online`, drain with exponential backoff; on final failure, surface via error toast with retry.
- Wire the three write paths: diary upsert, photo upload, capsule create. Reads stay live (they need network) but writes never block the UI.
- Small status pill in the header: *Saved · Saving… · Offline · Sync failed — retry*.

## Batch 4 — Search, Export, Import, Settings

The user-facing production surfaces. These reuse existing visual language — no new design system.

- **Search** (`src/components/diary/SearchSheet.tsx`, ⌘K / tap on frontispiece): client-side full-text over cached entries (title, body, caption, mood, weather, song, date range). MiniSearch (2KB gz). Results render as tiny paper cards that open the diary at that date. **No new page** — a sheet over the current screen.
- **Export** (`src/lib/export.ts`):
  - **JSON** — full backup incl. photos as base64.
  - **Markdown** — per-year zipped folders.
  - **PDF** — `@react-pdf/renderer` template that mimics the diary (serif, ruled paper, polaroids inline). Server function so the worker doesn't freeze the phone.
- **Import** — JSON only (safest). Zod schema validation, dry-run diff, "Restore" confirmation, RLS-safe insert through an authenticated server function.
- **Settings** (`src/routes/settings.tsx`): existing paper aesthetic. Tabs:
  Reading (font size, paper theme, ambient scene, reduce motion override) · Diary (leather cover, ribbon color — reuses `CoverEditor`) · Data (Export / Import / Sign out) · About (version, credits). No new components — composes what exists.

## Batch 5 — Security, RLS review, validation

Ship with `supabase--migration` for any policy adjustments.

- Audit every table: `diary_entries`, `memory_spaces`, `space_members`, `profiles`, `time_capsules`, `time_capsule_contents`. Confirm every SELECT/INSERT/UPDATE/DELETE policy scopes via `is_space_member` and `auth.uid()`; add missing owner-read policies where hidden-state rows exist.
- Harden `join_space_by_code`: add rate-limiting via a small `join_attempts` table + trigger; enforce invite code alphabet (base32, no ambiguous chars) and length ≥ 8 in a migration; reject brute-force attempts.
- Zod validators at every server-fn boundary (display name ≤ 60, caption ≤ 200, body ≤ 20k, dates parseable, hex color regex, file MIME allow-list for photos).
- Confirm `avatars` bucket has proper `TO authenticated` object policies scoped by folder = `auth.uid()::text`.
- Storage upload: reject > 8 MB, resize client-side to max 2048px before upload.
- Run `supabase--linter` and `security--run_security_scan`, fix findings, record ignores in security memory when justified.

## Batch 6 — Performance, a11y & final QA

- Route-level `React.lazy` for `Diary`, `TimeCapsules`, `CoverEditor`, `SearchSheet`, `settings`.
- `Suspense` boundaries with the Batch-1 skeletons — no more blank flashes.
- Image pipeline: convert bundled decor to `.webp` via `vite-imagetools`; user photos resized + `loading="lazy"` + `decoding="async"` (already partial); preload the LCP (cover) with `<link rel="preload">` on `/`.
- Bundle audit with `bunx vite build --report`; drop any dead dep (candidate: unused shadcn primitives, extra icon families).
- A11y sweep: label every icon-only button, ensure `<main>` per route, keyboard traps in dialogs, focus-visible tokens (already added in Craftsmanship), `aria-live` for save status pill, contrast check on ink-soft against paper.
- Mobile: swipe left/right on Diary to change day (uses existing `useSwipeable`-style handler; no library needed — 20 LOC pointer handler).
- Playwright smoke pass: cold load → sign in → create space → write & save → seal capsule → search → export → offline write → reconnect → screenshot every screen.

---

## Technical section (for reference)

- **New deps (small, tree-shakeable)**: `idb-keyval` (0.9 KB), `minisearch` (~9 KB gz), `@react-pdf/renderer` (server-only, lazy import), `jszip` (Markdown export).
- **No schema-breaking changes.** Migration adds: `join_attempts` table + throttle function; tightened check constraint on `memory_spaces.invite_code`; optional `updated_at` normalization; missing GRANTs if audit finds any.
- **No new routes** except `/settings` (a single route file). Search & export are sheets/dialogs inside the existing shell.
- **File hygiene**: extract three duplicated helpers (`isTouchDevice`, `formatLongDate`, `hashSeed`) into `src/lib/utils.ts`; delete now-unused imports; TS strict already on.

---

## What's explicitly out of scope

- No new visual identity, no dashboard, no chat, no social.
- No PWA/offline app-shell service worker (spec doesn't ask; adds risk).
- No auth provider changes (email + Google already covers the audience).
- No native/Capacitor build.

---

**Ready to start with Batch 1** (foundations) as soon as you approve — it unblocks everything else and is the highest-leverage set of changes.