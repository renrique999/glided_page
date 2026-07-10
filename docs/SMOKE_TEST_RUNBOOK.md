# Between Us — Production Smoke-Test Runbook

Run this before every release. Each phase has an **objective**, **steps**, an
**expected result**, and a **failure recovery path**. Any phase that fails
blocks the release until its recovery is verified.

Environment prerequisites:
- Preview or production URL reachable
- Two isolated browser profiles (Profile A = Creator, Profile B = Joiner)
- Ability to toggle DevTools → Network → Offline

---

## Phase 0 — Cold Boot

**Objective:** App boots into the Bookshelf/Desk without console errors.

Steps
1. Open the preview URL in Profile A with a cleared IndexedDB + localStorage.
2. Watch the network panel and console during first paint.

Expected
- Anonymous auth succeeds silently.
- No `Uncaught`/`401`/`403` in console.
- Bookshelf renders with a leather cover (empty state acceptable).

Recovery
- On auth failure → verify anonymous sign-in is still enabled and that
  `SUPABASE_URL` / publishable key are reachable.
- On blank screen → check `ErrorBoundary` caught the crash; the retry CTA
  should be visible.

---

## Phase 1 — Create Memory Space (Creator)

**Objective:** Onboarding creates a diary and returns a 6-char Diary Key.

Steps
1. From Profile A, choose "Start a new diary."
2. Set nickname + ink color, save profile.
3. Confirm the Diary Key card appears with a 6-char code.

Expected
- `memory_spaces` row exists; `invite_code` is 6 uppercase chars.
- Profile A is a `space_members` row with role=`creator`.

Recovery
- If "Could not begin a memory space" reappears → confirm creator
  self-SELECT RLS policy on `memory_spaces` is present.
- If the code fails to render → the space exists; reload should show it via
  `fetchMySpace` (ordered `created_at ASC`).

---

## Phase 2 — Partner Join (Joiner)

**Objective:** Second user joins via Diary Key.

Steps
1. Open Profile B, choose "Join a diary," enter the Diary Key.
2. Complete profile setup.

Expected
- `join_space_by_code` returns the same `space_id`.
- Both users see partner presence in the header.

Failure cases to probe
- Wrong code → uniform message *"That diary key did not open anything."*
- Creator entering own code → same uniform message (no self-join).
- Third user attempting to join → same uniform message (2-member cap).

Recovery
- All three error cases must return the identical string. Divergent
  wording indicates the enumeration-hardening regressed; redeploy
  `join_space_by_code`.

---

## Phase 3 — Draft Save (Autosave)

**Objective:** Keystrokes persist to IndexedDB immediately and to the
network after ~700ms.

Steps
1. From Profile A, open today's page and type ~200 characters.
2. Watch the `SaveStatusPill`:
   - "Writing…" → "Safely stored" within ~1s.
3. Hard-refresh the tab before waiting the full second.

Expected
- On refresh, the text is restored from IndexedDB via
  `DraftRecoveryDialog` if the server copy is older, otherwise directly.
- `diary_entries` row has `status='draft'` with the content in the
  creator/joiner column matching the author.

Recovery
- If the pill sticks at "Writing…" beyond 5s while online → sync queue is
  stalled; verify `bootstrapSync()` ran (root effect) and inspect the
  `enqueueSync` outbox in IndexedDB.

---

## Phase 4 — Seal Today's Page

**Objective:** The sealing ritual promotes the draft to permanent.

Steps
1. Add a mood + weather + one polaroid + a Spotify link.
2. Click "Seal Today's Page." Watch the ink-dry, page-close, and
   bookmark-slide animations.

Expected
- `diary_entries.status` transitions to `sealed`.
- Attempting to edit that row (from either client) is rejected by the
  update-only-if-draft RLS policy.
- The Bookshelf memory counter increments.

Recovery
- If the seal animation plays but the row is still `draft` → the sync
  queue has a pending `seal_page` op; wait for the pill to reach
  "Safely stored" or trigger reconnect.

---

## Phase 5 — Time Capsule (Sealed + Unlock)

**Objective:** Capsule contents are inaccessible until the unlock date.

Steps
1. Create a capsule dated **tomorrow**. Confirm the wax seal renders and
   contents cannot be fetched (network call returns 0 rows).
2. Create a capsule dated **today**. Confirm the seal-breaking animation
   plays and the letter unfolds.

Expected
- `time_capsule_contents` SELECT with unlock_date in the future returns
  no rows even with a valid session (RLS `unlock_date <= CURRENT_DATE`).
- `open_time_capsule` sets `opened_at` only for eligible rows.

Recovery
- If a future-dated capsule leaks content → immediately re-verify the
  content-table SELECT policy; do not ship.

---

## Phase 6 — Offline Write

**Objective:** Every mutation queues durably while offline.

Steps
1. Toggle DevTools → Network → Offline.
2. Type into today's page; add a polaroid; create a capsule.
3. Attempt to Seal.
4. Observe `SaveStatusPill` label: *"Offline — we'll deliver this when
   you're back online."*
5. Reload the tab **while still offline**.

Expected
- Content survives the reload (IndexedDB draft).
- The outbox in IndexedDB lists `write_page`, `create_capsule`, and
  `seal_page` operations (coalesced writes are one row).
- The `beforeunload` guard warns when trying to close the tab.

Recovery
- If content is lost on reload → the local-first save didn't fire before
  the network attempt; regression in `saveLocalDraft` ordering.

---

## Phase 7 — Reconnect Resync

**Objective:** Queue drains automatically with exponential backoff on
transient errors.

Steps
1. Re-enable the network.
2. Watch the pill: *"Syncing your memories…"* → *"Safely stored"*.
3. Confirm remote rows now match local content and status is `sealed`.
4. From Profile B, confirm realtime received the sealed page.

Expected
- Queue empties within a few seconds.
- Retry backoff is visible if a request 5xxs (max 60s between attempts).

Recovery
- If the queue stalls → check the `online` event fired; call
  `bootstrapSync()` manually via console to force a drain.

---

## Phase 8 — Auth / Session Recovery

**Objective:** Session loss surfaces gracefully.

Steps
1. Delete the Supabase auth key from localStorage while the diary is open.
2. Attempt to save a draft.

Expected
- The action fails with a friendly toast from `mapError`, not a raw
  Postgrest string.
- Refreshing re-establishes anonymous auth and reloads the diary.

Recovery
- Bad error copy → extend `src/lib/errors.ts` mapping.

---

## Sign-off Checklist

- [ ] Phase 0 Cold Boot
- [ ] Phase 1 Create Space
- [ ] Phase 2 Partner Join (all 3 failure paths uniform)
- [ ] Phase 3 Draft Autosave + Recovery
- [ ] Phase 4 Seal Ritual (immutability enforced)
- [ ] Phase 5 Time Capsule (future-locked, today-openable)
- [ ] Phase 6 Offline Write (survives reload)
- [ ] Phase 7 Reconnect Resync
- [ ] Phase 8 Session Recovery

Release only when every box is checked in the same run.
